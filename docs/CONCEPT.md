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

![All 26 cards, plus a foil and a three-star example](design/cards.png)

- Pixel art in the spirit of Balatro, in a cyberpunk palette of cyan, blue,
  violet and pink (`design/palette/gauntlet-cyber.hex`).
- Each card is a threat-intel file: a rarity frame, cost and damage gems, the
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

The shop design is still to come.
