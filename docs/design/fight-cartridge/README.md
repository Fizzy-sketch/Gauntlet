# Cartridge cards in the fight hand

A proposal by Cameron (aqua), 2026-12-15. `src/ui/fight-card.ts` belongs to Cameron (lead), so he decides.

The hand of the fight draws its own plain card, so the cartridge design (D-81) never shows in a fight.
`drawCompactCard` in `src/cards/card-art.ts` is the cartridge at the size of the fight card, 76x96: the casing,
the screen with the scene and the character, the damage type, the name plate, and the family on the rarity
stripe. The top corners stay free for the cost and damage of the fight.

`fight-card.patch` makes `drawFightCard` draw it. The cost, damage, arrows, matchup mark, queue number and the
dim of a card you cannot pay for are unchanged; the mark and the number sit in the corners of the new screen
(`COMPACT_SCREEN`).

| Now | With the patch |
|---|---|
| ![](before.png) | ![](after.png) |

Apply it with `git apply docs/design/fight-cartridge/fight-card.patch`. With it, the full check passes.
