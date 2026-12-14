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
| `src/levels/levels.json`, the `theme` of each level | Level 1: "No vendor defends it. The mini boss is a honeypot." | Level 1: Juniper defends it, and the mini boss is Threat Labs. The vendor of each other level |

## Open questions

| # | Question | Decides |
|---|---|---|
| 2 | Level 4 has five vendors and four battles before its mini boss. Which vendor has which battle, and which is the mini boss? | Tony |
| 3 | The five vendors of level 4 are teams of people. An enemy is a building or a machine, never a person (DESIGN.md, Levels). Is each one a tower? | Tony |
| 4 | Enemy data is in `src/combat/combat.json`. Who adds the real enemies to it? | Tony, Cameron (lead) |

Answered on 2026-12-14: level 1 is Juniper, so its mini boss is a Juniper device, not a honeypot.

## The first enemy (proposal)

The team builds the enemies one at a time. The drawings are in `docs/design/enemy-sketch/`: open `/docs/design/enemy-sketch/index.html` on the dev server. Add `?page=2` for battles 2 and 3, and `?page=3` for battle 4 and the mini boss. The first is battle 1 of Null Route Wastes.

**Edge Router.** A router of the kind Juniper makes for the backbone of the internet, bolted to a leaning relay mast in the basin, still forwarding traffic across the wastes.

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

Battle 1 can also bring an **Access Switch** (HP 14, weak to Credential, a factory password) and a **Cable Rat**, a scavenger creature (HP 10, weak to Flood, resists Phish).

## Battles 2 and 3 of level 1 (proposal)

Each battle has one Juniper machine and one creature of the Wastes. Each teaches one damage type, so a player meets all six before the mini boss: Exploit, Credential and Flood in battle 1, Phish in battle 2, Injection in battle 3, Stealth in battle 4.

| | Access Point (battle 2) | Static Moth (battle 2) | Uplink Dish (battle 3) | Pit Crawler (battle 3) |
|---|---|---|---|---|
| What it is | A cloud-run access point on a dead lamp post | A creature drawn to radio noise | A cracked satellite dish on the crater rim | Something the pit changed, with fiber glowing under its shell |
| Kind | Defense | Creature | Defense | Creature |
| HP | 26 | 8 | 28 | 12 |
| Weak to | Phish. It trusts a friendly login page | Exploit | Injection. It relays any signal it is sent | Stealth. It hunts by sound |
| Resists | Stealth. It hears every device | Flood. Traffic feeds it | Exploit | Flood |
| Moves | Scan the air: detect 3. Kick a client: shield 4. Rogue alert: detect 5 | Flutter: shield 2. Swarm the signal: detect 3 | Lock on: shield 5. Beam the logs: detect 4. Wide sweep: detect 5 | Burrow: shield 3. Lash out: detect 4 |

The HP of the machines rises by battle: 24, 26, 28, 30, then 70 for the mini boss. The Uplink Dish is weak to Injection, like the mini boss, so battle 3 prepares the player for it.

## Battle 4 and the mini boss of level 1 (proposal)

**Session Router**, battle 4. A heavy router that checks every login.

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
| Sprite | 64 dp, the elite size (D-36) |

The numbers are starting values, to tune against the 80% clear rate that COMBAT.md sets for the mini boss of level 1.
