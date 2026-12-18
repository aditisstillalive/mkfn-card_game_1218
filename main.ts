// TURNCOAT: hand-in program for make.fun's "Make the best card game" bounty (Node 22, standard library only).
//
// The entry: an original two-player lane duel for the desktop browser. Its one rule: every card that wins
// a lane defects to the loser's deck. 40 cards in 4 suits (Ember ▲, Tide ●, Thorn ◆, Crown ★), 3 lanes
// a round under 6 terrains, Triad and Run combos, and a ladder of 12 rivals, each a readable play style.
// The game is game/: plain static files (index.html, ES modules under src/, CSS under styles/), no
// library, no build step and no network request.
//
// This program copies game/ and screenshots/ to the output folder and writes dossier.json, what the judge
// reads, with the kit's vendored buildDossier. Before it builds, it checks the gate's caps itself and
// names every file that breaks one, so a local run shows a refusal before the scorer would.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps (RULES, "The gate"). Only text_max_bytes shapes the dossier's bytes.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

interface TreeCount { entries: number; bytes: number; problems: string[] }

// Walk game/ the way the gate counts it: every file and directory one entry, symlinks refused.
function countTree(dir: string, rel = ''): TreeCount {
  const tally: TreeCount = { entries: 0, bytes: 0, problems: [] };
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = rel ? `${rel}/${entry.name}` : entry.name;
    const full = join(dir, entry.name);
    const stat = lstatSync(full);
    tally.entries += 1;
    if (Buffer.byteLength(path, 'utf8') > CAPS.game_path_max_bytes!) tally.problems.push(`game/${path}: path over ${CAPS.game_path_max_bytes} bytes`);
    if (stat.isSymbolicLink()) tally.problems.push(`game/${path}: symlinks are refused`);
    else if (stat.isDirectory()) {
      const inner = countTree(full, path);
      tally.entries += inner.entries;
      tally.bytes += inner.bytes;
      tally.problems.push(...inner.problems);
    } else tally.bytes += stat.size;
  }
  return tally;
}

// An image's pixel size from its header: PNG's IHDR, or the first JPEG start-of-frame marker.
function imageSize(bytes: Buffer): { w: number; h: number } | null {
  if (bytes.subarray(1, 4).toString('latin1') === 'PNG') return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20) };
  let at = 2;
  while (at + 9 < bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    const length = bytes.readUInt16BE(at + 2);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) return { w: bytes.readUInt16BE(at + 7), h: bytes.readUInt16BE(at + 5) };
    at += 2 + length;
  }
  return null;
}

// The screenshots the gate will accept: 3 or 4 whole PNG or JPEG files, each named plainly, small enough,
// with a long side of at most 1280 and a short side of at least 480 pixels.
function checkScreenshots(dir: string): string[] {
  const problems: string[] = [];
  const shots = existsSync(dir) ? readdirSync(dir).filter((n) => !n.startsWith('.')).sort() : [];
  if (shots.length < 3 || shots.length > CAPS.screenshots!.max) problems.push(`screenshots/: ${shots.length} images, the gate takes 3 to 4`);
  for (const name of shots) {
    const bytes = readFileSync(join(dir, name));
    const png = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
    if (!SHOT_NAME.test(name)) problems.push(`screenshots/${name}: name not allowed`);
    if (!png && !jpeg) problems.push(`screenshots/${name}: not a PNG or JPEG`);
    if (bytes.length > CAPS.screenshots!.max_bytes) problems.push(`screenshots/${name}: ${bytes.length} bytes, over ${CAPS.screenshots!.max_bytes}`);
    const size = (png || jpeg) ? imageSize(bytes) : null;
    if ((png || jpeg) && !size) problems.push(`screenshots/${name}: no image size in its header`);
    if (size && (Math.max(size.w, size.h) > 1280 || Math.min(size.w, size.h) < 480)) {
      problems.push(`screenshots/${name}: ${size.w}x${size.h}, needs long side ≤ 1280 and short side ≥ 480`);
    }
  }
  return problems;
}

// How much of the judge's source text the dossier carries: the gate caps it at text_max_bytes, and a
// source that does not fit is cut, so this line says whether every file still goes in whole.
function textBudget(dossier: Uint8Array): string {
  const parsed = JSON.parse(Buffer.from(dossier).toString('utf8')) as { text?: string };
  const used = Buffer.byteLength(parsed.text ?? '', 'utf8');
  const cut = /left out/.test((parsed.text ?? '').slice(-400));
  return `source text ${(used / 1024).toFixed(1)} of ${(CAPS.text_max_bytes / 1024).toFixed(0)} KiB${cut ? ' (some files cut)' : ', every file whole'}`;
}

function handIn(): number {
  const game = join(repo, 'game');
  const shots = join(repo, 'screenshots');
  const tree = countTree(game);
  const problems = [...tree.problems, ...checkScreenshots(shots)];
  if (tree.entries > CAPS.game_max_files!) problems.push(`game/: ${tree.entries} entries, over ${CAPS.game_max_files}`);
  if (tree.bytes > CAPS.game_max_bytes!) problems.push(`game/: ${tree.bytes} bytes, over ${CAPS.game_max_bytes}`);
  if (problems.length) {
    console.error(`turncoat: ${problems.length} problem(s) the gate would refuse:\n  ${problems.join('\n  ')}`);
    return 1;
  }

  mkdirSync(out, { recursive: true });
  for (const sub of ['game', 'screenshots']) rmSync(join(out, sub), { recursive: true, force: true });
  cpSync(game, join(out, 'game'), { recursive: true });
  cpSync(shots, join(out, 'screenshots'), { recursive: true });

  try {
    const dossier = buildDossier(out, CAPS);
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log(`turncoat: game/ ${tree.entries} entries, ${(tree.bytes / 1024).toFixed(1)} KiB · dossier ${(dossier.length / 1024).toFixed(1)} KiB · ${textBudget(dossier)} → ${out}`);
    return 0;
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`turncoat: buildDossier refused the entry${err.limit ? ` (cap ${err.limit})` : ''}: ${err.message}`);
    return 1;
  }
}

process.exitCode = handIn();
