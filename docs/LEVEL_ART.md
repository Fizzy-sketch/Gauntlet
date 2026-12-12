# Level art and the levels workbench

Owner: Tony. This file tells you how to see the art of the levels, how to add
or change an asset, and how to show a screen of the levels area in the game
frame. The rules for how the art must look are in
[DESIGN.md](../DESIGN.md#levels) and [DESIGN.md](../DESIGN.md#pixel-art).

## Start the workbench

```bash
npm install
npm run dev
```

The command prints an address, for example `http://localhost:5173/`. Add
`src/levels/preview.html` to it and open it in a browser:

```
http://localhost:5173/src/levels/preview.html
```

If port 5173 is in use, Vite uses the next free port and prints it. To choose
a port, run `npx vite --port 5180`.

The page loads again when a file changes: code, a manifest, a PNG, or a new
PNG with its manifest entry. You do not copy or build anything. The rules for
the dev server are in [RUNNING.md](RUNNING.md#the-dev-server-and-changed-files).

## The Assets tab

The Assets tab shows one card for each asset.

| Part of a card | What it shows |
| --- | --- |
| Large view | The sprite at the zoom you chose, moving |
| `1x` and `2x` views | The sprite at the sizes the player sees. Judge the art here, not in the large view |
| Frame strip | All frames side by side |
| Check line | A green square and "All checks pass", or a red list of problems |
| Note | The `notes` text from the manifest |

| Control | What it does |
| --- | --- |
| Biome | Shows the assets of one biome |
| Kind | Shows one kind of asset |
| Behind | Changes what is behind the sprite: the ground color, the ground tiles, the water tiles, ink or paper |
| Zoom | Changes the size of the large view |
| Playing | Stops and starts all animations |
| Anchor | Shows the anchor of each sprite as two red lines |

Use "Behind" to find mistakes. A sprite must be clear on the ground tiles. On
"Paper" you can see dark pixels that do not belong to the sprite.

## The "In the game frame" tab

This tab shows the art in the 640×360 game frame, through the UI shell of
Cameron (lead), with the CRT. It shows the ground tiles, the water, the shore
and a boardwalk, and each sprite with its name.

You can open the frame without the workbench:

```
http://localhost:5173/src/levels/frame.html?screen=art&biome=marsh
```

Add `&crt=0` to turn the CRT off.

## Where the assets are

Each biome has a folder in `src/levels/assets/`. The folder name is the
`biome` of the level in `src/levels/levels.json`.

```
src/levels/assets/
  marsh/
    manifest.json
    marsh-hut-idle-28x30.png
    ...
  world/
    manifest.json
    world-map-sketch-640x360.png
    ...
```

The folder `world` has the art of the whole map: the map picture, the stops
and the marker of the player.

A sheet is a PNG with all frames in one row. The file name ends with the size
of one frame. `manifest.json` has one entry for each sheet:

| Field | Meaning |
| --- | --- |
| `id` | The name that code uses. Lowercase, with hyphens |
| `file` | The file name of the sheet |
| `kind` | `landmark`, `ground-tile`, `water-tile`, `stamp`, `overlay`, `marker` or `backdrop` |
| `frameW`, `frameH` | The size of one frame in pixels |
| `frames` | The number of frames in the row |
| `fps` | 8 for a loop, 12 for an action |
| `anchor` | The pixel of the frame that stands on the ground point: `[x, y]`. For a tile, `[0, 0]` |
| `holds` | Optional. How many ticks each frame stays, for example `[3, 1, 3, 1]` |
| `on` | Optional, for an overlay: `ground` or `water`. Where the workbench puts it in the game frame |
| `notes` | One or two sentences for the person who uses the asset |

| Kind | What it is |
| --- | --- |
| `landmark` | A side-on picture that stands on the ground: a tree, a hut |
| `ground-tile` | A square of ground that repeats. It has no clear pixels |
| `water-tile` | A square of water that repeats. It has no clear pixels |
| `overlay` | A flat thing that lies on the ground or the water: a pond, lily pads |
| `stamp` | A small piece that is drawn many times along a line: a plank, shore foam |
| `marker` | A sign on the world map: a stop, the marker of the player. Its frames can be states and not an animation |
| `backdrop` | One whole picture behind a screen. It has no clear pixels |

## Add or change an asset

1. Draw the sheet. Use only the colors in `design/palette/gauntlet-64.hex`.
2. Save the PNG in the folder of the biome. Put the frame size in the name:
   `marsh-flare-burn-24x28.png`.
3. Add an entry to `manifest.json`, or change the entry if the size or the
   number of frames changed.
4. Look at the asset in the workbench. Read the check line.
5. Run `npm test`. The test `src/levels/assets/assets.test.ts` does the same
   checks, and CI runs it on each push.

The checks find these problems:

- A color that is not in the master palette.
- A pixel that is partly transparent.
- A sheet size that does not agree with the manifest.
- A file name that does not agree with the manifest.
- A tile that has clear pixels.
- A PNG in a biome folder that is not in the manifest.

The checks cannot tell you if the art is good. Look at the `1x` and `2x`
views for that.

## Work on an asset in Aseprite

Note: These steps use the menu names of Aseprite 1.3. They were not tested on
the machine where this file was written.

1. Load the palette. In the palette menu above the color bar, choose "Load
   Palette" and open `design/palette/gauntlet-64.gpl`.
2. Open a sheet as frames. Choose File > Import > Import Sprite Sheet. Select
   the PNG. Set the type to "Horizontal Strip" and the size to the frame size
   in the file name.
3. Set the time of each frame to 125 ms for 8 frames a second. If a frame has
   a hold of 3 in the manifest, set that frame to 375 ms.
4. Draw. Keep the pencil at 1 pixel. Do not use tools that make soft edges.
5. Save the Aseprite file beside the PNG with the same name:
   `marsh-flare-burn-24x28.aseprite`.
6. Export the sheet. Choose File > Export > Export Sprite Sheet. Set the
   sheet type to "Horizontal Strip", with no borders and no padding. Write it
   over the PNG.
7. Look at the workbench.

If Aseprite adds a color that is not in the palette, the check line shows the
color. Change the sprite to indexed color mode with the Gauntlet palette to
prevent this.

## Show a screen of the levels area

A screen is an object with a `draw` function, and optional `pointer` and
`key` functions. The type is `Screen` in `src/ui`.
`src/levels/art-stage.ts` is an example.

There are two places to show a screen:

- **The levels game frame,** `src/levels/frame.html`. It is in the levels
  area, so no other person needs to know. Add one line to `SCREENS` in
  `src/levels/frame.ts`, then open `src/levels/frame.html?screen=<id>`. Use
  it while the screen is not ready for the other people.
- **The game,** `src/main.ts`. It is a shared file. The steps are in
  [RUNNING.md](RUNNING.md#put-your-screen-into-the-game).

## Use an asset in code

```ts
import { assetsOf, drawSprite, loadSprite } from './assets';

const hut = await loadSprite(assetsOf('marsh', 'landmark')[0]);
drawSprite(ctx, hut, timeMs, x, y);
```

`drawSprite` puts the anchor of the sprite at `x, y` and picks the frame for
the time. Code in a different area imports from `src/levels/assets/index.ts`
only.
