# Gauntlet

A cybersecurity RPG card game in pixel art, in the spirit of Balatro.
Runs in the browser. Built to be hosted on GitHub Pages.

Status: empty scaffold. Tooling and CI only, no game code or design yet.
The concept as it stands is in [docs/CONCEPT.md](docs/CONCEPT.md).

## Quick start

Needs Node 22+ (`.nvmrc` pins 24).

```bash
npm install
npm run dev        # local dev server
npm test           # tests (src/**/*.test.ts)
npm run typecheck  # strict TypeScript
npm run build      # production build into dist/
npm run preview    # serve the production build

npm run format     # format the code and sort the imports
npm run lint       # Biome and the repo rules
npm run check      # lint, tests, type check and build (what CI runs)
```

## Stack

- TypeScript (strict) + Vite
- Vitest
- Biome for format and lint
- GitHub Actions: CI on every push and PR, manual deploy to Pages

## Layout

```
index.html     page shell with the game canvas
src/main.ts    entry point (empty)
public/        static files copied as-is into the build
docs/          concept notes, team responsibilities, coding standards
AGENTS.md      the rules for every agent that works in this repo
scripts/       repo rules that lint and CI run
DESIGN.md      the design contract: every design rule and decision
design/        tokens, palette, fonts and reference sheet for DESIGN.md
```

## Deploying

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages. It
is manual-trigger until Pages is switched on for the repo:

```bash
gh api -X POST repos/Fizzy-sketch/Gauntlet/pages -f build_type=workflow
gh workflow run deploy.yml
```

Note: a Pages site is public on the internet even when the repo is private, and
Pages on a private repo needs a paid GitHub plan.

## Contributing

Everyone commits straight to `main`: no branches, no pull requests. Who owns
what, and the rules for sharing one branch, are in
[docs/RESPONSIBILITIES.md](docs/RESPONSIBILITIES.md). How code is written is in
[docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md). The short version:
`git pull --rebase`, run `npm run check`, then push. CI runs the same checks on
every push to `main`. Never force-push.
