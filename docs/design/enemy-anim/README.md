# Enemy animations

A proposal by Cameron (aqua), 2026-12-15. The fight screen belongs to Cameron
(lead), and the final boss belongs to Tony, so they decide.

Every enemy gets four animations, made from its own picture in
`src/ui/enemy-art` with Higgsfield video (Seedance 2.5). Each video was cut
into frames and turned back into pixel art at the enemy's own size, in the
colors of the enemy and the game.

| Animation | Frames | What the player sees |
| --- | --- | --- |
| idle | 16 | A loop while the enemy waits. Machines blink and hum, creatures breathe. |
| attack | 12 | The enemy lunges or fires, then returns to its pose. |
| hit | 8 | A flinch and a white flash when a card hits it. |
| defeat | 16 | Machines short-circuit and blow up. Creatures flee off screen. Mini bosses and mechs crack and shatter. |

Idle, attack and hit start and end on the enemy's own picture, so they can
start and stop at any time without a jump. Defeat ends on an empty frame.

## The files

- `sheets/<enemy>-<animation>.png`: the frames in one row, left to right.
  A frame is as wide as the enemy: 144 pixels, or 192 for the big ones.
- `anims.json`: the size of each enemy and a suggested speed for each
  animation (`frameMs` per frame, `holdMs` before it repeats in the preview).
- `preview.ts` and `index.html`: every enemy and its four animations.
  Run `npm run dev`, then open `/docs/design/enemy-anim/index.html`.
  Add `?enemy=fortiworm` for one enemy and `?scale=2` to enlarge.

## The final boss

Done: with Tony's OK, the idle, attack and hit sheets play in the machine stage (`src/boss/final-boss.ts`, sheets in `src/boss/anim`). The defeat stays the crumble of the fight screen.

`hsiawen-hull-3` is the third stage of the final boss, the full machine:
eye lasers for the attack, and it shatters on defeat. Only the third stage
is animated. The first two stages show a photo of a real person's face, and
we do not make AI video of a real face without that person's OK. Tony agreed
on 2026-12-15 to this animation for the final boss; stages 1 and 2 still
wait for that person's own OK.
