# Responsibilities

Who owns what on Gauntlet, and how three people share one branch.

## Owners

| Person | Owns | GitHub |
| --- | --- | --- |
| Tony | Level design, boss fights and boss design | Fizzy-sketch |
| Cameron (lead) | UI, combat | cameronaw13 |
| Cameron (aqua) | Card design, market and economy, shop | to be added |

There are two Camerons. Always write the label, "Cameron (lead)" or
"Cameron (aqua)", in docs, commit messages and comments.

The owner of an area makes the calls for it and is the person to ask before
changing anything inside it.

## Areas in detail

### Tony: levels and bosses

- The four levels leading up to the boss
- The boss fight and the boss's design

### Cameron (lead): UI and combat

- Everything the player sees and clicks: screens, menus, HUD
- The combat system used in fights

### Cameron (aqua): cards and economy

- Card design
- The market and economy: currency and pricing
- The shop

## Where areas meet

These are the places two owners touch the same thing. Talk before building.

| Seam | Owners | Default split |
| --- | --- | --- |
| Boss fights use the combat system | Tony, Cameron (lead) | Tony owns what the boss is and does. Cameron (lead) owns the combat rules it runs on. |
| Levels drop currency | Tony, Cameron (aqua) | Cameron (aqua) owns how much things are worth. Tony owns where in a level it drops. |
| Cards are played in combat | Cameron (aqua), Cameron (lead) | Cameron (aqua) owns what a card is. Cameron (lead) owns how playing it works. |
| The shop is a screen | Cameron (aqua), Cameron (lead) | Cameron (aqua) owns what the shop sells and for how much. Cameron (lead) owns the shared UI pieces it is built from. |

If a seam is unclear, Cameron (lead) decides.

## Working on main

Everyone commits straight to `main`. There are no branches and no pull
requests, so these rules are what keep three people from breaking each other.

1. **Pull before you start and before you push.** Always rebase, never merge:

   ```bash
   git pull --rebase
   ```

   Set it once so plain `git pull` does the right thing:

   ```bash
   git config pull.rebase true
   ```

2. **Check before you push.** A broken `main` blocks all three of us.

   ```bash
   npm run check
   ```

   CI runs the same checks on every push to `main`: lint, type check, tests,
   build and the check of the build. It also fails on a merge commit or a
   force-push. A push is not published: the site on GitHub Pages changes
   only when a release is made ([RUNNING.md, Deploy](RUNNING.md#deploy)).

3. **Commit small and push often.** The longer work sits on your machine, the
   worse the conflict when it lands.

4. **Never force-push `main`.** No `git push --force`, ever. If a push is
   rejected, pull with rebase and push again.

5. **Stay in your own area.** Keep your work in your own folder under `src/`.
   Suggested names, one per area:

   | Folder | Owner |
   | --- | --- |
   | `src/levels/`, `src/boss/` | Tony |
   | `src/ui/`, `src/combat/` | Cameron (lead) |
   | `src/cards/`, `src/economy/`, `src/shop/` | Cameron (aqua) |

6. **Say something before touching shared files.** These belong to everyone, so
   post in the team chat before you edit them: `src/main.ts`, `index.html`,
   `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`,
   `biome.json`, `AGENTS.md`, `docs/CODING_STANDARDS.md`, `scripts/`,
   `.github/`.

7. **Need a change in someone else's area?** Ask the owner. Do not edit it
   yourself and push.

8. **If CI goes red on `main`,** whoever pushed the breaking commit fixes or
   reverts it right away, before anything else.

9. **Settle every conflict before you push.** If a rebase stops on a conflict,
   read both sides and keep what both intended. If the file is in someone
   else's area, ask the owner before you resolve it. Never take one whole
   side to get past it, and never leave a rebase unfinished.

How code is written is in [CODING_STANDARDS.md](CODING_STANDARDS.md). The
rules for agents are in [AGENTS.md](../AGENTS.md).
