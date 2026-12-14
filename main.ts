// main.ts — hand-in program (Node 22, standard library only). The game is
// the static game/ folder beside this file (ASCII roguelike, no network);
// this program copies game/ and screenshots/ to /output and writes
// dossier.json with the vendored make.fun library, unchanged, so the gate
// rebuilds the same dossier byte for byte. Deterministic: same repo in,
// same /output out. Locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: 3-4 screenshots of at most 256 KiB, game/ within 993
// entries and 48 MiB, paths within 1000 bytes, dossier at most 1.5 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let files = 0;
  for (const entry of readdirSync(from, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) files += copyTree(src, dst);
    else if (entry.isFile()) { cpSync(src, dst); files++; }
  }
  return files;
}

mkdirSync(out, { recursive: true });
const gameFiles = copyTree(join(here, 'game'), join(out, 'game'));
let shots = 0;
if (existsSync(join(here, 'screenshots'))) shots = copyTree(join(here, 'screenshots'), join(out, 'screenshots'));

try {
  const dossier = buildDossier(out, caps);
  if (Buffer.byteLength(dossier) > 1572864) throw new Error('dossier.json over 1.5 MiB');
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`handed in: game/ ${gameFiles} files, screenshots/ ${shots} files, dossier.json ${Buffer.byteLength(dossier)} bytes (cap ${Math.min(DOSSIER_MAX_BYTES, 1572864)})`);
} catch (err) {
  // The grader keeps a run's output from you; this local message is where a
  // refusal is read before submitting.
  console.error(`main.ts: no dossier.json written: ${(err as Error).message}`);
  for (const name of readdirSync(join(out, 'screenshots')).sort()) {
    console.error(`  screenshots/${name}: ${statSync(join(out, 'screenshots', name)).size} bytes`);
  }
  process.exitCode = 1;
}
