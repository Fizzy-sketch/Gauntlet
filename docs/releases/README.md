# Release notes

What changes for players in each release, newest first. A release is a tag `vX.Y.Z` on a commit of `main` ([AGENTS.md, To make a release](../../AGENTS.md#to-make-a-release)). Add the notes of a change here when it is pushed, under "Next release", and give the part its version when the release is made. The game does not show these notes.

## Next release

**At least a minor release** (`npm run release -- minor`): a run of Medium in progress changes its deck.

### The three difficulties are rebalanced

By Cameron (lead), 2026-12-18. For Tony and Cameron (aqua) to review: the reasons, the measurements and the list of files are in [COMBAT.md, The three difficulties](../COMBAT.md#the-three-difficulties), and the decision is D-106 in [DESIGN.md](../../DESIGN.md).

- **Easy** is a long fight, not a weak enemy. Enemies have more health and detect slowly, so the player sees them for longer; the mini bosses and the world boss are the longest fights. Most stops are won about nine times in ten, not every time. Every card still fights.
- **Medium** has the deck of twenty again. The game puts the strongest twenty cards in it until the player swaps a card in the deck view; from then on the player chooses. Its enemies in the levels are close to those of Hard, and its better pay and full market are what make it easier. Each level now gets harder towards its mini boss.
- **Hard** has stronger mini bosses and an easier fourth battle in levels 3 and 4, so a level gets harder to its end. The world boss has 180 HP (was 200) on Medium and Hard.
- How to play says twenty cards fight on Medium and Hard.

### Saved runs

No save is lost, and no player has to do anything.

- **Medium.** A run saved in v0.1.0 to v0.1.2 fought with every card. It now fights with the strongest twenty of them; the other cards are in the inventory, behind the DECK key of the map. Cards, Cookies, the market shelf and the place on the path are kept.
- **Easy and Hard.** The deck is as it was.
- **Every difficulty.** The stops still to come have the new enemies. A run of Medium in progress gets harder from its next fight.
- The game does not announce the change to a returning player.

## v0.1.2 and before

No notes were kept. See the [releases on GitHub](https://github.com/Fizzy-sketch/Gauntlet/releases).
