import AsyncStorage from '@react-native-async-storage/async-storage';
import { LetterProgress, Session, Profile } from '../types/metrics';

const PROFILES_LIST_KEY = '@letterapp:profiles';
const ACTIVE_PROFILE_KEY = '@letterapp:activeProfile';

function letterKey(profileId: string, language: string, letter: string): string {
  return `progress:${profileId}:${language}:${letter}`;
}

function sessionKey(profileId: string, date: string, uid: string): string {
  return `sessions:${profileId}:${date}:${uid}`;
}

function profileMetaKey(profileId: string): string {
  return `profile:${profileId}:meta`;
}

export async function loadLetterProgress(
  profileId: string, language: string, letter: string,
): Promise<LetterProgress | null> {
  try {
    const val = await AsyncStorage.getItem(letterKey(profileId, language, letter));
    return val ? JSON.parse(val) : null;
  } catch { return null; }
}

export async function saveLetterProgress(profileId: string, p: LetterProgress): Promise<void> {
  try {
    await AsyncStorage.setItem(letterKey(profileId, p.language, p.letter), JSON.stringify(p));
  } catch {}
}

export async function loadAllLetterProgress(
  profileId: string, language: string,
): Promise<LetterProgress[]> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const prefix = `progress:${profileId}:${language}:`;
    const keys = (allKeys as string[]).filter(k => k.startsWith(prefix));
    if (keys.length === 0) return [];
    const pairs = await AsyncStorage.multiGet(keys);
    return pairs
      .map(([, val]) => val ? JSON.parse(val) as LetterProgress : null)
      .filter((x): x is LetterProgress => x !== null);
  } catch { return []; }
}

export async function saveSession(profileId: string, session: Session): Promise<void> {
  try {
    const uid = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    await AsyncStorage.setItem(sessionKey(profileId, session.sessionDate, uid), JSON.stringify(session));
  } catch {}
}

export async function loadSessions(profileId: string, days = 30): Promise<Session[]> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const prefix = `sessions:${profileId}:`;
    const keys = (allKeys as string[]).filter(k => k.startsWith(prefix));
    if (keys.length === 0) return [];
    const pairs = await AsyncStorage.multiGet(keys);
    const all = pairs
      .map(([, val]) => val ? JSON.parse(val) as Session : null)
      .filter((x): x is Session => x !== null);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return all.filter(s => new Date(s.sessionDate) >= cutoff);
  } catch { return []; }
}

export async function loadProfile(profileId: string): Promise<Profile | null> {
  try {
    const val = await AsyncStorage.getItem(profileMetaKey(profileId));
    return val ? JSON.parse(val) : null;
  } catch { return null; }
}

export async function saveProfile(profile: Profile): Promise<void> {
  try {
    await AsyncStorage.setItem(profileMetaKey(profile.id), JSON.stringify(profile));
  } catch {}
}

export async function loadProfileIds(): Promise<string[]> {
  try {
    const val = await AsyncStorage.getItem(PROFILES_LIST_KEY);
    return val ? JSON.parse(val) : [];
  } catch { return []; }
}

export async function saveProfileIds(ids: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(ids));
  } catch {}
}

export async function loadActiveProfileId(): Promise<string | null> {
  try { return await AsyncStorage.getItem(ACTIVE_PROFILE_KEY); }
  catch { return null; }
}

export async function saveActiveProfileId(id: string): Promise<void> {
  try { await AsyncStorage.setItem(ACTIVE_PROFILE_KEY, id); }
  catch {}
}
