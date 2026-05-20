// ─── Recognition ─────────────────────────────────────────────────────────────

/** Choice count for hard-mode recognition, grows as session progresses. */
export function hardChoiceCount(roundsPlayed: number): number {
  if (roundsPlayed < 4)  return 3;
  if (roundsPlayed < 10) return 4;
  if (roundsPlayed < 18) return 5;
  if (roundsPlayed < 28) return 6;
  return 8;
}

/**
 * Pick `count` distractor letters from `pool` excluding `target`.
 * Sorted by ascending confidence so the most confusing letters appear first.
 */
export function pickDistractors(
  target: string,
  pool: string[],
  confMap: Record<string, number>,
  count: number,
): string[] {
  const candidates = pool.filter(l => l !== target);
  const sorted = [...candidates].sort((a, b) => (confMap[a] ?? 0) - (confMap[b] ?? 0));
  return sorted.slice(0, Math.min(count, sorted.length));
}

/** Fisher-Yates-ish shuffle (Math.random comparator). */
export function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

// ─── Counting ────────────────────────────────────────────────────────────────

export const COUNTING_RANGES = {
  easy:   [1, 5]  as [number, number],
  medium: [1, 10] as [number, number],
  hard:   [1, 20] as [number, number],
};

/** Shuffled queue of every integer in [min, max]. */
export function buildCountingQueue(min: number, max: number): number[] {
  const nums = Array.from({ length: max - min + 1 }, (_, i) => i + min);
  return [...nums].sort(() => Math.random() - 0.5);
}

/**
 * Returns 4 choice strings: `correct` plus 3 nearest distractors within [min, max].
 * Sorted randomly for display.
 */
export function pickCountingChoices(correct: number, min: number, max: number): string[] {
  const candidates = Array.from({ length: max - min + 1 }, (_, i) => i + min)
    .filter(n => n !== correct)
    .sort((a, b) => Math.abs(a - correct) - Math.abs(b - correct));
  const distractors = candidates.slice(0, 3);
  return [...distractors, correct]
    .sort(() => Math.random() - 0.5)
    .map(String);
}

// ─── Multiplication ───────────────────────────────────────────────────────────

export interface MathFact { a: number; b: number; }

/** Shuffled queue of all a×b facts for the given times tables. */
export function buildMultiplicationQueue(tables: number[]): MathFact[] {
  const facts: MathFact[] = [];
  for (const t of tables) {
    for (let b = 1; b <= 12; b++) facts.push({ a: t, b });
  }
  return [...facts].sort(() => Math.random() - 0.5);
}
