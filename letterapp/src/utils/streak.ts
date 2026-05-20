import AsyncStorage from '@react-native-async-storage/async-storage';
import { StreakData } from '../types/metrics';

const DEFAULT: StreakData = {
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  streakFreezes: 0,
};

function key(profileId: string): string {
  return `@letterapp:streak:${profileId}`;
}

export async function loadStreak(profileId: string): Promise<StreakData> {
  try {
    const val = await AsyncStorage.getItem(key(profileId));
    return val ? JSON.parse(val) : { ...DEFAULT };
  } catch { return { ...DEFAULT }; }
}

export async function saveStreak(profileId: string, data: StreakData): Promise<void> {
  try { await AsyncStorage.setItem(key(profileId), JSON.stringify(data)); }
  catch {}
}

export function advanceStreak(data: StreakData): StreakData {
  const today = new Date().toISOString().split('T')[0];
  if (data.lastActiveDate === today) return data;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = yesterday.toISOString().split('T')[0];

  let streak = data.currentStreak;
  let freezes = data.streakFreezes;

  if (!data.lastActiveDate) {
    streak = 1;
  } else if (data.lastActiveDate === yStr) {
    streak += 1;
  } else {
    if (freezes > 0) {
      streak += 1;
      freezes -= 1;
    } else {
      streak = 1;
    }
  }

  return {
    currentStreak: streak,
    longestStreak: Math.max(data.longestStreak, streak),
    lastActiveDate: today,
    streakFreezes: freezes,
  };
}
