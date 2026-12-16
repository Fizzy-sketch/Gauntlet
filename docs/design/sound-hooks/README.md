# Fight and boss sounds: hand-off

This folder is a proposal. It changes nothing in the game until Emma, Cameron (lead) and Tony agree to apply it.

The game has no sound yet for the fight, the final boss or the ending. This adds 15 short chiptune sounds. They are made with Web Audio in the style of `src/audio/crate-sfx.ts`. They are original, quiet by default, and they share one mute and one volume.

## What is here

| File | What it is |
| --- | --- |
| `sfx.ts` | The sound module: `playSfx(id, opts?)`, `setSfxMuted`, `setSfxVolume`. Self-contained. |
| `index.html`, `preview.ts` | A page with one button for each sound. |
| `sound-hooks.patch` | The change for the game: the module, its test, and the hook lines. |

## Events, sounds and hooks

| Event | Sound id | Where the hook goes | Whose file |
| --- | --- | --- | --- |
| Play a card | `play-card` | `apply()` in `src/ui/battle-screen.ts`, event `played` | Cameron (lead) |
| Card hit, normal | `hit` | same line, event `hit` | Cameron (lead) |
| Card hit, weak spot x2 | `hit-weak` | same line, `hit` with matchup `weak` | Cameron (lead) |
| Card hit, resisted | `hit-resist` | same line, `hit` with matchup `resist` | Cameron (lead) |
| Enemy shield up | `shield-up` | same line, event `shield` | Cameron (lead) |
| Enemy detect move | `detect` | same line, event `cover`. The sound grows with `amount` (7 to 14 seconds). | Cameron (lead) |
| Cover running low | `cover-low` | `tick()` in `src/ui/battle-screen.ts`, after the clock goes down | Cameron (lead) |
| Enemy defeated | `enemy-defeated` | same `apply()` line, event `won` | Cameron (lead) |
| Battle won | `battle-won` | same line, event `won`. It starts 0.6 seconds after the defeat sound. | Cameron (lead) |
| Battle lost | `battle-lost` | same line, event `lost` | Cameron (lead) |
| Boss changes stage (glitch) | `boss-glitch` | `draw()` in `src/boss/final-boss.ts`, where the stage changes | Tony |
| Boss laser charge and fire | `laser-charge`, `laser-fire` | `drawOver()` in `src/boss/final-boss.ts` | Tony |
| Honey on the game-over screen | `honey-drip` | same `apply()` line, event `lost` while the enemy is the final boss | Cameron (lead), for Tony's screen |
| Win screen fanfare | `ending-fanfare` | `draw()` in `src/boss/ending.ts`, on the first frame | Tony |

The patch adds 5 hook lines, one call each:

- `playFightSfx(event, finale !== null)` in `apply()`. One line picks the sound for every fight event.
- `playCoverWarning(left)` in `tick()`. It warns once under 10 seconds, then every second under 5.
- `playSfx('boss-glitch')` in `final-boss.ts`, when the boss goes to a later stage.
- `playLaserCues(at, ahead)` in `drawOver()`. It plays the charge half a second before the eyes fire, and the fire when they do.
- `playSfx('ending-fanfare')` in `ending.ts`.

There are also an import line in each of those three files, an export block in `src/audio/index.ts`, and three lines in `src/audio/game-music.ts`. Those lines make the Sound sliders and the mute key (M) work for the new sounds too. All the rest is the new module and its test.

## How it behaves

- No audio object is made when the module loads.
- Nothing plays before the first click or key press. The check is `navigator.userActivation`.
- No sound is made while muted or at volume 0.
- In a test, or in any place with no `AudioContext`, `playSfx` does nothing.
- The ids are a union type (`SfxId`), and `SFX_IDS` lists them.

## How to listen

The dev server runs on port 5179. Open:

http://127.0.0.1:5179/docs/design/sound-hooks/index.html

Press a button. The page has a volume slider and a mute button. The page uses the `sfx.ts` in this folder, so it works before the patch is applied.

## How to apply

From the repo root:

```bash
git apply --check docs/design/sound-hooks/sound-hooks.patch
git apply docs/design/sound-hooks/sound-hooks.patch
npm run check
```

If another patch changed the same lines, `git apply --check` tells you. The hook lines are small, so they are easy to move by hand.

The patch was built on a copy of this repo. In that copy `tsc`, the repo rules and all tests passed. Biome passed on every file of the patch. Biome in the whole copy reports one error in `src/cards/sprites.ts:1123`, which is not part of this change.

## Emma can replace any sound

Each sound is one small function in `sfx.ts`. Emma can rewrite any of them, or change a number, without touching the hooks. The ids and the hook lines stay the same. The ids are the contract.

## Things to decide

- Tony agreed on 2026-12-15: the boss win plays `battle-won` and then `ending-fanfare`; the `cover` event also sounds the detect alarm when a card makes the player lose cover. The sounds are in the game since 2026-12-15 (Emma); the boss win in `src/audio/game-music.ts` plays `enemy-defeated` instead of `battle-won`, so `battle-won` still needs adding.
- Emma, Cameron (lead) and Tony decide together. Nobody has to apply this.
- Cameron (lead): the sounds ignore the calm setting. They do not flash, but say if calm should also quiet them.
