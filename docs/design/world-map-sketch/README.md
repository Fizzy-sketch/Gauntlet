# World map sketch

Owner: Tony. This is a design sketch of the world map. It is not game code.

![The world map sketch](../world-map.png)

The sketch fixes the geography, the path and the 21 stops (DESIGN.md, Levels).
Its art is drawn from shapes in code and will be redrawn (D-42). The real map
will be a screen in `src/levels/` on the UI shell of Cameron (lead).

## See it

```bash
node docs/design/world-map-sketch/build.mjs
```

The command prints the path of one HTML file. Open that file in a browser.
It needs no server. The buttons below the frame are demo controls: win a
fight, start a new run, jump to a level or to the boss.

## Files

| File | What it is |
| --- | --- |
| `src/night-city.js` | The land, the levels, the stops, the landmarks and the animation |
| `src/engine.js` | The path, the stops and their states, the marker, the bars and the input |
| `build.mjs` | Puts the run, the tokens, the palette and the fonts into one page |
| `check.cjs` | Prints the land as text and checks that every stop is on land in its level |
