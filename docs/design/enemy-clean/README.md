# Cleaner enemies

A proposal by Cameron (aqua), 2026-12-15. The enemy art is baked by Cameron
(lead), so the swap is his to make.

Each enemy was redrawn with Higgsfield from its own picture: the same pose,
outline, size and colors, but with flat, clean shading and a crisp edge
instead of the noisy, smudged texture. Then it was turned back into pixels at
its own size (144 or 192) in the colors of the game.

![Before (left) and after (right) for each enemy](before-after.png)

## The files

- `sprites/<enemy>-<size>x<size>.png`: one picture per enemy, the same name
  and size as in `src/ui/enemy-art`. They can replace those files one for
  one; the manifest does not change.
- `before-after.png`: each enemy, the baked picture on the left and the
  cleaner one on the right.

## Notes

- The final boss is not here. Its art is Tony's, and two of its stages show
  a real person's face.
- Storyline and SecOps keep a faint glow around the body from the redraw.
- The animations in `docs/design/enemy-anim` were made from the old
  pictures. Their first and last frames are the old picture; swap those for
  the new one when the new pictures go in.
