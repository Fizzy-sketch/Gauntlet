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
| DESIGN.md, D-45 | The mini boss of level 1 is a honeypot | To decide: the main product of Juniper, or the honeypot stays |
| DESIGN.md, D-46 | Level 3 is "the gateways" | SentinelOne protects endpoints, so the layer of level 3 changes or its theme does |
| DESIGN.md, Levels, level 4 landmark | Two or three towers, one for each vendor | Five towers, one for each of the five teams |
| `src/levels/levels.json`, the `theme` of each level | Level 1: "No vendor defends it. The mini boss is a honeypot." | The vendor of each level |

## Open questions

| # | Question | Decides |
|---|---|---|
| 1 | Is the mini boss of level 1 still a honeypot, or the main product of Juniper? | Tony |
| 2 | Level 4 has five vendors and four battles before its mini boss. Which vendor has which battle, and which is the mini boss? | Tony |
| 3 | The five vendors of level 4 are teams of people. An enemy is a building or a machine, never a person (DESIGN.md, Levels). Is each one a tower? | Tony |
| 4 | Enemy data is in `src/combat/combat.json`. Who adds the real enemies to it? | Tony, Cameron (lead) |

## The first enemy (proposal)

The team builds the enemies one at a time. This is the first: battle 1 of Null Route Wastes.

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

A possible lineup for the rest of level 1, not decided: battle 2 a switch, battle 3 a wireless access point, battle 4 a session router, and the mini boss a firewall.
