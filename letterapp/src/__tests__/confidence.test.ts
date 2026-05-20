import {
  calcLetterConfidence,
  calcEMAConfidence,
  calcSeedValues,
} from '../utils/confidence';

// ─── Letter confidence (raw accuracy) ────────────────────────────────────────

describe('calcLetterConfidence', () => {
  it('returns 0 when there are no attempts', () => {
    expect(calcLetterConfidence(0, 0)).toBe(0);
  });

  it('returns 1.0 when all answers are correct', () => {
    expect(calcLetterConfidence(5, 5)).toBe(1);
  });

  it('returns 0.0 when all answers are wrong', () => {
    expect(calcLetterConfidence(5, 0)).toBe(0);
  });

  it('returns 0.5 for equal correct and wrong', () => {
    expect(calcLetterConfidence(10, 5)).toBe(0.5);
  });

  it('returns exact accuracy', () => {
    expect(calcLetterConfidence(4, 3)).toBeCloseTo(0.75);
  });

  it('reaches mastery threshold (0.8) at 4/5 correct', () => {
    expect(calcLetterConfidence(5, 4)).toBeGreaterThanOrEqual(0.8);
  });
});

// ─── EMA confidence (math + counting) ────────────────────────────────────────

describe('calcEMAConfidence', () => {
  it('returns 0.8 for the first correct answer', () => {
    expect(calcEMAConfidence(0, 0, true)).toBe(0.8);
  });

  it('returns 0.2 for the first wrong answer', () => {
    expect(calcEMAConfidence(0, 0, false)).toBe(0.2);
  });

  it('rises toward 1 with repeated correct answers', () => {
    let conf = 0; let attempts = 0;
    for (let i = 0; i < 15; i++) { conf = calcEMAConfidence(conf, attempts, true); attempts++; }
    expect(conf).toBeGreaterThan(0.97);
  });

  it('falls toward 0 with repeated wrong answers', () => {
    let conf = 1; let attempts = 1;
    for (let i = 0; i < 15; i++) { conf = calcEMAConfidence(conf, attempts, false); attempts++; }
    expect(conf).toBeLessThan(0.03);
  });

  it('recovers from a low score after several correct answers', () => {
    let conf = calcEMAConfidence(0, 0, false); // 0.2
    let attempts = 1;
    for (let i = 0; i < 8; i++) { conf = calcEMAConfidence(conf, attempts, true); attempts++; }
    expect(conf).toBeGreaterThan(0.8);
  });

  it('never exceeds 1', () => {
    expect(calcEMAConfidence(0.99, 5, true)).toBeLessThanOrEqual(1);
  });

  it('never goes below 0', () => {
    expect(calcEMAConfidence(0.01, 5, false)).toBeGreaterThanOrEqual(0);
  });
});

// ─── Seed values (placement assessment) ──────────────────────────────────────

describe('calcSeedValues', () => {
  it('correct / attempts exactly equals storedConfidence', () => {
    for (const conf of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]) {
      const { correct, attempts, storedConfidence } = calcSeedValues(conf);
      expect(correct / attempts).toBeCloseTo(storedConfidence, 10);
    }
  });

  it('storedConfidence is within 0.05 of the requested confidence', () => {
    for (const conf of [0.3, 0.5, 0.7, 0.8]) {
      const { storedConfidence } = calcSeedValues(conf);
      expect(Math.abs(storedConfidence - conf)).toBeLessThanOrEqual(0.05);
    }
  });

  it('correct count is never negative or greater than attempts', () => {
    for (const conf of [0, 0.3, 0.5, 0.8, 1.0]) {
      const { correct, attempts } = calcSeedValues(conf);
      expect(correct).toBeGreaterThanOrEqual(0);
      expect(correct).toBeLessThanOrEqual(attempts);
    }
  });

  it('confidence 0.3 no longer rounds to 0.4 (the original bug)', () => {
    const { storedConfidence } = calcSeedValues(0.3);
    expect(storedConfidence).toBe(0.3);  // was 0.4 with 5 synthetic attempts
  });

  it('confidence 0.8 stores exactly 0.8', () => {
    expect(calcSeedValues(0.8).storedConfidence).toBe(0.8);
  });
});
