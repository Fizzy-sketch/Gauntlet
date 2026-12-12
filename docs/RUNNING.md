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
in a browser. You see the game frame with one screen in it. The page reloads
when you save a file.

If port 5173 is in use, Vite uses the next free port and prints it. To choose
a port, run `npx vite --port 5180`.

## Pick a screen

The game has no start screen yet. Until it has one, the address picks the
screen.

| Address | Screen | Owner |
| --- | --- | --- |
| `/?screen=levels-art` | The art of one biome in the game frame | Tony |

- Press F2 to go to the next screen in the list.
- Add `&crt=0` to turn the CRT off. A number from 0 to 1 sets its strength.
- Add `&biome=marsh` to choose the biome of the art screen.

When you add a screen, add a row to this table.

## Put your screen into the game

A screen is an object with a `draw` function, and optional `pointer` and
`key` functions. The type is `Screen`, from the UI shell of Cameron (lead) in
`src/ui`. The shell gives the screen the frame canvas, the input and the CRT.

1. In your area, write a function that makes your screen. Example:
   `createArtStage` in `src/levels/art-stage.ts`.
2. Export the function from the `index.ts` of your area.
3. `src/main.ts` is a shared file. Tell the other two people before you
   change it ([RESPONSIBILITIES.md](RESPONSIBILITIES.md)).
4. Add one line to `SCREENS` in `src/main.ts`:
   `'shop': () => createShopScreen(),`
5. Add a row to the table in this file.
6. Run `npm run check`, then push.

`SCREENS` is a list for development. It is not the order of the game. The
order of the screens in the game belongs to Cameron (lead).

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
