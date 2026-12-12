// Hand-in program (Node 22, standard library only): copies the static
// game and its screenshots to /output and writes dossier.json with the
// kit's own buildDossier, unchanged, at this bounty's caps. Runs twice
// in the grader; both runs must write identical bytes, so nothing here
// reads a clock, a random source or the network.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
});
writeFileSync(join(out, 'dossier.json'), dossier, { mode: 0o644 });
