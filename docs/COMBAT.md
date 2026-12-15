# Combat

Owner: **Cameron (lead)**, who owns combat and the UI (see [RESPONSIBILITIES.md](RESPONSIBILITIES.md)).

How a fight works, where its numbers are, and how hard each fight should be. What the fight must look like is in [DESIGN.md](../DESIGN.md#combat).

| File | What it holds |
|---|---|
| `src/combat/combat.json` | The numbers of a fight, the enemies of the run and two stand-in enemies |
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
4. **Recycle.** Swap one card from the hand for a new card, as often as the player wants. The old card goes to the used pile, so each swap costs a card for the rest of the fight (see Card conservation).
5. **End turn.** The attack cards land one at a time, in the order they were placed. Everything an attack card does happens when it lands: its damage, its Cookies, its draw. Then the enemy does the move it showed, and the next turn starts. The turn also ends by itself when its time runs out, and the cards on the stage still land.

## Card conservation

Decided by Cameron (lead) on 2026-12-15, to playtest ([DESIGN.md](../DESIGN.md), D-79). It replaces the rule that the used pile was shuffled back into the draw pile.

- **A used card is gone until the next fight.** A played card and a recycled card go to the used pile, and the used pile never comes back. The next fight starts with the whole deck again.
- **The deck is what a player can do in a fight.** The pile in the rail counts the cards left to draw, and the deck popout shows which cards are used (D-78).
- **Recycling has no limit in a turn.** Its price is the card. It stops when the draw pile is empty.
- **Out of cards is a loss.** When no card is in the hand or the draw pile, no card waits on the stage and no card still does damage over time, the fight is lost. The panel says "OUT OF CARDS", not "CAUGHT", and the enemy does not move first.
- **There is no way to buy the used pile back.** A player who runs out starts the fight again, as after any loss (D-54).
- **The starter deck is twenty cards**, not ten ([CARDS.md](CARDS.md)). Ten cards hold about 30 damage, less than the HP of one enemy of battle 3 of level 1.

A discount or bonus for "your next attack card" is given when its card is placed and used when the next attack card is placed. A status card does not use it or clear it, so what several cards give adds up on that attack card: two PROPHET SPIDERs make it cost 2 less. A cost is never below 0, and what is not used is gone at the end of the turn. A bonus that counts cards "played this turn" counts the cards placed before that card. A card that plays other cards for free does so when it lands.

## Winning and losing

- **Win:** the enemy's HP reaches 0.
- **Lose:** Cover reaches 0, or the cards run out (see Card conservation). Cover is the time the player has for each turn, in seconds. It starts at 45. Enemy attacks are detection: each one takes seconds off every later turn, for the rest of the fight. With 0 seconds for a turn, the player is caught.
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
- Enemies have two kinds of move: detect (each later turn is shorter) and shield. The enemies of the run are the ones proposed in [VENDORS.md](VENDORS.md), in `src/combat/combat.json` since 2026-12-15, and a fight draws one from the pool of its stop. VENDORS.md gives no moves for the regular enemies of levels 2 to 4, nor for the EX Switch and the Junos Rat: those entries have `placeholder: true` and stand-in moves inside its ranges ("Harden", "Scan", "Alert"), for Tony to replace. The world boss has no numbers and uses a stand-in enemy.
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

`clearRate(deck, enemy, fights, rng)` in `src/combat/simulate.ts` plays fights with an auto-player and returns the win rate. The auto-player plays its best card for the Bandwidth and uses only the matchups it has found. It does not recycle, because a recycled card is lost. A person finds combos that it does not, and also makes mistakes that it does not, so treat its rate as a guide and check with real players. The auto-player also takes no time to think, and a person does.

`src/combat/simulate.test.ts` fails if the starter deck clears an enemy of the first battle less than 90% of the time.

Measured on 2026-12-15 with card conservation, the twenty-card starter deck and the enemies of VENDORS.md as they are in the game, 1500 runs. A run buys one card or crate after each win in the "Shop" column; the game does not open the shop from the run yet, so "No shop" is what a player meets today.

| | Battles 1 to 4, shop | Battles 1 to 4, no shop | Mini boss |
|---|---|---|---|
| Level 1 | 100% each | 100% each | 0%: caught on turn 8 |
| Level 2 | 100% each | 100% each | 0%: caught on turn 8 |
| Level 3 | 95%, 74%, 86%, 36% | 63%, 73%, 100%, 46% | 0%: caught on turn 7 |
| Level 4 | 35%, 39%, 1%, 2% | 49%, 66%, 0%, 0% | 0%: caught on turn 6 |

- No mini boss can be beaten as VENDORS.md has it. Its detect moves empty the 45 seconds of Cover on a set turn, and no deck deals its HP in that time. This was so before card conservation.
- Levels 1 and 2 have no curve: every regular battle is won.
- In levels 3 and 4 the losses are by time, not by cards. Bandwidth is 2 a turn, and the cards a deck gains from the shop cost more Bandwidth for their damage (Commodity 4.7 damage for a Bandwidth, Targeted 2.9, Advanced 2.7), so a grown deck is slower.

## Waves (proposal)

A proposal of Cameron (lead), 2026-12-15, **for Tony and Cameron (aqua) to read and answer** before it is built. It brings waves back (D-53 had them; the team dropped them on 2026-12-14) so that card conservation is a choice inside a battle, not only a count.

**The shape.** Battle 1 of a level is one wave, battle 2 is two, battle 3 is three and battle 4 is four. The last wave is the new enemy of that battle. Each wave before it is an enemy the player already beat in this level: one drawn from the pool of each earlier battle, in order. Battle 3 of level 1 is an enemy of battle 1 (MX Router, EX Switch or Junos Rat), then one of battle 2 (Mist AP or Mist Moth), then the PTX Dish or the QFX Crawler. A mini boss fights alone. Every enemy has its sprite already.

**The rules between waves.**

- The deck does not come back. The hand, the draw pile, the used pile and the Bandwidth go on to the next wave.
- A card on the stage that did not land, because the enemy fell first, comes back to the hand.
- The next wave starts a new turn: Bandwidth and two cards, as after any turn. The enemy that fell does not move.
- Cover starts again at 45 for each wave: a new enemy has not seen the player. Matchups start hidden for each wave.
- A returning enemy has half the HP it had in its own battle. The player knows its weak spot from before, but the game still hides it (intel does not carry over).
- The rail shows the waves of the battle as a row of marks, the coming ones dark. Port Scanner, and any card that reveals weak spots, also shows the next wave: its enemy and its weak spot. This gives hidden matchups a use across waves: hold the card the next enemy is weak to.
- A loss starts the battle again at wave 1 (D-54).

**The numbers that reach the difficulty targets.** The table is the auto-player's first try at each battle, 2000 runs, with a deck that buys one card or crate after each win. HP is the mean of a pool. To get there, three things change besides the waves:

- The HP of a battle is set by what a deck of that point can deal, not by the HP of VENDORS.md. The HP of a mini boss goes down (70, 90, 110, 130 to about 43, 64, 90, 73).
- Detect moves are smaller: regular enemies 0.8 of VENDORS.md in level 3 and 0.7 in level 4; mini bosses 0.6, 0.5, 0.45 and 0.4 by level.
- Bandwidth is 3 a turn in levels 3 and 4, not 2. Without it a grown deck cannot be played in time, and no HP reaches the targets.

| Battle | Waves | HP of each wave | HP in all | Target | Shop | No shop | Turns | Lost by cards / by time |
|---|---|---|---|---|---|---|---|---|
| 1-1 | 1 | 42 | 42 | 95% | 100% | 100% | 5.5 | 0% / 0% |
| 1-2 | 2 | 16 + 35 | 51 | 93% | 93% | 78% | 7 | 7% / 0% |
| 1-3 | 3 | 10 + 11 + 24 | 44 | 90% | 94% | 73% | 7.8 | 6% / 0% |
| 1-4 | 4 | 8 + 9 + 10 + 22 | 49 | 88% | 88% | 49% | 8.8 | 12% / 0% |
| 1-MB | 1 | 43 | 43 | 80% | 80% | 3% | 9.1 | 20% / 0% |
| 2-1 | 1 | 52 | 52 | 90% | 92% | 50% | 8.6 | 8% / 0% |
| 2-2 | 2 | 17 + 36 | 54 | 88% | 90% | 32% | 9.4 | 10% / 0% |
| 2-3 | 3 | 13 + 14 + 29 | 55 | 85% | 87% | 9% | 10.2 | 13% / 0% |
| 2-4 | 4 | 10 + 11 + 12 + 25 | 58 | 82% | 85% | 3% | 11 | 15% / 0% |
| 2-MB | 1 | 64 | 64 | 72% | 77% | 0% | 9.8 | 4% / 19% |
| 3-1 | 1 | 74 | 74 | 85% | 87% | 0% | 8.3 | 13% / 0% |
| 3-2 | 2 | 25 + 53 | 79 | 82% | 82% | 0% | 9.8 | 18% / 0% |
| 3-3 | 3 | 21 + 22 + 46 | 88 | 78% | 79% | 0% | 10.5 | 21% / 0% |
| 3-4 | 4 | 14 + 15 + 16 + 33 | 80 | 75% | 76% | 0% | 10.7 | 24% / 0% |
| 3-MB | 1 | 90 | 90 | 65% | 67% | 0% | 11.2 | 12% / 21% |
| 4-1 | 1 | 79 | 78 | 80% | 83% | 0% | 9.8 | 2% / 15% |
| 4-2 | 2 | 34 + 76 | 109 | 76% | 77% | 0% | 12.2 | 20% / 3% |
| 4-3 | 3 | 21 + 24 + 49 | 93 | 72% | 75% | 0% | 13 | 23% / 2% |
| 4-4 | 4 | 17 + 19 + 20 + 41 | 98 | 68% | 67% | 0% | 13.4 | 31% / 2% |
| 4-MB | 1 | 73 | 73 | 58% | 60% | 0% | 11.2 | 0% / 40% |

- "No shop" is the twenty-card starter deck alone. It stops in level 2. The shop is now what carries a run, which is the curve Cameron (lead) asked for; it also means **the run must open the shop** before this can be played.
- In levels 1 to 3 a battle is lost by cards, so conservation is the pressure. The mini bosses of levels 2 to 4 are still lost by time more than by cards.
- Battle 1 of level 1 is 100% at any HP that fits one wave. Keep the HP of VENDORS.md there (20 to 24): it is the first fight of the game.

**Questions.**

| # | Question | For |
|---|---|---|
| W-1 | Is the shape right: one more wave each battle, older enemies first, the new enemy last, the mini boss alone? | Tony |
| W-2 | The HP above replaces the HP of VENDORS.md, and returning enemies have half. Are these the numbers to playtest, or does Tony set his own against the same targets? | Tony |
| W-3 | Should Cover start again at each wave, as proposed, or go on through the battle? Going on is harder and makes the detect moves of early waves matter. | Tony, Cameron (lead) |
| W-4 | Bandwidth 3 a turn from level 3: is this the fix, or do the costs of the rarer cards come down? | Cameron (aqua), Cameron (lead) |
| W-5 | The turn bonus pays by the turn a fight is won on (under 4, 6, 8). A battle of four waves takes 9 to 13 turns. Do the rings grow with the waves, or is the bonus paid for each wave? | Cameron (aqua) |
| W-6 | Is the starter deck right at twenty cards, each card of the old deck twice, or does it get a new mix? | Cameron (aqua) |
| W-7 | D-59 paid a Cookie drop after each wave. Does that come back with the waves? | Cameron (aqua) |


## Open questions

None. Tony answered the last two in [DESIGN.md](../DESIGN.md): the difficulty
targets are the starting values for the first playtest (D-55), and a regular
battle is three waves of one to four enemies (D-53).

Open: the questions W-1 to W-7 of the waves proposal above.

Not built yet: `src/combat/fight.ts` has one enemy and no waves. A loss still
ends the fight screen with "Caught" and does not start the battle again
(D-54). Cookies do not drop after each wave (D-59).
