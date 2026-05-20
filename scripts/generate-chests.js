#!/usr/bin/env node
// Generates closed + open cartoon chest images for each rarity.
// Closed chests are skipped if they already exist.
// Open chests use the /v1/images/edits endpoint with the closed chest as reference.
//
// Usage: OPENAI_API_KEY=sk-... node scripts/generate-chests.js
//
// Outputs:
//   letterapp/assets/chests/{rarity}.png        (closed — skipped if exists)
//   letterapp/assets/chests/{rarity}_open.png   (open — generated from closed reference)
//   letterapp/src/data/chestAssets.ts

const https  = require('https');
const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');

const API_KEY = process.env.OPENAI_API_KEY;
if (!API_KEY) { console.error('Set OPENAI_API_KEY env var'); process.exit(1); }

const STYLE = [
  'Flat 2D cartoon illustration.',
  'Bold clean black outlines, uniform line weight.',
  'Bright vivid saturated colors.',
  'Cel-shaded — no gradients, no textures, no photorealism.',
  'Simple rounded shapes.',
  "Children's educational picture book art style, similar to Bluey or Hey Duggee.",
  'Transparent background — no floor, no shadow, no scenery.',
].join(' ');

// Closed chest generation prompts (only used if closed PNG is missing)
const CLOSED_PROMPTS = {
  common:    'A simple cartoon treasure chest made of plain brown wood. Worn wooden planks with basic iron hinges and a small brass lock. Modest and ordinary.',
  rare:      'A glowing blue cartoon treasure chest with polished sapphire-blue wood. Ornate silver metalwork, two bright blue gem stones on the front. Soft blue glow.',
  epic:      'A dramatic dark purple cartoon treasure chest. Purple amethyst crystals embedded in the lid and corners, glowing with magical energy. Dark silver metalwork.',
  legendary: 'A dazzling golden cartoon treasure chest. Pure gold construction covered in sparkling rubies, emeralds, and sapphires. Bright golden rays and sparkles radiate outward.',
};

// Open chest prompts fed to the edits endpoint alongside the closed image
const OPEN_PROMPTS = {
  common:    'The same treasure chest but now wide open — the lid is flung back at the top of the image. Warm golden light spills out from inside the open chest. A few gold coins and sparkles float up out of it. Same simple brown wooden style.',
  rare:      'The same blue treasure chest but now wide open — the lid is flung back at the top of the image. Bright blue magical light and sparkling mist pour out from inside. Same blue gem and silver metalwork style.',
  epic:      'The same purple treasure chest but now wide open — the lid is flung back at the top of the image. Brilliant purple and violet magical energy erupts from inside, with glowing crystal shards floating upward. Same amethyst and dark wood style.',
  legendary: 'The same golden legendary treasure chest but now wide open — the lid is flung back at the top of the image. Blinding golden light, rainbow sparkles, and jewels erupt from inside. Same ornate gold style with rubies and emeralds.',
};

const RARITIES = ['common', 'rare', 'epic', 'legendary'];
const OUT_DIR    = path.join(__dirname, '../letterapp/assets/chests');
const ASSET_FILE = path.join(__dirname, '../letterapp/src/data/chestAssets.ts');

fs.mkdirSync(OUT_DIR, { recursive: true });

// ── JSON generation (for closed chests if missing) ────────────────────────────
function generateRequest(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model: 'gpt-image-1', prompt, n: 1, size: '1024x1024', quality: 'high' });
    const req = https.request({
      hostname: 'api.openai.com', path: '/v1/images/generations', method: 'POST', timeout: 120000,
      headers: { 'Authorization': `Bearer ${API_KEY}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        if (res.statusCode !== 200) { reject(new Error(`HTTP ${res.statusCode}: ${data}`)); return; }
        try {
          const item = JSON.parse(data).data[0];
          resolve(item.b64_json ? Buffer.from(item.b64_json, 'base64') : null);
        } catch (e) { reject(new Error(`Bad JSON: ${data.slice(0, 200)}`)); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timed out')); });
    req.write(body);
    req.end();
  });
}

// ── Multipart edit request (open chests using closed chest as reference) ──────
function editRequest(imageBuffer, prompt) {
  return new Promise((resolve, reject) => {
    const boundary = `----FormBoundary${crypto.randomBytes(12).toString('hex')}`;

    const textPart = (name, value) =>
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`, 'utf8');

    const filePart = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image[]"; filename="chest.png"\r\nContent-Type: image/png\r\n\r\n`, 'utf8'),
      imageBuffer,
      Buffer.from('\r\n', 'utf8'),
    ]);

    const body = Buffer.concat([
      textPart('model', 'gpt-image-1'),
      textPart('prompt', prompt),
      textPart('n', '1'),
      textPart('size', '1024x1024'),
      textPart('quality', 'high'),
      filePart,
      Buffer.from(`--${boundary}--\r\n`, 'utf8'),
    ]);

    const req = https.request({
      hostname: 'api.openai.com', path: '/v1/images/edits', method: 'POST', timeout: 120000,
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': body.length,
      },
    }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        if (res.statusCode !== 200) { reject(new Error(`HTTP ${res.statusCode}: ${data}`)); return; }
        try {
          const item = JSON.parse(data).data[0];
          resolve(item.b64_json ? Buffer.from(item.b64_json, 'base64') : null);
        } catch (e) { reject(new Error(`Bad JSON: ${data.slice(0, 200)}`)); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timed out')); });
    req.write(body);
    req.end();
  });
}

async function tryGenerate(label, fn, outPath, attempts = 2) {
  process.stdout.write(`  gen   ${label} … `);
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const buf = await fn();
      if (!buf) throw new Error('No image data returned');
      fs.writeFileSync(outPath, buf);
      console.log(attempt > 1 ? `ok (attempt ${attempt})` : 'ok');
      return true;
    } catch (e) {
      if (attempt < attempts) { process.stdout.write('retry… '); await new Promise(r => setTimeout(r, 4000)); }
      else { console.log(`FAILED: ${e.message}`); return false; }
    }
  }
  return false;
}

async function main() {
  const closedLines = [];
  const openLines   = [];
  let generated = 0, skipped = 0, failed = 0;

  // ── Pass 1: closed chests (skip if already generated) ────────────────────
  console.log('\n── Closed chests ────────────────────────────────────────────');
  for (const rarity of RARITIES) {
    const outPath = path.join(OUT_DIR, `${rarity}.png`);
    if (fs.existsSync(outPath)) {
      console.log(`  skip  ${rarity}.png`);
      closedLines.push(`    closed: require('../../assets/chests/${rarity}.png'),`);
      skipped++;
      continue;
    }
    const prompt = `${CLOSED_PROMPTS[rarity]} ${STYLE} Single chest centered, full chest visible, no other objects.`;
    const ok = await tryGenerate(`${rarity}.png`, () => generateRequest(prompt), outPath);
    if (ok) { closedLines.push(`    closed: require('../../assets/chests/${rarity}.png'),`); generated++; }
    else failed++;
    await new Promise(r => setTimeout(r, 4000));
  }

  // ── Pass 2: open chests (edit from closed reference) ─────────────────────
  console.log('\n── Open chests (edit from closed reference) ─────────────────');
  for (const rarity of RARITIES) {
    const closedPath = path.join(OUT_DIR, `${rarity}.png`);
    const openPath   = path.join(OUT_DIR, `${rarity}_open.png`);

    if (fs.existsSync(openPath)) {
      console.log(`  skip  ${rarity}_open.png`);
      openLines.push(`    open:   require('../../assets/chests/${rarity}_open.png'),`);
      skipped++;
      continue;
    }
    if (!fs.existsSync(closedPath)) {
      console.log(`  SKIP  ${rarity}_open.png — closed chest missing, cannot edit`);
      failed++;
      continue;
    }

    const closedBuf = fs.readFileSync(closedPath);
    const prompt = `${OPEN_PROMPTS[rarity]} ${STYLE}`;
    const ok = await tryGenerate(`${rarity}_open.png`, () => editRequest(closedBuf, prompt), openPath);
    if (ok) { openLines.push(`    open:   require('../../assets/chests/${rarity}_open.png'),`); generated++; }
    else failed++;
    await new Promise(r => setTimeout(r, 4000));
  }

  // ── Write asset file ──────────────────────────────────────────────────────
  const rarityBlocks = RARITIES.map((rarity, i) => {
    const closed = closedLines[i] ?? `    closed: null,`;
    const open   = openLines[i]   ?? `    open:   null,`;
    return `  ${rarity}: {\n${closed}\n${open}\n  },`;
  });

  fs.writeFileSync(ASSET_FILE, [
    "// AUTO-GENERATED by scripts/generate-chests.js — do not edit by hand.",
    "import { ChestRarity } from './chests';",
    "export const CHEST_ASSETS: Record<ChestRarity, { closed: any; open: any }> = {",
    ...rarityBlocks,
    '};',
    '',
  ].join('\n'));

  console.log(`\nDone. Generated ${generated}, skipped ${skipped}, failed ${failed}.`);
  console.log('Restart the Expo bundler to pick up new assets.');
}

main().catch(e => { console.error(e); process.exit(1); });
