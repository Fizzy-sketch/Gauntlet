# Player avatar (proposal)

This is a proposal for the player character in a fight. Nothing in the game uses it yet.

## What it is

- An original red-team hacker in a festive red hoodie with a Santa bobble.
- The hacker holds a glowing cyan laptop. The look is gender-neutral.
- The hacker sits on the floor, typing, with the laptop glowing on their face.
- The art is 103 by 128 pixels, two to a game pixel, so it fills 52 by 64 game pixels. It uses only game palette colors.
- The concept image was made first. Each pixel was then matched to its nearest palette color, which keeps the face and the outlines. The dark tones below the hands are lifted one step and a thin outline runs around the figure, so the legs do not sink into the dark background.

## Files

- `avatar-art.ts`: the pixel art. `AVATAR_ROWS` holds the rows. `AVATAR_INK` maps each letter to a color.
- `preview.ts` and `index.html`: a page that draws the avatar big on the dark background.
- Open the page with `npm run dev` at `/docs/design/player-avatar/index.html`.

## The idle animation

- The whole figure bobs at 0.4 Hz, as one piece. These values come from `idle` in `design/tokens.json`.
- The laptop glow pulses.
- With reduced motion on, everything holds still.

## Where it could go

In the fight screen, on the left rail, above Cover. It would show who the player is next to the Cover and health readouts. It could also react to hits and wins.

## Who decides

Cameron (lead) owns the fight screen. Cameron (lead) decides if, where and how this avatar is used. Cameron (aqua) made this proposal only.
