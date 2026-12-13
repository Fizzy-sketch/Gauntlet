# Coding standards

How code is written in Gauntlet. Three people and their agents push to one
branch, so everyone writes code the same way.

- This file is about code. The design rules are in [DESIGN.md](../DESIGN.md).
  The owners and the rules for `main` are in
  [RESPONSIBILITIES.md](RESPONSIBILITIES.md).
- CI enforces every rule that a machine can check, on each push to `main`.
  `npm run check` runs the same checks on your machine. The list is in
  [What the machine checks](#what-the-machine-checks).
- These rules are the default. To change a rule, tell all three people first.
  Then change this file and the configuration in the same commit.

## Commands

| Command | What it does |
| --- | --- |
| `npm run format` | Formats the code, sorts the imports and applies the safe fixes. |
| `npm run lint` | Runs Biome and the repo rules. Changes nothing. |
| `npm run check` | Runs lint, the tests, the type check and the build. |

## Comments

The default is no comment. Good names and small functions say what the code
does.

- Write a comment only for a reason that the code cannot show. Examples: the
  source of a number, a workaround, a rule from DESIGN.md.
- One line at the top of a file can say what the file is and who owns it.
- Do not say in words what the code already says.
- Do not write the history of a change ("added", "fixed", "now uses"). The
  commit message holds the history.
- Do not keep old code in a comment. Delete the code. Git keeps it.
- Do not write JSDoc that repeats the types.
- A `TODO` names a person: `// TODO(Tony): tune the drop rate`.

The budget for each code file is one comment line for every ten lines of code.
A small file can have five comment lines. `npm run lint` fails above the
budget.

## TypeScript

- Keep `strict` on. Do not make `tsconfig.json` less strict.
- Do not use `any`. Do not use `@ts-ignore`.
- Do not use the `!` non-null operator. Check the value and throw an error
  that says what is missing.
- Use named exports only. A configuration file that a tool reads can have a
  default export.
- Use `import type` for types.
- Do not hide an error. An empty `catch` is not permitted.
- A `biome-ignore` comment needs a reason on the same line, and the approval
  of the owner of the file.

## Names

- Files and folders: `kebab-case`. Example: `boss-fight.ts`.
- Tests: `name.test.ts`, in the same folder as the file under test.
- Variables and functions: `camelCase`. Types: `PascalCase`.
- Constants that never change: `UPPER_SNAKE_CASE`.
- Ids in data files: `kebab-case`. Example: `air-gap-jumper`.
- Always write "Cameron (lead)" or "Cameron (aqua)", never "Cameron" only.

## Layout

- Each area has its folder in `src/`. The table is in
  [RESPONSIBILITIES.md](RESPONSIBILITIES.md).
- An area shows its public parts in its `index.ts`. Code in a different area
  imports from that `index.ts` only, not from the files behind it.
- Keep game rules apart from drawing code. A rule that does not touch the
  canvas can have a test.

## Data

- Game data is JSON in the folder of the area that owns it.
- Each data file has a test that checks it.
- The owner sets the layout of a data file. The formatter does not touch
  `src/**/*.json`.
- Design values come from `design/tokens.json`. Do not type a hex value, a
  font size or a duration into code.
- A table that is laid out by hand in code (pixel rows, a palette grid) keeps
  its layout. Put `// biome-ignore format: <reason>` on the line above it.

## Tests

- Use Vitest. A test name is a sentence that says what must be true.
- New game logic and its test go in the same commit.
- Do not delete or weaken a test to make `check` pass. Fix the code, or ask
  the owner of the test.

## Dependencies

`package.json` is a shared file. Tell all three people before you add a
dependency.

## Commits

- Format: `Name: what changed`. Example: `Cameron (aqua): add shop prices`.
- An agent uses the name of the person it works for.
- One topic for each commit. Commit small and push often.
- The first line has 72 characters at most.
- If the change needs more than the first line, add an empty line and then no
  more than five bullets of one line each. Do not write paragraphs.
- A bullet says what a teammate must know: what changed for the player, a rule
  or a check that changed, and what the other owners must do.
- If the commit changes a shared file, one bullet says so:
  `Shared file: src/main.ts, one new screen`.
- Do not list each file. `git show --stat` does that.

```text
Tony: place the Proxy Marsh sprites by hand

- Flares mark the stops, lamps mark the boardwalk ends
- Only plants can overlap, and by half at most
- docs/LEVEL_ART.md lists the placement rules
```

## What the machine checks

| Rule | Checked by |
| --- | --- |
| Format, import order | Biome (`biome.json`) |
| No `any`, no `@ts-ignore`, no `!`, no default exports, `kebab-case` file names | Biome |
| Types, unused variables | `tsc` (`tsconfig.json`) |
| Comment budget | `scripts/lint-repo.mjs` |
| No conflict markers in a file | `scripts/lint-repo.mjs` |
| Tests and data files | Vitest |
| A push has no merge commits | `scripts/ci-history.mjs`, in CI only |
| A push does not rewrite `main` | `scripts/ci-history.mjs`, in CI only |

CI (`.github/workflows/ci.yml`) runs all of these on each push to `main`.
Nothing runs on your machine unless you run it. Run `npm run check` before you
push, so that CI stays green.

CI runs after the push. It cannot stop a bad push, it can only show it. If CI
is red on `main`, the person who pushed corrects it or reverts immediately.
