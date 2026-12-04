// This program hands in the STARFALL SURVEY entry.
// The game is the game/ folder of plain static files a desktop browser loads offline.
// The program copies game/ and screenshots/ to the output and writes dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output,
// with the example command 'mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts'.

import { cpSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  DossierError,
  buildDossier,
} from './vendor/makefun-game.ts';

const __filename = fileURLToPath(import.meta.url);
const repoRoot = dirname(__filename);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

try {
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true, force: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true, force: true });

  const dossierBytes = buildDossier(outputDir, {
    text_max_bytes: DOSSIER_MAX_BYTES,
    screenshots: {
      max: DOSSIER_MAX_IMAGES,
      max_bytes: DOSSIER_MAX_BYTES, // falls back/matches library cap structure or 262144 if needed; vendored library defaults/accepts max and max_bytes.
    },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: GAME_PATH_MAX_BYTES,
  });

  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  console.log(`Successfully wrote dossier.json (${dossierBytes.length} bytes) and copied game/ and screenshots/ to ${outputDir}.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`DossierError: ${err.message}`);
    process.exit(1);
  }
  console.error((err as Error).message);
  process.exit(1);
}
