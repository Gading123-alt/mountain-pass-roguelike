// main.ts — hand the mountain pass in: copy game/ and screenshots/
// to the output directory and write the dossier the judge reads.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Grader runs from cwd / with the repo elsewhere: resolve every source
// path from this file's own directory, never from the working directory.
const root = process.env.MAKEFUN_BOT_DIR || dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
const dossier = buildDossier(root, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log('mountain pass handed in: dossier ' + dossier.length + ' bytes');
