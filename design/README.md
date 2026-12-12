# design/

Supporting files for the design contract. The contract itself is
[DESIGN.md](../DESIGN.md) at the repo root: every rule and every decision is
there. Nothing in this folder adds a rule.

| File | What it is | Edit by hand? |
| --- | --- | --- |
| `tokens.json` | All values from DESIGN.md as JSON. Sizes in design pixels, times in milliseconds. Import this in game code. | No, generated |
| `tokens.css` | The same values as CSS custom properties (`--g-color-ink`, `--g-card-width`, `--g-palette-01`). | No, generated |
| `palette/gauntlet-64.hex` | The 64-color master palette (Resurrect 64). | Only with a DESIGN.md amendment |
| `palette/gauntlet-cyber.hex` | The card palette: Cyber Punk swatch set (30 swatches, 4 darks) plus 12 neon accents and 3 greys. See D-22. | Only with a DESIGN.md amendment |
| `palette/gauntlet-64.png` | The palette as an 8×8 image, for loading into Aseprite or Piskel. | No |
| `palette/gauntlet-64.gpl` | The palette in GIMP format. | No, generated |
| `fonts/` | Departure Mono and Jersey 15, with their licenses. | No |
| `sheet.html` | The contract rendered: palette, type, components, a card, motion. | Yes |
| `references.md` | What we looked at, and what to take from each. | Yes |
| `build.mjs` | Regenerates the generated files and checks the rules a machine can check. | Yes |

## Commands

```bash
node design/build.mjs            # after changing the token block in DESIGN.md
node design/build.mjs --check    # changes nothing; fails if anything is stale or broken
npx -y @google/design.md lint DESIGN.md   # optional second opinion on the file format
```

`build.mjs` checks that:

- every color token is in the master palette or the card palette
- every text and background pairing in the components block has enough contrast
- every font size is a whole multiple of the font's native size
- every card name in `src/cards/cards.json` fits the card's nameplate
- the generated files match DESIGN.md

## Seeing it

Open `sheet.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8765 --directory design
# then open http://127.0.0.1:8765/sheet.html
```

## Using the tokens in code

```ts
import tokens from '../../design/tokens.json';

ctx.fillStyle = tokens.colors.ink;
const cardWidth = tokens.card.width * scale; // 72 design pixels
```
