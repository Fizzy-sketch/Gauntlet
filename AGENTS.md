# Agent rules for Gauntlet

Three people push to `main` of this repo, and each person has agents. There
are no branches and no pull requests. You are one of those agents. A mistake
on `main` stops all three people, so obey these rules exactly.

## Read first

- [docs/RESPONSIBILITIES.md](docs/RESPONSIBILITIES.md): who owns which folder.
  Know which owner you work for.
- [docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md): how code is written.
- [DESIGN.md](DESIGN.md): read it before you change anything the player sees.
- [docs/CODING_STANDARDS.md, Drawing and frame cost](docs/CODING_STANDARDS.md#drawing-and-frame-cost):
  read it before you write or change any code that draws. The game was made
  fast on purpose, and one careless `draw` function makes it slow again.
- Working on levels or bosses? Read [src/levels/GOALS.md](src/levels/GOALS.md)
  and [src/levels/PRINCIPLES.md](src/levels/PRINCIPLES.md) before you recommend
  or change anything.
- [docs/RUNNING.md](docs/RUNNING.md): how to run the game, the rules for the dev
  server, and what to do when a part of a different owner is not ready.

## Before you start

1. Run `npm install`.
2. Run `git pull --rebase`. Read what changed on `main` before you write code.

## While you work

- Stay in the folders of your owner.
- If the task needs a change in a different area, stop. Tell your person.
- If the task needs a change in a shared file, stop. Tell your person. The
  list of shared files is in docs/RESPONSIBILITIES.md.
- Do not make a branch.
- When you draw: use the cached helpers for text, icons, sprites and cards,
  and do not paint pixel by pixel in a frame. Give a new screen `needsFrame`
  if its picture can be still. Do not start a draw loop of your own.
- Count the canvas calls of a frame before and after a change to drawing
  code, and say the two numbers to your person.
- Write no comments, unless the code cannot show the reason.
- Run `npm run format` before each commit.
- Commit small. Use the format `Name: what changed`, with the name of your
  person.

## To push

1. Commit all your work.
2. Run `git pull --rebase`. If it stops on a conflict, go to
   [Conflicts](#conflicts).
3. If `main` changed files that your commits also changed, read those files
   again. A rebase with no conflict can still break your work.
4. Run `npm run check`. Correct what it reports.
5. Run `git push`. If git refuses the push, go back to step 2.
6. Look at the CI run for your push: `gh run watch`. CI runs on each push to
   `main`. If CI is red, correct it or revert your commit immediately, before
   any other work.

## Release notes

[docs/releases/README.md](docs/releases/README.md) is for players. When you
push a change that a player can notice, add a line under "Next release".

- Say what is new or different for the player, in plain words.
- Leave out decision numbers, file names, links to our docs, names of the
  team, measurements and requests for a review. Those go in DESIGN.md or in
  the doc of the area.
- Say what happens to a saved run, if the change touches it.
- A change that no player can notice gets no line.
- Use the headings at the top of that file: New, Changed, Fixed, Your saved run.

## To make a release

Only when your person asks for it.

1. Choose the version: `patch` for corrections, `minor` for something new or a
   change to a run in progress.
2. In docs/releases/README.md, put `## vX.Y.Z` over the notes that are under
   "Next release", and leave "Next release" empty above it. Read the notes
   once more as a player. Add a row for the version to Releases in README.md.
3. Commit and push ([To push](#to-push)). Wait for a green CI run.
4. Run `npm run release -- minor` (or `patch`). It stops if the version has no
   notes.
5. Run `gh run watch`. The deploy publishes the site, and puts the notes on the
   page of the release. Open that page and the site, and look at both.

## Conflicts

1. Read the two sides of each conflict. Keep what the two sides intended.
2. If the file is in a different area, stop. Tell your person. Do not guess.
3. Delete all conflict marker lines.
4. Run `git add <file>`, then `git rebase --continue`.
5. Run `npm run check`, then push.

If you cannot settle a conflict, run `git rebase --abort` and tell your
person. Do not end your session with an unfinished rebase.

## Never

- Never use `git push --force` or `--force-with-lease`. CI fails on a
  force-push.
- Never merge. Do not run `git pull --no-rebase` or `git merge`. CI fails on a
  merge commit.
- Never change `scripts/`, `biome.json` or `.github/` to make CI pass.
- Never take one full side of a conflict without reading the two sides. That
  includes `-X ours`, `-X theirs`, `git checkout --ours` and
  `git checkout --theirs`.
- Never use `git rebase --skip`. It drops a commit.
- Never delete or weaken a test, a lint rule or a `tsconfig.json` option to
  make `npm run check` pass.
- Never remove a bitmap cache, the 30 frames a second limit, the 2 times
  limit of the frame canvas or a `needsFrame` to make a change easier. Tell
  your person.
- Never make a release or push a tag, unless your person asks for that
  release. A release changes the site that the players see.
- Never say that a push is done before its CI run is green.
