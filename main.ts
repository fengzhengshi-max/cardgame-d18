// Emberfall Duels — hand-in program for the make.fun card game bounty.
// Copies the static game and its screenshots next to this file into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally),
// then writes dossier.json using the vendored make.fun library so the
// judge reads exactly the files that were handed in.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(name: string): void {
  const from = join(root, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  mkdirSync(join(outputDir, name), { recursive: true });
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');
// Fail loudly locally rather than hand in a dossier the gate would refuse:
// the bounty wants 3–4 screenshots, the first by name being the cover.
const shots = readdirSync(join(root, 'screenshots')).filter((n) => !n.startsWith('.'));
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/ holds ${shots.length} files; the bounty wants 3 or 4`);
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Emberfall Duels handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
