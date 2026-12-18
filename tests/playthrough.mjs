// Real-browser playthrough: serves game/, starts a match from the title with Enter, then plays
// every placement by clicking a hand card and a lane slot until a result screen appears.
// Fails on any console error or page error. Saves a few mid-animation frames.
// usage: node tests/playthrough.mjs <shots-dir> [rivalIndexKeyPresses]

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const globalRoot = process.env.PW_ROOT ?? join(process.env.HOME, '.makefun/tools/node_modules');
const { chromium } = require(join(globalRoot, 'playwright'));

const root = resolve('game');
const outDir = process.argv[2] ?? 'out/shots';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    const body = await readFile(join(root, path === '/' ? 'index.html' : path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/html' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => server.listen(0, ok));
const port = server.address().port;

const exe = process.env.MKFN_CHROME ?? join(process.env.HOME, '.cache/ms-playwright/chromium-1223/chrome-linux64/chrome');
const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${port}/`);
await page.waitForTimeout(400);
await page.keyboard.press('Enter');
// The ledger drawer opens and closes on L.
await page.waitForTimeout(1500);
await page.keyboard.press('l');
await page.waitForTimeout(500);
if (!(await page.locator('.ledger.open').count())) errors.push('ledger drawer did not open on L');
await page.screenshot({ path: join(outDir, 'ledger.png') });
await page.keyboard.press('l');
await page.waitForTimeout(400);
if (await page.locator('.ledger.open').count()) errors.push('ledger drawer did not close on L');
let frames = 0;
let resolveShots = 0;
const t0 = Date.now();
while (Date.now() - t0 < 180000) {
  if (await page.locator('.result-screen').count()) break;
  const playable = page.locator('.card.playable');
  if (await playable.count()) {
    // Ask the in-game hint (H) for a card and lane; fall back to the first card and first open lane.
    await page.keyboard.press('h');
    if (!(await page.locator('.card.selected').count())) await playable.first().click();
    const hinted = page.locator('.lane.hover .slot-you');
    const open = (await hinted.count()) ? hinted : page.locator('.lane.open .slot-you');
    if (await open.count()) {
      if (frames < 3) { await page.screenshot({ path: join(outDir, `play-${frames++}.png`) }); }
      await open.first().click();
      await page.waitForTimeout(120);
      if (frames === 3) { await page.screenshot({ path: join(outDir, 'play-anim.png') }); frames++; }
    }
  }
  // Catch two frames of a lane resolving: the verdict, then the defector in flight.
  if (resolveShots < 2 && (await page.locator('.round-box em').textContent().catch(() => '')) === 'RESOLVING') {
    await page.waitForTimeout(resolveShots ? 1150 : 600);
    await page.screenshot({ path: join(outDir, `resolve-${resolveShots++}.png`) });
  }
  await page.waitForTimeout(150);
}
const result = await page.locator('.r-head').textContent().catch(() => null);
// On a first win, claim the second boon with its number key and check it took.
if (await page.locator('.boon').count()) {
  await page.keyboard.press('2');
  const chosen = await page.locator('.boon.chosen b').textContent();
  console.log(`boon claimed: ${chosen}`);
  const saved = await page.evaluate(() => localStorage.getItem('turncoat.progress.v1'));
  console.log(`progress: ${saved}`);
}
await page.waitForTimeout(300);
await page.screenshot({ path: join(outDir, 'play-end.png') });
const rounds = await page.locator('.r-sub').textContent().catch(() => '');
console.log(`result: ${result} · ${rounds} · ${(Date.now() - t0) / 1000}s`);
await browser.close();
server.close();
if (errors.length || !result) { console.error('FAIL', errors.slice(0, 5)); process.exit(1); }
console.log('OK: played a full match with no errors');
