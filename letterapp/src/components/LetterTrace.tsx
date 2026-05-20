import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, PanResponder, StyleSheet, Animated } from 'react-native';
import Svg, { Path, Polygon, Circle } from 'react-native-svg';
import { LetterData, Point, Stroke } from '../data/letters';
import { BrushStyle } from '../data/brushes';
import { hapticsOnPath, hapticsSuccess, hapticThrottle } from '../utils/haptics';
import { playTraceTouch, playTraceMilestone } from '../utils/sounds';

const CANVAS_SIZE        = 300;
const SNAP_TOLERANCE     = 50;
const COVERAGE_RADIUS    = 26;
const COMPLETION_THRESHOLD = 0.98;
const ARROW_SIZE         = 11;
const LONG_STROKE_PX     = 80;

interface Props {
  letterData: LetterData;
  brushStyle?: BrushStyle;
  onComplete: () => void;
}

// ── Geometry helpers ────────────────────────────────────────────────────────

function scalePoint(p: Point, size: number): Point {
  return { x: (p.x / 100) * size, y: (p.y / 100) * size };
}

function dist(a: Point, b: Point): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function closestOnSegment(p: Point, a: Point, b: Point): { snapped: Point; dist: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { snapped: a, dist: dist(p, a) };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const snapped = { x: a.x + t * dx, y: a.y + t * dy };
  return { snapped, dist: dist(p, snapped) };
}

function snapToLetter(touch: Point, letterData: LetterData): Point | null {
  let best: { snapped: Point; dist: number } | null = null;
  for (const stroke of letterData.strokes) {
    for (let i = 0; i < stroke.points.length - 1; i++) {
      const a = scalePoint(stroke.points[i], CANVAS_SIZE);
      const b = scalePoint(stroke.points[i + 1], CANVAS_SIZE);
      const result = closestOnSegment(touch, a, b);
      if (!best || result.dist < best.dist) best = result;
    }
  }
  return best && best.dist <= SNAP_TOLERANCE ? best.snapped : null;
}

function buildWaypoints(letterData: LetterData): Point[] {
  const pts: Point[] = [];
  for (const stroke of letterData.strokes) {
    for (let i = 0; i < stroke.points.length - 1; i++) {
      const a = scalePoint(stroke.points[i], CANVAS_SIZE);
      const b = scalePoint(stroke.points[i + 1], CANVAS_SIZE);
      const steps = Math.max(1, Math.ceil(dist(a, b) / 15));
      for (let s = 0; s <= steps; s++) {
        pts.push({ x: a.x + (b.x - a.x) * (s / steps), y: a.y + (b.y - a.y) * (s / steps) });
      }
    }
  }
  return pts;
}

// ── Arrow helpers ────────────────────────────────────────────────────────────

function strokePixelLength(stroke: Stroke): number {
  let total = 0;
  for (let i = 0; i < stroke.points.length - 1; i++) {
    total += dist(scalePoint(stroke.points[i], CANVAS_SIZE), scalePoint(stroke.points[i + 1], CANVAS_SIZE));
  }
  return total;
}

function positionAlongStroke(stroke: Stroke, t: number): { pos: Point; angle: number } | null {
  const scaled = stroke.points.map(p => scalePoint(p, CANVAS_SIZE));
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < scaled.length - 1; i++) {
    const d = dist(scaled[i], scaled[i + 1]);
    segLens.push(d);
    totalLen += d;
  }
  if (totalLen < 1) return null;
  let target = t * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const u = segLens[i] > 0 ? Math.min(1, target / segLens[i]) : 0;
      const a = scaled[i];
      const b = scaled[i + 1];
      return {
        pos: { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u },
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      };
    }
    target -= segLens[i];
  }
  return null;
}

function straightPath(points: Point[]): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) d += ` L ${points[i].x} ${points[i].y}`;
  return d;
}

function segmentToPath(points: Point[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y} l 0.01 0`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i].x + points[i + 1].x) / 2;
    const my = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x} ${points[i].y} ${mx} ${my}`;
  }
  d += ` L ${points[points.length - 1].x} ${points[points.length - 1].y}`;
  return d;
}

function arrowPolygonPoints(center: Point, angle: number, size: number): string {
  const local: Point[] = [
    { x: size, y: 0 },
    { x: -size * 0.55, y: size * 0.52 },
    { x: -size * 0.55, y: -size * 0.52 },
  ];
  return local.map(p => {
    const rx = p.x * Math.cos(angle) - p.y * Math.sin(angle);
    const ry = p.x * Math.sin(angle) + p.y * Math.cos(angle);
    return `${center.x + rx},${center.y + ry}`;
  }).join(' ');
}

// ── Brush rendering helpers ──────────────────────────────────────────────────

// Thin out dense points — keeps only points at least minDist apart
function samplePoints(points: Point[], minDist: number): Point[] {
  if (points.length === 0) return [];
  const result: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (dist(points[i], result[result.length - 1]) >= minDist) {
      result.push(points[i]);
    }
  }
  return result;
}

// Stable pseudo-random number from a seed (no jumping on re-render)
function seededRand(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function starPolygonPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI / 5) - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
  }
  return pts.join(' ');
}

function renderTrace(segments: Point[][], brush: BrushStyle, color: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];

  switch (brush) {
    case 'classic': {
      segments.forEach((seg, i) => {
        nodes.push(
          <Path key={i} d={segmentToPath(seg)} stroke={color} strokeWidth={42}
            strokeLinecap="round" strokeLinejoin="round" fill="none" strokeOpacity={0.95} />
        );
      });
      break;
    }

    case 'rainbow': {
      let gIdx = 0;
      for (let si = 0; si < segments.length; si++) {
        const seg = segments[si];
        for (let pi = 0; pi < seg.length - 1; pi++) {
          const hue = (gIdx * 8) % 360;
          nodes.push(
            <Path key={`r-${si}-${pi}`}
              d={`M ${seg[pi].x} ${seg[pi].y} L ${seg[pi + 1].x} ${seg[pi + 1].y}`}
              stroke={`hsl(${hue}, 100%, 55%)`} strokeWidth={42}
              strokeLinecap="round" strokeLinejoin="round" fill="none" />
          );
          gIdx++;
        }
      }
      break;
    }

    case 'bubbles': {
      let gIdx = 0;
      for (let si = 0; si < segments.length; si++) {
        const pts = samplePoints(segments[si], 18);
        for (let pi = 0; pi < pts.length; pi++) {
          const r = 11 + (gIdx % 4) * 4;
          nodes.push(
            <Circle key={`b-${si}-${pi}`} cx={pts[pi].x} cy={pts[pi].y}
              r={r} fill={color} fillOpacity={0.55 + (gIdx % 3) * 0.12} />
          );
          gIdx++;
        }
      }
      break;
    }

    case 'polkadot': {
      let gIdx = 0;
      for (let si = 0; si < segments.length; si++) {
        const pts = samplePoints(segments[si], 16);
        for (let pi = 0; pi < pts.length; pi++) {
          const isPurple = gIdx % 2 === 0;
          nodes.push(
            <Circle key={`p-${si}-${pi}`}
              cx={pts[pi].x} cy={pts[pi].y}
              r={isPurple ? 19 : 13}
              fill={isPurple ? '#9B59B6' : '#FFFFFF'}
              stroke={isPurple ? '#7D3C98' : '#D0D0D0'}
              strokeWidth={1.5}
              fillOpacity={0.93}
            />
          );
          gIdx++;
        }
      }
      break;
    }

    case 'stars': {
      let gIdx = 0;
      for (let si = 0; si < segments.length; si++) {
        const pts = samplePoints(segments[si], 22);
        for (let pi = 0; pi < pts.length; pi++) {
          const outerR = 14 + (gIdx % 3) * 4;
          nodes.push(
            <Polygon key={`s-${si}-${pi}`}
              points={starPolygonPoints(pts[pi].x, pts[pi].y, outerR, outerR * 0.42)}
              fill={color}
              fillOpacity={0.92}
            />
          );
          gIdx++;
        }
      }
      break;
    }

    case 'glitter': {
      const COLORS = ['#FFD700', '#FF69B4', '#00CED1', '#98FB98', '#FF6347', '#DDA0DD', '#87CEEB'];
      const SPARKS = 5;
      let gIdx = 0;
      for (let si = 0; si < segments.length; si++) {
        const pts = samplePoints(segments[si], 14);
        for (let pi = 0; pi < pts.length; pi++) {
          for (let k = 0; k < SPARKS; k++) {
            const seed = gIdx * SPARKS + k;
            const angle = seededRand(seed) * 2 * Math.PI;
            const d     = 5 + seededRand(seed + 1000) * 18;
            const r     = 2 + seededRand(seed + 2000) * 3;
            const col   = COLORS[Math.floor(seededRand(seed + 3000) * COLORS.length)];
            nodes.push(
              <Circle key={`g-${si}-${pi}-${k}`}
                cx={pts[pi].x + Math.cos(angle) * d}
                cy={pts[pi].y + Math.sin(angle) * d}
                r={r} fill={col} fillOpacity={0.88} />
            );
          }
          gIdx++;
        }
      }
      break;
    }

    case 'glow': {
      for (let si = 0; si < segments.length; si++) {
        const d = segmentToPath(segments[si]);
        nodes.push(
          <Path key={`go-${si}`} d={d} stroke={color} strokeWidth={72}
            strokeLinecap="round" strokeLinejoin="round" fill="none" strokeOpacity={0.07} />,
          <Path key={`gm-${si}`} d={d} stroke={color} strokeWidth={54}
            strokeLinecap="round" strokeLinejoin="round" fill="none" strokeOpacity={0.14} />,
          <Path key={`gi-${si}`} d={d} stroke={color} strokeWidth={38}
            strokeLinecap="round" strokeLinejoin="round" fill="none" strokeOpacity={0.55} />,
          <Path key={`gc-${si}`} d={d} stroke="white" strokeWidth={16}
            strokeLinecap="round" strokeLinejoin="round" fill="none" strokeOpacity={0.92} />
        );
      }
      break;
    }
  }

  return nodes;
}

// ── Component ────────────────────────────────────────────────────────────────

export function LetterTrace({ letterData, brushStyle = 'classic', onComplete }: Props) {
  const [traceSegments, setTraceSegments] = useState<Point[][]>([]);

  const letterDataRef = useRef(letterData);
  letterDataRef.current = letterData;

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const tracking = useRef({
    waypoints: [] as Point[],
    waypointHit: [] as boolean[],
    hitCount: 0,
    completed: false,
    lastHapticTime: 0,
    onPath: false,
    milestonesHit: [false, false, false, false] as [boolean, boolean, boolean, boolean],
  });

  const brushStyleRef = useRef(brushStyle);
  brushStyleRef.current = brushStyle;

  const arrowPulse   = useRef(new Animated.Value(1)).current;
  const arrowLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const wps = buildWaypoints(letterData);
    tracking.current = {
      waypoints: wps,
      waypointHit: new Array(wps.length).fill(false),
      hitCount: 0,
      completed: false,
      lastHapticTime: 0,
      onPath: false,
      milestonesHit: [false, false, false, false],
    };
    setTraceSegments([]);

    arrowPulse.setValue(1);
    arrowLoopRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowPulse, { toValue: 0.2, duration: 650, useNativeDriver: true }),
        Animated.timing(arrowPulse, { toValue: 1.0, duration: 650, useNativeDriver: true }),
      ])
    );
    arrowLoopRef.current.start();
    return () => { arrowLoopRef.current?.stop(); };
  }, [letterData]);

  const arrowPolygons = useMemo(() => {
    const result: string[] = [];
    for (const stroke of letterData.strokes) {
      const len = strokePixelLength(stroke);
      const ts = len > LONG_STROKE_PX ? [0.28, 0.62] : [0.5];
      for (const t of ts) {
        const info = positionAlongStroke(stroke, t);
        if (info) result.push(arrowPolygonPoints(info.pos, info.angle, ARROW_SIZE));
      }
    }
    return result;
  }, [letterData]);

  const handleSnapped = (snapped: Point) => {
    const t = tracking.current;
    if (t.completed) return;
    const now = Date.now();
    let newHit = false;

    t.waypoints.forEach((wp, idx) => {
      if (!t.waypointHit[idx] && dist(snapped, wp) < COVERAGE_RADIUS) {
        t.waypointHit[idx] = true;
        t.hitCount++;
        newHit = true;
      }
    });

    const progress = t.waypoints.length > 0 ? t.hitCount / t.waypoints.length : 0;

    const thresholds = [0.20, 0.40, 0.60, 0.80] as const;
    thresholds.forEach((thresh, idx) => {
      if (!t.milestonesHit[idx] && progress >= thresh) {
        t.milestonesHit[idx] = true;
        playTraceMilestone(idx as 0 | 1 | 2 | 3);
      }
    });

    if (newHit && now - t.lastHapticTime > hapticThrottle(progress)) {
      t.lastHapticTime = now;
      hapticsOnPath(progress);
    }

    if (!t.completed && t.waypoints.length > 0 && t.hitCount / t.waypoints.length >= COMPLETION_THRESHOLD) {
      t.completed = true;
      arrowLoopRef.current?.stop();
      arrowPulse.setValue(0);
      hapticsSuccess();
      onCompleteRef.current();
    }
  };

  const handleSnappedRef = useRef(handleSnapped);
  handleSnappedRef.current = handleSnapped;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: (evt) => {
        const { locationX: x, locationY: y } = evt.nativeEvent;
        const snapped = snapToLetter({ x, y }, letterDataRef.current);
        tracking.current.onPath = !!snapped;
        if (snapped) {
          playTraceTouch(brushStyleRef.current);
          handleSnappedRef.current(snapped);
          setTraceSegments(prev => [...prev, [snapped]]);
        }
      },
      onPanResponderMove: (evt) => {
        const { locationX: x, locationY: y } = evt.nativeEvent;
        const snapped = snapToLetter({ x, y }, letterDataRef.current);
        const t = tracking.current;
        if (snapped) {
          handleSnappedRef.current(snapped);
          if (!t.onPath) {
            t.onPath = true;
            setTraceSegments(prev => [...prev, [snapped]]);
          } else {
            setTraceSegments(prev => {
              if (prev.length === 0) return [[snapped]];
              const next = [...prev];
              next[next.length - 1] = [...next[next.length - 1], snapped];
              return next;
            });
          }
        } else {
          t.onPath = false;
        }
      },
    })
  ).current;

  const guideStrokes = letterData.strokes.map(stroke =>
    stroke.points.map(p => scalePoint(p, CANVAS_SIZE))
  );

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      <Svg width={CANVAS_SIZE} height={CANVAS_SIZE}>
        {/* Dotted guide — straight lines so corners stay sharp */}
        {guideStrokes.map((pts, idx) => (
          <Path key={`guide-${idx}`}
            d={straightPath(pts)}
            stroke="rgba(255,255,255,0.55)"
            strokeWidth={42}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray="4,22"
          />
        ))}

        {/* Brush trace */}
        {renderTrace(traceSegments, brushStyle, letterData.color)}
      </Svg>

      {/* Pulsing arrows — fade out on completion */}
      <Animated.View pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: arrowPulse }]}>
        <Svg width={CANVAS_SIZE} height={CANVAS_SIZE}>
          {arrowPolygons.map((pts, idx) => (
            <Polygon key={idx} points={pts} fill="white" fillOpacity={0.82} />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: CANVAS_SIZE,
    height: CANVAS_SIZE,
    alignSelf: 'center',
  },
});
