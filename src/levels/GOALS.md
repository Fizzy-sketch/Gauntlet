# Goals: levels and bosses

Owner: Tony. These cover levels, level art and bosses only. Cards, the shop, combat rules and the interface are not included.

Gauntlet is a fun game for strangers, and a portfolio piece. There is no deadline. Order is priority. Tony approved the goals, order and targets on 2026-12-29. Only Tony changes them.

G1 and G2 are read from the telemetry database `gauntlet-telemetry`. Run each query from the `Gauntlet-collector` folder: `npx wrangler d1 execute gauntlet-telemetry --remote --command "<query>"`. Judge them after at least 20 new runs. Some of the first runs may be the team's own.

## G1 - New players finish battle 1

- End state: most people who start a run win the first battle.
- Measure: runs with a win at `level-1-battle-1`, divided by runs started.
  - `select count(distinct run_id) from events where ev='battle_end' and battle='level-1-battle-1' and result='win'`
  - `select count(distinct run_id) from events where ev='run_start'`
- Baseline: 2 of 6 runs (dashboard, 2026-12-29, without two test runs of the team). One of the two is Tony's.
- Target: 6 in 10
- Guardrail: battle 1 still teaches the game
- Not included: getting more people to open the game
- Review: 2027-01-29

Known: battle 1 was won 100% of the time in simulations (`docs/COMBAT.md`), so difficulty is probably not the reason. From v0.2.0 on, the data shows whether players leave on the map or in the fight.

## G2 - Players reach the final boss

- End state: a run that starts can realistically get to the world boss.
- Measure: runs with a `battle_start` at `world-boss`, divided by runs started. The `battle_start` event is in the game from v0.2.0 on.
- Baseline: 0 of 6 runs (dashboard, 2026-12-29). The furthest run lost at level 2, battle 3.
- Target: 1 in 10
- Guardrail: the boss still feels hard
- Not included: beating the boss
- Review: 2027-01-29

## G3 - Players say they liked it

- End state: people who play tell us what they think.
- Measure: replies through the Feedback key of the map (D-107), and how many say they would play again
- Baseline: 0 replies (2026-12-29). The key is in the game from v0.2.0 on.
- Target: 10 replies, and at least 7 would play again
- Guardrail: the key never interrupts play
- Not included: bug reports. Cameron (lead) owns the interface and still has to confirm where the key is.
- Review: 2027-01-29

## G4 - Security employers see the skill in it

- End state: someone who works in security notices the real knowledge in the levels.
- Measure: show the game to 3 people who work in security. Ask each: "What real security idea did you notice in the levels?"
- Baseline: unknown
- Target: 2 of 3 name something real
- Guardrail: the game is still fun without security knowledge
- Not included: teaching a course
- Review: 2027-01-29

## Open

- Cameron (lead) to confirm the places of the Feedback key and of Report a bug (D-107).
- The name of level 4: "Security City" in `levels.json`, "Subnet Sprawl" in `DESIGN.md`.
- Real company names, and the CCC Security Center, stay for now (Tony, 2026-12-29).
