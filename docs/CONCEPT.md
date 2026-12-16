# Gauntlet: concept

The basic idea as stated so far. Nothing here is designed in detail yet.

- Cybersecurity-themed RPG card game, pixel art, similar to Balatro.
- Cards are threat actors and APTs.
- The main fight is a card game, with animations for each card type and its opponents.
- Four levels lead up to a boss fight. Boss design is pending.
- Each level drops currency.
- Between levels, currency opens loot crates. RNG decides which cards come out,
  their rarity, and their stats.

## Card design

Owner: Cameron (aqua). The rules are in [DESIGN.md](../DESIGN.md#cards); the
card list and data are in [CARDS.md](CARDS.md).

![All 36 cards, plus a foil and a three-star example](design/cards.png)

- Pixel art in the spirit of Balatro, in a cyberpunk palette of cyan, blue,
  violet and pink with neon red, orange, gold and green accents
  (`design/palette/gauntlet-cyber.hex`). Each rarity, damage type and
  character has its own color so cards are easy to tell apart.
- Each card is a threat-intel file: a rarity frame, its cost and damage under their icons, the
  adversary's name, a character in a neon art window, its damage type,
  specialty, ability name and rarity.
- Every card has its own character. Adversaries are their CrowdStrike animal
  (bear, panda, kitten, chollima, spider, jackal) wearing or holding something
  from that group's real story. Tools are objects and zero-days are artifacts.
  The characters are our own designs.
- Rarity follows the real world. Commodity tools and botnets are everywhere;
  top nation-state teams are almost never seen. Zero-Day frames are animated.
- Variants: festive foil (a Santa hat and a moving shine) and star levels from
  duplicate cards.
- To see the cards live, run `npm run dev` and open `/src/cards/preview.html`.

## Economy and shop

Owner: Cameron (aqua). Numbers are in `src/economy/economy.json` and
`src/shop/shop.json`; the tables are in [CARDS.md](CARDS.md#market).

- A run is four levels, then the boss. Each level is five battles, and
  battle 5 is a mini boss.
- Each wave won drops a rolled amount of Cookies, and the battle pays again
  when it is won. A mini boss pays about twice a whole battle, and the boss
  pays the most. Rewards grow each level.
- Winning fast pays extra: a bonus of Cookies ranked by the turn the fight is
  won on. Under 4 turns pays the most, then under 6, then under 8.
- The shop opens from the world map. In the market the player buys regular
  cards from a shelf of three that restocks after each battle won. Crates
  are the gamble.
- The rarest cards (Persistent and Zero-Day) are never sold. They come only
  from crates.
- There are four crates, from the cheap Stocking Stuffer to the 350-Cookie
  Nightmare Eclipse, which mostly holds Advanced, Persistent and Zero-Day
  cards.

### The shop screen

All shop text and cards are drawn at double size so they read from across a
room. The shop has three tabs.

![The Market tab: three cards with BUY buttons](design/shop.png)

- **Top bar:** the level just cleared and the Cookie count, which counts up
  and down.
- **Market:** three face-up cards, each with a BUY button, and REROLL.
- **Crates:** the four crates with their chance of a rare (crate-only) card
  and an OPEN button. Pointing at a crate shows its full odds and the pity
  timer.
- **My Cards:** everything bought or pulled, rarest first, with stars for
  duplicates.
- **Inspect:** clicking any card opens a large view with its ability and its
  real-world story.

![The Crates tab with the odds panel](design/shop-crates.png)

![Inspecting a card](design/shop-inspect.png)

![The reel slowing down on a Krampus Crate](design/shop-reel.png)

Opening a crate: it shakes, a reel of cards scrolls and slows for 1.8
seconds, then the prize pops with a flash in its rarity color. A click skips
ahead. The reel is honest: every card on it is rolled at the crate's real
odds.

![A Zero-Day reveal with banner and burst](design/shop-reveal.png)

Persistent and Zero-Day pulls add a screen shake, a burst and a banner for
the whole room.

![The jackpot reveal for a foil Zero-Day](design/shop-jackpot.png)

The jackpot is a festive foil Zero-Day. It holds on a blank card for a beat,
then slams the card in with spinning rays, fireworks, confetti, a rainbow
border, a bouncing "JACKPOT!" and 100 bonus Cookies.

To try it, run `npm run dev` and open `/src/shop/preview.html`. The rules
(rolling, pity, foil, stars, prices) are in `src/shop/shop-logic.ts`, apart
from the drawing code, with tests.
