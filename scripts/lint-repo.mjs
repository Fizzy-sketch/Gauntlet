#!/usr/bin/env node
// The repo rules that Biome does not check: leftover conflict markers and the
// comment budget. See docs/CODING_STANDARDS.md.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const COMMENT_SHARE = 0.1;
const COMMENT_FLOOR = 5;
const CODE = /\.(ts|tsx|js|mjs|cjs)$/;
const CONFLICT_MARKER = /^(<{7}|>{7}) /;
const DIRECTIVE = /^\/\/\/? ?(biome-ignore|@ts-expect-error|<reference)/;

const problems = [];

function countLines(text) {
  let code = 0;
  let comments = 0;
  let inBlock = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (inBlock) {
      comments += 1;
      inBlock = !line.includes('*/');
    } else if (line.startsWith('/*')) {
      comments += 1;
      inBlock = !line.includes('*/', 2);
    } else if (line.startsWith('//') && !DIRECTIVE.test(line)) {
      comments += 1;
    } else {
      code += 1;
    }
  }
  return { code, comments };
}

const listed = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' });
const files = listed.stdout.split('\0').filter(Boolean);

for (const file of files) {
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\0')) continue;

  text.split('\n').forEach((line, i) => {
    if (CONFLICT_MARKER.test(line)) problems.push(`${file}:${i + 1}  conflict marker left in the file`);
  });

  if (CODE.test(file)) {
    const { code, comments } = countLines(text);
    const allowed = Math.max(COMMENT_FLOOR, Math.floor(code * COMMENT_SHARE));
    if (comments > allowed) {
      problems.push(`${file}  ${comments} comment lines for ${code} lines of code (limit ${allowed}). Cut comments.`);
    }
  }
}

if (problems.length) {
  console.error(`repo rules: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`repo rules: ok (${files.length} files)`);
