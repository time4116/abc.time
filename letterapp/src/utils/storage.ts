import AsyncStorage from '@react-native-async-storage/async-storage';
import { Sticker } from '../data/stickers';
import { BrushStyle } from '../data/brushes';
import { MathFactProgress, CountingProgress } from '../types/metrics';

function pointsKey(profileId: string)   { return `@letterapp:${profileId}:points`; }
function stickersKey(profileId: string) { return `@letterapp:${profileId}:stickers`; }
function brushKey(profileId: string)    { return `@letterapp:${profileId}:brush`; }

export async function loadPoints(profileId: string): Promise<number> {
  try {
    const val = await AsyncStorage.getItem(pointsKey(profileId));
    return val !== null ? parseInt(val, 10) : 0;
  } catch { return 0; }
}

export async function savePoints(profileId: string, points: number): Promise<void> {
  try { await AsyncStorage.setItem(pointsKey(profileId), String(points)); }
  catch {}
}

export async function loadStickers(profileId: string): Promise<Sticker[]> {
  try {
    const val = await AsyncStorage.getItem(stickersKey(profileId));
    return val ? JSON.parse(val) : [];
  } catch { return []; }
}

export async function saveStickers(profileId: string, stickers: Sticker[]): Promise<void> {
  try { await AsyncStorage.setItem(stickersKey(profileId), JSON.stringify(stickers)); }
  catch {}
}

export async function loadBrush(profileId: string): Promise<BrushStyle> {
  try {
    const val = await AsyncStorage.getItem(brushKey(profileId));
    return (val as BrushStyle) ?? 'classic';
  } catch { return 'classic'; }
}

export async function saveBrush(profileId: string, brush: BrushStyle): Promise<void> {
  try { await AsyncStorage.setItem(brushKey(profileId), brush); }
  catch {}
}

// Parent dashboard PIN — global, not per-profile
const PIN_KEY = '@letterapp:parentPin';

export async function loadParentPin(): Promise<string | null> {
  try { return await AsyncStorage.getItem(PIN_KEY); }
  catch { return null; }
}

export async function saveParentPin(pin: string): Promise<void> {
  try { await AsyncStorage.setItem(PIN_KEY, pin); }
  catch {}
}

// Placement assessment completion flag — per profile, per language
function placementKey(profileId: string, language: string): string {
  return `@letterapp:${profileId}:placement:${language}`;
}

export async function loadPlacementDone(profileId: string, language: string): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(placementKey(profileId, language));
    return val === 'done';
  } catch { return false; }
}

export async function savePlacementDone(profileId: string, language: string): Promise<void> {
  try { await AsyncStorage.setItem(placementKey(profileId, language), 'done'); }
  catch {}
}

// Math progress — per profile
function mathFactsKey(id: string)  { return `@letterapp:${id}:math:facts`; }
function mathTablesKey(id: string) { return `@letterapp:${id}:math:tables`; }

const DEFAULT_TABLES = [1,2,3,4,5,6,7,8,9,10,11,12];

export async function loadMathFacts(profileId: string): Promise<Record<string, MathFactProgress>> {
  try {
    const val = await AsyncStorage.getItem(mathFactsKey(profileId));
    return val ? JSON.parse(val) : {};
  } catch { return {}; }
}

export async function saveMathFacts(profileId: string, facts: Record<string, MathFactProgress>): Promise<void> {
  try { await AsyncStorage.setItem(mathFactsKey(profileId), JSON.stringify(facts)); }
  catch {}
}

export async function loadEnabledTables(profileId: string): Promise<number[]> {
  try {
    const val = await AsyncStorage.getItem(mathTablesKey(profileId));
    return val ? JSON.parse(val) : DEFAULT_TABLES;
  } catch { return DEFAULT_TABLES; }
}

export async function saveEnabledTables(profileId: string, tables: number[]): Promise<void> {
  try { await AsyncStorage.setItem(mathTablesKey(profileId), JSON.stringify(tables)); }
  catch {}
}

// Counting game progress — per profile
function countingKey(id: string) { return `@letterapp:${id}:counting`; }

export async function loadCountingProgress(profileId: string): Promise<Record<number, CountingProgress>> {
  try {
    const val = await AsyncStorage.getItem(countingKey(profileId));
    return val ? JSON.parse(val) : {};
  } catch { return {}; }
}

export async function saveCountingProgress(
  profileId: string,
  progress: Record<number, CountingProgress>,
): Promise<void> {
  try { await AsyncStorage.setItem(countingKey(profileId), JSON.stringify(progress)); }
  catch {}
}
