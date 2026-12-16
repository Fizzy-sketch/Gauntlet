# Cards and market

Owner: **Cameron (aqua)**, who owns card design, the market and economy, and the shop (see [RESPONSIBILITIES.md](RESPONSIBILITIES.md)).

Players attack with threat-actor cards and buy more from loot crates between levels.

| File | What it holds |
|---|---|
| `src/cards/cards.json` | All 72 cards |
| `src/cards/card-rules.json` | Damage types, rarities, specialties, family combos, starter deck |
| `src/economy/economy.json` | Currency, starting amount, run structure and reward amounts per level |
| `src/shop/shop.json` | Market shelf and prices, crates and odds, crate-only rarities, pity timer, foil and duplicate shards |
| `src/cards/cards.test.ts`, `src/shop/shop.test.ts` | Data checks that run with `npm test` |

All numbers are starting values for playtesting.

## Damage types
Every card has one damage type. How each type fares against an enemy is decided by combat and level design.

| Type | Meaning |
|---|---|
| Flood | Volumetric DDoS, botnets |
| Exploit | Vulnerabilities and zero-days in network services |
| Injection | Web app attacks (SQLi, XSS, file-transfer app bugs) |
| Phish | Social engineering, help-desk tricks |
| Credential | Stolen or valid accounts |
| Stealth | Living off the land; damage over time |

## Kinds of card
The 72 cards are of five kinds.

| Kind | Cards | What it is |
|---|---|---|
| Adversary | 33 | A real threat group, under its CrowdStrike name |
| Tool | 9 | Malware, botnets and attack tools anyone can get: always Commodity |
| AI | 8 | AI used for attacks: WormGPT, Deepfake Voice, Prompt Injection, Data Poisoning, Agent Swarm, and the agents Claude Code, Codex and ARTEX. The family is `AI`, with the Automation combo |
| Zero-day | 3 | Famous vulnerabilities |
| Wildcard | 1 | The Rogue Insider |

Every new card uses an ability that combat already has, under its own name, so no card waits on new combat code.

## Adversary names
Adversary cards use CrowdStrike's naming: the animal tells you where the attacker comes from or what drives it.

| Animal | Means | Combo (2+ in one turn) |
|---|---|---|
| BEAR | Russia | **Pack hunt:** each BEAR after the first gets +4 damage |
| PANDA | China | **Patience:** damage-over-time lasts 1 extra turn |
| CHOLLIMA | North Korea | **Revenue:** +25 Cookies on a kill |
| KITTEN | Iran | **Lure:** after a KITTEN, Phish cards cost 1 less this turn (works from the first KITTEN) |
| SPIDER | eCrime | **Web:** each SPIDER already played adds +1 damage to every card after it, up to +3 (works from the first SPIDER) |
| JACKAL | Hacktivist | **Mob:** each JACKAL after the first gets +2 damage |
| TOOL | Tools anyone can get | **Toolkit:** the second TOOL in a turn draws 1 card |
| AI | AI used for attacks | **Automation:** each AI card after the first costs 1 less |

Tools, insiders and zero-days keep plain names, because CrowdStrike only names adversary groups. ShinyHunters also keeps its common name: CrowdStrike has no public name for it, so its family is WILDCARD.

## Rarity and specialty
Rarity follows the real world: the more skilled and the harder to find an attacker is, the rarer the card. A botnet or a rented DDoS is everywhere; a top nation-state team is almost never seen.

| Rarity | Frame | Who is in it |
|---|---|---|
| Commodity | Grey | Off-the-shelf tools, botnets and DDoS crews |
| Opportunistic | Green | Common criminals, hacktivists and insiders |
| Targeted | Cyan | Organized eCrime that picks its victims; state-linked access brokers |
| Advanced | Purple | Nation-state teams |
| Persistent | Orange | The top nation-state teams, known for landmark operations |
| Zero-Day | Gold, animated holographic | Exploits that changed security history |

Rules the tests enforce: every tool is Commodity, and every BEAR, PANDA and CHOLLIMA is Advanced or higher.

**Specialties:**
- **Bruiser:** big hits
- **Swarm:** combos
- **Infiltrator:** bypasses defenses
- **Saboteur:** weakens the enemy
- **Fixer:** extra resources, card draw and Cookies

## Cards
Bandwidth cost follows who the attacker is and how hard the card hits. A script-kiddie tool is nearly free; a top nation-state team is a big spend.

| Rarity | Cost | Pays the higher cost when total damage is at least |
|---|---|---|
| Commodity | 0 or 1 | 3 |
| Opportunistic | 1 or 2 | 5 |
| Targeted | 2 or 3 | 8 |
| Advanced | 3 or 4 | 10 |
| Persistent | 4 or 5 | 14 |
| Zero-Day | 5 or 6 | 20 |

Damage has a ceiling for each cost, so a cheap card never hits like a dear one:

| Bandwidth cost | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| Most total damage | 2 | 4 | 7 | 10 | 13 | 18 | 24 |

Total damage is damage times turns. Both tables are in `costBands` in `src/cards/card-rules.json`, and tests hold every card to them.

There are no exceptions: every card follows both tables.

The table is written from `src/cards/cards.json` (72 cards since 2026-12-15: Cameron (lead) added 18 after the review of cards and enemies, with the agreement of the team to try them). A status card acts when it is placed and deals no damage, so it shows none.

| Card | Also known as | Rarity | Specialty | Type | Cost | Damage | Signature move |
|---|---|---|---|---|---|---|---|
| Exploit Kit |  | Commodity | Swarm | Exploit | 0 | 2 | Copy-paste: +1 damage for each Exploit Kit already played this fight. |
| Port Scanner |  | Commodity | Fixer | Exploit | 0 | status | Recon: Reveal the enemy's weaknesses. Draw 1 card. |
| Mirai Botnet |  | Commodity | Swarm | Flood | 1 | 4 | Infect: +2 damage for each other Flood card played this turn. |
| BOUNTY JACKAL | NoName057(16) | Commodity | Swarm | Flood | 1 | 3 | Crowdsourced DDoS: Also hits the next enemy of the battle for half. +1 damage for each other Flood card played this turn. |
| Booter Service | DDoS-for-hire | Commodity | Bruiser | Flood | 1 | 4 | DDoS-for-hire: Lose 1 Cover (it's noisy). |
| sqlmap |  | Commodity | Swarm | Injection | 0 | 2 | Tamper script: +2 damage for each Injection card already played this fight. |
| Mimikatz |  | Commodity | Fixer | Credential | 1 | 3 | Credential dump: +1 Bandwidth next turn. |
| Metasploit |  | Commodity | Fixer | Exploit | 1 | 4 | Payload: Your next attack card this turn costs 1 less. |
| Evilginx |  | Commodity | Saboteur | Phish | 1 | 3 | Session theft: Your next Credential card deals double damage. |
| Cobalt Strike |  | Commodity | Infiltrator | Stealth | 1 | 1 × 3 turns | Beacon: Can't be blocked. Deals 1 damage each turn for 3 turns. |
| Residential Proxy |  | Commodity | Infiltrator | Stealth | 1 | status | Blend in: The enemy's next detection takes 4 fewer seconds. |
| EDR Killer | BYOVD | Commodity | Saboteur | Stealth | 1 | status | Bring your own driver: Destroys the enemy's shield. |
| Amplifier | DNS reflection | Commodity | Swarm | Flood | 0 | 2 | Reflection: +1 damage for each other Flood card played this turn. |
| Credential Stuffing |  | Commodity | Swarm | Credential | 0 | 2 | Combo list: +1 damage for each Credential card already played this fight. |
| MUMMY SPIDER | Emotet | Opportunistic | Fixer | Phish | 2 | 6 | Loader: Your next attack card this turn costs 1 less. |
| RENEGADE JACKAL | Arid Viper | Opportunistic | Swarm | Phish | 1 | 5 | Lure campaign: Also hits the next enemy of the battle for half. |
| SLIPPY SPIDER | Lapsus$ | Opportunistic | Fixer | Credential | 1 | status | Leak channel: Draw 2 cards. |
| Rogue Insider |  | Opportunistic | Infiltrator | Credential | 2 | 9 | Badge access: Ignores resistances. |
| ShinyHunters |  | Opportunistic | Fixer | Credential | 1 | status | Data dump: Gain 15 Cookies. Draw 1 card. |
| PROPHET SPIDER |  | Opportunistic | Fixer | Injection | 1 | status | Broker: Your next attack card this turn costs 2 less. |
| GEKKO JACKAL | Lizard Squad | Opportunistic | Bruiser | Flood | 2 | 8 | Christmas raid: +3 damage against a full-HP enemy. |
| LUNAR SPIDER | IcedID | Opportunistic | Infiltrator | Stealth | 2 | 3 × 3 turns | Quiet loader: Can't be blocked. Deals 3 damage each turn for 3 turns. |
| WormGPT |  | Opportunistic | Fixer | Phish | 2 | 6 | Endless lures: Your next attack card this turn costs 1 less. |
| THUNDERBOLT JACKAL | Ayyildiz Tim | Opportunistic | Swarm | Flood | 1 | 5 | Rally: +2 damage for each enemy already beaten in this battle. |
| TeamTNT |  | Opportunistic | Fixer | Stealth | 2 | 3 × 3 turns | Cryptojack: Can't be blocked. Deals 3 damage each turn for 3 turns and earns 5 Cookies each turn. |
| MALLARD SPIDER | QakBot | Opportunistic | Fixer | Phish | 2 | 7 | Comes back: Returns your last used attack card to your hand. |
| RADIANT SPIDER | Magecart style | Opportunistic | Fixer | Injection | 2 | 8 | Skimmer: Gain 10 Cookies. |
| CARBON SPIDER | FIN7 | Targeted | Fixer | Phish | 3 | 16 | Cash out: +1 Bandwidth next turn. |
| WIZARD SPIDER | Conti | Targeted | Bruiser | Exploit | 3 | 16 | Double extortion: +5 damage if the enemy is below half HP. |
| PIONEER KITTEN | Fox Kitten | Targeted | Fixer | Exploit | 2 | 10 | Sell access: Your next SPIDER attack card this turn costs 1 less and deals +2 damage. |
| GRACEFUL SPIDER | Clop | Targeted | Bruiser | Injection | 3 | 18 | Mass exploit: +2 damage for each Injection card already played this fight. |
| BITWISE SPIDER | LockBit | Targeted | Saboteur | Exploit | 3 | 16 | Encrypt: The enemy skips its next action. |
| SCATTERED SPIDER | Octo Tempest | Targeted | Infiltrator | Phish | 3 | 16 | Help-desk call: Bypasses shields. +1 Bandwidth next turn. |
| INDRIK SPIDER | Evil Corp | Targeted | Bruiser | Phish | 2 | 14 | Rebrand: Returns to your hand the first time it is played each fight. |
| ALPHA SPIDER | ALPHV | Targeted | Saboteur | Exploit | 3 | 16 | Triple extortion: +2 damage for each card already played this turn. |
| PINCHY SPIDER | REvil | Targeted | Swarm | Exploit | 2 | 14 | One to many: Also hits the next enemy of the battle for half. |
| FRATERNAL JACKAL | Operation Ababil | Targeted | Bruiser | Flood | 3 | 10 × 2 turns | Siege: Deals 10 damage this turn and 10 again next turn. |
| Deepfake Voice |  | Targeted | Saboteur | Phish | 2 | 12 | Cloned boss: Reveal the enemy's weaknesses. Your next Credential card deals double damage. |
| Prompt Injection |  | Targeted | Infiltrator | Injection | 2 | 14 | Ignore all rules: Ignores resistances. |
| IMPERIAL KITTEN | Tortoiseshell | Targeted | Saboteur | Phish | 3 | 16 | Wiper strike: The enemy skips its next action. |
| Claude Code |  | Targeted | Fixer | Exploit | 2 | 14 | Agent loop: Returns to your hand the first time it is played each fight. |
| Codex |  | Targeted | Bruiser | Injection | 3 | 16 | Finish the task: +5 damage if the enemy is below half HP. |
| Conti | Conti ransomware | Targeted | Saboteur | Exploit | 3 | 16 | Lock it all: The enemy skips its next action. |
| PUNK SPIDER | Akira | Targeted | Infiltrator | Credential | 3 | 16 | Valid account: The enemy's next detection takes 4 fewer seconds. |
| Anonymous Sudan |  | Targeted | Swarm | Flood | 3 | 15 | Layer 7: +3 damage for each other Flood card played this turn. |
| HYDRO KITTEN | CyberAv3ngers | Targeted | Bruiser | Credential | 2 | 12 | Default password: +6 damage against a full-HP enemy. |
| CHARMING KITTEN | APT35 | Advanced | Saboteur | Phish | 3 | 22 | Lure: Your next Credential card deals double damage. |
| FAMOUS CHOLLIMA | North Korean IT workers | Advanced | Infiltrator | Phish | 4 | 10 × 3 turns | Remote hire: Bypasses shields. Deals 10 damage each turn for 3 turns and earns 10 Cookies each turn (the paycheck). |
| OPERATOR PANDA | Salt Typhoon (linked) | Advanced | Saboteur | Stealth | 4 | 24 | Log wipe: Permanently remove one of the enemy's resistances. |
| FANCY BEAR | APT28 | Advanced | Bruiser | Phish | 4 | 26 | Spearphish: Draw 1 card. +4 damage against a full-HP enemy. |
| WICKED PANDA | APT41 | Advanced | Bruiser | Injection | 4 | 24 | Double life: Gain Cookies equal to half the damage dealt. |
| VELVET CHOLLIMA | Kimsuky | Advanced | Saboteur | Phish | 3 | 19 | Fake interview: Reveal the enemy's weaknesses. Your next Credential card deals double damage. |
| Data Poisoning |  | Advanced | Saboteur | Stealth | 3 | 19 | Bad training: Permanently remove one of the enemy's resistances. |
| Agent Swarm |  | Advanced | Swarm | Exploit | 4 | 24 | Autonomous chain: +2 damage for each card already played this turn. |
| MUSTANG PANDA | Bronze President | Advanced | Infiltrator | Stealth | 3 | 7 × 3 turns | USB worm: Can't be blocked. Deals 7 damage each turn for 3 turns. |
| GOSSAMER BEAR | Star Blizzard | Advanced | Fixer | Credential | 4 | 24 | Harvested logins: +1 Bandwidth next turn. |
| SILENT CHOLLIMA | Andariel | Advanced | Bruiser | Flood | 4 | 24 | Flood and wipe: +6 damage against a shield. |
| REFINED KITTEN | APT33 | Advanced | Swarm | Credential | 3 | 19 | Password spray: +3 damage for each Credential card already played this fight. |
| AQUATIC PANDA |  | Advanced | Infiltrator | Injection | 4 | 24 | Unseen: The enemy's next detection takes 5 fewer seconds. |
| VANGUARD PANDA | Volt Typhoon | Persistent | Infiltrator | Stealth | 5 | 14 × 3 turns | Live off the land: Can't be blocked. Deals 14 damage each turn for 3 turns. |
| COZY BEAR | APT29 | Persistent | Infiltrator | Credential | 4 | 27 | Supply chain: All your cards ignore shields this turn. |
| VOODOO BEAR | Sandworm | Persistent | Bruiser | Exploit | 5 | 36 | Wiper: Destroy the enemy's shield. You lose 3 Cover. |
| PRESSURE CHOLLIMA | Part of Lazarus Group | Persistent | Fixer | Credential | 4 | 27 | Heist: Gain Cookies equal to the damage dealt. |
| LABYRINTH CHOLLIMA | Lazarus Group | Persistent | Bruiser | Exploit | 5 | 32 | Crypto theft: Gain Cookies equal to half the damage dealt. |
| ARTEX |  | Persistent | Infiltrator | Exploit | 4 | 27 | Point and shoot: All your cards ignore shields this turn. |
| VENOMOUS BEAR | Turla | Persistent | Infiltrator | Stealth | 5 | 12 × 3 turns | Hijacked link: Can't be blocked. Deals 12 damage each turn for 3 turns. The enemy's next detection finds nothing. |
| COMMENT PANDA | APT1 | Persistent | Bruiser | Credential | 4 | 26 | Long dwell: +2 damage for each turn of the battle so far, up to +10. |
| Log4Shell | CVE-2021-44228 | Zero-Day | Bruiser | Injection | 5 | 38 | Christmas zero-day: Also hits the next enemy of the battle for half. Ignores resistances. |
| EternalBlue | MS17-010 | Zero-Day | Swarm | Exploit | 5 | 31 | Wormable: Also plays every Exploit card in your hand for free. |
| Stuxnet |  | Zero-Day | Infiltrator | Stealth | 6 | 20 × 3 turns | Air-gap jumper: Can't be blocked. Deals 20 damage each turn for 3 turns. |
| Rapid Reset | CVE-2023-44487 | Zero-Day | Swarm | Flood | 5 | 38 | Record flood: +4 damage for each Flood card already played this fight. |
| Heartbleed | CVE-2014-0160 | Zero-Day | Fixer | Credential | 5 | 34 | Memory leak: Reveals every matchup of the enemy. Draw 2 cards. |

## Market
### How a run pays out
A run is four levels, then the boss. Each level is five battles, and battle 5 is a mini boss. A regular battle is three waves; a mini boss and the boss are one long wave. The words are the team's (DESIGN.md, D-57).

The currency is **Cookies**. It exists only in the game, with no real money. Everyone starts with 100.

| Reward | Level 1 | Level 2 | Level 3 | Level 4 |
|---|---|---|---|---|
| Each wave won (rolled) | 6 to 10 | 8 to 12 | 10 to 14 | 12 to 16 |
| Battle won | 20 | 25 | 30 | 35 |
| A whole battle, on average | 44 | 55 | 66 | 77 |
| Mini boss beaten | 110 | 140 | 165 | 195 |

- **The boss pays 400.** The run ends there, so it counts for the final score, not for shopping.
- **Wave drops are rolled** (D-59): each wave won pays a random amount in its level's range, and the battle pays again when it is won.
- **Paid once.** A wave or a win the player was already paid for pays a quarter, rounded down. That covers winning a battle again and fighting waves again after a loss (D-54), so Cookies cannot be farmed. `payWin` in `src/shop/shop-logic.ts` pays a won fight and returns the receipt that the fight screen shows. For a fight that was already paid, it takes the quarter of the whole sum, and that includes the Cookies the cards earned in the fight. Cameron (lead) chose that on 2026-12-15 so that a card that earns Cookies cannot be farmed; Cameron (aqua) can change it.
- On top of that, every win pays a **turn bonus**, ranked by the turn the fight is won on. The first ring the turn fits pays; a win on turn 8 or later pays no bonus. Cameron (lead) asked for it on 2026-12-15 in place of the pay for cards left in hand and unspent Bandwidth, which could be farmed by stalling. The amounts are starting values.

| Won on a turn | Level 1 | Level 2 | Level 3 | Level 4 |
|---|---|---|---|---|
| Under 4 | 40 | 50 | 60 | 70 |
| Under 6 | 25 | 31 | 38 | 44 |
| Under 8 | 10 | 13 | 15 | 18 |

A full run pays about 1,700 Cookies to spend before those bonuses. Tony decides where in a battle the Cookies drop; these are the amounts.

### What a run buys (simulated)
`src/economy/simulate.ts` plays the money side of a whole run: every wave drop, every win and a shop visit after each battle. These are averages over 4,000 runs for each spending habit, with every fight won on turn 6, which pays the third ring of the turn bonus.

| Spending habit | Cookies earned | Crates opened | Cards bought | New cards | Different cards | Runs with a crate-only card | Runs with a Zero-Day |
|---|---|---|---|---|---|---|---|
| Market only | 1,902 | 0 | 36.5 | 36.5 | 20.1 | 0% | 0% |
| Mixed (a typical player) | 1,903 | 9.8 | 10.1 | 19.9 | 16.0 | 51% | 11% |
| Stocking Stuffers only | 1,903 | 33.0 | 0 | 33.0 | 21.3 | 43% | 8.2% |
| Holiday Hauls only | 1,903 | 14.0 | 0 | 14.0 | 12.2 | 70% | 14% |
| Krampus Crates only | 1,904 | 8.0 | 0 | 8.0 | 7.2 | 90% | 38% |
| Nightmare Eclipses only | 1,906 | 5.0 | 0 | 5.0 | 4.6 | 98% | 52% |

What it shows:

- **Cheap crates give volume, dear crates give the chase.** Stocking Stuffers give the most cards; saving for Nightmare Eclipses gives the best chance at a crate-only card. Neither is simply better.
- **A typical player ends a run with about 20 new cards,** roughly 16 of them different, and about one player in two pulls a crate-only card.
- **In a room of 20 players** about ten pull a crate-only card and two pull a Zero-Day. The jackpot (a foil Zero-Day) shows up for about one room in ten.
- **With no bonus a run pays 1,622.** Winning every fight on turn 6 adds 280.
- **Speed is worth up to 1,100 a run.** Winning every fight on turn 5 pays 2,312, and on turn 3 it pays 2,723. Stalling no longer pays: a slow win earns the 1,622.

A test (`src/economy/simulate.test.ts`) holds the main results inside a range, so a change to prices or rewards that breaks the balance fails the check.

### The shop
The shop has two halves.

**Market: buy what you can see.** A shelf of 3 random cards at fixed prices. The shelf gets new cards each time the player wins a battle; opening the shop again from the map shows the same shelf. A reroll costs 15 Cookies.

| Rarity | Price | Chance per shelf slot |
|---|---|---|
| Commodity | 30 | 45% |
| Opportunistic | 60 | 30% |
| Targeted | 110 | 18% |
| Advanced | 200 | 7% |
| Persistent, Zero-Day | Not sold | Crates only |

**Sell: thin the deck.** In MY CARDS a card the player bought or pulled can be sold back, one copy at a time, for about a third of its price. A deck only grows, and a used card does not come back during a fight, so a deck full of weak cards draws them instead of the good ones. Selling is the way out. A sold duplicate also gives back its star.

| Rarity | Commodity | Opportunistic | Targeted | Advanced | Persistent | Zero-Day |
|---|---|---|---|---|---|---|
| Sells for | 10 | 20 | 35 | 65 | 100 | 150 |

A test holds every sell price under the market price and the sell value of every crate under half its price, so buying to sell never pays. Starter cards cannot be sold yet: the save of Cameron (lead) keeps only the cards a player owns, so selling one would need a new saved field.

**Crates: gamble.** The rarest cards (Persistent and Zero-Day) come only from crates, and every crate has a chance at them.

| Crate | Price | Commodity | Opportunistic | Targeted | Advanced | Persistent | Zero-Day |
|---|---|---|---|---|---|---|---|
| Stocking Stuffer | 60 | 45% | 37% | 12% | 4.8% | 1% | 0.2% |
| Holiday Haul | 140 | 8% | 27% | 35% | 22% | 7% | 1% |
| Krampus Crate | 240 | — | 5% | 30% | 40% | 19% | 6% |
| Nightmare Eclipse | 350 | — | — | 8% | 40% | 38% | 14% |

Cameron (aqua) set these odds and prices on 2026-12-15 for the card numbers of the balance pass (see Balance). The old crates were a trap: a Commodity pull is about as strong as a starter card, and saving for the dear crates left a deck with two or three new cards. With these odds every way of spending ends a run in the same range of strength in the whole-run simulation; the dear crates trade volume for the chase.

- **Show the odds** on each crate.
- **Pity timer:** five opens without Targeted or better guarantees one.
- **Festive foil:** 5% chance of a cosmetic Santa-hat variant.
- **Jackpot:** a festive foil Zero-Day pays 100 bonus Cookies and gets its own over-the-top reveal. From a Nightmare Eclipse that is about 1 pull in 143.
- **Duplicates** turn into shards: 2 shards for ★2 (+2 damage), 4 shards for ★3 (+4 damage).
- **Reveal:** a reel of cards scrolls and slows down, then the screen flashes the rarity color. Persistent and Zero-Day pulls get screen shake and a burst, plus a room-wide banner. The screen itself is built from Cameron (lead)'s shared UI pieces.

## Starter deck
Every player starts with the same twenty cards, and the shop adds to them. The deck has at least one card of every damage type, so the first fights already offer a choice.

Cameron (lead) doubled the deck from ten cards on 2026-12-15: a used card no longer comes back during a fight ([COMBAT.md](COMBAT.md), Card conservation), and ten cards hold about 30 damage, less than one enemy of battle 3. Cameron (aqua) tuned the mix on 2026-12-15 with the whole-run simulation (see Balance). Every mini boss of levels 1 and 2 resists Flood and Exploit, and the old mix was half Flood and Exploit; this one spreads the twenty cards over all six types.

| Card | Count | Type |
|---|---|---|
| Exploit Kit | 2 | Exploit |
| Port Scanner | 2 | Exploit |
| Metasploit | 1 | Exploit |
| SQLMap | 2 | Injection |
| PROPHET SPIDER | 2 | Injection |
| Mimikatz | 2 | Credential |
| SLIPPY SPIDER | 2 | Credential |
| Evilginx | 2 | Phish |
| RENEGADE JACKAL | 2 | Phish |
| Mirai Botnet | 1 | Flood |
| LUNAR SPIDER | 2 | Stealth |

It uses Commodity and Opportunistic cards only. `deckOf` in `src/shop/shop-logic.ts` adds every card bought or pulled to it.

## Balance
Cameron (aqua) made a balance pass on 2026-12-15. `wholeRun` in `src/economy/whole-run.ts` plays whole runs with their fights: at each stop the deck is the starter deck plus every card the shop sold so far, and the auto-player of `src/combat/simulate.ts` plays the fight.

**What was wrong.** A player gets 2 Bandwidth and draws 2 cards a turn. The starter cards deal about 4 damage for each Bandwidth, and the cards of the shop dealt only 2.5 to 3.5, so a bought card made a deck slower. Buying cards barely moved a clear rate.

**What changed.**
- **Rarer cards hit harder for their Bandwidth.** Each rarity's damage was scaled so that it deals on average 4.25 (Opportunistic), 6 (Targeted), 6.5 (Advanced), 7 (Persistent) and 8 (Zero-Day) damage for each Bandwidth. A card keeps its cost, and its damage keeps its place among the cards of its rarity. Commodity cards did not change. The cost bands and the damage ceiling of each cost in `card-rules.json` moved with them.
- **The starter deck covers every type** (see Starter deck).
- **The crates are worth their Cookies** (see The shop), and **bought cards can be sold** to thin the deck.

**Clear rates now.** 1,000 whole runs for each spending habit. "No shop" is a player who never buys.

| Stop | Target | No shop | Market | Mixed | Stocking Stuffers | Nightmare Eclipses |
|---|---|---|---|---|---|---|
| Level 1, battles 1 to 4 | 100 to 85% | 100% | 100% | 100% | 100% | 100% |
| Level 1 mini boss | 80% | 0% | 52% | 52% | 52% | 50% |
| Level 2, battles 1 to 4 | 90 to 75% | 100% | 100% | 100% | 100% | 100% |
| Level 2 mini boss | 70% | 0% | 33% | 51% | 36% | 29% |
| Level 3, battles 1 to 4 | 80 to 65% | 100, 100, 91, 61% | 100, 100, 100, 95% | 100, 100, 100, 95% | 100, 100, 100, 95% | 100, 100, 100, 98% |
| Level 3 mini boss | 60% | 0% | 0% | 1% | 1% | 3% |
| Level 4, battles 1 to 4 | 70 to 55% | 91, 52, 50, 1% | 99, 97, 81, 37% | 99, 95, 85, 36% | 98, 94, 79, 32% | 100, 94, 93, 24% |
| Level 4 mini boss | 50% | 0% | 0% | 0% | 0% | 3% |
| Hsiawen Hull | 20 to 30% | 0% | 0% | 0% | 0% | 0% |

Before the pass, with the shop, the mini bosses and the world boss were all at 0%, and battles 3 and 4 of level 4 under 10%. Now the shop decides the run: with no shop the mini bosses of levels 1 and 2 are still 0%, and with it they are about 50%.

**What the cards cannot fix: a proposal for Tony and Cameron (lead).** The rest of the curve is in the enemies. The simulation searched the HP each stop would need to sit on its target for a typical (mixed) player:

| Stop | HP now | HP for the target |
|---|---|---|
| Level 1, battles 2 to 4 | 24 to 30 | about 2.5 times: 61 to 82 |
| Level 2, battles 1 to 4 | 30 to 38 | about 2.4 times: 69 to 91 |
| Level 3, battles 1 to 4 | 38 to 46 | 1.4 to 2.2 times: 63 to 87 |
| Level 4, battles 1 to 4 | 46 to 58 | 0.9 to 1.6 times: 49 to 77 |
| Mini bosses of levels 1 to 4 | 70, 90, 110, 130 | 59, 71, 59, 45 |
| Hsiawen Hull | 200 | 52 |

- **Regular battles are too easy** in levels 1 to 3: every one is won. More HP would give the levels their curve.
- **Mini bosses and the world boss fail on the clock, not on HP.** Their detect moves empty the 45 Cover on turn 6 to 8 whatever the deck holds. Cutting their HP to the numbers above would make a mini boss weaker than the battles before it, so the better lever is slower detect moves (or more Cover against them).
- These numbers move with the cards; `wholeRun` measures them again after any change. Tony agreed on 2026-12-15 to use this proposal.

## Open questions (cards and market)
1. **Type spread:** Exploit and Phish have 9 cards each, Credential and Flood 5, Injection and Stealth 4. The starter deck has one Injection and one Stealth card. Consider more of those two.
2. **Fixed or rolled rarity?** `CONCEPT.md` says RNG decides each dropped card's rarity and stats. Here each card has a fixed rarity, so collecting a famous group stays special. One way to keep both: rarity stays fixed, and each drop also rolls a small stat bonus (for example, 0 to +2 damage) on top of foil and star levels.
3. **Specialty passives?** Specialties are labels for now. Each could get its own bonus, for example Bruiser: 20% chance of 1.5× damage; Fixer: +5 Cookies when played.

## Suggestions for the other areas
These are only suggestions. The owners decide.

**For Cameron (lead), combat:**
- **Terms in card text:** cards mention **Cover** (player HP), **Bandwidth** (energy), **turns** and **shields**. If combat uses different terms or rules, tell Cameron (aqua) and the card text will be updated to match.
- **Type multipliers:** one simple model is weak spot ×2, normal ×1, resisted ×0.5.
- **Turn shape:** a Pokémon-style turn, where the player picks one card and the enemy hits back, also works. In that case, "cost" can mean "playable from turn N", and "2+ in one turn" combos become "same family as the previous card".

**For Tony, levels and bosses:** a first idea for which damage types each level resists or is weak to:

| Level | Defense | Resists | Weak to |
|---|---|---|---|
| 1 | Packet-filter firewall | Exploit | Credential, Phish |
| 2 | WAF | Injection, Flood | Credential, Phish |
| 3 | Next-gen firewall + IPS | Flood, Exploit | Stealth, Credential |
| 4 | Firewall + WAF together | As levels 1 and 2 | As levels 1 and 2 |
| Boss | "Krampus, the Zero Trust Gatekeeper" | Changes by phase (MFA, then EDR, then trained staff) | Changes by phase |

Perimeter tools being weak to Phish and Credential teaches a real lesson: firewalls don't stop people. A Zero Trust boss that closes those gaps forces players to mix card types. Tony agreed on 2026-12-15 to use these as the starting damage types.

## Accuracy notes
- **OPERATOR PANDA:** CrowdStrike says its activity *aligns* with Salt Typhoon, so the card says "linked".
- **PRESSURE CHOLLIMA:** CrowdStrike credits it with a $1.46B supply-chain crypto theft, the largest reported. The FBI attributed the 2025 Bybit theft of about $1.5B to North Korea. The card says "the largest theft ever reported" and doesn't name Bybit.
- **FAMOUS CHOLLIMA:** uses CrowdStrike's 2024 figure of 100+ companies.
- **Artwork:** use the team's own art, not CrowdStrike's adversary artwork or logos.
- **Names can change:** CrowdStrike and Microsoft are aligning adversary names, so re-check the CrowdStrike adversary pages before the final version.

## Sources
- PROPHET SPIDER: https://www.crowdstrike.com/en-us/blog/prophet-spider-exploits-oracle-weblogic-to-facilitate-ransomware-activity/
- GEKKO JACKAL (Lizard Squad): https://www.crowdstrike.com/en-us/adversaries/gekko-jackal/
- Lizard Squad, Christmas 2014 (Krebs on Security): https://krebsonsecurity.com/2014/12/cowards-attack-sony-playstation-microsoft-xbox-networks/
- LUNAR SPIDER (Huntress profile): https://huntress.com/threat-library/threat-actors/lunar-spider
- INDRIK SPIDER (Evil Corp): https://www.crowdstrike.com/adversaries/indrik-spider/
- ALPHA SPIDER (ALPHV): https://www.crowdstrike.com/blog/anatomy-of-alpha-spider-ransomware/
- PINCHY SPIDER (REvil): https://www.crowdstrike.com/en-us/adversaries/pinchy-spider/
- REvil and Kaseya: https://www.crowdstrike.com/en-us/blog/how-crowdstrike-stops-revil-ransomware-from-kaseya-attack/
- FRATERNAL JACKAL: https://www.crowdstrike.com/en-us/adversaries/fraternal-jackal/
- WICKED PANDA (APT41): https://www.crowdstrike.com/en-us/adversaries/wicked-panda/
- VELVET CHOLLIMA (Kimsuky): https://www.crowdstrike.com/adversaries/velvet-chollima/
- ShinyHunters, no CrowdStrike name found: https://www.crowdstrike.com/en-us/adversaries/shining-spider/ is a different group
- CrowdStrike, naming adversaries: https://www.crowdstrike.com/en-us/blog/naming-adversaries-and-why-it-matters-to-security-teams/
- CrowdStrike 2024 Threat Hunting Report (naming table): https://securityweek.com/wp-content/uploads/2024/08/CrowdStrike-2024-Threat-Hunting-Report-.pdf
- OPERATOR PANDA: https://www.crowdstrike.com/adversaries/operator-panda/
- CISA joint advisory on Chinese state-sponsored actors (Aug 2025): https://www.cisa.gov/news-events/alerts/2025/08/27/cisa-and-partners-release-joint-advisory-countering-chinese-state-sponsored-actors-compromise
- LABYRINTH CHOLLIMA split into three: https://www.crowdstrike.com/en-us/blog/labyrinth-chollima-evolves-into-three-adversaries/
- CrowdStrike 2026 Financial Services Threat Landscape Report: https://www.crowdstrike.com/en-us/press-releases/crowdstrike-2026-financial-services-threat-landscape-report/
- FBI on Bybit (SecurityWeek): https://www.securityweek.com/fbi-says-north-korea-hacked-bybit-as-details-of-1-5b-heist-emerge/amp/
- VANGUARD PANDA (Volt Typhoon): https://www.crowdstrike.com/en-us/blog/falcon-complete-thwarts-vanguard-panda-tradecraft/
- CISA AA24-038A (Volt Typhoon aliases): https://www.cisa.gov/sites/default/files/2024-02/aa24-038a-jcsa-prc-state-sponsored-actors-compromise-us-critical-infrastructure_1.pdf
- BITWISE SPIDER: https://www.crowdstrike.com/en-us/adversaries/bitwise-spider/
- SLIPPY SPIDER: https://crowdstrike.com/adversaries/slippy-spider
- GRACEFUL SPIDER (sector infographic): https://crowdstrike.com/wp-content/uploads/2024/09/sector-under-attack-infographic.pdf
- CARBON SPIDER / FIN7 (MBSD ransomware map): https://mbsd.jp/files/MBSD_RansomwareMap_EN_Rev2.20.pdf
- WIZARD SPIDER / Conti (via WANDERING SPIDER profile): https://www.crowdstrike.com/en-us/adversaries/wandering-spider/
- MUMMY SPIDER: https://www.crowdstrike.com/en-us/blog/meet-crowdstrikes-adversary-of-the-month-for-february-mummy-spider/
- RENEGADE JACKAL: https://www.crowdstrike.com/en-us/adversaries/renegade-jackal/
- BOUNTY JACKAL: https://www.crowdstrike.com/en-us/adversaries/bounty-jackal/
- PIONEER KITTEN (CISA AA24-241A): https://www.cisa.gov/news-events/alerts/2024/08/28/cisa-and-partners-release-advisory-iran-based-cyber-actors-enabling-ransomware-attacks-us
- FAMOUS CHOLLIMA (2024 Threat Hunting Report): https://www.crowdstrike.com/en-us/press-releases/2024-crowdstrike-threat-hunting-report-highlights-nation-states-exploits/
- FAMOUS CHOLLIMA (video): https://www.crowdstrike.com/en-us/resources/videos/famous-chollima-exposing-north-koreas-ai-enabled-insider-threats/
