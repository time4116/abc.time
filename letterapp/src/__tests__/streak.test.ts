const mockGetItem = jest.fn();
const mockSetItem = jest.fn();
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: (...args: unknown[]) => mockGetItem(...args),
  setItem: (...args: unknown[]) => mockSetItem(...args),
}));

import { advanceStreak, loadStreak, saveStreak } from '../utils/streak';
import { StreakData } from '../types/metrics';

function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

const TODAY      = dateOffset(0);
const YESTERDAY  = dateOffset(-1);
const TWO_AGO    = dateOffset(-2);

const BLANK: StreakData = {
  currentStreak: 0, longestStreak: 0, lastActiveDate: null, streakFreezes: 0,
};

describe('advanceStreak', () => {
  it('starts at 1 for the very first session', () => {
    const r = advanceStreak(BLANK);
    expect(r.currentStreak).toBe(1);
    expect(r.lastActiveDate).toBe(TODAY);
  });

  it('is idempotent when called twice on the same day', () => {
    const first  = advanceStreak(BLANK);
    const second = advanceStreak(first);
    expect(second.currentStreak).toBe(1);
    expect(second.lastActiveDate).toBe(TODAY);
  });

  it('increments on consecutive days', () => {
    const prev: StreakData = { ...BLANK, currentStreak: 5, lastActiveDate: YESTERDAY };
    expect(advanceStreak(prev).currentStreak).toBe(6);
  });

  it('resets to 1 when a day is missed and no freeze available', () => {
    const prev: StreakData = { ...BLANK, currentStreak: 10, lastActiveDate: TWO_AGO };
    const r = advanceStreak(prev);
    expect(r.currentStreak).toBe(1);
    expect(r.streakFreezes).toBe(0);
  });

  it('uses a freeze instead of resetting when a day is missed', () => {
    const prev: StreakData = { currentStreak: 10, longestStreak: 10, lastActiveDate: TWO_AGO, streakFreezes: 2 };
    const r = advanceStreak(prev);
    expect(r.currentStreak).toBe(11);
    expect(r.streakFreezes).toBe(1);
  });

  it('updates longestStreak when current exceeds it', () => {
    const prev: StreakData = { ...BLANK, currentStreak: 9, longestStreak: 9, lastActiveDate: YESTERDAY };
    expect(advanceStreak(prev).longestStreak).toBe(10);
  });

  it('does not lower longestStreak when streak resets', () => {
    const prev: StreakData = { ...BLANK, currentStreak: 5, longestStreak: 20, lastActiveDate: TWO_AGO };
    const r = advanceStreak(prev);
    expect(r.currentStreak).toBe(1);
    expect(r.longestStreak).toBe(20);
  });

  it('sets lastActiveDate to today after advancing', () => {
    const prev: StreakData = { ...BLANK, currentStreak: 3, lastActiveDate: YESTERDAY };
    expect(advanceStreak(prev).lastActiveDate).toBe(TODAY);
  });
});

// ─── loadStreak / saveStreak ─────────────────────────────────────────────────

const PROFILE = 'test-profile';
const STORED: StreakData = { currentStreak: 7, longestStreak: 14, lastActiveDate: '2026-05-18', streakFreezes: 1 };

describe('loadStreak', () => {
  beforeEach(() => { mockGetItem.mockReset(); mockSetItem.mockReset(); });

  it('returns DEFAULT when key does not exist', async () => {
    mockGetItem.mockResolvedValue(null);
    const result = await loadStreak(PROFILE);
    expect(result).toEqual({ currentStreak: 0, longestStreak: 0, lastActiveDate: null, streakFreezes: 0 });
  });

  it('returns parsed data when key exists', async () => {
    mockGetItem.mockResolvedValue(JSON.stringify(STORED));
    const result = await loadStreak(PROFILE);
    expect(result).toEqual(STORED);
  });

  it('uses the correct storage key', async () => {
    mockGetItem.mockResolvedValue(null);
    await loadStreak(PROFILE);
    expect(mockGetItem).toHaveBeenCalledWith(`@letterapp:streak:${PROFILE}`);
  });

  it('returns DEFAULT when AsyncStorage throws', async () => {
    mockGetItem.mockRejectedValue(new Error('disk error'));
    const result = await loadStreak(PROFILE);
    expect(result).toEqual({ currentStreak: 0, longestStreak: 0, lastActiveDate: null, streakFreezes: 0 });
  });
});

describe('saveStreak', () => {
  beforeEach(() => { mockGetItem.mockReset(); mockSetItem.mockReset(); });

  it('calls setItem with the correct key and serialized data', async () => {
    mockSetItem.mockResolvedValue(undefined);
    await saveStreak(PROFILE, STORED);
    expect(mockSetItem).toHaveBeenCalledWith(
      `@letterapp:streak:${PROFILE}`,
      JSON.stringify(STORED),
    );
  });

  it('does not throw when AsyncStorage throws', async () => {
    mockSetItem.mockRejectedValue(new Error('disk full'));
    await expect(saveStreak(PROFILE, STORED)).resolves.toBeUndefined();
  });
});
