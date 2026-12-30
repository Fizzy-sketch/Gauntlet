# Development guide

For the people and agents who build Gauntlet. Players start at the [README](../README.md).

- [Start](#start)
- [Commands](#commands)
- [Stack](#stack)
- [Layout](#layout)
- [Deploying](#deploying)
- [Contributing](#contributing)
- [All docs](#all-docs)

## Start

Needs Node 22+ (`.nvmrc` pins 24).

```bash
npm install
git pull --rebase
npm run dev
```

`npm run dev` prints an address, for example `http://localhost:5173/`. Open it
in a browser. Stop the server with Ctrl+C. The screens, the preview pages and
the rules for the dev server are in [RUNNING.md](RUNNING.md).

## Commands

```bash
npm test           # tests (src/**/*.test.ts)
npm run typecheck  # strict TypeScript
npm run build      # production build into dist/
npm run preview    # serve the production build

npm run format     # format the code and sort the imports
npm run lint       # Biome and the repo rules
npm run check      # lint, tests, type check and build (what CI runs)
```

## Stack

- TypeScript (strict) and Vite
- Vitest
- Biome for format and lint
- GitHub Actions: CI on every push, deploy to GitHub Pages on every release

## Layout

```
index.html     page shell with the game canvas
src/main.ts    entry point: starts the UI shell and shows a screen
src/<area>/    one folder for each area, see RESPONSIBILITIES.md
public/        static files copied as they are into the build
docs/          the docs in the list below
design/        tokens, palette, fonts and reference sheet for DESIGN.md
scripts/       repo rules that lint and CI run, and the release command
DESIGN.md      the design contract: every design rule and decision
AGENTS.md      the rules for every agent that works in this repo
```

## Deploying

The site changes only when a release is made. A release is a tag `vX.Y.Z` on
a commit of `main`. A push to `main` alone publishes nothing. What each release
changes for players is in the [release notes](releases/README.md).

```bash
npm run release -- patch              # v0.1.0 becomes v0.1.1
npm run release -- minor              # v0.1.1 becomes v0.2.0
npm run release -- major              # v0.2.0 becomes v1.0.0
npm run release -- 1.4.0              # this version exactly
npm run release -- minor --dry-run    # shows the tag, makes nothing
```

The command works on `main`, at the same commit as `main` on GitHub. It makes
the tag after the last release and pushes it (`scripts/release.mjs`). The
first release starts from 0.0.0.

The push of the tag runs `.github/workflows/deploy.yml`. It checks that the
tag is on a commit of `main` and that no release has a higher version, runs
`npm run check`, publishes `dist/` to GitHub Pages, then makes the GitHub
Release with its notes. The site holds the game page and its assets only: no
preview pages, no docs and no developer menu
([RUNNING.md, The built game](RUNNING.md#the-built-game)).

To put an old version back, make a new release from a commit that reverts the
change. To publish the last release again:
`gh workflow run deploy.yml --ref vX.Y.Z`.

An admin of the repo sets two things once. Pages must take its source from
GitHub Actions, and the `github-pages` environment must allow the tags `v*`
to deploy:

```bash
gh api -X PUT repos/Fizzy-sketch/Gauntlet/pages -f build_type=workflow
gh api -X POST repos/Fizzy-sketch/Gauntlet/environments/github-pages/deployment-branch-policies -f name='v*' -f type=tag
```

Until both are set, the workflow fails and says which one is missing.

## Contributing

Everyone commits straight to `main`: no branches, no pull requests. Run
`git pull --rebase`, run `npm run check`, then push. CI runs the same checks on
every push to `main`. Never force-push.

## All docs

| Working in the repo | |
| --- | --- |
| [RUNNING.md](RUNNING.md) | Run the game, see one part alone, put a screen into the game |
| [RESPONSIBILITIES.md](RESPONSIBILITIES.md) | Who owns what, and how three people share one branch |
| [CODING_STANDARDS.md](CODING_STANDARDS.md) | How code is written, and what drawing may cost |
| [AGENTS.md](../AGENTS.md) | The rules for agents, with the steps to push and to make a release |
| [releases/README.md](releases/README.md) | The release notes and their format |

| The game | |
| --- | --- |
| [DESIGN.md](../DESIGN.md) | Every design rule and decision |
| [CONCEPT.md](CONCEPT.md) | The first idea of the game |
| [COMBAT.md](COMBAT.md) | The fights and the difficulties |
| [CARDS.md](CARDS.md) | The cards, the market and the crates |
| [VENDORS.md](VENDORS.md) | The enemies and the final boss |
| [LEVEL_ART.md](LEVEL_ART.md) | How to add or change level art |
| [GOALS.md](../src/levels/GOALS.md) and [PRINCIPLES.md](../src/levels/PRINCIPLES.md) | What the levels and bosses aim for |
