import { fmtTime, fmtDate, isoWeekKey } from '../utils/format';

// ─── fmtTime ──────────────────────────────────────────────────────────────────

describe('fmtTime', () => {
  it('shows seconds only when under a minute', () => {
    expect(fmtTime(45)).toBe('45s');
  });

  it('shows minutes only when under an hour', () => {
    expect(fmtTime(90)).toBe('1m');
    expect(fmtTime(3540)).toBe('59m');
  });

  it('shows hours and minutes when an hour or more', () => {
    expect(fmtTime(3600)).toBe('1h 0m');
    expect(fmtTime(5400)).toBe('1h 30m');
    expect(fmtTime(7320)).toBe('2h 2m');
  });

  it('returns 0s for zero input', () => {
    expect(fmtTime(0)).toBe('0s');
  });

  it('shows 0m for exactly 60 seconds', () => {
    expect(fmtTime(60)).toBe('1m');
  });
});

// ─── fmtDate ─────────────────────────────────────────────────────────────────

describe('fmtDate', () => {
  it('returns a non-empty string', () => {
    expect(fmtDate('2026-05-18').length).toBeGreaterThan(0);
  });

  it('includes the day number in the output', () => {
    expect(fmtDate('2026-05-18')).toContain('18');
  });

  it('different dates produce different outputs', () => {
    expect(fmtDate('2026-01-01')).not.toBe(fmtDate('2026-06-15'));
  });
});

// ─── isoWeekKey ───────────────────────────────────────────────────────────────

describe('isoWeekKey', () => {
  it('returns a string matching YYYY-Www format', () => {
    const key = isoWeekKey('2026-01-05');
    expect(key).toMatch(/^\d{4}-W\d{2}$/);
  });

  it('2026-01-05 (Monday week 2) → 2026-W02', () => {
    expect(isoWeekKey('2026-01-05')).toBe('2026-W02');
  });

  it('2026-01-04 (Sunday) is still in week 1', () => {
    expect(isoWeekKey('2026-01-04')).toBe('2026-W01');
  });

  it('same day produces the same key', () => {
    expect(isoWeekKey('2026-05-18')).toBe(isoWeekKey('2026-05-18'));
  });

  it('days in the same week produce the same key', () => {
    // 2026-05-18 is Monday and 2026-05-22 is Friday — same ISO week
    expect(isoWeekKey('2026-05-18')).toBe(isoWeekKey('2026-05-22'));
  });

  it('days in adjacent weeks produce different keys', () => {
    expect(isoWeekKey('2026-05-17')).not.toBe(isoWeekKey('2026-05-18'));
  });

  it('week numbers are zero-padded to 2 digits', () => {
    const key = isoWeekKey('2026-01-01');
    expect(key).toMatch(/-W\d{2}$/);
  });
});
