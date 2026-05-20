import { useRef } from 'react';
import { PanResponder } from 'react-native';

interface SwipeOptions {
  onSwipeLeft?:  () => void;
  onSwipeRight?: () => void;
  /** Minimum horizontal distance to count as a swipe (default 50). */
  minDx?: number;
  /** When false, no gestures are captured. Refs update each render so this
   *  can gate an already-mounted PanResponder (e.g. after trace completion). */
  enabled?: boolean;
}

/**
 * Returns panHandlers to spread onto any View (including full-screen roots).
 *
 * Uses the capture phase so the gesture is detected even when a child view
 * (e.g. a drawing canvas or ScrollView) would otherwise consume touches.
 * Only activates for clearly horizontal gestures (|dx| > |dy| * 3), so
 * normal drawing strokes and vertical scrolling are never stolen.
 *
 * Callback refs are updated each render; PanResponder is created once per mount.
 */
export function useSwipe({ onSwipeLeft, onSwipeRight, minDx = 50, enabled = true }: SwipeOptions) {
  const leftRef    = useRef(onSwipeLeft);
  const rightRef   = useRef(onSwipeRight);
  const enabledRef = useRef(enabled);
  leftRef.current    = onSwipeLeft;
  rightRef.current   = onSwipeRight;
  enabledRef.current = enabled;

  return useRef(
    PanResponder.create({
      // Capture phase: fires before children, steals only clearly-horizontal gestures.
      onMoveShouldSetPanResponderCapture: (_, g) =>
        enabledRef.current &&
        Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 3,
      onPanResponderRelease: (_, g) => {
        if (!enabledRef.current) return;
        if (g.dx < -(minDx))   leftRef.current?.();
        else if (g.dx > minDx) rightRef.current?.();
      },
    })
  ).current.panHandlers;
}
