#!/usr/bin/env node
// Generates cartoon animal illustrations for each letter using DALL-E 3.
// Usage: OPENAI_API_KEY=sk-... node scripts/generate-letter-art.js
//
// Outputs:
//   letterapp/assets/letter-art/{letter}.png   (A.png … Z.png, N_tilde.png)
//   letterapp/src/data/letterArtAssets.ts

const https = require('https');
const fs    = require('fs');
const path  = require('path');

const API_KEY = process.env.OPENAI_API_KEY;
if (!API_KEY) { console.error('Set OPENAI_API_KEY env var'); process.exit(1); }

// Same style as backgrounds — enforces visual consistency across the whole app
const STYLE = [
  'Flat 2D cartoon illustration.',
  'Bold clean black outlines, uniform line weight.',
  'Bright vivid saturated colors.',
  'Cel-shaded — no gradients, no textures, no photorealism.',
  'Simple rounded shapes.',
  'Children\'s educational picture book art style, similar to Bluey or Hey Duggee.',
  'Consistent visual style — this image is part of a matching set of animal illustrations.',
].join(' ');

const ANIMALS = {
  A: { name: 'Alligator',    desc: 'friendly cartoon alligator with a big smile, green scaly skin, standing upright' },
  B: { name: 'Bear',         desc: 'cute cartoon bear with round ears and a friendly face, brown fur, sitting pose' },
  C: { name: 'Cat',          desc: 'cute cartoon cat with whiskers, pointy ears, and a fluffy tail, sitting upright' },
  D: { name: 'Dog',          desc: 'happy cartoon dog with floppy ears and a wagging tail, sitting, tongue out' },
  E: { name: 'Elephant',     desc: 'cute cartoon elephant with big ears and a curled trunk, grey skin, friendly smile' },
  F: { name: 'Fox',          desc: 'cute cartoon fox with a bushy orange tail and white chest, alert ears, sitting' },
  G: { name: 'Giraffe',      desc: 'cute cartoon giraffe with long neck, orange spots, and big eyelashes, friendly smile' },
  H: { name: 'Hippo',        desc: 'round cute cartoon hippo with a wide mouth and tiny ears, pink-grey skin' },
  I: { name: 'Iguana',       desc: 'friendly cartoon iguana with a spiky ridge on its back, bright green, sitting on a branch' },
  J: { name: 'Jellyfish',    desc: 'cute cartoon jellyfish with a round translucent dome, pink or purple, with wavy tentacles and a cute face' },
  K: { name: 'Kangaroo',     desc: 'cute cartoon kangaroo with big back legs and a small joey peeking from its pouch, tan color' },
  L: { name: 'Lion',         desc: 'cute cartoon lion with a big fluffy orange mane and a friendly roaring face, standing proud' },
  M: { name: 'Monkey',       desc: 'playful cartoon monkey with a long curling tail, brown fur, big eyes, hanging from a branch' },
  N: { name: 'Nightingale',  desc: 'cute cartoon nightingale bird perched on a branch, brown and cream feathers, beak open singing' },
  'Ñ': { name: 'Ñandú',     desc: 'cute cartoon Ñandú (South American rhea), a large fluffy grey flightless bird with long neck and legs, friendly expression' },
  O: { name: 'Octopus',      desc: 'cute cartoon octopus with eight chubby tentacles, bright purple or orange, big friendly eyes' },
  P: { name: 'Penguin',      desc: 'cute cartoon penguin with a white belly, black back, orange beak and feet, waddling pose' },
  Q: { name: 'Quetzal',      desc: 'beautiful cartoon quetzal bird with brilliant green and red plumage and an extra-long tail, perched on a branch' },
  R: { name: 'Rabbit',       desc: 'fluffy cute cartoon rabbit with big ears and a cotton tail, white or brown fur, sitting' },
  S: { name: 'Snake',        desc: 'friendly cartoon snake coiled in a gentle spiral, bright green with colorful pattern, cute smiling face' },
  T: { name: 'Tiger',        desc: 'cute cartoon tiger with orange fur and black stripes, friendly face, sitting pose' },
  U: { name: 'Unicorn',      desc: 'magical cute cartoon unicorn with a sparkly rainbow mane, a golden horn, and pink hooves, prancing' },
  V: { name: 'Vulture',      desc: 'friendly cartoon vulture with feathered wings spread open, bald pink head, dark brown body, perched' },
  W: { name: 'Whale',        desc: 'cute cartoon blue whale jumping out of the water, with a big smile and water splashing' },
  X: { name: 'X-ray Fish',   desc: 'cute cartoon x-ray fish (glass fish) with a transparent body, visible skeleton inside, big eyes, colorful fins' },
  Y: { name: 'Yak',          desc: 'fluffy cute cartoon yak with long shaggy brown fur, curved horns, friendly face, standing in snow' },
  Z: { name: 'Zebra',        desc: 'cute cartoon zebra with bold black and white stripes, friendly smile, standing upright' },
};

const OUT_DIR    = path.join(__dirname, '../letterapp/assets/letter-art');
const ASSET_FILE = path.join(__dirname, '../letterapp/src/data/letterArtAssets.ts');

fs.mkdirSync(OUT_DIR, { recursive: true });

function imageRequest(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: 'gpt-image-1',
      prompt,
      n: 1,
      size: '1024x1024',
      quality: 'medium',
    });
    const req = https.request({
      hostname: 'api.openai.com',
      path: '/v1/images/generations',
      method: 'POST',
      timeout: 90000,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          return;
        }
        try {
          const item = JSON.parse(data).data[0];
          if (item.url)           resolve({ type: 'url', value: item.url });
          else if (item.b64_json) resolve({ type: 'b64', value: item.b64_json });
          else reject(new Error('No url or b64_json in response'));
        } catch (e) { reject(new Error(`Bad JSON: ${data.slice(0, 200)}`)); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('request timed out')); });
    req.write(body);
    req.end();
  });
}

function saveImage(result, outPath) {
  if (result.type === 'b64') {
    fs.writeFileSync(outPath, Buffer.from(result.value, 'base64'));
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(outPath);
    https.get(result.value, res => {
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
      file.on('error', reject);
    }).on('error', err => { fs.unlink(outPath, () => {}); reject(err); });
  });
}

async function main() {
  const assetLines = [];
  let generated = 0, skipped = 0, failed = 0;
  const entries = Object.entries(ANIMALS);

  console.log(`Generating ${entries.length} animal illustrations with DALL-E 3...\n`);

  for (const [letter, { name, desc }] of entries) {
    const safeLetter = letter === 'Ñ' ? 'N_tilde' : letter;
    const filename   = `${safeLetter}.png`;
    const outPath    = path.join(OUT_DIR, filename);

    if (fs.existsSync(outPath)) {
      console.log(`  skip  ${filename} (${name})`);
      assetLines.push(`  '${letter}': require('../../assets/letter-art/${filename}'),`);
      skipped++;
      continue;
    }

    const prompt = `A ${desc}. Single character centered on a plain white background, full body visible, no props, no scenery. ${STYLE}`;

    process.stdout.write(`  gen   ${filename} (${name}) … `);
    let ok = false;
    for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
      try {
        const result = await imageRequest(prompt);
        await saveImage(result, outPath);
        assetLines.push(`  '${letter}': require('../../assets/letter-art/${filename}'),`);
        generated++;
        ok = true;
        console.log(attempt > 1 ? `ok (attempt ${attempt})` : 'ok');
      } catch (e) {
        if (attempt < 2) { process.stdout.write('retry… '); await new Promise(r => setTimeout(r, 3000)); }
        else { console.log(`FAILED: ${e.message}`); failed++; }
      }
    }

    await new Promise(r => setTimeout(r, 3000));
  }

  fs.writeFileSync(ASSET_FILE, [
    '// AUTO-GENERATED by scripts/generate-letter-art.js — do not edit by hand.',
    "export const LETTER_ART_ASSETS: Record<string, any> = {",
    ...assetLines,
    '};', '',
  ].join('\n'));

  console.log(`\nDone. Generated ${generated}, skipped ${skipped}, failed ${failed}.`);
  console.log('Restart the Expo bundler to pick up new assets.');
}

main().catch(e => { console.error(e); process.exit(1); });
