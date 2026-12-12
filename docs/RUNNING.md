# Run the game

This file tells you how to run Gauntlet on your machine, how to see the part
you work on, and how to put your screen into the game.

## Run it

```bash
npm install
git pull --rebase
npm run dev
```

The command prints an address, for example `http://localhost:5173/`. Add
`dev.html` to it and open it in a browser:

```
http://localhost:5173/dev.html
```

This is the dev hub. It has a button for each screen of the game and a button
for each part. The page you pick shows below the buttons. The page loads
again when you save a file.

| In the dev hub | What it does |
| --- | --- |
| The buttons after "Game" | Show one screen of the game |
| The buttons after "Parts alone" | Show the preview page of one area |
| Fights won | Starts the run with that number of fights won. Only for the Run screen |
| CRT | Turns the CRT on and off. Only for the game |
| Reload | Loads the page below again |
| Open alone | Opens the page below in a new tab, without the hub |

The address without `dev.html` is the game as a player gets it, with no
buttons. The dev hub is for the dev server only. It is not in the build.

If port 5173 is in use, Vite uses the next free port and prints it. To choose
a port, run `npx vite --port 5180`.

## Pick a screen without the hub

The game has no start screen yet. Until it has one, the address picks the
screen.

| Address | Screen | Owner |
| --- | --- | --- |
| `/` or `/?screen=run` | The run: the world map, and a stand-in fight for each stop | Tony |
| `/?screen=levels-art` | The art of one biome in the game frame | Tony |

- Press F2 to go to the next screen in the list.
- Add `&crt=0` to turn the CRT off. A number from 0 to 1 sets its strength.
- Add `&at=7` to start the run with 7 fights won. Use it to go to the stop
  you work on.
- Add `&biome=marsh` to choose the biome of the art screen.

When you add a screen, add a row to this table.

## Put your screen into the game

A screen is an object with a `draw` function, and optional `pointer` and
`key` functions. The type is `Screen`, from the UI shell of Cameron (lead) in
`src/ui`. The shell gives the screen the frame canvas, the input and the CRT.

1. In your area, write a function that makes your screen. Example:
   `createArtStage` in `src/levels/art-stage.ts`.
2. Export the function from the `index.ts` of your area.
3. `src/screens.ts` is a shared file. Tell the other two people before you
   change it ([RESPONSIBILITIES.md](RESPONSIBILITIES.md)).
4. Add one entry to `SCREENS` in `src/screens.ts`:

   ```ts
   shop: { label: 'Shop', owner: 'Cameron (aqua)', make: () => createShopScreen() },
   ```

5. Add a row to the table in this file.
6. Run `npm run check`, then push.

The game and the dev hub read the same list, so your screen gets a button in
the hub with no more work. A preview page gets a button by its name: the hub
shows each `src/<area>/preview.html`.

`SCREENS` is a list for development. It is not the order of the game. The
order of the screens in the game belongs to Cameron (lead).

## What is real and what is a stand-in

The game shows what each owner made, and a stand-in for each part that is
not ready. A stand-in says on the screen that it is a stand-in. Do not make
the part of a different owner to fill a gap. Add a stand-in and tell the
owner.

| Part | State | Owner |
| --- | --- | --- |
| World map: the picture, the path, the 21 stops, the hidden boss | Real. The picture is the sketch until each biome is redrawn | Tony |
| Bars and button on the world map | Stand-in, made from the shared UI pieces | Cameron (lead) |
| A fight | Stand-in: a screen with "Win the fight" and "Back to the map" | Cameron (lead) |
| Start screen | Not there. The game starts on the map | Cameron (lead) |
| Shop after a fight | Not connected. The shop has its own page | Cameron (aqua) |

## See one part alone

Each area has a preview page. A preview shows one part without the other
parts, so it is quick to work on. Run `npm run dev` and add the path to the
address.

| Path | What it shows | Owner |
| --- | --- | --- |
| `/src/cards/preview.html` | All cards | Cameron (aqua) |
| `/src/shop/preview.html` | The shop | Cameron (aqua) |
| `/src/ui/preview.html` | The UI shell and the combat layout | Cameron (lead) |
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

## Play the built game

```bash
npm run build
npm run preview
```

This builds the game into `dist/` and serves it as a player gets it. The
deploy to GitHub Pages is a manual workflow and Pages is not switched on yet
(see the [README](../README.md#deploying)).
