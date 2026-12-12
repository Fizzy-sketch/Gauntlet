#!/usr/bin/env node
// Runs in CI on a push to main. Fails when the push rewrote history or added a
// merge commit. See docs/RESPONSIBILITIES.md, "Working on main".

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { before, after, forced } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });
const problems = [];

if (forced) problems.push(`main was force-pushed. It was at ${before}. Commits can be lost: tell the team now.`);

if (git('cat-file', '-e', `${before}^{commit}`).status === 0) {
  const merges = git('log', '--merges', '--format=%h %s (%an)', `${before}..${after}`).stdout.trim();
  for (const merge of merges.split('\n').filter(Boolean)) {
    problems.push(`merge commit on main: ${merge}. Use git pull --rebase, never a merge.`);
  }
}

if (problems.length) {
  for (const p of problems) console.error(`::error::${p}`);
  process.exit(1);
}
console.log('history: ok');
