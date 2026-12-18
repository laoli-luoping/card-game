// Nine Lanterns — hand-in program (Node 22, standard library only).
// The playable card game lives in game/ as static files: index.html plus
// small modules under game/src/, all drawn with inline SVG and WebAudio.
// This program copies game/ and screenshots/ into the output directory and
// writes dossier.json with the vendored make.fun library, so the judge sees
// exactly the table the screenshots show.
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });

const gameIndex = join(here, 'game', 'index.html');
if (!existsSync(gameIndex)) {
  console.error('game/index.html is missing: the hand-in would ship an empty table');
  process.exitCode = 1;
} else {
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
}

if (existsSync(join(here, 'screenshots'))) {
  const shots = readdirSync(join(here, 'screenshots')).filter((name) => /\.(png|jpe?g)$/i.test(name));
  if (shots.length < 3 || shots.length > 4) {
    console.error(`screenshots/ holds ${shots.length} images: the judge needs 3 or 4 renders of the game`);
    process.exitCode = 1;
  }
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
} else {
  console.error('screenshots/ is missing: the judge needs 3 or 4 renders of the game');
  process.exitCode = 1;
}

// Caps the scorer applies: at most 4 screenshots of 256 KiB each, bounded payload.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
