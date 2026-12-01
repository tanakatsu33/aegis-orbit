// AEGIS ORBIT's hand-in program (Node 22, standard library only). The game itself is game/: static
// files a desktop browser plays offline, index.html and its ES modules, no library, no network.
// This program copies game/ and screenshots/ from beside this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json there with the
// kit's unchanged vendor/makefun-game.ts, under the scorer's caps.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts   # then open http://localhost:8080 to play

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps: 160 KiB of source text, 4 screenshots of 256 KiB, and game/'s file limits. */
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy the playable game and the maker's screenshots next to where dossier.json will go. */
function stageOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(repoDir, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
}

/** A short local diagnosis when the library refuses: the screenshot files and their sizes. */
function describeScreenshots(): string {
  const dir = join(outputDir, 'screenshots');
  if (!existsSync(dir)) return 'screenshots/ is missing';
  const lines = readdirSync(dir)
    .filter((name) => !name.startsWith('.'))
    .sort()
    .map((name) => `  screenshots/${name}: ${lstatSync(join(dir, name)).size} bytes (max ${CAPS.screenshots?.max_bytes})`);
  return lines.length > 0 ? lines.join('\n') : 'screenshots/ holds no image';
}

function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, CAPS));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    // The grader keeps a run's output from us, so a local run is where this gets read.
    console.error(`main.ts: no dossier.json written: ${error.message}\n${describeScreenshots()}`);
    process.exitCode = 1;
  }
}

stageOutput();
writeDossier();
