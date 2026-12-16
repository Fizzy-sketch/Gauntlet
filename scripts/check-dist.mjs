#!/usr/bin/env node
// Runs after the build. Fails when dist/ holds something that is for developers
// only: a page that is not the game, or the text of the stand-in menu.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const PAGE = 'index.html';
const TOP_LEVEL = new Set([PAGE, 'assets', '.gitkeep']);
const TEXT = /\.(html|js|css)$/;
const SOURCE = /\.(ts|map|md|patch)$/;
const DEV_TEXT = ['Stand-in menu', 'Bare map (B)', 'For developers', 'Screens of this page', 'preview.html', 'g-menu'];

const problems = [];

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

let files = [];
try {
  for (const entry of readdirSync(DIST)) {
    if (!TOP_LEVEL.has(entry)) problems.push(`${DIST}/${entry}  only the game page and its assets belong in the build`);
  }
  files = walk(DIST);
} catch {
  problems.push(`${DIST}/ is missing. Run npm run build first.`);
}

for (const file of files) {
  if (file.endsWith('.html') && file !== join(DIST, PAGE)) problems.push(`${file}  a second page is in the build`);
  if (SOURCE.test(file)) problems.push(`${file}  a source file is in the build`);
  if (!TEXT.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  for (const words of DEV_TEXT) {
    if (text.includes(words)) problems.push(`${file}  holds "${words}", which is for the dev server only`);
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(
    `\n${problems.length} problem(s). Keep it behind import.meta.env.DEV (docs/RUNNING.md, The built game).`,
  );
  process.exit(1);
}
console.log(`dist is clean: ${files.length} files, one page, no developer parts.`);
