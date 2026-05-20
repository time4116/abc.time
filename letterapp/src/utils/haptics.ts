import * as Haptics from 'expo-haptics';

// Intensity escalates in four bands as the child gets closer to finishing the letter
export function hapticsOnPath(progress: number) {
  if (progress < 0.3) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } else if (progress < 0.6) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } else if (progress < 0.85) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } else {
    // Double-thud for the home stretch
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 45);
  }
}

export function hapticsSuccess() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

// Throttle shrinks as progress increases so feedback fires more densely near the end
export function hapticThrottle(progress: number): number {
  if (progress < 0.3) return 120;
  if (progress < 0.6) return 90;
  if (progress < 0.85) return 70;
  return 55;
}
