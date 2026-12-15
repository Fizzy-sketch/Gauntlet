# Combat

Owner: **Cameron (lead)**, who owns combat and the UI (see [RESPONSIBILITIES.md](RESPONSIBILITIES.md)).

How a fight works, where its numbers are, and how hard each fight should be. What the fight must look like is in [DESIGN.md](../DESIGN.md#combat).

| File | What it holds |
|---|---|
| `src/combat/combat.json` | The numbers of a fight, and stand-in enemies |
| `src/combat/fight.ts` | The rules. It draws nothing and reports each change as an event |
| `src/combat/abilities.ts` | What each card ability does, by the ability id in `cards.json` |
| `src/combat/log.ts` | One sentence for each event, for the log and for screen readers |
| `src/combat/simulate.ts` | An auto-player that measures how often a deck beats an enemy |
| `src/ui/battle-screen.ts` | The fight screen. See it at `/src/ui/preview.html` |

All numbers are starting values for playtesting.

## A turn

The team changed the turn on 2026-12-14 ([DESIGN.md](../DESIGN.md), D-66).

1. **Start of turn.** Gain 2 Bandwidth and draw 2 cards. A fight opens with 3 Bandwidth and 5 cards. The clock of the turn starts.
2. **Place cards on the stage.** Each card costs Bandwidth when it is placed. An earlier card can make a later one cheaper or stronger.
   - A **status card** acts the moment it is placed and deals no damage. The status cards are the ones whose ability has `status: true` in `src/combat/abilities.ts`: Port Scanner, PROPHET SPIDER, SLIPPY SPIDER and ShinyHunters. The stage holds 6 of them.
   - An **attack card** waits on the stage. The stage holds 5 of them. The last one placed can be taken back for its Bandwidth, as long as it is the last card on the stage.
3. **Or hold back.** Unspent Bandwidth stays, up to 8. Unplayed cards stay in the hand, up to 5. A player who ends a turn with 5 cards draws none.
4. **Recycle.** Once a turn, swap one card from the hand for a new card. The old card goes to the used pile.
5. **End turn.** The attack cards land one at a time, in the order they were placed. Everything an attack card does happens when it lands: its damage, its Cookies, its draw. Then the enemy does the move it showed, and the next turn starts. The turn also ends by itself when its time runs out, and the cards on the stage still land.

When the draw pile is empty, the used pile is shuffled into it.

A discount or bonus for "your next attack card" is given when its card is placed and used when the next attack card is placed. A status card does not use it or clear it, so what several cards give adds up on that attack card: two PROPHET SPIDERs make it cost 2 less. A cost is never below 0, and what is not used is gone at the end of the turn. A bonus that counts cards "played this turn" counts the cards placed before that card. A card that plays other cards for free does so when it lands.

## Winning and losing

- **Win:** the enemy's HP reaches 0.
- **Lose:** Cover reaches 0. Cover is the time the player has for each turn, in seconds. It starts at 45. Enemy attacks are detection: each one takes seconds off every later turn, for the rest of the fight. With 0 seconds for a turn, the player is caught.
- **The deck carries over.** A fight does not change the deck. The same deck goes to the next fight.
- **Turn bonus.** A win pays more Cookies the fewer turns it took, in rings: a win on a turn under 4 pays the most, then under 6, then under 8, and a slower win pays no bonus. The rail shows what a win on the current turn would pay. The rings and amounts are in `src/economy/economy.json` (`rewards.turnBonus`) and belong to Cameron (aqua). `fightResult` gives the turn. The fight screen takes the level as `BattleOptions.level` and uses the amounts of level 1 without it; the run passes it. This replaced the pay for cards left in hand and unspent Bandwidth on 2026-12-15, because that pay rewarded stalling.
- **Payout.** The fight screen does not pay. It takes a `pay` callback (`BattleOptions.pay`), calls it once when the fight is won, and shows the receipt it returns. In the run (`src/levels/run-screens.ts`) the callback is `payWin` of `src/shop`: the win pay of the level, a rolled drop, the turn bonus and the Cookies the cards earned. A stop that was already paid pays the repeat share of that sum. The run keeps the Cookies; a new run starts them again. The shop does not open from the run yet, so the Cookies cannot be spent there.
- **End panel.** The end of a fight is drawn by `src/ui/outcome-panel.ts`, in pictures and not sentences (DESIGN.md, D-71). A win shows the turns as cells on a track, grouped by ring with the amount of each ring and a marker on the turn of the win; one tile for each source of Cookies (Win, Drop, Speed, Cards); the total, which counts up; the Cookies in the bank; and a "REPLAY 25%" chip for a stop that was already paid. A loss shows the name of the enemy and its HP bar with what was left. The two panels show the turn and the hourglass with the seconds a turn had left. Without a `pay` callback, as in a test, a win shows the Speed and Cards tiles only.

## Matchups

Each enemy is weak to some damage types (double damage) and resists some (half damage, rounded up).

- Matchups start hidden. The player finds one with the first hit of that type, or with a card that reveals weaknesses, such as Port Scanner.
- The Bandwidth cost of a card is never hidden.
- Intel does not carry over. Every fight starts with all matchups hidden, also against an enemy the player has met before. Decided by Cameron (lead) on 2026-12-13: keeping it would undo the point of hiding it.

## Not built yet

- A fight has one enemy. "Hits all enemies" does nothing.
- Enemies have two kinds of move: detect (each later turn is shorter) and shield. Real enemies and their moves belong to Tony.
- BEAR combo: each BEAR after the first in a turn gets +3. The first BEAR does not, because it has already landed.

## Difficulty targets

This part is a proposal from Cameron (lead). Levels belong to Tony, so Tony decides it.

A run is four levels of five battles, then the boss ([DESIGN.md](../DESIGN.md), D-34). Each fight gets a target clear rate: how often a player who plays sensibly wins it. The rate falls inside a level, and each level starts lower than the level before.

| | Battle 1 | Battle 2 | Battle 3 | Battle 4 | Mini boss |
|---|---|---|---|---|---|
| Level 1 | 95% | 93% | 90% | 88% | 80% |
| Level 2 | 90% | 88% | 85% | 82% | 72% |
| Level 3 | 85% | 82% | 78% | 75% | 65% |
| Level 4 | 80% | 76% | 72% | 68% | 58% |
| World boss | 50% | | | | |

- The first fight of the game is 95%. A new player should win it and learn the rules.
- Battle 1 of a level is easier than the mini boss before it, so a win at a mini boss is followed by a breath.
- A fight is tuned with the enemy's HP, its moves and the player's Cover. The simulations showed that drawing fewer cards does not make a fight harder in a fair way: the player runs out of cards before the enemy runs out of HP.
- The rates assume the deck a player is likely to have at that point. The shop decides that, so Cameron (aqua) and Tony set these numbers together.

### How to measure

`clearRate(deck, enemy, fights, rng)` in `src/combat/simulate.ts` plays fights with an auto-player and returns the win rate. The auto-player plays its best card for the Bandwidth, uses only the matchups it has found, and recycles a card it knows is resisted. A person finds combos that it does not, and also makes mistakes that it does not, so treat its rate as a guide and check with real players.

`src/combat/simulate.test.ts` fails if the starter deck clears the entry stand-in fight less than 90% of the time.

Measured on 2026-12-14 with the rules of D-66, 2000 fights each:

| Deck | Enemy | Clear rate | Turns | Cover left | Cards left in hand |
|---|---|---|---|---|---|
| Starter deck (10 cards) | Packet Filter stand-in | 100% | 4.7 | 27 | 1.5 |
| Starter deck (10 cards) | Web App Firewall stand-in | 100% | 6.3 | 19 | 1.3 |

With 45 seconds of Cover the stand-in enemies never catch the auto-player, so their detect moves are too small for the targets above. The auto-player also takes no time to think, and a person does. The amounts of the detect moves need a playtest with people.

## Open questions

None. Tony answered the last two in [DESIGN.md](../DESIGN.md): the difficulty
targets are the starting values for the first playtest (D-55), and a regular
battle is three waves of one to four enemies (D-53).

Not built yet: `src/combat/fight.ts` has one enemy and no waves. A loss still
ends the fight screen with "Caught" and does not start the battle again
(D-54). Cookies do not drop after each wave (D-59).
