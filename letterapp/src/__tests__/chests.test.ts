jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'Light', Medium: 'Medium', Heavy: 'Heavy' },
  NotificationFeedbackType: { Success: 'Success', Warning: 'Warning', Error: 'Error' },
}));

import { getBestAvailableChest, CHESTS } from '../data/chests';

// Chest costs (from chests.ts): common=60, rare=100, epic=250, legendary=500

describe('getBestAvailableChest', () => {
  it('returns null when points are 0', () => {
    expect(getBestAvailableChest(0)).toBeNull();
  });

  it('returns null just below common threshold (59 pts)', () => {
    expect(getBestAvailableChest(59)).toBeNull();
  });

  it('returns common at exactly the common threshold (60 pts)', () => {
    expect(getBestAvailableChest(60)?.rarity).toBe('common');
  });

  it('returns common just below rare threshold (99 pts)', () => {
    expect(getBestAvailableChest(99)?.rarity).toBe('common');
  });

  it('returns rare at exactly the rare threshold (100 pts)', () => {
    expect(getBestAvailableChest(100)?.rarity).toBe('rare');
  });

  it('returns rare just below epic threshold (249 pts)', () => {
    expect(getBestAvailableChest(249)?.rarity).toBe('rare');
  });

  it('returns epic at exactly the epic threshold (250 pts)', () => {
    expect(getBestAvailableChest(250)?.rarity).toBe('epic');
  });

  it('returns epic just below legendary threshold (499 pts)', () => {
    expect(getBestAvailableChest(499)?.rarity).toBe('epic');
  });

  it('returns legendary at exactly the legendary threshold (500 pts)', () => {
    expect(getBestAvailableChest(500)?.rarity).toBe('legendary');
  });

  it('returns legendary with a very large point total (1000 pts)', () => {
    expect(getBestAvailableChest(1000)?.rarity).toBe('legendary');
  });

  it('returned chest cost is always <= the points supplied', () => {
    for (const pts of [60, 75, 100, 150, 250, 300, 500, 999]) {
      const chest = getBestAvailableChest(pts);
      if (chest) expect(chest.cost).toBeLessThanOrEqual(pts);
    }
  });

  it('reward is always a positive number', () => {
    for (const chest of CHESTS) {
      expect(chest.reward).toBeGreaterThan(0);
    }
  });
});
