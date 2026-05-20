#!/usr/bin/env node
// Generates MP3 pronunciation files using OpenAI TTS.
// Usage: OPENAI_API_KEY=sk-... node scripts/generate-phonics.js
//
// Outputs:
//   letterapp/assets/sounds/phonics/{lang}_{letter}.mp3  (letter names per language)
//   letterapp/assets/sounds/animals/animal_{letter}.mp3  (animal names in English)
//   letterapp/src/data/phonicsAssets.ts                  (require() lookup)
//   letterapp/src/data/animalAssets.ts                   (require() lookup)

const https  = require('https');
const fs     = require('fs');
const path   = require('path');

const API_KEY = process.env.OPENAI_API_KEY;
if (!API_KEY) { console.error('Set OPENAI_API_KEY env var'); process.exit(1); }

// ── Letter names per language ──────────────────────────────────────────────
// Written for natural TTS pronunciation of the letter name (not phonics sounds)
const LETTER_NAMES = {
  en: {
    A:'ay',  B:'bee', C:'see', D:'dee', E:'ee',  F:'ef',
    G:'jee', H:'aych',I:'eye', J:'jay', K:'kay', L:'el',
    M:'em',  N:'en',  O:'oh',  P:'pee', Q:'cue', R:'ar',
    S:'ess', T:'tee', U:'you', V:'vee', W:'double you', X:'ex',
    Y:'why', Z:'zee',
  },
  es: {
    A:'a',      B:'be',      C:'ce',       D:'de',
    E:'e',      F:'efe',     G:'ge',       H:'hache',
    I:'i',      J:'jota',    K:'ka',       L:'ele',
    M:'eme',    N:'ene',     'Ñ':'eñe',    O:'o',
    P:'pe',     Q:'cu',      R:'erre',     S:'ese',
    T:'te',     U:'u',       V:'uve',      W:'doble uve',
    X:'equis',  Y:'ye',      Z:'zeta',
  },
  fr: {
    A:'a',  B:'bé',  C:'cé',  D:'dé',
    E:'e',  F:'effe', G:'gé', H:'ache',
    I:'i',  J:'ji',  K:'ka',  L:'elle',
    M:'emme', N:'enne', O:'o', P:'pé',
    Q:'ku', R:'erre', S:'esse', T:'té',
    U:'u',  V:'vé',  W:'double vé', X:'ixe',
    Y:'i grec', Z:'zède',
  },
};

// ── Animal names per language — each name starts with that letter in its language ──
const ANIMAL_NAMES = {
  en: {
    A: 'Alligator',  B: 'Bear',        C: 'Cat',       D: 'Dog',
    E: 'Elephant',   F: 'Fox',         G: 'Giraffe',   H: 'Hippo',
    I: 'Iguana',     J: 'Jellyfish',   K: 'Kangaroo',  L: 'Lion',
    M: 'Monkey',     N: 'Nightingale', O: 'Octopus',   P: 'Penguin',
    Q: 'Quetzal',    R: 'Rabbit',      S: 'Snake',     T: 'Tiger',
    U: 'Unicorn',    V: 'Vulture',     W: 'Whale',     X: 'X-ray Fish',
    Y: 'Yak',        Z: 'Zebra',
  },
  es: {
    A: 'Águila',     B: 'Ballena',     C: 'Canguro',   D: 'Delfín',
    E: 'Elefante',   F: 'Flamenco',    G: 'Gorila',    H: 'Hipopótamo',
    I: 'Iguana',     J: 'Jaguar',      K: 'Koala',     L: 'León',
    M: 'Mono',       N: 'Nutria',      'Ñ': 'Ñandú',   O: 'Oso',
    P: 'Panda',      Q: 'Quetzal',     R: 'Rana',      S: 'Serpiente',
    T: 'Tigre',      U: 'Unicornio',   V: 'Vaca',      W: 'Wapití',
    X: 'Xolo',       Y: 'Yak',         Z: 'Zorro',
  },
  fr: {
    A: 'Aigle',      B: 'Baleine',     C: 'Crocodile', D: 'Dauphin',
    E: 'Éléphant',   F: 'Flamant',     G: 'Girafe',    H: 'Hippopotame',
    I: 'Iguane',     J: 'Jaguar',      K: 'Kangourou', L: 'Lion',
    M: 'Morse',      N: 'Narval',      O: 'Ours',      P: 'Panda',
    Q: 'Quetzal',    R: 'Renard',      S: 'Serpent',   T: 'Tigre',
    U: 'Urubu',      V: 'Vache',       W: 'Wapiti',    X: 'Xénope',
    Y: 'Yak',        Z: 'Zèbre',
  },
};

const PHONICS_DIR = path.join(__dirname, '../letterapp/assets/sounds/phonics');
const ANIMALS_DIR = path.join(__dirname, '../letterapp/assets/sounds/animals');
const PHONICS_ASSET_FILE = path.join(__dirname, '../letterapp/src/data/phonicsAssets.ts');
const ANIMAL_ASSET_FILE  = path.join(__dirname, '../letterapp/src/data/animalAssets.ts');

fs.mkdirSync(PHONICS_DIR, { recursive: true });
fs.mkdirSync(ANIMALS_DIR, { recursive: true });

function ttsRequest(text, voice, model, instructions) {
  return new Promise((resolve, reject) => {
    const payload = { model, input: text, voice, response_format: 'mp3' };
    if (instructions) payload.instructions = instructions;
    const body = JSON.stringify(payload);
    const req = https.request({
      hostname: 'api.openai.com',
      path: '/v1/audio/speech',
      method: 'POST',
      timeout: 15000,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, res => {
      if (res.statusCode !== 200) {
        let err = '';
        res.on('data', d => err += d);
        res.on('end', () => reject(new Error(`HTTP ${res.statusCode}: ${err}`)));
        return;
      }
      const chunks = [];
      res.on('data', d => chunks.push(d));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('request timed out')); });
    req.write(body);
    req.end();
  });
}

async function generateFile(outPath, text, voice, label, model, instructions) {
  if (fs.existsSync(outPath)) {
    process.stdout.write(`  skip  ${label}\n`);
    return true;
  }
  process.stdout.write(`  gen   ${label} ("${text}") … `);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const audio = await ttsRequest(text, voice, model, instructions);
      fs.writeFileSync(outPath, audio);
      console.log(attempt > 1 ? `ok (attempt ${attempt})` : 'ok');
      return true;
    } catch (e) {
      if (attempt < 3) {
        process.stdout.write(`retry… `);
        await new Promise(r => setTimeout(r, 800 * attempt));
      } else {
        console.log(`FAILED: ${e.message}`);
        return false;
      }
    }
  }
  return false;
}

const LANG_CONFIG = {
  en: { voice: 'nova',  model: 'tts-1-hd',        instructions: null },
  es: { voice: 'nova',  model: 'gpt-4o-mini-tts',  instructions: 'You are a native Latin American Spanish speaker. Pronounce every word with a clear, natural Spanish accent — never English. Speak warmly and clearly, as if teaching a young child.' },
  fr: { voice: 'alloy', model: 'gpt-4o-mini-tts',  instructions: 'You are a native French speaker from France. Pronounce every word with a clear, natural French accent — never English. Speak warmly and clearly, as if teaching a young child.' },
};

async function main() {
  let phonicsLines = [];
  let animalLines  = [];
  let generated = 0;
  let skipped   = 0;
  let failed    = 0;

  // ── 1. Letter names ──────────────────────────────────────────────────────
  console.log('\n── Letter names ─────────────────────────────────────────────');
  for (const [lang, entries] of Object.entries(LETTER_NAMES)) {
    const { voice, model, instructions } = LANG_CONFIG[lang] ?? LANG_CONFIG.en;
    for (const [letter, text] of Object.entries(entries)) {
      const safeLetter = letter === 'Ñ' ? 'N_tilde' : letter;
      const filename   = `${lang}_${safeLetter}.mp3`;
      const outPath    = path.join(PHONICS_DIR, filename);
      const existed    = fs.existsSync(outPath);
      const ok         = await generateFile(outPath, text, voice, filename, model, instructions);
      if (ok) {
        phonicsLines.push(`  '${lang}_${letter}': require('../../assets/sounds/phonics/${filename}'),`);
        existed ? skipped++ : generated++;
      } else {
        failed++;
      }
      if (!existed) await new Promise(r => setTimeout(r, 150));
    }
  }

  // ── 2. Animal names (all 3 languages) ────────────────────────────────────
  console.log('\n── Animal names ─────────────────────────────────────────────');
  for (const [lang, entries] of Object.entries(ANIMAL_NAMES)) {
    const { voice, model, instructions } = LANG_CONFIG[lang] ?? LANG_CONFIG.en;
    for (const [letter, name] of Object.entries(entries)) {
      const safeLetter = letter === 'Ñ' ? 'N_tilde' : letter;
      const filename   = `${lang}_animal_${safeLetter}.mp3`;
      const outPath    = path.join(ANIMALS_DIR, filename);
      const existed    = fs.existsSync(outPath);
      const ok         = await generateFile(outPath, name, voice, filename, model, instructions);
      if (ok) {
        animalLines.push(`  '${lang}_${letter}': require('../../assets/sounds/animals/${filename}'),`);
        existed ? skipped++ : generated++;
      } else {
        failed++;
      }
      if (!existed) await new Promise(r => setTimeout(r, 150));
    }
  }

  // ── Write asset lookups ───────────────────────────────────────────────────
  const header = '// AUTO-GENERATED by scripts/generate-phonics.js — do not edit by hand.';

  fs.writeFileSync(PHONICS_ASSET_FILE, [
    header,
    "export const PHONICS_ASSETS: Record<string, any> = {",
    ...phonicsLines,
    '};',
    '',
  ].join('\n'));

  fs.writeFileSync(ANIMAL_ASSET_FILE, [
    header,
    "export const ANIMAL_ASSETS: Record<string, any> = {",
    ...animalLines,
    '};',
    '',
  ].join('\n'));

  console.log(`\nDone. Generated ${generated}, skipped ${skipped}, failed ${failed}.`);
  console.log('Restart the Expo bundler to pick up new assets.');
}

main().catch(e => { console.error(e); process.exit(1); });
