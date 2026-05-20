import React, { useRef, useEffect } from 'react';
import { Animated, Image, StyleSheet, Text, TouchableWithoutFeedback, View } from 'react-native';
import Svg, { Path, Rect, Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { ChestDefinition } from '../data/chests';
import { CHEST_ASSETS } from '../data/chestAssets';

export type ChestPhase = 'poke' | 'opening' | 'reward';

interface Props {
  chest: ChestDefinition;
  phase: ChestPhase;
  pokeCount: number;
  onPoke: () => void;
}

const CHEST_SIZE = 260;
const BURST_ANGLES = [0, 40, 80, 120, 160, 200, 240, 280, 320];
const BURST_DIST = 130;

// ── Burst particles ──────────────────────────────────────────────────────────
function BurstParticle({ angle, anim, color }: { angle: number; anim: Animated.Value; color: string }) {
  const rad = (angle * Math.PI) / 180;
  const tx = anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(rad) * BURST_DIST] });
  const ty = anim.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(rad) * BURST_DIST] });
  const op = anim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 0] });
  const sc = anim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1.6, 0.1] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.burst, { backgroundColor: color, opacity: op, transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }] }]}
    />
  );
}

// ── Padlock SVG overlay ───────────────────────────────────────────────────────
function LockView({ chest, pokeCount }: { chest: ChestDefinition; pokeCount: number }) {
  const ratio   = pokeCount / chest.pokesRequired;
  const opacity = Math.max(0, 1 - ratio * 1.15);
  const scale   = Math.max(0.35, 1 - ratio * 0.65);
  if (opacity <= 0.01) return null;
  return (
    <View pointerEvents="none" style={{ opacity, transform: [{ scale }], alignItems: 'center' }}>
      <Svg width={64} height={50} viewBox="0 0 54 42">
        <Path d="M 17,22 L 17,12 Q 17,3 27,3 Q 37,3 37,12 L 37,22"
          stroke={chest.colors.accent} strokeWidth="5.5" fill="none" strokeLinecap="round" />
        <Path d="M 17,22 L 17,12 Q 17,3 27,3 Q 37,3 37,12 L 37,22"
          stroke="rgba(255,255,255,0.25)" strokeWidth="2" fill="none" strokeLinecap="round" />
        <Rect x="7" y="20" width="40" height="20" rx="5" fill={chest.colors.lock} />
        <Rect x="7" y="20" width="40" height="20" rx="5"
          stroke={chest.colors.accent} strokeWidth="2" fill="none" />
        <Rect x="9" y="22" width="16" height="4" rx="2" fill="rgba(255,255,255,0.22)" />
        <Circle cx="27" cy="28" r="5" fill={chest.colors.accent} />
        <Rect x="24" y="30" width="6" height="7" rx="2" fill={chest.colors.lock} />
      </Svg>
    </View>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export function ChestView({ chest, phase, pokeCount, onPoke }: Props) {
  const shakeX      = useRef(new Animated.Value(0)).current;
  const shakeR      = useRef(new Animated.Value(0)).current;
  const closedOp    = useRef(new Animated.Value(1)).current;
  const openOp      = useRef(new Animated.Value(0)).current;
  const openScale   = useRef(new Animated.Value(0.88)).current;
  const burstAnim   = useRef(new Animated.Value(0)).current;
  const rewardScale = useRef(new Animated.Value(0)).current;
  const glowPulse   = useRef(new Animated.Value(0.4)).current;

  // Shake on poke — amplitude and rotation grow
  useEffect(() => {
    if (pokeCount === 0 || phase !== 'poke') return;
    const amp  = 10 + pokeCount * 6;
    const tilt = pokeCount * 2;
    Animated.sequence([
      Animated.timing(shakeX, { toValue:  amp,        duration: 42, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -amp,        duration: 42, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue:  amp * 0.55, duration: 34, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -amp * 0.55, duration: 34, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0,           duration: 24, useNativeDriver: true }),
    ]).start();
    Animated.sequence([
      Animated.timing(shakeR, { toValue:  tilt, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeR, { toValue: -tilt, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeR, { toValue: 0,     duration: 38, useNativeDriver: true }),
    ]).start();
  }, [pokeCount]);

  // Glow pulse for epic + legendary
  useEffect(() => {
    if (chest.rarity !== 'epic' && chest.rarity !== 'legendary') return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1,   duration: 900, useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 0.3, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, [chest.rarity]);

  // Opening animation — crossfade closed → open, then burst
  useEffect(() => {
    if (phase !== 'opening') return;
    Animated.parallel([
      Animated.timing(closedOp,  { toValue: 0, duration: 320, useNativeDriver: true }),
      Animated.timing(openOp,    { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.spring(openScale, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
      Animated.timing(burstAnim, { toValue: 1, duration: 720, useNativeDriver: true }),
    ]).start(() => {
      Animated.spring(rewardScale, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start();
    });
  }, [phase]);

  const rotateStr = shakeR.interpolate({ inputRange: [-20, 20], outputRange: ['-20deg', '20deg'] });

  return (
    <TouchableWithoutFeedback onPress={phase === 'poke' ? onPoke : undefined}>
      <View style={styles.container}>

        {/* Glow ring */}
        {(chest.rarity === 'epic' || chest.rarity === 'legendary') && (
          <Animated.View
            pointerEvents="none"
            style={[styles.glowRing, { borderColor: chest.colors.glow, opacity: glowPulse }]}
          />
        )}

        {/* Burst particles (absolute, centered) */}
        <View style={styles.burstOrigin} pointerEvents="none">
          {BURST_ANGLES.map(a => (
            <BurstParticle key={a} angle={a} anim={burstAnim} color={chest.colors.accent} />
          ))}
        </View>

        {/* Chest images — closed fades out, open fades in */}
        <Animated.View style={[styles.chestWrap, { transform: [{ translateX: shakeX }, { rotate: rotateStr }] }]}>

          {/* Closed chest */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: closedOp, alignItems: 'center', justifyContent: 'center' }]}>
            {CHEST_ASSETS[chest.rarity].closed ? (
              <Image source={CHEST_ASSETS[chest.rarity].closed} style={styles.chestImage} resizeMode="contain" />
            ) : (
              <View style={[styles.chestFallback, { backgroundColor: chest.colors.base, borderColor: chest.colors.accent }]}>
                <Text style={[styles.chestFallbackText, { color: chest.colors.accent }]}>{chest.label}</Text>
              </View>
            )}
          </Animated.View>

          {/* Open chest */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: openOp, alignItems: 'center', justifyContent: 'center', transform: [{ scale: openScale }] }]}>
            {CHEST_ASSETS[chest.rarity].open ? (
              <Image source={CHEST_ASSETS[chest.rarity].open} style={styles.chestImage} resizeMode="contain" />
            ) : (
              <View style={[styles.chestFallback, { backgroundColor: chest.colors.lid, borderColor: chest.colors.accent }]}>
                <Text style={[styles.chestFallbackText, { color: chest.colors.accent }]}>Open!</Text>
              </View>
            )}
          </Animated.View>

          {/* Lock — only shows while closed */}
          {phase === 'poke' && (
            <View style={styles.lockWrap} pointerEvents="none">
              <LockView chest={chest} pokeCount={pokeCount} />
            </View>
          )}

        </Animated.View>

        {/* Poke progress dots */}
        {phase === 'poke' && (
          <View style={styles.dots}>
            {Array.from({ length: chest.pokesRequired }).map((_, i) => (
              <View
                key={i}
                style={[styles.dot, {
                  backgroundColor: i < pokeCount ? chest.colors.accent : '#2A2A4A',
                  transform: [{ scale: i < pokeCount ? 1.3 : 1 }],
                }]}
              />
            ))}
          </View>
        )}

        {/* Reward reveal */}
        {phase === 'reward' && (
          <Animated.View style={[styles.reward, { transform: [{ scale: rewardScale }] }]}>
            <Text style={[styles.rewardPlus,  { color: chest.colors.glow,   fontFamily: 'FredokaOne' }]}>+</Text>
            <Text style={[styles.rewardNum,   { color: chest.colors.accent, fontFamily: 'FredokaOne' }]}>{chest.reward}</Text>
            <Text style={[styles.rewardLabel, { color: chest.colors.accent, fontFamily: 'FredokaOne' }]}>points!</Text>
          </Animated.View>
        )}

      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 420,
  },
  glowRing: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    borderWidth: 12,
  },
  burstOrigin: {
    position: 'absolute',
    top: '44%',
    left: '50%',
  },
  burst: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    top: -9,
    left: -9,
  },
  chestWrap: {
    width: CHEST_SIZE,
    height: CHEST_SIZE,
  },
  chestImage: {
    width: CHEST_SIZE,
    height: CHEST_SIZE,
  },
  chestFallback: {
    width: CHEST_SIZE,
    height: CHEST_SIZE * 0.75,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestFallbackText: {
    fontSize: 28,
    fontFamily: 'FredokaOne',
  },
  lockWrap: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  dots: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 14,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  reward: {
    alignItems: 'center',
    marginTop: 8,
  },
  rewardPlus: {
    fontSize: 48,
    lineHeight: 52,
  },
  rewardNum: {
    fontSize: 88,
    lineHeight: 92,
  },
  rewardLabel: {
    fontSize: 30,
    marginTop: 2,
  },
});
