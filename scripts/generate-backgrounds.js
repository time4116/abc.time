#!/usr/bin/env node
// Generates cartoon background scene images using DALL-E 3.
// Usage: OPENAI_API_KEY=sk-... node scripts/generate-backgrounds.js
//
// Outputs:
//   letterapp/assets/backgrounds/{scene}.png
//   letterapp/src/data/backgroundAssets.ts

const https = require('https');
const fs    = require('fs');
const path  = require('path');

const API_KEY = process.env.OPENAI_API_KEY;
if (!API_KEY) { console.error('Set OPENAI_API_KEY env var'); process.exit(1); }

// Shared style enforced on every image for visual consistency
const STYLE = [
  'Flat 2D cartoon illustration.',
  'Bold clean black outlines, uniform line weight.',
  'Bright vivid saturated colors.',
  'Cel-shaded — no gradients, no textures, no photorealism.',
  'Simple rounded shapes.',
  'Children\'s educational picture book art style, similar to Bluey or Hey Duggee.',
  'Consistent visual style — this image is part of a set of 5 matching backgrounds.',
].join(' ');

const SCENES = {
  ocean: {
    prompt: `Underwater ocean background scene. Crystal-clear turquoise water, colorful coral reef in reds and oranges, sea anemones, tropical fish silhouettes, sunbeams filtering down, bubbles rising, white sandy ocean floor. ${STYLE} No animals, no characters, no text, no letters. Portrait orientation.`,
  },
  jungle: {
    prompt: `Tropical rainforest background scene. Towering trees with lush green canopy, large tropical leaves in many shades of green, exotic flowers in red orange and pink, hanging vines, golden dappled sunlight breaking through the canopy, misty atmosphere. ${STYLE} No animals, no characters, no text, no letters. Portrait orientation.`,
  },
  savanna: {
    prompt: `African savanna background scene. Wide open golden grassland, iconic flat-topped acacia trees on the horizon, bright blue sky, large fluffy white clouds, warm golden light, rolling hills, tall savanna grass swaying. ${STYLE} No animals, no characters, no text, no letters. Portrait orientation.`,
  },
  forest: {
    prompt: `Cozy woodland forest background scene. Tall oak and pine trees, soft green moss on the ground, colorful wildflowers in purples and yellows, friendly red mushrooms, a gentle stream with smooth round pebbles, warm dappled sunlight through autumn leaves. ${STYLE} No animals, no characters, no text, no letters. Portrait orientation.`,
  },
  fantasy: {
    prompt: `Magical fantasy landscape background scene. Rolling hills covered in glowing flowers, a rainbow arching across a pastel sky, sparkling stars and magical orbs of light floating in the air, dreamy pink and purple clouds, enchanted meadow with iridescent grass, sparkles and stardust everywhere. ${STYLE} No animals, no characters, no text, no letters. Portrait orientation.`,
  },
};

const OUT_DIR    = path.join(__dirname, '../letterapp/assets/backgrounds');
const ASSET_FILE = path.join(__dirname, '../letterapp/src/data/backgroundAssets.ts');

fs.mkdirSync(OUT_DIR, { recursive: true });

function imageRequest(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: 'gpt-image-1',
      prompt,
      n: 1,
      size: '1024x1536',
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
          if (item.url)      resolve({ type: 'url', value: item.url });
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

  console.log(`Generating ${Object.keys(SCENES).length} background scenes with DALL-E 3...\n`);

  for (const [scene, { prompt }] of Object.entries(SCENES)) {
    const filename = `${scene}.png`;
    const outPath  = path.join(OUT_DIR, filename);

    if (fs.existsSync(outPath)) {
      console.log(`  skip  ${filename}`);
      assetLines.push(`  ${scene}: require('../../assets/backgrounds/${filename}'),`);
      skipped++;
      continue;
    }

    process.stdout.write(`  gen   ${filename} … `);
    let ok = false;
    for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
      try {
        const result = await imageRequest(prompt);
        await saveImage(result, outPath);
        assetLines.push(`  ${scene}: require('../../assets/backgrounds/${filename}'),`);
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
    '// AUTO-GENERATED by scripts/generate-backgrounds.js — do not edit by hand.',
    "export const BACKGROUND_ASSETS: Record<string, any> = {",
    ...assetLines,
    '};', '',
  ].join('\n'));

  console.log(`\nDone. Generated ${generated}, skipped ${skipped}, failed ${failed}.`);
  console.log('Restart the Expo bundler to pick up new assets.');
}

main().catch(e => { console.error(e); process.exit(1); });
