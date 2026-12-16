# Vendors of the levels

Written by Cameron (aqua) for the team. Tony, Cameron (lead) and Cameron (aqua) agreed this change together on 2026-12-14. Levels, enemies and bosses belong to Tony ([RESPONSIBILITIES.md](RESPONSIBILITIES.md)), so this file states the change and what must follow. It does not change his files.

## The change

Each level is defended by the products of a security vendor ([DESIGN.md](../DESIGN.md), D-44). The vendors are now:

| Level | Place | Vendor before | Vendor now |
|---|---|---|---|
| 1 | Null Route Wastes | None | **Juniper** |
| 2 | Firewall Ridge | Fortinet | Fortinet (no change) |
| 3 | Proxy Marsh | None for now | **SentinelOne** |
| 4 | Subnet Sprawl | Proposed: Microsoft, CrowdStrike, Cisco | **CrowdStrike, Mandiant, Google threat hunting, X-Force, Unit 42** |

X-Force is the threat team of IBM. Unit 42 is the threat team of Palo Alto Networks. Mandiant is part of Google.

The rules of D-44 stay: the names are the real names for now and can change, and the art is our own, with no vendor logo and no vendor artwork.

## What must change to match

These are in Tony's area. Tony makes them, or says who does.

| Where | What it says now | What it must say |
|---|---|---|
| DESIGN.md, D-44 and the vendor table | Level 1 has no vendor; level 3 has none for now; level 4 is proposed as Microsoft, CrowdStrike and Cisco | The four rows above |
| DESIGN.md, D-45 | The mini boss of level 1 is a honeypot | The mini boss of level 1 is a Juniper device, Threat Labs. The Null Route stays the landmark |
| DESIGN.md, D-46 | Level 3 is "the gateways" | SentinelOne protects endpoints, so the layer of level 3 changes or its theme does |
| DESIGN.md, Levels, level 4 landmark | Two or three towers, one for each vendor | Five towers, one for each of the five teams |
| DESIGN.md, D-53 | A regular battle is three waves of one to four enemies | A battle is one enemy, drawn at random from the pool of that battle (see below). A mini boss and the boss are one fixed enemy |
| `src/levels/levels.json`, the `theme` of each level | Level 1: "No vendor defends it. The mini boss is a honeypot." | Level 1: Juniper defends it, and the mini boss is Threat Labs. The vendor of each other level |

Tony agreed to all of this on 2026-12-15; DESIGN.md and `src/levels/levels.json` are updated.

## Open questions

| # | Question | Decides |
|---|---|---|
| 2 | Level 4 has five vendors and four battles before its mini boss. Which vendor has which battle, and which is the mini boss? | Tony |
| 3 | The five vendors of level 4 are teams of people. An enemy is a building or a machine, never a person (DESIGN.md, Levels). Is each one a tower? | Tony |
| 4 | Enemy data is in `src/combat/combat.json`. Who adds the real enemies to it? | Tony, Cameron (lead) |

Answered on 2026-12-14: level 1 is Juniper, so its mini boss is a Juniper device, not a honeypot.

Answered on 2026-12-15 by Tony: question 2 — the battles go Unit 42, X-Force, Google, Mandiant, and the mini boss is CrowdStrike; question 3 — five towers, one for each team; question 4 — Tony and Cameron (lead) add the real enemies to `src/combat/combat.json`.

## How a battle picks its enemy

Since 2026-12-15 a battle has waves, to try out ([COMBAT.md](COMBAT.md), Waves): the enemy below is its last wave, at the HP below, and an enemy of each earlier battle of the level comes before it. The detect amounts in `src/combat/combat.json` are scaled against this file as COMBAT.md says. Decided by the team on 2026-12-14: **a battle is one enemy, drawn at random from the pool of that battle**, so each run is different. A mini boss and the boss are always the same enemy. This replaces the three waves of D-53, and it fits combat as it is today, which shows one enemy at a time.

| Level 1 | Pool | HP |
|---|---|---|
| Battle 1 | MX Router, EX Switch, Junos Rat | 24, 22, 20 |
| Battle 2 | Mist AP, Mist Moth | 26, 24 |
| Battle 3 | PTX Dish, QFX Crawler | 28, 26 |
| Battle 4 | Session Smart | 30 |
| Mini boss | Threat Labs | 70 |

- The enemies in one pool are close in HP and in the size of their hits, so no draw makes a battle much easier or harder.
- Battle 4 has only one enemy in its pool, so it is the same every run. Add a second enemy to it, or let it draw from the enemies of battles 1 to 3.
- The economy pays one Cookie drop for a battle now, not three, and the battle win pays more to keep the income of a run the same (`src/economy/economy.json`).

## The first enemy (proposal)

The team builds the enemies one at a time. Level 1 enemies are named the way Juniper names its products: the machines by Juniper's real product lines (MX routers, EX switches, Mist access points, PTX and QFX, Session Smart routing), and the creatures in the same style. The drawings are in `docs/design/enemy-sketch/`: open `/docs/design/enemy-sketch/index.html?page=N` on the dev server. Level 1 is pages 1 to 3, level 2 is pages 4 to 6. The first is battle 1 of Null Route Wastes.

**MX Router.** A router of the kind Juniper makes for the backbone of the internet, bolted to a leaning relay mast in the basin, still forwarding traffic across the wastes.

| | |
|---|---|
| HP | 24 |
| Weak to | Exploit. A device on the edge of the internet is exposed and is often not patched |
| Resists | Flood. Moving a huge volume of traffic is what a backbone router is for |
| Move 1 | Null-route the source: shield 4 |
| Move 2 | Log the session: detect 3 (the player loses 3 Cover) |
| Move 3 | Raise an alarm: detect 5 |
| Sprite | 48 dp. A wide, flat grey-blue chassis with a row of port lights and two antennas |

The moves use the two kinds combat has today, detect and shield ([COMBAT.md](COMBAT.md)). The numbers are starting values for the first playtest, against the 95% clear rate that COMBAT.md sets for battle 1 of level 1.

The pool of battle 1 also has an **EX Switch** (HP 22, weak to Credential, a factory password) and a **Junos Rat**, a scavenger creature (HP 20, weak to Flood, resists Phish).

## Battles 2 and 3 of level 1 (proposal)

The pool of each battle has one Juniper machine and one creature of the Wastes. Each teaches one damage type, so a player meets all six before the mini boss: Exploit, Credential and Flood in battle 1, Phish in battle 2, Injection in battle 3, Stealth in battle 4.

| | Mist AP (battle 2) | Mist Moth (battle 2) | PTX Dish (battle 3) | QFX Crawler (battle 3) |
|---|---|---|---|---|
| What it is | A cloud-run access point on a dead lamp post | A creature drawn to radio noise | A cracked satellite dish on the crater rim | Something the pit changed, with fiber glowing under its shell |
| Kind | Defense | Creature | Defense | Creature |
| HP | 26 | 24 | 28 | 26 |
| Weak to | Phish. It trusts a friendly login page | Exploit | Injection. It relays any signal it is sent | Stealth. It hunts by sound |
| Resists | Stealth. It hears every device | Flood. Traffic feeds it | Exploit | Flood |
| Moves | Scan the air: detect 3. Kick a client: shield 4. Rogue alert: detect 5 | Flutter: shield 3. Swarm the signal: detect 4. White noise: detect 5 | Lock on: shield 5. Beam the logs: detect 4. Wide sweep: detect 5 | Burrow: shield 4. Lash out: detect 4. Coil and strike: detect 6 |

The HP of the machines rises by battle: 24, 26, 28, 30, then 70 for the mini boss. The PTX Dish is weak to Injection, like the mini boss, so battle 3 prepares the player for it.

## Battle 4 and the mini boss of level 1 (proposal)

**Session Smart**, battle 4. A heavy router that checks every login.

| | |
|---|---|
| HP | 30 |
| Weak to | Stealth. It trusts nothing it sees, so it misses what it cannot see |
| Resists | Credential |
| Moves | Drop the session: shield 5. Check the token: detect 4. Revoke access: detect 6 |
| Sprite | 48 dp |

**Threat Labs**, the mini boss, named after Juniper Threat Labs, Juniper's threat research team. It is their watchtower: a relay tower with a core switch for a head, wrapped in live cable that reaches out across the Wastes. Its alarm carries across the whole level to scare off attackers. It is a machine, not a creature, as a mini boss must be.

| | |
|---|---|
| HP | 70 |
| Weak to | Injection. It forwards whatever arrives on its ports |
| Resists | Flood and Exploit. It carries huge traffic, and it is the one device out here that was patched |
| Moves | Wail on every port: detect 8. Coil the cables: shield 8. Trace the route: detect 5. Scream through the Wastes: detect 10 |
| Sprite | 192 pixels, drawn at scale 1: a detailed concept image redrawn as beveled plates (`pixel-art.ts`) |

The numbers are starting values, to tune against the 80% clear rate that COMBAT.md sets for the mini boss of level 1.

## Level 2: Firewall Ridge, Fortinet (proposal)

The perimeter. Every enemy is named the way Fortinet names its products: the machines by the real product names, and the creatures in the same style. The pool of each battle has one Fortinet machine and one creature of the volcano ridge, in the colors of the ridge: rust ground, basalt and lava, with lights in the red and white of the Fortinet mark. The FortiBeetle and FortiGuard Labs wear the Fortinet mark itself, redrawn in pixels: a grid of three by three red blocks with no center, on white. **This was a break of D-44 as written ("no vendor logo"). Tony agreed on 2026-12-15 and D-44 now allows the mark.** The red is the nearest red of the game palette (`#e83b3b`); Fortinet's own is `#DA291C`. HP is a step above level 1.

| Battle | Pool | HP | Weak to | Resists |
|---|---|---|---|---|
| 1 | FortiGate | 32 | Credential: it stops attacks, not stolen logins | Exploit |
| 1 | FortiBat (creature) | 30 | Stealth | Flood |
| 2 | FortiWeb, the web application firewall | 34 | Phish: it blocks bad requests, not tricked users | Injection |
| 2 | FortiBeetle (creature), reared up to show the Fortinet mark on its belly | 32 | Injection | Exploit |
| 3 | FortiSandbox | 36 | Stealth: quiet code slips past it | Exploit |
| 3 | FortiCrab (creature) | 34 | Flood | Phish |
| 4 | FortiAnalyzer | 38 | Flood: a flood of events buries it | Stealth |
| 4 | FortiWorm (creature) | 36 | Exploit | Credential |

Every enemy has three moves, a shield and two detects, with hits from 4 to 8.

**FortiGuard Labs**, the mini boss, named after FortiGuard Labs, the threat research team of Fortinet. It is the gate of the Firewall, and it is alive: two round armored towers with glaring red eyes and red banners, fire on the towers and the wall, an arched mouth with white fangs over lava, and the Fortinet mark on a white plate over the door. Its art is a detailed concept image (`concepts/fortiguard-labs.png`) redrawn as beveled plates, like OverWatch.

| | |
|---|---|
| HP | 90 |
| Weak to | Phish. A firewall stops attacks, not people |
| Resists | Flood and Exploit |
| Moves | Seal the gate: shield 10. Deep inspection: detect 7. Geo-block: detect 9. Firestorm: detect 12 |
| Sprite | 192 pixels, drawn at scale 1: a detailed concept image redrawn as beveled plates (`pixel-art.ts`) |

The numbers are starting values, to tune against the clear rates that COMBAT.md sets for level 2 (90% falling to 72% for the mini boss).

## Level 3: Proxy Marsh, SentinelOne (proposal)

Every machine has the real name of a SentinelOne product, and the creature of the same battle shares its name, as in levels 1 and 2. The colors are the marsh: teal water, reeds and boardwalks, with lights in SentinelOne purple (the purple of the game palette, `#a884f3`). No SentinelOne logo is drawn. HP is a step above level 2.

| Battle | Pool | HP | Weak to | Resists |
|---|---|---|---|---|
| 1 | Sentinel Agent, the endpoint agent | 40 | Credential: a valid login looks normal | Exploit |
| 1 | Sentinel Frog (creature) | 38 | Flood | Stealth |
| 2 | Ranger, the network discovery scanner | 42 | Stealth: it maps only what it can see | Credential |
| 2 | Ranger Heron (creature) | 40 | Injection | Flood |
| 3 | Storyline, which links events into one story | 44 | Flood: a flood of events tangles it | Stealth |
| 3 | Storyline Eel (creature) | 42 | Exploit | Injection |
| 4 | Purple AI, the AI analyst | 46 | Injection: it obeys the wrong words | Phish |
| 4 | Purple Gator (creature) | 44 | Phish | Exploit |

Every enemy has three moves, a shield and two detects, with hits from 5 to 11.

**SentinelLabs**, the mini boss, named after SentinelLabs, the threat research team of SentinelOne. It is a storm cloud over the marsh with one giant eye in it, the eye of the Ranger grown huge, glaring down at the player. Radar pulses ring the eye, an acid-green scan beam sweeps the water below, and lightning falls from the cloud. Its colors are SentinelOne's (Sentinel Purple, deep purple, acid green and cloud), mapped to the nearest colors of the game palette.

| | |
|---|---|
| HP | 110 |
| Weak to | Stealth. It studies what it can see |
| Resists | Exploit and Injection |
| Moves | Rollback: shield 12. Reverse engineer: detect 8. Hunt query: detect 11. Publish the report: detect 14 |
| Sprite | 192 pixels, drawn at scale 1: a detailed concept image redrawn as beveled plates (`pixel-art.ts`) |

The numbers are starting values to tune. SentinelOne protects endpoints, not gateways, so D-46 ("level 3 is the gateways") was changed to the endpoint layer of level 3 when Tony agreed on 2026-12-15.

## Level 4: Subnet Sprawl, five teams (proposal)

Each team fields its own war mechs in its own colors: our own mecha designs, no vendor logos. The battles go Unit 42, X-Force, Google, Mandiant, and the mini boss is CrowdStrike. Every mech is named after a product of its team's company. The pool of a battle is the two mechs of that team. HP is a step above level 3.

| Battle | Team | Pool | HP | Weak to | Resists |
|---|---|---|---|---|---|
| 1 | Unit 42 (Palo Alto Networks) | Cortex XDR | 48 | Credential | Exploit |
| 1 | Unit 42 | Prisma Cloud | 46 | Stealth | Injection |
| 2 | X-Force (IBM) | QRadar | 52 | Flood | Stealth |
| 2 | X-Force | Guardium | 54 | Phish | Injection |
| 3 | Google threat hunters | SecOps | 56 | Injection | Flood |
| 3 | Google | VirusTotal | 54 | Stealth | Exploit |
| 4 | Mandiant | Managed Defense | 58 | Flood | Credential |
| 4 | Mandiant | Advantage | 56 | Credential | Phish |

Colors: Unit 42 is charcoal with orange, X-Force is blue with white, Google is white with blue, red, yellow and green trim, and Mandiant is red with white, each the nearest color of the game palette.

**OverWatch**, the mini boss, named after CrowdStrike Falcon Adversary OverWatch, the threat hunting team of CrowdStrike. It is a giant robotic war falcon coming in to land: head down, both wings thrown up in red blade feathers, black armor plates over exposed cables, pistons and gears, a glowing red core and eye, a hooked chrome beak, tail thrusters, and long chrome talons. The art started as a detailed concept image made with Codex's image generator (`docs/design/enemy-sketch/concepts/overwatch.png`), whose shapes were then redrawn at 192 pixels as flat beveled plates in the armor, red and chrome tones of the mechs (`overwatch-art.ts`). It is not the CrowdStrike logo.

| | |
|---|---|
| HP | 130 |
| Weak to | Credential. It hunts hands on the keyboard, so a valid login blends in |
| Resists | Stealth and Exploit |
| Moves | Wings up: shield 14. Hunt from above: detect 10. Talon strike: detect 13. Stoop: detect 16 |
| Sprite | 192 pixels, drawn at scale 1 |

The enemies of levels 1 to 3 were redrawn the same way on 2026-12-15, each from its own concept image, with the same design, name and numbers. The mechs are 144 pixels and the mini boss 192, drawn at scale 1. Like OverWatch, each mech started as a detailed concept image made with Codex's image generator (in `docs/design/enemy-sketch/concepts/`), and its shapes were then redrawn as flat beveled plates in the colors of the game palette (`pixel-art.ts`): layered armor, exposed cables and pistons, glowing cores and optics. The designs are our own.

## Animations (proposal)

Every enemy has four simple animations, all made in code by moving its one sprite, so no extra frames are drawn. The sketch page plays them in a loop; add `?anim=0` to the address for a still.

| Animation | What happens |
|---|---|
| Idle | By kind. Machines hum (a short buzz), creatures bob, the rat and the frog hop, fliers and the cloud and the falcon hover, worms, the eel, the crawler and Threat Labs sway, mechs and the gate breathe |
| Attack | A quick lunge toward the player |
| Hit | A white flash and a shake |
| Defeat | By kind. Machines power down: they flicker, spark, go dark and smoke. Creatures flash and run off to one side. Mini bosses and the mechs of level 4 flash white and break into falling bands with a burst of sparks. Hsiawen Hull crumbles to dust when the player beats him |

FortiGuard Labs also has a face that moves: its two eyes blink shut every few seconds, and its jaw chomps twice. Threat Labs blinks its two green eyes and shakes its cables in short bursts. OverWatch has the stoop: it rises while its core and eye flare, dives at the player with red afterimages, strikes with a flash and three talon slashes, and pulls back up. SentinelLabs blinks its one eye, and a bright green line sweeps down its scan beam every four seconds. The boxes of its eyes and teeth are in `FACE`. Add `?t=2` (any number of seconds) to the address to freeze the page at that moment.

The timings and distances are in `drawEnemy` in `docs/design/enemy-sketch/sketch.ts`, for Tony and Cameron (lead) to lift into the fight screen.

All four are in the fight screen. The defeat is there since 2026-12-15 (`src/ui/enemy-defeat.ts`): the enemy leaves when the player wins, and the result panel shows when it is gone, or at once on a click or a key. The kind of defeat of each enemy is baked to `src/ui/enemy-art/manifest.json`. A player who asks for reduced motion sees the panel at once, with the enemy dimmed.

## Final boss: Hsiawen Hull (agreed 2026-12-15)

The world boss at the CCC Security Center is our own boss, Hsiawen Hull, the SOC commander. He starts as a man and turns into a machine as he loses health. He is in the game since 2026-12-15: Cameron (lead) applied the handover patch of Cameron (aqua). His three stages, the glitch between them, the blink, the lasers, the Claude Code mascot and the honey GAME OVER are in `src/boss/final-boss.ts`, the win screen in `src/boss/ending.ts`, and his pictures in `src/boss/boss-art.ts`. His numbers are the entry `hsiawen-hull` of `src/combat/combat.json`, `src/ui/battle-screen.ts` draws him, and the last stop of `src/levels/run-screens.ts` fights him and shows the win screen. The target is that 20% to 30% of the players who reach him win; with the numbers below nobody does yet ([COMBAT.md](COMBAT.md), How to measure). The sketch is page 13 (`?page=13`), and it plays the whole fight in a loop.

| | |
|---|---|
| HP | 200 |
| Weak to | Stealth. He sees everything that makes noise |
| Resists | Flood and Phish. The SOC is staffed and trained |
| Moves | All-hands call: shield 16. Pull the logs: detect 10. Lock every account: detect 13. Escalate to P1: detect 16. Containment: detect 20 |
| Sprite | 192 pixels, three pictures in `boss-art.ts`, in a photo-like retro look: reduced to the 64 colors of the game palette with an ordered dither, like the digitized actors of old arcade games |

| Stage | Health | What the player sees |
|---|---|---|
| 1 | Above two thirds | A friendly man in a black fleece, arms crossed, smiling. He breathes and blinks |
| 2 | Two thirds to one third | Half his face is chrome with one red eye, and a metal arm shows through a torn sleeve. He fires one laser from the red eye |
| 3 | Below one third | A heavy machine in the manner of OverWatch: layered armor, thick bundles of purple, blue and orange cable, chrome pistons and a ringed red reactor in the chest, with the tatters of the fleece and his badge still on. Both eyes glow and fire lasers that sweep at the player |

- A glitch plays when he changes stage: rows of the old and the new picture mix and slip sideways.
- The Claude Code mascot shows up every eight seconds: it slides in from an edge of the screen, looks on, and leaves. It is drawn as it appears in the terminal, which is Anthropic's mark, in the nearest orange of the game palette.
- When the player loses, honey runs slowly down the screen from the top and covers the game, with GAME OVER, like the death screen of an old arcade game.

Open points, answered by Tony on 2026-12-15. The boss may be a person who turns into a machine, and his pictures made from the published press photo of Hsiawen with Cameron (aqua)'s say-so are agreed. The Claude Code mascot is allowed as an Anthropic mark (D-44). The numbers are still first guesses, to tune.

## Win screen (proposal)

Threat actors should never win, so winning the run does not feel like a win. Page 14 of the sketch (`?page=14`) plays it in a 26 second loop.

- The city burns in the background: two rows of skyline, fires with smoke on the roofs and in the streets, embers rising, and windows that go dark one by one.
- Green code falls over all of it.
- The words come in order: "SECURITY CENTER DOWN", "ACCESS GRANTED", then "YOU WIN" in green. It turns red and glitches as "BUT AT WHAT COST?" is typed under it.
- A tally is typed line by line: power grid offline, hospital records leaked, payroll encrypted, holiday party cancelled.
- It ends on "THREAT ACTORS NEVER REALLY WIN." and a blinking "WAKE UP AND GO PATCH SOMETHING".

The screen at the end of the run belongs to Tony and Cameron (lead); this is a sketch for them, all drawn in code.

