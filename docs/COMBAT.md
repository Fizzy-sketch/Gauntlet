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
| `src/combat/planner.ts` | The auto-player with a plan: it knows the enemy and tries every order of its hand |
| `src/combat/deck-build.ts` | The twenty cards a simulated player takes to a fight, with or without knowing the enemy |
| `src/combat/run-rates.ts` | Whole runs with the shop and the fights, for the win rate of each stop |
| `src/combat/difficulty.ts` | `tuneEnemy`: an enemy at the difficulty of the run. The numbers of the three difficulties are in `src/economy/difficulty.json` |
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

- **The deck is twenty cards** (`player.deckSize` in `src/combat/combat.json`). A run starts with the starter deck as the deck.
- **The difficulty changes who fills it** (The three difficulties). On Hard the player does. On Medium the game fills it with the strongest twenty cards (`strongestDeck`) until the player's first swap, and from then on the player does. On Easy there is no deck of twenty: every owned card fights, and the deck view shows them all, read but not swapped.
- **A new card goes to the inventory**, from the shop, a crate or the orb. It is in no fight until the player puts it in the deck.
- **The player swaps one card for one card**, in the deck popout of the world map: a press on a card of the deck and a press on a card of the inventory, in any order. Enter or Space does the same for the card in focus. The deck cannot be changed during a fight.
- **A sold card leaves the deck.** When a card of the deck is no longer owned, its place is filled from the inventory, cards of the starter deck first.
- The rule is `fitDeck` and `inventoryOf` in `src/combat/loadout.ts`, and `deckOfRun` in `src/combat/deck-build.ts` for the difficulty. The run keeps the chosen deck and saves it (`deck` in the saved progress); a save from before starts with the starter deck.

Measured before it was built, 1,000 whole runs for each way of spending, first try at each stop, of 20 stops won: 15.5 with the growing deck and Market only; with twenty cards 14.6 when the deck holds the cards with the most damage for a Bandwidth, 10.7 with the cards of the most damage, and 8.8 with the rarest cards. Battles 3 and 4 of a level are lost more often, by cards; the mini bosses of levels 3 and 4 are won more often. `wholeRun` of `src/economy/whole-run.ts` still plays the growing deck; `runRates` of `src/combat/run-rates.ts` plays the deck of twenty (How to measure).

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

A run is four levels of five battles, then the boss ([DESIGN.md](../DESIGN.md), D-34). Since 2026-12-18 a run has a difficulty, and the table below is the curve of Hard, for a player with a plan; Easy and Medium have targets of their own (The three difficulties). Each fight gets a target clear rate: how often a player who plays sensibly wins it. The rate falls inside a level, and each level starts lower than the level before.

| | Battle 1 | Battle 2 | Battle 3 | Battle 4 | Mini boss |
|---|---|---|---|---|---|
| Level 1 | 100% | 95% | 90% | 85% | 80% |
| Level 2 | 90% | 85% | 80% | 75% | 70% |
| Level 3 | 80% | 75% | 70% | 65% | 60% |
| Level 4 | 70% | 65% | 60% | 55% | 50% |
| World boss | About 33% | | | | |

Cameron (lead) made the curve harsher on 2026-12-15: each level now falls 20 points and starts 10 below the level before (100 to 80, 90 to 70, 80 to 60, 70 to 50). The first and the last rate of a level are his; the steps between are even. The curve before was 95 to 80, 90 to 72, 85 to 65 and 80 to 58. On the same day he gave the world boss a rate of its own, 20% to 30% in place of 50%: the last fight should ask for the best planning and play a player has, and some luck with the cards. On 2026-12-16 he set it to 33% to 40%, for a player who comes with a plan: one who knows the weak spot, the resistances and the moves of the boss, and has built the deck of twenty for him.

- The first fight of the game is 100%. A new player should win it and learn the rules.
- Battle 1 of a level is easier than the mini boss before it, so a win at a mini boss is followed by a breath.
- A fight is tuned with the enemy's HP, its moves and the player's Cover. The simulations showed that drawing fewer cards does not make a fight harder in a fair way: the player runs out of cards before the enemy runs out of HP.
- The rates assume the deck a player is likely to have at that point. The shop decides that, so Cameron (aqua) and Tony set these numbers together.

### The three difficulties

Tuned by Cameron (lead) on 2026-12-18, for Cameron (aqua) and Tony to confirm ([DESIGN.md](../DESIGN.md), D-106). The table above is the curve of Hard. Each difficulty is measured with the player it is made for, the mixed shop habit and a first try at each stop (How to measure).

| | Made for | Deck | Target |
|---|---|---|---|
| Easy | `answers`: a player who does not plan | Every owned card | About 90% at most stops, never a sure win after level 1. The fights get longer, not harder to win: the mini bosses and the world boss are the longest. World boss about 60%, and about 80% with planned turns |
| Medium | `answers`, with the strongest twenty | Twenty, filled by the game until the player chooses | A curve like Hard's, toned down: each level starts near 100% and ends lower, about 90%, 75%, 70% and 70%. World boss about 15%, and about two in three with planned turns |
| Hard | `plans`, with the deck built for the enemy | Twenty, chosen by the player | The curve of the table above, for a player with a plan. A mini boss is won less often than the battle before it. World boss about one in three |

Measured from the data files: 2,000 runs for `answers`, 600 for `plans`. Win rate of battles 1 to 4 and the mini boss, then the turns of the mini boss.

| | Level 1 | Level 2 | Level 3 | Level 4 | World boss |
|---|---|---|---|---|---|
| Easy, `answers` | 100, 100, 100, 100, 94% (9 turns) | 100, 100, 100, 99, 94% (11) | 100, 100, 95, 88, 95% (12) | 100, 94, 88, 98, 90% (13) | 56% (23 turns) |
| Easy, `plans` | 100% each | 100, 100, 100, 100, 100% | 100, 100, 100, 100, 99% | 100, 100, 98, 100, 97% | 91% |
| Medium, `answers` | 100, 100, 98, 97, 93% | 100, 100, 98, 93, 74% | 100, 96, 87, 86, 72% | 100, 71, 63, 74, 73% | 15% |
| Medium, `plans`, strongest deck | 100, 100, 100, 100, 98% | 100, 100, 100, 100, 94% | 100, 100, 99, 99, 97% | 100, 99, 97, 99, 92% | 68% |
| Medium, `plans`, deck against | 100, 100, 100, 100, 99% | 100, 100, 100, 100, 99% | 100, 100, 94, 90, 100% | 100, 97, 99, 97, 99% | 90% |
| Hard, `answers` | 100, 100, 92, 82, 65% | 100, 100, 75, 38, 36% | 100, 91, 62, 67, 18% | 100, 60, 31, 42, 31% | 1% |
| Hard, `plans`, strongest deck | 100, 100, 100, 99, 88% | 100, 100, 94, 72, 63% | 100, 98, 95, 94, 63% | 100, 87, 84, 87, 47% | 14% |
| Hard, `plans`, deck against | 100, 100, 100, 100, 93% | 100, 100, 97, 88, 86% | 100, 99, 88, 79, 73% | 100, 89, 78, 72, 62% | 32% |

What was changed, and why:

- **Hard.** Before, battle 4 was harder than the mini boss after it for a player with a plan: 42% then 92% in level 3, 58% then 75% in level 4. The returning enemies of battle 4 have less HP (`share`, Waves) and the mini bosses have more: 74, 100, 126 and 145 HP (were 70, 90, 110 and 130). Battle 2 of level 4 was 71% and battle 3 96%; their shares changed places.
- **Medium is a softer Hard, with the deck of twenty.** With every owned card in the fight Medium was harder, not easier: the weak cards of the start thin out the hand, and the world boss was won 74% of the time with all 40 cards and 92% with the best twenty. The deck of twenty is also what a plan is made of, so Medium keeps it. Until the player chooses a deck, the game fills it with the strongest twenty (`autoDeck`, `strongestDeck`), so a card that was bought fights without a visit to the deck view. The better pay, the full market and the 4 Bandwidth of the first turn do most of the softening: the regular enemies are those of Hard, level 4 has 85% of the health, and the mini bosses of levels 2 and 3 are a little weaker.
- **Easy is long, not weak.** At 40% health every fight was a sure win in one to seven turns, and the world boss fell in four. Now the regular enemies have 1.2 times the health of Hard, the mini bosses 2 and 1.5 times and the world boss 1.8 times, and they detect slowly: no move is larger than on Hard. Battle 1 of each level and level 1 stay at 100%; to lose there an enemy would have to detect faster than on Hard.
- **One plan does not fit two players.** The player with a plan and a deck built for the world boss wins him far more often than the player without: on Medium 90% against 15%. A world boss at 30% without a plan is won nearly always with one, and at 60% with a full plan nearly never without. Medium is set between the two.
- **A run without the shop.** On Easy a player who never buys wins the mini bosses of levels 3 and 4 about one time in three and cannot win the world boss: 25 cards run out against his 360 HP. On Medium and Hard such a run ends in level 2. Easy starts with 400 Cookies and a cheap market, so one visit is enough.
- **The world boss has 180 HP, and Hard is his baseline.** He had 200. With 200 HP a player with a plan won him 16% of the time on Hard, because Hard pays less and its market sells only the two weakest rarities; Cameron (lead) asked for about one in three. The 180 HP are in `combat.json`, so Hard plays the data files unchanged and Easy and Medium scale him down from there (`boss` in `difficulty.json`). Measured on Hard with a plan and the deck built for him: 190 HP gives 23%, 180 gives 32%, 170 gives 40%, 160 gives 53%. Smaller moves at 200 HP were tried and dropped (75% of the moves gives 31%), because his moves on Hard were then smaller than on Medium. Medium has his 180 HP and 90% of his moves, which is won as often as before the change; Easy has twice his health, 360 HP as before.

For review, by Tony and Cameron (aqua). Cameron (lead) made these changes in files of your areas on 2026-12-18:

- **Tony.** `src/combat/combat.json`: the 180 HP of the world boss (was 200), the HP of the four mini bosses and the `share` of levels 3 and 4, which are the numbers of the levels on every difficulty. `src/levels/run-screens.ts`: the run tells `tuneEnemy` the kind and the level of the stop, and on Medium the deck is the strongest twenty until the player chooses one. The HP of the mini bosses in [VENDORS.md](VENDORS.md) is not changed and is now below the game's.
- **Cameron (aqua).** `src/economy/difficulty.json`: the enemy numbers of Easy and Medium, `miniBoss` and `boss` for each mode, `wholeCollection` off and `autoDeck` on for Medium, the lines of Easy and Medium on the difficulty screen. `src/economy/difficulty.ts` and its test: the new fields. The pay, the market, the starting Cookies, the bonus cards and the Bandwidth of each mode are as you set them. `src/ui/tutorial-screen.ts`: the shop page says twenty cards fight on Medium and Hard.
- **Both, to decide.** Whether Medium keeps the deck of twenty (it changes D-104, which you both agreed). Whether Easy may be lost at all, since D-102 said a casual player wins every stop. Whether a run of Easy with no shop visit should be able to win the world boss.
- **Release.** The next release is at least a minor one (`npm run release -- minor`), because a run of Medium in progress changes its deck. What changes for players is in the [release notes](releases/README.md). The three releases so far, v0.1.0 to v0.1.2, all have the difficulties, so players can hold such a save.

What the change does to a saved run, checked by Cameron (lead) on 2026-12-18 before the push. No save is lost and no migration is needed: the save has the same fields and the same version (`VERSION` 1 in `src/ui/save.ts`), and a higher version would throw every save away.

| Save | What it holds as the deck | What it fights with now |
|---|---|---|
| Medium, from v0.1.0 to v0.1.2 | Nothing, because every card fought and none could be chosen | The strongest twenty of the owned cards (`autoDeck`), until the player's first swap in the deck view. The cards, the Cookies, the market shelf and the place on the path are kept; the other cards are in the inventory |
| Easy | The five bonus cards | Every owned card, as before |
| Hard, and a save with no difficulty | The twenty chosen cards | The same twenty |

- The rule is `deckOfRun` in `src/combat/deck-build.ts`, and `src/combat/deck-build.test.ts` holds the four cases of the table.
- A save made by this version loads in v0.1.2 too, if a release is ever taken back: Medium there fights with every card and ignores the chosen deck.
- **What a player in the middle of a run meets.** The enemies of every stop still to come have the new numbers. On Medium that is the larger change: the regular enemies had 65% of the health and 75% of the moves and now have those of Hard, so the levels are no longer a sure win, and the world boss is won less often without a plan (15%, was 74% with every card). On Easy the fights are longer and can be lost. On Hard the mini bosses are a little harder and the world boss easier.
- **No notice in the game.** Cameron (lead) decided on 2026-12-18 that the change is told in the [release notes](releases/README.md) of the repository, not in the game. The deck key on the map shows the deck and the inventory.

### How to measure

The tools are in `src/combat/`. They are for balance and are not part of the game. A measurement has three choices: who plays, which twenty cards, and how the run was spent in the shop.

**Who plays.** `clearRate(deck, enemy, fights, rng, next, player)` in `simulate.ts` plays fights and returns the win rate. `player` is one of two auto-players:

| Player | What it does |
|---|---|
| `answers` (the default) | It plays its best card for the Bandwidth and uses only the matchups it has found. It answers two enemy moves: its weakest attack card goes first into a decoy, and before a trace it places only a card that deals at least three times the seconds the trace takes for it. It stands for a player who meets the enemy for the first time |
| `plans` | It knows the enemy: every matchup and every move. Each turn it tries every order of the cards in its hand that it can pay for (`planner.ts`), plays each to the end of the turn on a copy of the fight, and keeps the best. A turn is rated by the damage dealt and still to come, the Bandwidth saved for a later card, the Cover kept and the enemy move skipped. It stands for a player who comes back with a plan |

Neither recycles, because a recycled card is lost. A person finds combos that they do not, and also makes mistakes that they do not, so treat a rate as a guide and check with real players. An auto-player also takes no time to think, and a person does: late in a fight a turn is a few seconds long.

**Which twenty cards.** `deck-build.ts` picks the deck from all the cards a player owns:

| Deck | What it is |
|---|---|
| `strongestDeck(owned)` | The twenty cards with the most damage for a Bandwidth, as printed on the card. The deck of a player who does not know the enemy |
| `deckAgainst(owned, enemy)` | The twenty cards worth the most against this enemy that the Bandwidth of the fight can pay: a weak spot counts double, a resisted type half, and a skipped move, a dodge, a draw and a Bandwidth count as a little damage (`cardValue`). The Bandwidth of the fight is what the turns give until the detect moves have taken all the Cover, and 9 more, which is where the world boss was won most often |

In a battle of several waves `deckAgainst` builds for the last enemy only, so it can be the worse deck there: at battle 4 of level 3 the player with a plan won 55% with it and 99% with the strongest deck.

**How the run was spent.** The cards a player owns at a stop come from the shop. `visitShop` of `src/economy/simulate.ts` (Cameron (aqua)) spends the Cookies after each stop by one habit; what each habit buys in a run is in [CARDS.md](CARDS.md), What a run buys.

| Habit | What the player buys after each stop |
|---|---|
| `market` | The dearest card of the Market shelf it can pay, until the Cookies are gone |
| `mixed` | One thing: half the time the dearest crate it can pay, or else the dearest card of the shelf. The typical player, and the habit of the targets |
| `stocking-stuffer`, `holiday-haul`, `krampus-crate`, `nightmare-eclipse` | Only crates of that kind, as many as it can pay. It saves for the dear ones |
| `none` | Nothing: the starter deck to the end |

**Whole runs.** `runRates({ habit, player, deck, difficulty }, runs, firstSeed)` in `run-rates.ts` plays runs from the first battle to the world boss and returns, for each stop, the win rate, the turns and the cards owned. Each stop has the waves of the run and is fought once, so a rate is the rate of a first try. After a loss the run goes on as if the stop was won on a later try: it pays the win and the drops, and no turn bonus. `deck: 'against'` builds for the last enemy of the stop. `difficulty` is `'easy'`, `'medium'` or `'hard'`: the run then has the enemies, the pay, the market, the first Bandwidth and the deck rule of that mode. Without it the run has the numbers of the data files, as before 2026-12-18, and no game a player starts today plays that way. The same seeds give the same answer.

To measure, call `runRates` or `clearRate` from a test file of your own, read the numbers and delete the file. 1,000 runs take about 2 seconds for the player who answers and about 75 seconds for the player with a plan. `run-rates.ts` is not in the `index.ts` of combat, because the economy area imports that file.

`src/combat/simulate.test.ts` fails if the starter deck clears an enemy of the first battle less than 90% of the time. `src/combat/run-rates.test.ts` fails if the player with a plan wins the world boss of Hard less than 17% or more than 50% of the time in 60 runs, or if the player without one wins 17%. No test holds the other rates of the three difficulties yet.

Measured on 2026-12-15 with card conservation, the twenty-card starter deck and the enemies of VENDORS.md as they are in the game, 1500 runs. A run buys one card or crate after each win in the "Shop" column; the game does not open the shop from the run yet, so "No shop" is what a player meets today.

| | Battles 1 to 4, shop | Battles 1 to 4, no shop | Mini boss |
|---|---|---|---|
| Level 1 | 100% each | 100% each | 0%: caught on turn 8 |
| Level 2 | 100% each | 100% each | 0%: caught on turn 8 |
| Level 3 | 95%, 74%, 86%, 36% | 63%, 73%, 100%, 46% | 0%: caught on turn 7 |
| Level 4 | 35%, 39%, 1%, 2% | 49%, 66%, 0%, 0% | 0%: caught on turn 6 |

- No mini boss can be beaten as VENDORS.md has it. Its detect moves empty the 45 seconds of Cover on a set turn, and no deck deals its HP in that time. This was so before card conservation.
- The world boss, Hsiawen Hull, cannot be beaten either: 0% with the starter deck and with the deck of a whole run of shop visits (100 runs each of market buys and of crates, 20 fights each). His detect moves (10, 13, 16, 20) catch the player on turn 5, and those decks deal about 5 damage a turn to his 200 HP. With the auto-player and the cards of today, the target of 20% to 30% is met near 100 HP and detect moves of 2, 3, 3 and 4 (20% to 24%, a fight of about 19 turns); 120 HP with 2, 2, 3, 3 gives 16%. His numbers are not changed: they wait for the review of the cards and the mini bosses; Tony agreed on 2026-12-15 that they wait for that review. Tuned on 2026-12-16, see The world boss below.
- Levels 1 and 2 have no curve: every regular battle is won.

### The world boss

Tuned by Cameron (lead) on 2026-12-16, for Tony to confirm. Hsiawen Hull keeps his 200 HP, his types and his five moves. His shield is 26 (was 16) and his detect moves are 4, 5, 6 and 7 seconds (were 10, 13, 16 and 20). The target is 33% to 40% for a player with a plan.

Since 2026-12-18 he has 180 HP, and a run has a difficulty. Hard plays him as `combat.json` has him and is the baseline; Easy and Medium scale him from there (`boss` in `difficulty.json`; why, and the rates of every stop, in The three difficulties):

| | HP | Shield | Detect moves | Won without a plan | Won with planned turns | Won with a plan and a deck for him |
|---|---|---|---|---|---|---|
| Easy | 360 | 12 | 2, 2, 3, 3 | 56% | 91% | Every card fights, so no deck is built |
| Medium | 180 | 23 | 4, 5, 5, 6 | 15% | 68% | 90% |
| Hard | 180 | 26 | 4, 5, 6, 7 | 1% | 14% | 32% |

The measurements below are of 2026-12-16: 200 HP and a run with no difficulty, which has the normal pay and market. They are kept as the record of how the shield and the detect moves were chosen. `src/combat/run-rates.test.ts` now holds the rate of Hard.

Measured with `runRates`, 1,000 runs of the mixed habit (500 for the other habits). A fight is about 12 turns.

| Player | Deck | Habit | Wins the world boss |
|---|---|---|---|
| `answers` | `strongest` | Mixed | 0% |
| `answers` | `against` | Mixed | 6% |
| `plans` | `strongest` | Mixed | 17% |
| `plans` | `against` | Mixed | 35% |
| `plans` | `against` | Market only | 9% |
| `plans` | `against` | Stocking Stuffers only | 41% |
| `plans` | `against` | Holiday Hauls only | 39% |
| `plans` | `against` | Krampus Crates only | 49% |
| `plans` | `against` | Nightmare Eclipses only | 41% |
| `plans` | `against` | No shop | 0% |

- A plan has two halves, and each is worth about as much: the deck built for him and the turns planned. Without either he is not won.
- The cards of the run decide a lot. A run of Market buys only has no crate-only card and wins 9%.
- His four detect moves take 22 seconds in a round of five moves, so two rounds leave 1 second and the player is caught on turn 12. With 23 seconds in a round the player is caught on turn 10. Nothing lies between the two, so the shield does the fine tuning.
- What moves the rate, for the player with a plan and the mixed habit: a shield of 20 gives 47%, 24 gives 40%, 28 gives 32%; 210 HP with a shield of 20 gives 38%; detect moves of 4, 5, 6 and 8 with a shield of 12 give 43%.
- On turn 10 a turn of the player is 7 seconds long. The auto-player takes no time to think, so a person will win less often than it does. A playtest has to check this.

- In levels 3 and 4 the losses are by time, not by cards. Bandwidth is 2 a turn, and the cards a deck gains from the shop cost more Bandwidth for their damage (Commodity 4.7 damage for a Bandwidth, Targeted 2.9, Advanced 2.7), so a grown deck is slower.

## Waves

**Built on 2026-12-15 by Cameron (lead), to try out; the team agreed to try it.** `src/combat/fight.ts` plays a battle as waves, and `wavesAt(stop)` builds them. What is built differs from the proposal below in one thing: the goal of Cameron (lead) is that **the last enemy of every battle has its HP of [VENDORS.md](VENDORS.md)**, so no HP of an enemy was changed. The levers are in `waves` of `src/combat/combat.json`:

- `share`: the part of its HP a returning enemy fights with, by level, for battles 2, 3 and 4. Level 1: 1, 0.9, 0.65. Level 2: 1, 1, 0.85. Level 3: 1, 0.93, 0.6. Level 4: 0.75, 0.92, 0.4. Until 2026-12-18 level 3 was 1, 1, 0.75 and level 4 was 1, 0.7, 0.45 (Difficulty targets, The three difficulties).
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
- The world boss is not won in any run. Its numbers were not tuned then; they are since 2026-12-16 (The world boss, above).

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
