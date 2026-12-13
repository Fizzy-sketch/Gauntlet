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

1. **Start of turn.** Gain 2 Bandwidth and draw 2 cards. A fight opens with 3 Bandwidth and 5 cards.
2. **Play cards.** Each card costs Bandwidth and takes effect at once, so the order of cards matters. An earlier card can make a later one cheaper or stronger.
3. **Or hold back.** Unspent Bandwidth stays, up to 8. Unplayed cards stay in the hand, up to 8. The limit of 8 was confirmed on 2026-12-13 after simulating 6, 7, 8 and 10: the limit does not change the clear rate, a limit of 6 makes a player who plays two cards a turn lose draws, and a limit of 10 only pays more Cookies to a player who hoards.
4. **Recycle.** Once a turn, swap one card from the hand for a new card. The old card goes to the used pile.
5. **End turn.** The enemy does the move it showed. Then the next turn starts.

When the draw pile is empty, the used pile is shuffled into it.

## Winning and losing

- **Win:** the enemy's HP reaches 0.
- **Lose:** Cover reaches 0. Cover is how hidden the player is. Enemy attacks are detection, and each one costs Cover.
- **The deck carries over.** A fight does not change the deck. The same deck goes to the next fight.
- **Stockpile bonus.** A win pays Cookies for each card left in the hand and each point of unspent Bandwidth. The amounts are in `src/economy/economy.json` and belong to Cameron (aqua). `fightResult` gives the counts.

## Matchups

Each enemy is weak to some damage types (double damage) and resists some (half damage, rounded up).

- Matchups start hidden. The player finds one with the first hit of that type, or with a card that reveals weaknesses, such as Port Scanner.
- The Bandwidth cost of a card is never hidden.
- Intel does not carry over. Every fight starts with all matchups hidden, also against an enemy the player has met before. Decided by Cameron (lead) on 2026-12-13: keeping it would undo the point of hiding it.

## Not built yet

- A fight has one enemy. "Hits all enemies" does nothing.
- Enemies have two kinds of move: detect (the player loses Cover) and shield. Real enemies and their moves belong to Tony.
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

Measured on 2026-12-12, 3000 fights each:

| Deck | Enemy | Clear rate | Turns | Cover left | Cards left in hand |
|---|---|---|---|---|---|
| Starter deck (10 cards) | Packet Filter stand-in | 99% | 5.7 | 8 | 0.2 |
| Starter deck (10 cards) | Web App Firewall stand-in | 0% | 6.0 | | |
| Starter deck + 6 other cards | Packet Filter stand-in | 100% | 3.1 | 21 | 2.4 |
| Starter deck + 6 other cards | Web App Firewall stand-in | 99% | 4.9 | 12 | 2.4 |

The starter deck is all Exploit and Flood. It cannot beat an enemy that resists both, so the first shop must offer other damage types before such an enemy appears.

## Open questions

1. **Difficulty targets.** Are the rates above right? Tony.
2. **More than one enemy.** Does any fight have two enemies? Four cards and one family combo depend on it. Tony.
