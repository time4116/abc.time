// Letter recognition uses raw accuracy so parents see honest correct/total ratios
export function calcLetterConfidence(attempts: number, correct: number): number {
  return attempts > 0 ? correct / attempts : 0;
}

// Numeracy (math + counting) uses EMA so recent performance outweighs old mistakes
export function calcEMAConfidence(
  prevConf: number,
  prevAttempts: number,
  correct: boolean,
): number {
  if (prevAttempts === 0) return correct ? 0.8 : 0.2;
  return Math.max(0, Math.min(1, prevConf * 0.7 + (correct ? 1 : 0) * 0.3));
}

// Placement seed: converts a confidence value into synthetic attempts/correct counts
// Uses 10 synthetic attempts so rounding error is ≤ 0.05 (5 caused ±0.1 errors at 0.3)
export function calcSeedValues(confidence: number): {
  attempts: number;
  correct: number;
  storedConfidence: number;
} {
  const attempts = 10;
  const correct  = Math.round(attempts * confidence);
  return { attempts, correct, storedConfidence: correct / attempts };
}
