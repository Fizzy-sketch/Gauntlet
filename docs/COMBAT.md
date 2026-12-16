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
- **Out of cards is a loss.** When no attack card is in the hand or the draw pile, no card waits on the stage and no card still does damage over time, the fight is lost. Status cards do not count: they deal no damage, so a hand of status cards alone is out of cards (since 2026-12-16; before, that hand kept the fight going until the Cover ran out and the panel said "CAUGHT"). The panel says "OUT OF CARDS", not "CAUGHT", and the enemy does not move first.
- **There is no way to buy the used pile back.** A player who runs out starts the fight again, as after any loss (D-54).
- **The starter deck is twenty cards**, not ten ([CARDS.md](CARDS.md)). Ten cards hold about 30 damage, less than the HP of one enemy of battle 3 of level 1.

### The deck and the inventory

Decided by Cameron (lead) on 2026-12-16, to playtest ([DESIGN.md](../DESIGN.md), D-85). Before, every card a player got was added to the deck, so the deck grew through the run.

- **The deck is twenty cards**, always (`player.deckSize` in `src/combat/combat.json`). A run starts with the starter deck as the deck.
- **A new card goes to the inventory**, from the shop, a crate or the orb. It is in no fight until the player puts it in the deck.
- **The player swaps one card for one card**, in the deck popout of the world map: a press on a card of the deck and a press on a card of the inventory, in any order. Enter or Space does the same for the card in focus. The deck cannot be changed during a fight.
- **A sold card leaves the deck.** When a card of the deck is no longer owned, its place is filled from the inventory, cards of the starter deck first.
- The rule is `fitDeck` and `inventoryOf` in `src/combat/loadout.ts`. The run keeps the chosen deck and saves it (`deck` in the saved progress); a save from before starts with the starter deck.

Measured before it was built, 1,000 whole runs for each way of spending, first try at each stop, of 20 stops won: 15.5 with the growing deck and Market only; with twenty cards 14.6 when the deck holds the cards with the most damage for a Bandwidth, 10.7 with the cards of the most damage, and 8.8 with the rarest cards. Battles 3 and 4 of a level are lost more often, by cards; the mini bosses of levels 3 and 4 are won more often. `wholeRun` of `src/economy/whole-run.ts` still plays the growing deck.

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

## Enemy moves

Built on 2026-12-16 by Cameron (lead), from the review of the enemies ([DESIGN.md](../DESIGN.md), D-90). Before, an enemy had two kinds of move, detect and shield, and 34 of the 36 enemies opened with a shield.

An enemy makes one move after the player's cards land, and goes through its list in order. The kinds are `moveKinds` in `src/combat/combat.json`.

| Kind | What the enemy does | What it costs the player | How a player answers |
|---|---|---|---|
| Detect n | Finds the player | n seconds off every later turn of the battle | Win fast, or play a card that makes a detection find less |
| Shield n | Puts up a block | The next n damage is blocked | A card that goes through shields, or one that destroys the shield |
| Throttle n | Cuts the connection | n less Bandwidth at the start of the next turn | Spend the Bandwidth first; keep a cheap card |
| Decoy | Puts up a false target | The next attack card that lands deals no damage and is used. What the card does besides its hit still happens. A card that goes through shields goes through the decoy and leaves it up | Place the weakest attack card first |
| Lock | Writes a rule against what hurt it | The damage type that dealt the most damage this turn cannot be played next turn. Status cards are not locked. With no hit this turn, nothing is locked | Keep cards of two types |
| Heal n | Repairs itself | The enemy gets n HP back, never above the HP it started with | Finish it in one turn, or hold the cards until after the heal |
| Trace n | Watches each action | n seconds for each card placed this turn, status cards too. It is a detection: a card that makes a detection find less works on it | Place one or two strong cards that turn |

- **A detect or a trace takes time, a shield, a decoy or a heal takes cards, and a lock takes neither.** Battles 3 and 4 of levels 1 and 2 are lost by cards, and levels 3 and 4 are lost by time, so the kind of a move decides where it is hard.
- **What a move leaves behind ends with its enemy.** When the next enemy of a battle steps in, no decoy, lock or throttle is left.
- **What the screen shows.** The chip of a move has its own icon and colour (D-84, D-90). A decoy that waits is an icon on the plate of the enemy. A locked card is dark and has a lock on it. The faint dots of the Bandwidth pips, which are the Bandwidth of the next turn, are fewer after a throttle. The blinking end of the time bar grows with each card placed before a trace. Intel lists each move the enemy has made, with what it does.
- **Three kinds were looked at and not built.** A move that uses up the dearest card of the hand won battle 4 of level 2 in 8% of the tries. A move that ends all damage over time did nothing in most fights, because 9 cards deal damage over time. A move that takes the weak spot away asks the same question as a lock, and it changes a matchup the player has just found.
- **The types and moves of each enemy** are in [VENDORS.md](VENDORS.md), Types and moves.

## Not built yet

- The enemies of the run are the ones proposed in [VENDORS.md](VENDORS.md), in `src/combat/combat.json` since 2026-12-15, and a fight draws one from the pool of its stop. Since 2026-12-16 every enemy has moves with names of its own (see Enemy moves). An entry with `placeholder: true` has moves that Tony has not confirmed yet. The world boss is Hsiawen Hull, the entry `hsiawen-hull`, in the game since 2026-12-15 with the numbers of VENDORS.md.
- BEAR combo: each BEAR after the first in a battle gets +4. PANDA: after the first PANDA of a battle, the damage over time of a PANDA lasts 1 more turn. CHOLLIMA: with two or more played in a battle, each enemy that falls pays 25 Cookies. These three count the cards played in the whole battle since 2026-12-15, because a turn rarely has the Bandwidth for two of them.
- JACKAL combo: each JACKAL after the first in a turn gets +2, in the same way.
- SPIDER combo: +1 for each SPIDER that has already landed this turn, and no more than +3.
- KITTEN combo: while a KITTEN is on the stage, a Phish card costs 1 less.
- AI combo: while an AI card is on the stage, another AI card costs 1 less.
- TOOL combo: when the second TOOL of a turn lands, the player draws 1 card. A status TOOL counts.
- These six were tuned by Cameron (aqua) on 2026-12-15, with the OK of Cameron (lead) for the change in `fight.ts`.

## Difficulty targets

This part is a proposal from Cameron (lead). Levels belong to Tony, so Tony decides it. Tony agreed on 2026-12-15.

A run is four levels of five battles, then the boss ([DESIGN.md](../DESIGN.md), D-34). Each fight gets a target clear rate: how often a player who plays sensibly wins it. The rate falls inside a level, and each level starts lower than the level before.

| | Battle 1 | Battle 2 | Battle 3 | Battle 4 | Mini boss |
|---|---|---|---|---|---|
| Level 1 | 100% | 95% | 90% | 85% | 80% |
| Level 2 | 90% | 85% | 80% | 75% | 70% |
| Level 3 | 80% | 75% | 70% | 65% | 60% |
| Level 4 | 70% | 65% | 60% | 55% | 50% |
| World boss | 20% to 30% | | | | |

Cameron (lead) made the curve harsher on 2026-12-15: each level now falls 20 points and starts 10 below the level before (100 to 80, 90 to 70, 80 to 60, 70 to 50). The first and the last rate of a level are his; the steps between are even. The curve before was 95 to 80, 90 to 72, 85 to 65 and 80 to 58. On the same day he gave the world boss a rate of its own, 20% to 30% in place of 50%: the last fight should ask for the best planning and play a player has, and some luck with the cards.

- The first fight of the game is 100%. A new player should win it and learn the rules.
- Battle 1 of a level is easier than the mini boss before it, so a win at a mini boss is followed by a breath.
- A fight is tuned with the enemy's HP, its moves and the player's Cover. The simulations showed that drawing fewer cards does not make a fight harder in a fair way: the player runs out of cards before the enemy runs out of HP.
- The rates assume the deck a player is likely to have at that point. The shop decides that, so Cameron (aqua) and Tony set these numbers together.

### How to measure

`clearRate(deck, enemy, fights, rng)` in `src/combat/simulate.ts` plays fights with an auto-player and returns the win rate. The auto-player plays its best card for the Bandwidth and uses only the matchups it has found. Since 2026-12-16 it answers two enemy moves: its weakest attack card goes first into a decoy, and before a trace it places only a card that deals at least three times the seconds the trace takes for it. It does not recycle, because a recycled card is lost. A person finds combos that it does not, and also makes mistakes that it does not, so treat its rate as a guide and check with real players. The auto-player also takes no time to think, and a person does.

`src/combat/simulate.test.ts` fails if the starter deck clears an enemy of the first battle less than 90% of the time.

Measured on 2026-12-15 with card conservation, the twenty-card starter deck and the enemies of VENDORS.md as they are in the game, 1500 runs. A run buys one card or crate after each win in the "Shop" column; the game does not open the shop from the run yet, so "No shop" is what a player meets today.

| | Battles 1 to 4, shop | Battles 1 to 4, no shop | Mini boss |
|---|---|---|---|
| Level 1 | 100% each | 100% each | 0%: caught on turn 8 |
| Level 2 | 100% each | 100% each | 0%: caught on turn 8 |
| Level 3 | 95%, 74%, 86%, 36% | 63%, 73%, 100%, 46% | 0%: caught on turn 7 |
| Level 4 | 35%, 39%, 1%, 2% | 49%, 66%, 0%, 0% | 0%: caught on turn 6 |

- No mini boss can be beaten as VENDORS.md has it. Its detect moves empty the 45 seconds of Cover on a set turn, and no deck deals its HP in that time. This was so before card conservation.
- The world boss, Hsiawen Hull, cannot be beaten either: 0% with the starter deck and with the deck of a whole run of shop visits (100 runs each of market buys and of crates, 20 fights each). His detect moves (10, 13, 16, 20) catch the player on turn 5, and those decks deal about 5 damage a turn to his 200 HP. With the auto-player and the cards of today, the target of 20% to 30% is met near 100 HP and detect moves of 2, 3, 3 and 4 (20% to 24%, a fight of about 19 turns); 120 HP with 2, 2, 3, 3 gives 16%. His numbers are not changed: they wait for the review of the cards and the mini bosses; Tony agreed on 2026-12-15 that they wait for that review.
- Levels 1 and 2 have no curve: every regular battle is won.
- In levels 3 and 4 the losses are by time, not by cards. Bandwidth is 2 a turn, and the cards a deck gains from the shop cost more Bandwidth for their damage (Commodity 4.7 damage for a Bandwidth, Targeted 2.9, Advanced 2.7), so a grown deck is slower.

## Waves

**Built on 2026-12-15 by Cameron (lead), to try out; the team agreed to try it.** `src/combat/fight.ts` plays a battle as waves, and `wavesAt(stop)` builds them. What is built differs from the proposal below in one thing: the goal of Cameron (lead) is that **the last enemy of every battle has its HP of [VENDORS.md](VENDORS.md)**, so no HP of an enemy was changed. The levers are in `waves` of `src/combat/combat.json`:

- `share`: the part of its HP a returning enemy fights with, by level, for battles 2, 3 and 4. Level 1: 1, 0.9, 0.65. Level 2: 1, 1, 0.85. Level 3: 1, 1, 0.75. Level 4: 1, 0.7, 0.45.
- `coverBack`: 10 seconds for each enemy that falls, never above a full turn.
- Detect moves are scaled in `combat.json` against VENDORS.md. Since 2026-12-16, with the enemy moves and the deck of twenty cards: regular enemies 1.6 in level 3 and 1.5 in level 4; mini bosses 1.2, 1.3, 0.85 and 0.45 by level. Before: 1.4 and 1.1; 1.2, 0.82, 0.62 and 0.47.

The rules as built:

- When an enemy falls and another waits, the fallen enemy does not move, the attack cards that had not landed go back to the hand, and the next enemy steps in on a new turn with every matchup hidden again.
- A card that "also hits the next enemy of the battle for half" keeps half of the damage it dealt, rounded up, for the next enemy. It lands when that enemy steps in. On the last wave it does nothing more.
- A card that reveals weak spots also names the next enemy and its weak spots, and they show at once when it steps in.
- The win pays one drop for each wave, and each wave after the first gives every ring of the turn bonus 2 more turns (`turnBonus.perWave` in `src/economy/economy.json`).
- A loss starts the battle again at wave 1, with every matchup hidden again. The panel of a loss names what ran out: CAUGHT for the time of a turn, OUT OF CARDS with the deck at 0 beside the Cover that was left.
- The fight screen shows one mark for each wave above the plate of the enemy.

**Measured on 2026-12-16 with the enemy moves above**, the deck of twenty cards and the mixed shop habit, 3,000 runs, first try at each stop. Three auto-players: one plays its best card for the Bandwidth every turn; one also answers a decoy and a trace, as `src/combat/simulate.ts` now does; one also plans (it holds its hand when a heal would give the damage back, saves Bandwidth for its best card and holds back cards of a resisted type).

| Player | 1-1 | 1-2 | 1-3 | 1-4 | 1-MB | 2-1 | 2-2 | 2-3 | 2-4 | 2-MB | 3-1 | 3-2 | 3-3 | 3-4 | 3-MB | 4-1 | 4-2 | 4-3 | 4-4 | 4-MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Target | 100 | 95 | 90 | 85 | 80 | 90 | 85 | 80 | 75 | 70 | 80 | 75 | 70 | 65 | 60 | 70 | 65 | 60 | 55 | 50 |
| Plays its best card | 100 | 100 | 94 | 89 | 82 | 100 | 100 | 87 | 71 | 75 | 100 | 95 | 68 | 65 | 31 | 100 | 46 | 61 | 47 | 40 |
| Answers the moves | 100 | 100 | 94 | 90 | 85 | 100 | 100 | 90 | 73 | 75 | 100 | 96 | 72 | 67 | 59 | 100 | 63 | 74 | 52 | 52 |
| Plans | 100 | 100 | 94 | 87 | 85 | 100 | 100 | 91 | 74 | 81 | 100 | 97 | 79 | 71 | 85 | 100 | 78 | 85 | 61 | 67 |

- The detect moves are tuned so that the player who answers the moves is near the targets. Which player the targets are for is open (Tony, Cameron (lead)).
- With the enemies of before, the three players were within 14 points of each other at every stop. A plan is now worth 54 points at the mini boss of level 3 and 27 at the mini boss of level 4.
- In levels 1 and 2 the three players still win as often as each other: those battles are lost by cards, and no move rewards a player who saves cards.
- Battles 1 and 2 of each level stay above their targets. No move brings them down: an enemy of battle 1 comes back as the first wave of every later battle of its level, so a harder battle 1 is a harder level. With the detect moves of the regular enemies of level 4 at 2.7 times VENDORS.md, battle 1 was won in 62% of the tries and battle 2 in 25%.
- Battle 3 of level 4 is still easy for a player who answers the moves (74% for a target of 60%). The regular enemies of a level have one scale for all four battles.
- The two enemies of a pool are won about as often as each other: within 7 points for the player who answers the moves, at every pool. Two differences are left, and both are about how a player plays. The Purple Gator pays a plan about 5 to 10 points more than the Purple AI, because holding the hand through its heal is a clear plan. VirusTotal costs the player who does not look 13 points more than SecOps, because it has a decoy and a trace.

**Measured on 2026-12-15, before the enemy moves and the deck of twenty cards** (`wholeRun` of `src/economy/whole-run.ts`, 300 runs, first try at each stop, 72 cards). The auto-player of `src/combat/simulate.ts` plays every card it can each turn and never saves or recycles, so it reads lower than a player who does in levels 3 and 4.

| Habit | 1-1 | 1-2 | 1-3 | 1-4 | 1-MB | 2-1 | 2-2 | 2-3 | 2-4 | 2-MB | 3-1 | 3-2 | 3-3 | 3-4 | 3-MB | 4-1 | 4-2 | 4-3 | 4-4 | 4-MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Target | 100 | 95 | 90 | 85 | 80 | 90 | 85 | 80 | 75 | 70 | 80 | 75 | 70 | 65 | 60 | 70 | 65 | 60 | 55 | 50 |
| Market only | 100 | 100 | 95 | 94 | 82 | 100 | 100 | 99 | 93 | 64 | 100 | 95 | 73 | 62 | 22 | 98 | 68 | 47 | 37 | 18 |
| Mixed | 100 | 100 | 95 | 82 | 86 | 100 | 100 | 94 | 78 | 62 | 100 | 97 | 65 | 52 | 34 | 99 | 68 | 52 | 35 | 27 |
| Holiday Haul | 100 | 100 | 78 | 63 | 79 | 100 | 100 | 83 | 58 | 67 | 100 | 96 | 63 | 48 | 39 | 100 | 67 | 61 | 40 | 28 |
| Nightmare Eclipse | 100 | 100 | 39 | 33 | 51 | 100 | 98 | 41 | 4 | 38 | 100 | 84 | 23 | 10 | 40 | 100 | 62 | 41 | 23 | 38 |
| No shop | 100 | 100 | 40 | 7 | 27 | 100 | 67 | 0 | 0 | 0 | 100 | 4 | 0 | 0 | 0 | 99 | 0 | 0 | 0 | 0 |

- Battles 1 and 2 of each level are above target. Their HP is fixed by the goal, and the measurement of 2026-12-16 above shows that the moves do not bring them down either.
- A player who saves for big crates holds few cards and runs out in battles 3 and 4 of levels 1 and 2. This is open for the team.
- The world boss is not won in any run. Its numbers are not tuned ([VENDORS.md](VENDORS.md), Final boss).

The new kinds of enemy move are built since 2026-12-16 (see Enemy moves).

### The proposal of 2026-12-15

The text below is the proposal as it was written, kept for its questions. Its HP table is not what is built.


A proposal of Cameron (lead), 2026-12-15, **for Tony and Cameron (aqua) to read and answer** before it is built. Cameron (lead) gave his own answers to the questions on the same day; they are in the table at the end, and the other two can still object. It brings waves back (D-53 had them; the team dropped them on 2026-12-14) so that card conservation is a choice inside a battle, not only a count.

**The shape.** Battle 1 of a level is one wave, battle 2 is two, battle 3 is three and battle 4 is four. The last wave is the new enemy of that battle. Each wave before it is an enemy the player already beat in this level: one drawn from the pool of each earlier battle, in order. Battle 3 of level 1 is an enemy of battle 1 (MX Router, EX Switch or Junos Rat), then one of battle 2 (Mist AP or Mist Moth), then the PTX Dish or the QFX Crawler. A mini boss fights alone. Every enemy has its sprite already.

**The rules between waves.**

- The deck does not come back. The hand, the draw pile, the used pile and the Bandwidth go on to the next wave.
- A card on the stage that did not land, because the enemy fell first, comes back to the hand.
- The next wave starts a new turn: Bandwidth and two cards, as after any turn. The enemy that fell does not move.
- Lost Cover goes on. The seconds a detect move took stay lost through every later wave of the battle (Cameron (lead), 2026-12-15), so the detect moves of an early wave matter to the end. Each enemy that falls gives 10 seconds back, up to the 45 of a full turn. Matchups start hidden for each wave.
- A returning enemy has half the HP it had in its own battle. The player knows its weak spot from before, but the game still hides it (intel does not carry over).
- The rail shows the waves of the battle as a row of marks, the coming ones dark. Port Scanner, and any card that reveals weak spots, also shows the next wave: its enemy and its weak spot. This gives hidden matchups a use across waves: hold the card the next enemy is weak to.
- A loss starts the battle again at wave 1 (D-54), not the level.
- Cookies are paid once, when the battle is won: one drop for each wave. A wave pays nothing at the time it falls, and a lost battle pays nothing.
- The rings of the turn bonus grow with the waves. A first number to test: each wave after the first adds 2 turns to every ring (under 4, 6, 8 for one wave; under 10, 12, 14 for four). The auto-player wins a battle of one wave in 3 to 10 turns and one of four waves in 9 to 15.

**The numbers that reach the difficulty targets.** The table is the auto-player's first try at each battle, 2000 runs, with a deck that buys one card or crate after each win. HP is the mean of a pool. Bandwidth stays at 2 a turn in every level (Cameron (lead), 2026-12-15: the review of the cards comes first). To get there, two things change besides the waves:

- The HP of a battle is set by what a deck of that point can deal, not by the HP of VENDORS.md. The HP of a mini boss goes down (70, 90, 110, 130 to about 46, 72, 60, 44).
- Detect moves are smaller: regular enemies 0.8 of VENDORS.md in level 3 and 0.7 in level 4; mini bosses 0.6, 0.5, 0.45 and 0.4 by level.

"HP, no bonus" is the HP that meets the same target when a fallen enemy gives no Cover back.

| Battle | Waves | HP of each wave | HP in all | HP, no bonus | Target | Shop | No shop | Turns | Lost by cards / by time |
|---|---|---|---|---|---|---|---|---|---|
| 1-1 | 1 | 22 | 22 | 22 | 100% | 100% | 100% | 2.9 | 0% / 0% |
| 1-2 | 2 | 15 + 35 | 50 | 50 | 95% | 95% | 81% | 6.7 | 5% / 0% |
| 1-3 | 3 | 10 + 11 + 24 | 46 | 46 | 90% | 90% | 61% | 7.9 | 10% / 0% |
| 1-4 | 4 | 9 + 10 + 11 + 23 | 52 | 52 | 85% | 86% | 40% | 8.9 | 14% / 0% |
| 1-MB | 1 | 46 | 46 | 46 | 80% | 75% | 0% | 9 | 25% / 0% |
| 2-1 | 1 | 54 | 54 | 54 | 90% | 90% | 49% | 8.6 | 10% / 0% |
| 2-2 | 2 | 18 + 39 | 58 | 57 | 85% | 86% | 24% | 9.3 | 14% / 0% |
| 2-3 | 3 | 14 + 15 + 31 | 59 | 58 | 80% | 80% | 5% | 10.5 | 20% / 0% |
| 2-4 | 4 | 11 + 12 + 13 + 27 | 63 | 63 | 75% | 75% | 1% | 11.4 | 25% / 0% |
| 2-MB | 1 | 72 | 72 | 72 | 70% | 72% | 0% | 9.9 | 6% / 23% |
| 3-1 | 1 | 62 | 62 | 62 | 80% | 79% | 14% | 9.8 | 5% / 16% |
| 3-2 | 2 | 22 + 47 | 70 | 64 | 75% | 76% | 0% | 12.5 | 13% / 10% |
| 3-3 | 3 | 18 + 18 + 39 | 75 | 67 | 70% | 72% | 0% | 13.1 | 16% / 13% |
| 3-4 | 4 | 13 + 13 + 14 + 30 | 70 | 63 | 65% | 67% | 1% | 13.1 | 17% / 16% |
| 3-MB | 1 | 60 | 60 | 60 | 60% | 63% | 0% | 10.6 | 0% / 37% |
| 4-1 | 1 | 54 | 54 | 54 | 70% | 70% | 23% | 9.4 | 0% / 30% |
| 4-2 | 2 | 22 + 51 | 74 | 64 | 65% | 64% | 2% | 11.8 | 0% / 36% |
| 4-3 | 3 | 15 + 17 + 36 | 69 | 57 | 60% | 58% | 0% | 14.1 | 1% / 41% |
| 4-4 | 4 | 13 + 14 + 15 + 31 | 74 | 57 | 55% | 54% | 0% | 15.1 | 2% / 44% |
| 4-MB | 1 | 44 | 44 | 44 | 50% | 50% | 0% | 9.9 | 0% / 50% |

- Returning enemies have half HP so that a battle of four waves stays inside what one deck can deal. The new enemy is scaled too: the whole battle is sized to the deck, so the last wave of battle 2 of level 1 has 35 HP where VENDORS.md has about 25, and the last wave of battle 4 has 23 where it has about 29.
- With 2 Bandwidth the HP of levels 3 and 4 is below the HP of level 2. A deck grown in the shop holds cards that cost more Bandwidth for their damage, so it deals less in the turns it has. The mini boss of level 4 has 44 HP for a deck of 39 cards, and the player ends with 18 cards unplayed: the limit there is time, not cards. This is what the review of the cards has to change; a cheaper rare card would let the HP rise again. The goal Cameron (lead) set for that review on 2026-12-15: the last enemy of every battle fights at its HP of VENDORS.md, with the starter deck kept at twenty cards and Bandwidth at 2. A larger deck for each level was looked at and dropped, because the late levels are lost by time and not by cards.
- The 10 seconds for a fallen enemy let the HP rise only where a battle is lost by time: 9% to 12% in the battles of two to four waves of level 3, and 16% to 30% in those of level 4. In levels 1 and 2 a battle is lost by cards and the HP does not move. A battle of one wave and a mini boss get nothing from it.
- "No shop" is the twenty-card starter deck alone. It stops in level 2. The shop is now what carries a run, which is the curve Cameron (lead) asked for; it also means **the run must open the shop** before this can be played.
- Battle 1 of level 1 keeps the HP of VENDORS.md (20 to 24): it is the first fight of the game, and its target is 100%.
- The rates are steep in HP. At the mini boss of level 1, 45 HP gave 82% and 46 HP gave 75%. A playtest will move these numbers.

**Questions.**

| # | Question | For | Answer of Cameron (lead), 2026-12-15 |
|---|---|---|---|
| W-1 | Is the shape right: one more wave each battle, older enemies first, the new enemy last, the mini boss alone? | Tony | Yes. Each battle brings a new enemy and the enemies of the battles before it. |
| W-2 | The HP above replaces the HP of VENDORS.md, and returning enemies have half. Are these the numbers to playtest, or does Tony set his own against the same targets? | Tony | Open. Tony agreed on 2026-12-15: use these numbers to playtest. |
| W-3 | Cover goes on through the waves of a battle and does not start again. Does Tony agree? | Tony | Yes, and each enemy that falls gives 10 seconds back, to test whether the HP can rise. |
| W-4 | Bandwidth 3 a turn from level 3, or do the costs of the rarer cards come down? | Cameron (aqua) | Bandwidth stays at 2. The review of the cards comes first; measure again after it. |
| W-5 | The turn bonus pays by the turn a fight is won on (under 4, 6, 8). Do the rings grow with the waves, or is the bonus paid for each wave? | Cameron (aqua) | The rings grow with the waves. The size of the step (2 turns a wave above) is open. |
| W-6 | Is the starter deck right at twenty cards, each card of the old deck twice, or does it get a new mix? | Cameron (aqua) | Twenty is right: the first level is easier to move through. The mix can change with the review of the cards. |
| W-7 | D-59 paid a Cookie drop after each wave. Does that come back with the waves? | Cameron (aqua) | Yes, counted for each wave but paid at the end of the battle, not after each wave. |


## Open questions

None. Tony answered the last two in [DESIGN.md](../DESIGN.md): the difficulty
targets are the starting values for the first playtest (D-55), and a regular
battle is played as waves (D-53).

Answered by Tony on 2026-12-15: W-2 — use the numbers of the waves proposal to
playtest; the win rates of levels 3 and 4 in the table of [Waves](#waves) stand
as starting values.

Not built yet: a loss still ends the fight screen with "Caught" and does not
start the battle again by itself (D-54).
