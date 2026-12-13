// Emberdeep — make.fun entry program for best-roguelike-deckbuilder-game-20261212-1600.
// Copies game/ and screenshots/ from this repository to the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Node 22, standard library only. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output. Run twice: both runs must write the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Clear the output directory's contents, never the directory itself:
// the grader mounts it, so deleting it would break the run.
mkdirSync(outDir, { recursive: true });
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('wrote ' + join(outDir, 'dossier.json') + ' (' + dossier.length + ' bytes)');

// --verify: smoke-test the hand-in without submitting anything. Re-checks
// that the output holds a playable game, the screenshots and a dossier.
if (process.argv.includes('--verify')) {
  const gameIndex = join(outDir, 'game', 'index.html');
  if (!existsSync(gameIndex)) throw new Error('missing game/index.html in ' + outDir);
  const shots = existsSync(join(outDir, 'screenshots'))
    ? readdirSync(join(outDir, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f))
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error('expected 3-4 screenshots, found ' + shots.length);
  }
  const parsed = JSON.parse(new TextDecoder().decode(dossier));
  if (parsed.schema !== 'makefun/dossier/v1') throw new Error('dossier has the wrong schema');
  if (!Array.isArray(parsed.images) || parsed.images.length !== shots.length) {
    throw new Error('dossier images do not match screenshots/');
  }
  console.log('verify ok: game/index.html present, ' + shots.length + ' screenshots, dossier schema makefun/dossier/v1');
}
