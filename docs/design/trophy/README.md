# The trophy card

A proposal by Cameron (aqua), 2026-12-15. The win screen belongs to Tony, so Tony decides. Tony agreed on 2026-12-15, and the card is on the win screen since 2026-12-15 (`6298c89`).

The player who beats Hsiawen Hull gets a trophy: a card of him, drawn from his half-machine stage. It is not one of the 54 cards of the set. It is never sold, pulled from a crate or played, so it is not in `cards.json`. It has its own gold rarity, Trophy, and no cost or damage.

The card is already in the game code (`src/cards/trophy.ts`, `src/cards/trophy-art.ts`). You can see it at the end of the card gallery: `npm run dev`, then open `/src/cards/preview.html?scale=2`.

## On the win screen

`trophy.patch` shows the card on the win screen of `src/boss/ending.ts`, once every line has been said. It sits to the right of the text, with a gentle bob, a foil shine and the label TROPHY WON. `win-screen.png` is how it looks.

Done: with Tony's OK, the trophy is on the win screen in `src/boss/ending.ts` (2026-12-15). The patch is kept for the record.
