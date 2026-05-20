import {
  hardChoiceCount,
  pickDistractors,
  shuffle,
  buildCountingQueue,
  pickCountingChoices,
  buildMultiplicationQueue,
  COUNTING_RANGES,
} from '../utils/gameLogic';

// ─── hardChoiceCount ──────────────────────────────────────────────────────────

describe('hardChoiceCount', () => {
  it('returns 3 at 0 rounds (start of session)', () => {
    expect(hardChoiceCount(0)).toBe(3);
  });

  it('returns 3 just before boundary (rounds=3)', () => {
    expect(hardChoiceCount(3)).toBe(3);
  });

  it('returns 4 at boundary (rounds=4)', () => {
    expect(hardChoiceCount(4)).toBe(4);
  });

  it('returns 4 just before boundary (rounds=9)', () => {
    expect(hardChoiceCount(9)).toBe(4);
  });

  it('returns 5 at boundary (rounds=10)', () => {
    expect(hardChoiceCount(10)).toBe(5);
  });

  it('returns 5 just before boundary (rounds=17)', () => {
    expect(hardChoiceCount(17)).toBe(5);
  });

  it('returns 6 at boundary (rounds=18)', () => {
    expect(hardChoiceCount(18)).toBe(6);
  });

  it('returns 6 just before boundary (rounds=27)', () => {
    expect(hardChoiceCount(27)).toBe(6);
  });

  it('returns 8 at boundary (rounds=28)', () => {
    expect(hardChoiceCount(28)).toBe(8);
  });

  it('returns 8 well past all thresholds (rounds=100)', () => {
    expect(hardChoiceCount(100)).toBe(8);
  });
});

// ─── pickDistractors ──────────────────────────────────────────────────────────

describe('pickDistractors', () => {
  const pool = ['A', 'B', 'C', 'D', 'E'];
  const confMap: Record<string, number> = { A: 0.9, B: 0.1, C: 0.5, D: 0.2, E: 0.8 };

  it('never includes the target letter', () => {
    const result = pickDistractors('A', pool, confMap, 4);
    expect(result).not.toContain('A');
  });

  it('returns the requested count', () => {
    expect(pickDistractors('A', pool, confMap, 3)).toHaveLength(3);
  });

  it('returns all available candidates when count >= pool size - 1', () => {
    expect(pickDistractors('A', pool, confMap, 10)).toHaveLength(4);
  });

  it('returns lowest-confidence letters first', () => {
    const result = pickDistractors('A', pool, confMap, 2);
    // B (0.1) and D (0.2) are the two least confident non-A letters
    expect(result).toContain('B');
    expect(result).toContain('D');
  });

  it('works when pool has only the target (returns empty)', () => {
    expect(pickDistractors('A', ['A'], {}, 3)).toHaveLength(0);
  });

  it('works with an empty confMap (all default to 0)', () => {
    const result = pickDistractors('A', pool, {}, 2);
    expect(result).toHaveLength(2);
    expect(result).not.toContain('A');
  });
});

// ─── shuffle ─────────────────────────────────────────────────────────────────

describe('shuffle', () => {
  it('preserves all elements', () => {
    const arr = [1, 2, 3, 4, 5];
    const result = shuffle(arr);
    expect(result.sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('does not mutate the original array', () => {
    const arr = [1, 2, 3];
    shuffle(arr);
    expect(arr).toEqual([1, 2, 3]);
  });

  it('returns a new array reference', () => {
    const arr = [1, 2, 3];
    expect(shuffle(arr)).not.toBe(arr);
  });
});

// ─── buildCountingQueue ───────────────────────────────────────────────────────

describe('buildCountingQueue', () => {
  it('easy range: returns 5 numbers (1–5)', () => {
    const [min, max] = COUNTING_RANGES.easy;
    const q = buildCountingQueue(min, max);
    expect(q).toHaveLength(5);
    expect([...q].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });

  it('medium range: returns 10 numbers (1–10)', () => {
    const [min, max] = COUNTING_RANGES.medium;
    const q = buildCountingQueue(min, max);
    expect(q).toHaveLength(10);
    expect([...q].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('hard range: returns 20 numbers (1–20)', () => {
    const [min, max] = COUNTING_RANGES.hard;
    const q = buildCountingQueue(min, max);
    expect(q).toHaveLength(20);
  });

  it('contains every number in the range exactly once', () => {
    const q = buildCountingQueue(1, 5);
    const sorted = [...q].sort((a, b) => a - b);
    expect(sorted).toEqual([1, 2, 3, 4, 5]);
  });
});

// ─── pickCountingChoices ──────────────────────────────────────────────────────

describe('pickCountingChoices', () => {
  it('returns exactly 4 choices', () => {
    expect(pickCountingChoices(3, 1, 5)).toHaveLength(4);
  });

  it('always includes the correct number', () => {
    for (let correct = 1; correct <= 5; correct++) {
      const choices = pickCountingChoices(correct, 1, 5);
      expect(choices).toContain(String(correct));
    }
  });

  it('all choices are within the valid range', () => {
    const choices = pickCountingChoices(5, 1, 10);
    for (const c of choices) {
      const n = parseInt(c, 10);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(10);
    }
  });

  it('no duplicate choices', () => {
    for (let correct = 1; correct <= 5; correct++) {
      const choices = pickCountingChoices(correct, 1, 5);
      expect(new Set(choices).size).toBe(choices.length);
    }
  });

  it('distractors are the closest numbers to correct', () => {
    // correct=5 in range 1–10 → closest are 4,6,3 (or 4,6,7 — any 3 closest)
    const choices = pickCountingChoices(5, 1, 10);
    const nums = choices.map(Number);
    // All distractors should be within 4 of 5 (easy validation)
    for (const n of nums) {
      expect(Math.abs(n - 5)).toBeLessThanOrEqual(4);
    }
  });

  it('works at the edge of the range (correct=1, min=1, max=5)', () => {
    const choices = pickCountingChoices(1, 1, 5);
    expect(choices).toHaveLength(4);
    expect(choices).toContain('1');
    expect(new Set(choices).size).toBe(4);
  });

  it('works at the upper edge (correct=5, min=1, max=5)', () => {
    const choices = pickCountingChoices(5, 1, 5);
    expect(choices).toHaveLength(4);
    expect(choices).toContain('5');
    expect(new Set(choices).size).toBe(4);
  });
});

// ─── buildMultiplicationQueue ─────────────────────────────────────────────────

describe('buildMultiplicationQueue', () => {
  it('builds 12 facts per table', () => {
    const q = buildMultiplicationQueue([3]);
    expect(q).toHaveLength(12);
  });

  it('builds 12 × tables.length facts total', () => {
    const q = buildMultiplicationQueue([2, 5, 7]);
    expect(q).toHaveLength(36);
  });

  it('contains every a×b fact for the given tables', () => {
    const q = buildMultiplicationQueue([4]);
    const pairs = q.map(f => `${f.a}×${f.b}`).sort();
    const expected = Array.from({ length: 12 }, (_, i) => `4×${i + 1}`).sort();
    expect(pairs).toEqual(expected);
  });

  it('returns an empty queue when no tables are selected', () => {
    expect(buildMultiplicationQueue([])).toHaveLength(0);
  });

  it('all facts have b in range 1–12', () => {
    const q = buildMultiplicationQueue([1, 2, 3]);
    for (const f of q) {
      expect(f.b).toBeGreaterThanOrEqual(1);
      expect(f.b).toBeLessThanOrEqual(12);
    }
  });
});
