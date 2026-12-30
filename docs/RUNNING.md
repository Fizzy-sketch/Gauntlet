# Run the game

This file tells you how to run Gauntlet on your machine, how to see the part
you work on, and how to put your screen into the game.

## Run it

```bash
npm install
git pull --rebase
npm run dev
```

The command prints an address, for example `http://localhost:5173/`. Open it
in a browser. You see the game. The page loads again when you save a file.

On the dev server, the game has a "Menu" button in the top left corner. It is
for developers. The built game does not have it
([The built game](#the-built-game)).

| In the menu | What it does |
| --- | --- |
| The buttons below "Screens of this page" | Show one screen of the game |
| "Start over", below "Progress" | Asks first, then erases the saved progress and starts the run again from the first fight |
| "Bare map (B)", below "For developers" | Hides the names, the path and the stops of the world map |
| The links below "Pages" | Open the preview page of one area. Use the "game" link or the Back button of the browser to come back |

If port 5173 is in use, Vite uses the next free port and prints it. To choose
a port, run `npx vite --port 5180`.

## Pick a screen with the address

On the dev server, the address can pick the screen and set options. The built
game reads `crt` only and always shows the run.

| Address | Screen | Owner |
| --- | --- | --- |
| `/` or `/?screen=run` | The run: the world map, and a stand-in fight for each stop | Tony |
| `/?screen=levels-art` | The art of one biome in the game frame | Tony |
| `/?screen=shop` | The shop: Market, Crates and My Cards, with the crate reveal | Cameron (aqua) |

- On the dev server, press F2 to go to the next screen in the list.
- On the dev server, press B on the world map, or use "Bare map (B)" in the Menu, to hide the names, the path and
  the stops and see only the map. The browser remembers this choice, and the Sound button’s mute state (M), across reloads.
- Under "For developers", use "Reduced motion" and "CRT shader" to change the same settings as the pause menu. The browser remembers both on the dev server; an explicit `crt` in the address overrides the saved glow on load.
- The screen glow (CRT) is on by default. Add `&crt=0` to turn it off, or use the switch in the pause menu. A number from 0 to 1 sets its strength.
- Add `&at=7` to start the run with 7 fights won. Use it to go to the stop
  you work on. Such a run does not read or replace the saved progress.
- Add `&biome=marsh` to choose the biome of the art screen.

When you add a screen, add a row to this table.

## Put your screen into the game

A screen is an object with a `draw` function, and optional `pointer` and
`key` functions. A screen that shows a still picture for a time also gives
`needsFrame`: while it returns false the shell keeps the last frame up, and
draws only after an input and once a second (DESIGN.md, D-88). The shop and a
paused fight do this. The type is `Screen`, from the UI shell of Cameron (lead) in
`src/ui`. The shell gives the screen the frame canvas, the input and the CRT.

The shell calls `draw` 30 times a second at most. What `draw` may cost, and
the helpers that keep it cheap, are in
[CODING_STANDARDS.md, Drawing and frame cost](CODING_STANDARDS.md#drawing-and-frame-cost).
Read it before you write the `draw` of a screen.

1. In your area, write a function that makes your screen. Example:
   `createArtStage` in `src/levels/art-stage.ts`.
2. Export the function from the `index.ts` of your area.
3. `src/main.ts` is a shared file. Tell the other two people before you
   change it ([RESPONSIBILITIES.md](RESPONSIBILITIES.md)).
4. Add one entry to `SCREENS` in `src/main.ts`:

   ```ts
   shop: { label: 'Shop', make: () => createShopScreen() },
   ```

5. Add a row to the table in this file.
6. Run `npm run check`, then push.

The menu reads `SCREENS`, so your screen gets a button with no more work. A
preview page gets a link by its name: the menu shows each
`src/<area>/preview.html`.

`SCREENS` is a list for development. It is not the order of the game. The
order of the screens in the game belongs to Cameron (lead).

## What is real and what is a stand-in

The game shows what each owner made, and a stand-in for each part that is
not ready. A stand-in says on the screen that it is a stand-in. Do not make
the part of a different owner to fill a gap. Add a stand-in and tell the
owner.

| Part | State | Owner |
| --- | --- | --- |
| World map: the picture, the path, the 21 stops, the hidden boss | Real. Proxy Marsh is drawn with its own picture and sprites. The other three biomes are still the sketch | Tony |
| Stops, bars and button on the world map | The stops are raised keys with a shadow: grey for a locked stop, bright with a gold ring for the next fight, indigo with a green check for a won stop. A gold pin is above the next fight, the button is a raised key, and the text on the map has an outline (DESIGN.md D-76; Tony agreed on 2026-12-15). The stop and pin sprites of `assets/world` are not drawn; the building of the boss still is. The two bars are the map HUD (DESIGN.md D-80): the level, the Cookies, the deck key (D) and the menu key (Escape or P) in the top bar, and under the map the selected battle above a track of 21 pips. Every battle shows its number, because `levels.json` has no names yet | Cameron (lead) |
| Deck view and pause menu | Real. The deck key of the map opens the deck of the run. The menu key, Escape and P open the pause menu on the map and in a fight: Resume, the screen glow switch (on by default), the reduced motion switch (kept in the browser), Back to map in a fight and Reset Data (both ask in a popup). The dev server says DEV BUILD in it. Whether the glow is on is saved on the dev server only | Cameron (lead) |
| A fight | The rules are real ([COMBAT.md](COMBAT.md)). The run opens the fight screen of `src/ui` at every stop. Every stop of the four levels has its drawn picture behind the fight: Battle 1 to 3 of Null Route Wastes, all of Firewall Ridge and Proxy Marsh and all five stops of Subnet Sprawl (Tony, [LEVEL_ART.md](LEVEL_ART.md)). A stop without a picture gets the plain grid in the color of the level. A battle or mini boss draws one enemy at random from the pool of its stop, with the numbers proposed in [VENDORS.md](VENDORS.md) (`src/combat/combat.json`), and shows its sketch; the world boss is Hsiawen Hull (`src/boss`), who changes with his health; a loss to him ends on the honey GAME OVER, and a win on the win screen. Every fight uses the proposed starter deck. The pictures are baked from the sketches of Cameron (aqua) with `node src/ui/enemy-art/bake.mjs`. Escape with no card selected goes back to the map. The run saves itself in the browser after each won fight: the fights won, the Cookies and the cards (`src/ui/save.ts`, DESIGN.md D-77). "Reset Data" in the pause menu erases it. A run opened with `&at=` is not saved | Cameron (lead) |
| Start screen | Not there. The game starts on the map | Cameron (lead) |
| Menu button on the game page | For developers: a plain list of the screens and the preview pages, on the dev server only (`src/ui/dev-menu.ts`) | Cameron (lead) |
| Firewall Ridge on the map | Drawn in part: the ground, the volcano and its range, the lava streams, the dam with its lake and outlet, the watch spire, the north beach, the toll yard with its checkpoint building, the proving ground, the fumarole field in the south-east, the beaten track to the break, and the east arm of the Firewall with its break and its end column are drawn. The static in the break is one still frame: it is not animated yet. The harbour (a mail hall on a square basin) and the sea gate of the Firewall are drawn as a first pass. The sea channel east of the Firewall is cut into the sketch backdrop and runs on into the water of Proxy Marsh. The ridge is animated in part: the magma flows, the static in the break flickers, the sea gate opens and shuts, the steam of the fumarole field wavers, smoke drifts west from the crater of the volcano, the lamps of the harbour and the sea gate signal, the two mail ships move on their moorings, and the charge in the proving ground is set off once in the loop. The path and the stops of level 2 are the ones Tony set | Tony |
| Subnet Sprawl on the map | Stand-in: a first draft of the city at night, under refinement. The city is the main land (DESIGN.md, D-80 to D-83): dark roofs with the lights of each district, the roads, the canals, the campus hill, the plaza with its hologram and ring of towers, and the crossing from Proxy Marsh. The path follows the roads; no line is painted for it. The vendor names are plan words, kept until the districts are final | Tony |
| Null Route Wastes on the map | Stand-in: an outline of the redraw with the words of the plan on it (the sinkhole, the scarp, the dead highway, the track under the path, the moat). The path of level 1 is the new one. The drawn picture will replace the outline | Tony |
| Shop | Real, and in the screen list (`/?screen=shop`). It is ready for the run: `createShopScreen` takes the run's own state (Cookies, cards), a title, `restock` and an `onLeave` for its "BACK TO MAP" button. `deckOf` gives the deck for the next fight, and `rollWaveDrop`, `winReward` and `repeatPay` give the Cookies. The run opens it from the merchant ship at anchor in the center water body of the map (`src/shop/merchant-ship.ts`, wired in `src/levels/run-screens.ts` with Tony's OK): click the ship, and "BACK TO MAP" returns. The cards bought there go into every later fight: the deck of a fight is the starter deck and every card the player owns (`deckOf`) | Cameron (aqua) |

## See one part alone

Each area has a preview page. A preview shows one part without the other
parts, so it is quick to work on. Run `npm run dev` and add the path to the
address.

| Path | What it shows | Owner |
| --- | --- | --- |
| `/src/cards/preview.html` | All cards | Cameron (aqua) |
| `/src/shop/preview.html` | The shop | Cameron (aqua) |
| `/src/ui/preview.html` | A playable fight on the UI shell. Add `?enemy=stand-in-waf` for the second stand-in enemy, and `?art=level-2-mini-boss` or `?art=mx-router` for the picture of a stop or of one enemy. | Cameron (lead) |
| `/src/levels/preview.html` | The levels workbench: the art assets and their checks. See [LEVEL_ART.md](LEVEL_ART.md) | Tony |

A preview does not show how your part fits the other parts. To see that, put
your screen into the game and run the game.

## The dev server and changed files

You do not copy files or build to see a change. The dev server reads the
files of the repo. When a file changes, the page loads again by itself.

| What changed | What the server does |
| --- | --- |
| A `.ts`, `.json` or `.html` file | Loads the page again |
| A PNG that is in use | Loads the page again with the new picture |
| A new PNG and its manifest entry | Loads the page again and shows the new asset |
| Files that `git pull --rebase` brought | The same as above, for each file |
| `vite.config.ts` | Starts again by itself |
| `package.json` or `package-lock.json` | Nothing. Stop the server, run `npm install`, start it again |

If a page shows an old picture, load the page again. If that does not help,
stop the server and start it again.

Rules for a person or an agent that uses a dev server:

1. Before you start a server, find out if one runs. If `npm run dev` prints a
   port that is not 5173, a different server has port 5173. Use the address
   that the command prints.
2. Do not stop a server that you did not start. It can belong to a person or
   to a different project.
3. An agent that starts a server stops it when its task is done, unless its
   person wants it to stay.
4. A server is for looking. It does not replace the checks. After a change,
   run `npm run check`.
5. After you change an asset, look at its check line in the levels workbench
   (`/src/levels/preview.html`). A red line is a failed test in CI.
6. Do not commit files that a server or a build made: `dist/` and
   `node_modules/` are not in the repo.

## How three people work on one game

- **There is one game.** Everybody runs the same command and sees the same
  game: the work of all three people, as it is on `main`.
- **Pull before you start.** Then the game you run has the newest work of
  the other two people.
- **`main` always runs.** Push small changes. If a part is not ready, keep it
  behind its own screen id. It must not break the other screens.
- **Parts connect through agreed shapes.** A screen is a `Screen`. A card is
  an entry in `cards.json`. A level is an entry in `levels.json`. If you keep
  the shape, the other people can build against your part before it is done.
- **Use stand-in data.** If the part you need does not exist yet, write the
  smallest data that lets your screen run, and say that it is a placeholder.
- **Work alone in a preview, then check in the game.** A preview is quick. The
  game shows the problems between parts.
- **The checks are the same for everybody.** `npm run check` on your machine
  and CI on each push run the same lint, tests and build.

## The built game

```bash
npm run build
npm run preview
```

This builds the game into `dist/` and serves it as a player gets it.

The built game has no parts for developers. These work on the dev server
only:

| Part | Where the switch is |
| --- | --- |
| The "Menu" button: the screen list, "Start over", "Bare map (B)" and the links to the preview pages | `src/main.ts` |
| `?screen=`, `?at=`, `?biome=` and the F2 key | `src/main.ts` |
| Every stop open on the map, and the B key | `src/levels/run-screens.ts` |
| DEV BUILD in the pause menu | `src/levels/run-screens.ts` |
| The preview pages, `docs/` and `design/sheet.html` | Not in `dist/`: the build takes `index.html` only |

Put a new part for developers behind `import.meta.env.DEV`. Then the build
leaves its code out. `npm run check` ends with `npm run check:dist`, which
fails when `dist/` holds a second page, a source file or the text of the
developer menu (`scripts/check-dist.mjs`).

## Deploy

A push to `main` publishes nothing. A release does: a tag `vX.Y.Z` on a
commit of `main`, made with `npm run release -- patch` (or `minor`, `major`,
or a version). The push of the tag runs `.github/workflows/deploy.yml`. It
runs `npm run check` and publishes `dist/` to GitHub Pages:
<https://fizzy-sketch.github.io/Gauntlet/>. A tag that is not on `main`, that
is older than a release, or that fails a check is not published. See
[DEVELOPMENT.md](DEVELOPMENT.md#deploying).
