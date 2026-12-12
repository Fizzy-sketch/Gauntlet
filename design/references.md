# References

What we looked at to write [DESIGN.md](../DESIGN.md), and what to take from
each. This file is a reading list. It is not a rulebook: if something here
disagrees with DESIGN.md, DESIGN.md wins.

Every link was opened on 2026-12-11. The "take" and "leave" notes are our own
reading of each game, not claims made by its developers.

Look, do not lift. No screenshots, sprites, fonts, shaders or sounds from any
of these go into the repo.

## Balatro, the soul

| Source | What it is |
| --- | --- |
| [playbalatro.com](https://www.playbalatro.com/) | The official site. Watch the trailer with the sound on. |
| [Balatro on Wikipedia](https://en.wikipedia.org/wiki/Balatro) | Development history. Built by one person in Lua with the LÖVE framework. |
| [LocalThunk AMA on r/Games](https://www.reddit.com/r/Games/comments/1bdtmlg/ama_i_am_localthunk_developer_and_artist_for/) | The developer answering questions about the art, the CRT look and the "juice". |
| [localthunk.com](https://localthunk.com/) | The developer's own blog. |
| [Balatro: Juicy Feedback in a Poker Roguelike](https://blakecrosley.com/guides/design/balatro) | A third-party design breakdown: the juice stack, sequential triggers, shake as information, color as a label. |
| [m6x11 by Daniel Linssen](https://managore.itch.io/m6x11) | The pixel font family Balatro's text is associated with. We use different fonts on purpose. |

**Take**

- Feedback is the product. The math under Balatro is a spreadsheet; the
  motion, numbers, shake and sound are what make it a game.
- Effects trigger one at a time, in order, each with its own beat. That
  sequence is the tutorial.
- Cards behave like objects: they hover, tilt, lift and cast shadows.
- Two or three saturated colors carry fixed meanings on a muted background.
- One CRT layer over everything, menus included, makes it one picture.
- A reaction is sized to the event. Shake tells you the hand was big before
  you read the number.

**Leave**

- The poker felt, the jokers, the chip and mult vocabulary, and its exact
  colors and font. Those are Balatro's identity, not ours.
- Card faces that are only art with no numbers. Our cards need cost and
  damage on the face.

## Other games

| Game | Take | Leave |
| --- | --- | --- |
| [Slay the Spire](https://store.steampowered.com/app/646570/Slay_the_Spire/) | Enemy intent shown before it happens. A map that shows the whole run. | Long rules text on the card face. Smooth vector art. |
| [Inscryption](https://store.steampowered.com/app/1092790/Inscryption/) | An opponent with presence. A boss that reaches out of the game and touches the interface. | The horror tone and the dark, hard-to-read table. |
| [Loop Hero](https://store.steampowered.com/app/1282730/Loop_Hero/) | A strict, small palette. Dark pixel art that still reads. | Tiny text. |
| [Into the Breach](https://store.steampowered.com/app/590380/Into_the_Breach/) | Perfect information. Every threat is telegraphed and nothing surprises you unfairly. | The grid tactics layout. |
| [Luck be a Landlord](https://store.steampowered.com/app/1404850/Luck_be_a_Landlord/) | One of Balatro's own inspirations. Proof that simple pixel art plus clear payout feedback is enough. | The slot-machine framing. |
| [Vampire Survivors](https://store.steampowered.com/app/1794680/Vampire_Survivors/) | The chest opening: a reward ritual that escalates with the size of the prize. | Its length. Ours is skippable and short. |
| [Hacknet](https://store.steampowered.com/app/365450/Hacknet/) | Terminal interface as the world, not as decoration. | Typing commands. Green-on-black everything. |
| [Null Signal Games (Netrunner)](https://nullsignal.games/) | A cyber card game with attackers against defenses. Good at giving abstract security ideas a physical look. | Dense card text and an illustrated, non-pixel style. |

## Game feel

- [Juice it or lose it](https://www.youtube.com/watch?v=Fy0aCDmgnxg), a talk by Martin Jonasson and Petri Purho. The same game with and without feedback.
- [The art of screenshake](https://www.youtube.com/watch?v=AJdEqssNZ-U), a talk by Jan Willem Nijman. Hit-stop, shake and impact, added one step at a time.
- [easings.net](https://easings.net/). Pictures of every easing curve. Our curves are in DESIGN.md; use this to see what they look like.

## Pixel art craft

- [Resurrect 64 on Lospec](https://lospec.com/palette-list/resurrect-64), by Kerrie Lake. Our master palette.
- [Lospec pixel art tutorials](https://lospec.com/pixel-art-tutorials). A large indexed collection.
- [Pedro Medeiros (saint11) tutorials](https://saint11.art/blog/pixel-art-tutorials/). Short animated lessons on shading, outlines and animation.
- [MDN: crisp pixel art look](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look). How to scale a canvas without blur.
- Editors: [Aseprite](https://www.aseprite.org/) (paid) and [Piskel](https://www.piskelapp.com/) (free, in the browser). Both can load `design/palette/gauntlet-64.png`.

## Fonts

- [Departure Mono](https://departuremono.com/), by Helena Zhang. [Source](https://github.com/rektdeckard/departure-mono). SIL Open Font License 1.1.
- [Jersey 15](https://fonts.google.com/specimen/Jersey+15), by Sarah Cadigan-Fried. [Source](https://github.com/scfried/soft-type-jersey). SIL Open Font License 1.1.

Both license files are in `design/fonts/`. The OFL allows bundling the fonts
with the game as long as the license file ships with them.

## The security side

- [MITRE ATT&CK](https://attack.mitre.org/) and its [groups list](https://attack.mitre.org/groups/). The matrix is a visual motif worth borrowing: a grid of cells that light up.
- [docs/CARDS.md](../docs/CARDS.md). The naming system and the sources for every card. Art must not use the vendor artwork those sources contain.
- [cool-retro-term](https://github.com/Swordfish90/cool-retro-term). A terminal that imitates old CRT screens. Good for seeing scanlines, curvature and bloom at different strengths.
- [16colo.rs](https://16colo.rs/). An archive of ANSI and BBS art. The original look of the underground this game is about.

## Accessibility

- [WCAG: contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Where 4.5:1 and 3:1 come from.
- [WCAG: three flashes](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html). Where the flash limit comes from.
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion). How the browser reports the setting.
- [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/). A checklist written for games.

## Formats

- [DESIGN.md](https://github.com/google-labs-code/design.md). The format our DESIGN.md follows. `npx @google/design.md lint DESIGN.md` checks it.
