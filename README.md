# Gauntlet

A cybersecurity RPG card game in pixel art, in the spirit of Balatro.
Runs in the browser. Built to be hosted on GitHub Pages.

Status: early. The game starts on the world map, and a run can be played
from stop to stop: each stop opens a fight, and a won fight pays Cookies. The
run saves itself in the browser after each won fight. The enemies still use
stand-in numbers, and the run does not open the shop yet. Cards, the shop,
the UI shell and the level art each have a page of their own. What is real
and what is a stand-in is in
[docs/RUNNING.md](docs/RUNNING.md#what-is-real-and-what-is-a-stand-in). The
concept is in [docs/CONCEPT.md](docs/CONCEPT.md).

## Run the dev server

Needs Node 22+ (`.nvmrc` pins 24).

```bash
npm install
git pull --rebase
npm run dev
```

`npm run dev` prints an address, for example `http://localhost:5173/`. Open
it in a browser. The "Menu" button in the top left corner goes to every
screen and every part. The page loads again when you save a file. Stop the
server with Ctrl+C.

| Open | To see |
| --- | --- |
| `/` | The game: the run, from the world map. `?screen=<id>` picks a different screen, F2 goes to the next one |
| `/src/cards/preview.html` | All cards |
| `/src/shop/preview.html` | The shop |
| `/src/ui/preview.html` | The UI shell and the combat layout |
| `/src/levels/preview.html` | The level art and its checks |

If port 5173 is in use, Vite uses the next free port and prints it. To choose
a port, run `npx vite --port 5180`.

How to put your screen into the game, and how three people work on one game,
is in [docs/RUNNING.md](docs/RUNNING.md). How to add or change level art is in
[docs/LEVEL_ART.md](docs/LEVEL_ART.md).

## Other commands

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

- TypeScript (strict) + Vite
- Vitest
- Biome for format and lint
- GitHub Actions: CI on every push and PR, deploy to Pages on every push to `main`

## Layout

```
index.html     page shell with the game canvas
src/main.ts    entry point: starts the UI shell and shows a screen
src/<area>/    one folder for each area, see docs/RESPONSIBILITIES.md
public/        static files copied as-is into the build
docs/          how to run the game, concept, responsibilities, coding standards
AGENTS.md      the rules for every agent that works in this repo
scripts/       repo rules that lint and CI run
DESIGN.md      the design contract: every design rule and decision
design/        tokens, palette, fonts and reference sheet for DESIGN.md
```

## Deploying

The game is at <https://fizzy-sketch.github.io/Gauntlet/>.

`.github/workflows/deploy.yml` runs on every push to `main`. It runs
`npm run check`, then publishes `dist/` to GitHub Pages. The site holds the
game page and its assets only: no preview pages, no docs and no developer menu
([docs/RUNNING.md, The built game](docs/RUNNING.md#the-built-game)).

Pages must take its source from GitHub Actions. An admin of the repo sets it
once, in Settings > Pages > Source, or with:

```bash
gh api -X PUT repos/Fizzy-sketch/Gauntlet/pages -f build_type=workflow
```

Until then the workflow warns and does not deploy, and Pages serves the files
of the repo as they are, which does not run the game. To deploy by hand:
`gh workflow run deploy.yml`.

## Contributing

Everyone commits straight to `main`: no branches, no pull requests. Who owns
what, and the rules for sharing one branch, are in
[docs/RESPONSIBILITIES.md](docs/RESPONSIBILITIES.md). How code is written is in
[docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md). The short version:
`git pull --rebase`, run `npm run check`, then push. CI runs the same checks on
every push to `main`. Never force-push.
