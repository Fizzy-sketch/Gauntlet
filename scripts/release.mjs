#!/usr/bin/env node
// A release is a tag vX.Y.Z on a commit of main. The push of the tag publishes
// that commit to GitHub Pages. See docs/RUNNING.md, "Deploy".
//   npm run release -- patch|minor|major|X.Y.Z [--dry-run]   makes the release
//   node scripts/release.mjs --verify <ref type> <ref name>  the check in CI
//   node scripts/release.mjs --notes vX.Y.Z                  prints the notes for the page of the release

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const NOTES = 'docs/releases/README.md';
const PARTS = ['major', 'minor', 'patch'];
const IN_CI = process.env.GITHUB_ACTIONS === 'true';

function git(...args) {
  const run = spawnSync('git', args, { encoding: 'utf8' });
  return { ok: run.status === 0, out: run.stdout.trim(), err: run.stderr.trim() };
}

function fail(message) {
  console.error(IN_CI ? `::error::${message}` : `release: ${message}`);
  process.exit(1);
}

const parse = (tag) => TAG.exec(tag)?.slice(1).map(Number);
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

function releases() {
  return git('tag', '--list', 'v*')
    .out.split('\n')
    .filter((tag) => TAG.test(tag))
    .sort((a, b) => compare(parse(b), parse(a)));
}

function next(latest, want) {
  const from = latest ? parse(latest) : [0, 0, 0];
  const part = PARTS.indexOf(want);
  if (part >= 0) return from.map((n, i) => (i < part ? n : i === part ? n + 1 : 0));
  const version = parse(`v${want.replace(/^v/, '')}`);
  if (!version) fail(`"${want}" is not patch, minor, major or a version such as 1.2.3.`);
  if (latest && compare(version, from) <= 0) fail(`${want} is not newer than ${latest}, the last release.`);
  return version;
}

function notes(tag) {
  const parts = readFileSync(new URL(`../${NOTES}`, import.meta.url), 'utf8').split(/^## /m);
  const part = parts.find((text) => text.split('\n', 1)[0].trim() === tag);
  const body = part?.slice(part.indexOf('\n')).trim();
  if (!body) fail(`${NOTES} has no notes under "## ${tag}". See AGENTS.md, "To make a release".`);
  return body;
}

function verify(refType, refName) {
  if (refType !== 'tag' || !parse(refName)) {
    fail(`Only a version tag is published, and "${refName}" is not one. Make a release with npm run release.`);
  }
  const commit = git('rev-parse', `${refName}^{commit}`).out;
  if (!git('merge-base', '--is-ancestor', commit, 'origin/main').ok) {
    fail(`${refName} is on ${commit.slice(0, 7)}, which is not a commit of main. Not published.`);
  }
  const newer = releases().find((tag) => compare(parse(tag), parse(refName)) > 0);
  if (newer) fail(`${refName} is older than ${newer}. Not published: an old release does not replace a new one.`);
  console.log(`release: ${refName} is on main at ${commit.slice(0, 7)} and is the newest version.`);
}

function cut(want, dryRun) {
  if (!want) fail('Say which release: npm run release -- patch|minor|major|X.Y.Z');
  if (git('rev-parse', '--abbrev-ref', 'HEAD').out !== 'main') fail('Go to main first. A release is a commit of main.');

  const fetched = git('fetch', 'origin', 'main', '--tags');
  if (!fetched.ok) fail(`git fetch failed.\n${fetched.err}`);

  const head = git('rev-parse', 'HEAD').out;
  if (head !== git('rev-parse', 'origin/main').out) {
    fail('Your main is not the main of GitHub. Run git pull --rebase, push your commits, then try again.');
  }
  const here = git('tag', '--points-at', 'HEAD')
    .out.split('\n')
    .find((tag) => TAG.test(tag));
  if (here) fail(`This commit is already released as ${here}.`);

  const latest = releases()[0];
  const tag = `v${next(latest, want).join('.')}`;
  notes(tag);
  const subject = git('log', '-1', '--format=%h %s').out;

  if (git('status', '--porcelain', '--untracked-files=no').out) {
    console.log('release: note: the changes that you did not commit are not in the release.');
  }
  console.log(`release: ${tag} (after ${latest ?? 'no release'}) on ${subject}`);
  if (dryRun) {
    console.log('release: dry run, no tag was made.');
    return;
  }

  const tagged = git('tag', '-a', tag, '-m', tag);
  if (!tagged.ok) fail(`git tag failed.\n${tagged.err}`);
  const pushed = git('push', 'origin', tag);
  if (!pushed.ok) {
    git('tag', '-d', tag);
    fail(`git push failed, and the tag was removed again.\n${pushed.err}`);
  }
  console.log(`release: ${tag} is pushed. The deploy runs now: gh run watch`);
}

const args = process.argv.slice(2);
if (args[0] === '--verify') {
  verify(args[1], args[2]);
} else if (args[0] === '--notes') {
  console.log(notes(args[1]));
} else {
  cut(
    args.find((arg) => !arg.startsWith('--')),
    args.includes('--dry-run'),
  );
}
