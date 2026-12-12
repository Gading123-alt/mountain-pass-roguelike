// main.ts — hand the mountain pass in: copy game/ and screenshots/
// to the output directory and write the dossier the judge reads.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(out, { recursive: true });
cpSync('game', join(out, 'game'), { recursive: true });
cpSync('screenshots', join(out, 'screenshots'), { recursive: true });
const dossier = buildDossier('.', {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log('mountain pass handed in: dossier ' + dossier.length + ' bytes');
