import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { PHONICS_ASSETS } from '../data/phonicsAssets';
import { ANIMAL_ASSETS } from '../data/animalAssets';
import { Language } from '../data/languages';
import { BrushStyle } from '../data/brushes';

const LETTER_NAMES: Record<Language, Record<string, string>> = {
  en: {
    A: 'ay',  B: 'bee', C: 'see',    D: 'dee', E: 'ee',  F: 'ef',
    G: 'jee', H: 'aitch', I: 'eye',  J: 'jay', K: 'kay', L: 'el',
    M: 'em',  N: 'en',  O: 'oh',     P: 'pee', Q: 'cue', R: 'ar',
    S: 'es',  T: 'tee', U: 'you',    V: 'vee', W: 'double you',
    X: 'ex',  Y: 'why', Z: 'zee',
  },
  es: {
    A: 'a',   B: 'be',   C: 'ce',     D: 'de',     E: 'e',   F: 'efe',
    G: 'ge',  H: 'hache', I: 'i',     J: 'jota',   K: 'ka',  L: 'ele',
    M: 'eme', N: 'ene',  Ñ: 'eñe',    O: 'o',      P: 'pe',  Q: 'cu',
    R: 'erre', S: 'ese', T: 'te',     U: 'u',      V: 'uve', W: 'doble uve',
    X: 'equis', Y: 'ye', Z: 'zeta',
  },
  fr: {
    A: 'a',   B: 'bé',   C: 'cé',    D: 'dé',  E: 'e',     F: 'effe',
    G: 'gé',  H: 'ache', I: 'i',     J: 'ji',  K: 'ka',    L: 'elle',
    M: 'emme', N: 'enne', O: 'o',    P: 'pé',  Q: 'cu',    R: 'erre',
    S: 'esse', T: 'té',  U: 'u',     V: 'vé',  W: 'double vé',
    X: 'ixe', Y: 'i grec', Z: 'zède',
  },
};

const SPEECH_LANG: Record<Language, string> = {
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
};

export function playLetterName(language: Language, letter: string): void {
  const name = LETTER_NAMES[language]?.[letter];
  if (!name) return;
  try {
    Speech.stop();
    Speech.speak(name, { language: SPEECH_LANG[language], pitch: 1.1, rate: 0.9 });
  } catch (_) {}
}

const BRUSH_SOURCES: Record<BrushStyle, number> = {
  classic:  require('../../assets/sounds/brush/classic.wav'),
  rainbow:  require('../../assets/sounds/brush/rainbow.wav'),
  bubbles:  require('../../assets/sounds/brush/bubbles.wav'),
  polkadot: require('../../assets/sounds/brush/polkadot.wav'),
  stars:    require('../../assets/sounds/brush/stars.wav'),
  glitter:  require('../../assets/sounds/brush/glitter.wav'),
  glow:     require('../../assets/sounds/brush/glow.wav'),
};

type SoundName =
  | 'traceTouch'
  | 'trace20' | 'trace40' | 'trace60' | 'trace80'
  | 'letterDone' | 'wrongAnswer'
  | 'pokeCommon' | 'pokeRare' | 'pokeEpic' | 'pokeLegendary'
  | 'chestCommon' | 'chestRare' | 'chestEpic' | 'chestLegendary'
  | 'chestCelebration' | 'chestReveal';

const SOURCES: Record<SoundName, number> = {
  traceTouch:     require('../../assets/sounds/trace_touch.wav'),
  trace20:        require('../../assets/sounds/trace_20.wav'),
  trace40:        require('../../assets/sounds/trace_40.wav'),
  trace60:        require('../../assets/sounds/trace_60.wav'),
  trace80:        require('../../assets/sounds/trace_80.wav'),
  letterDone:     require('../../assets/sounds/letter_done.wav'),
  wrongAnswer:    require('../../assets/sounds/wrong_answer.wav'),
  pokeCommon:     require('../../assets/sounds/poke_common.wav'),
  pokeRare:       require('../../assets/sounds/poke_rare.wav'),
  pokeEpic:       require('../../assets/sounds/poke_epic.wav'),
  pokeLegendary:  require('../../assets/sounds/poke_legendary.wav'),
  chestCommon:       require('../../assets/sounds/chest_common.wav'),
  chestRare:         require('../../assets/sounds/chest_rare.wav'),
  chestEpic:         require('../../assets/sounds/chest_epic.wav'),
  chestLegendary:    require('../../assets/sounds/chest_legendary.wav'),
  chestCelebration:  require('../../assets/sounds/chest_celebration.wav'),
  chestReveal:       require('../../assets/sounds/chest_reveal.wav'),
};

const soundCache = new Map<SoundName, Audio.Sound>();
const loadingPromises = new Map<SoundName, Promise<Audio.Sound>>();

async function load(name: SoundName): Promise<Audio.Sound> {
  if (soundCache.has(name)) return soundCache.get(name)!;
  if (loadingPromises.has(name)) return loadingPromises.get(name)!;

  const promise = (async () => {
    const { sound } = await Audio.Sound.createAsync(SOURCES[name]);
    soundCache.set(name, sound);
    loadingPromises.delete(name);
    return sound;
  })();

  loadingPromises.set(name, promise);
  return promise;
}

export async function initSounds(): Promise<void> {
  await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
  await Promise.all((Object.keys(SOURCES) as SoundName[]).map(load));
  // Preload all brush sounds
  await Promise.all(
    (Object.keys(BRUSH_SOURCES) as BrushStyle[]).map(async brush => {
      const { sound } = await Audio.Sound.createAsync(BRUSH_SOURCES[brush]);
      brushCache.set(brush, sound);
    })
  );
}

async function play(name: SoundName): Promise<void> {
  try {
    const sound = await load(name);
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch (_) {}
}

function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

// Dynamic cache for generated phonics sounds (not in the static SoundName enum)
const phonicsCache = new Map<string, Audio.Sound>();

export async function playLetterPhonics(language: Language, letter: string): Promise<void> {
  const safeLetter = letter === 'Ñ' ? 'N_tilde' : letter;
  const key = `${language}_${safeLetter}`;
  const source = PHONICS_ASSETS[`${language}_${letter}`] ?? PHONICS_ASSETS[key];
  if (!source) return; // Not yet generated — no-op
  try {
    let sound = phonicsCache.get(key);
    if (!sound) {
      const { sound: s } = await Audio.Sound.createAsync(source);
      phonicsCache.set(key, s);
      sound = s;
    }
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch (_) {}
}

// Dynamic cache for generated animal name sounds
const animalCache = new Map<string, Audio.Sound>();

export async function playAnimalName(language: Language, letter: string): Promise<void> {
  const key    = `${language}_${letter}`;
  const source = ANIMAL_ASSETS[key];
  if (!source) return;
  try {
    let sound = animalCache.get(key);
    if (!sound) {
      const { sound: s } = await Audio.Sound.createAsync(source);
      animalCache.set(key, s);
      sound = s;
    }
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch (_) {}
}

const brushCache = new Map<BrushStyle, Audio.Sound>();

export async function playTraceTouch(brush: BrushStyle = 'classic'): Promise<void> {
  try {
    let sound = brushCache.get(brush);
    if (!sound) {
      const { sound: s } = await Audio.Sound.createAsync(BRUSH_SOURCES[brush]);
      brushCache.set(brush, s);
      sound = s;
    }
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch (_) {}
}

const MILESTONE_SOUNDS: SoundName[] = ['trace20', 'trace40', 'trace60', 'trace80'];
export const playTraceMilestone = (band: 0 | 1 | 2 | 3) => play(MILESTONE_SOUNDS[band]);

export const playLetterDone        = () => play('letterDone');
export const playWrongAnswer       = () => play('wrongAnswer');
export const playChestReveal       = () => play('chestReveal');
export const playChestPoke         = (rarity: string) => play(`poke${cap(rarity)}` as SoundName);
export const playChestOpen         = (rarity: string) => play(`chest${cap(rarity)}` as SoundName);
export const playChestCelebration  = () => play('chestCelebration');
