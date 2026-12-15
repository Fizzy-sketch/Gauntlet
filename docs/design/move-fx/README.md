# Enemy move effects

A proposal for the fight screen. Each of the 53 enemy moves gets its own
animation when the enemy does it. The 53 moves share 14 effects. The kind of
the move sets the color.

- A **detect** move is red. The effect goes from the enemy to your Cover, in the
  rail on the left.
- A **shield** move is blue. The effect is a protective plate around the enemy.

![The 14 effects, one frame each](move-fx.png)

## How it works

- Each effect is about 0.75 seconds long.
- The move lands at 0.375 seconds. That is inside the 0.4 seconds that the enemy
  already waits before it acts. The turn is not slower.
- The effects are drawn with rectangles on whole pixels of the 640x360 canvas.
  They use the colors of the game only.
- With reduced motion, the player sees one still frame for 0.25 seconds, at the
  moment the move lands.
- `move-fx.ts` has no canvas and no `document` at load. Tests can import it.

## The effects and their moves

| Effect | What the player sees | Moves |
| --- | --- | --- |
| fire | A fireball flies to your Cover. Flames burn up where it lands. | Detect: Firestorm |
| scan | A beam sweeps from the enemy and locks onto your Cover with a target mark. Shield: a target mark closes in on the enemy. | Detect: Scan, Scan the air, Wide sweep, Deep inspection. Shield: Lock on |
| logs | A small log window opens on the enemy. Lines of log fly to your Cover and scroll there. Shield: a log list scrolls backwards and the plate forms. | Detect: Log the connection, Log the login, Log the session, Pull the logs, Beam the logs, Flag the request, Check the token, Hunt query. Shield: Rollback |
| alarm | A siren light flashes on the enemy. A big "!" flies to your Cover. | Detect: Alert, Alert the SOC, Raise an alarm, Rogue alert |
| escalate | Three red arrows rise on the enemy. A thick red beam hits your Cover with "P1". | Detect: Escalate to P1 |
| lock | A padlock slams down on your Cover. Shield: it slams down on the enemy. | Detect: Lock every account, Revoke access. Shield: Lock the port |
| wall | Bars drop like a gate on your Cover. Shield: the gate drops around the enemy. | Detect: Block the source, Geo-block, Containment. Shield: Seal the gate, Add a block rule, Harden, Update the rule set |
| packets | Network packets run along a cable to your Cover. Shield: a cable loops around the enemy with packets on it. | Detect: Trace the route. Shield: Coil the cables, Kick a client, Drop the session, Null-route the source |
| sonic | Rings of sound spread from the enemy and close on your Cover. | Detect: Squeal, Scream through the Wastes, Wail on every port |
| claw | A streak flies to your Cover and three claw marks cut across it. | Detect: Talon strike, Lash out, Stoop, Hunt from above, Coil and strike |
| burrow | Dust clouds, flying dirt and speed lines, with a dome of earth over the enemy. | Shield: Burrow, Dig in, Wings up, Flutter |
| static | A patch of TV noise flies to your Cover and covers it. | Detect: White noise |
| swarm | A cloud of small dots flies to your Cover. Shield: the dots gather in a ring round the enemy. | Detect: Swarm the signal, Call the pack. Shield: All-hands call |
| report | Paper sheets flip through the air to your Cover. A red stamp lands on them. | Detect: Publish the report, Reverse engineer |

A move that is not in the table gets the `alarm` effect when it is a detect move
and the `wall` effect when it is a shield move. So a new move always shows
something.

## How to see it

The dev server must run. Open
http://127.0.0.1:5179/docs/design/move-fx/index.html

| Address ending | What it shows |
| --- | --- |
| (nothing) | Every effect, looping, with the names of its moves |
| `?fx=fire&strip=1` | The frames of one effect, from 0 to 1 |
| `?still=1` | The still frame of reduced motion |
| `?scale=2` | Bigger |

## Files

| File | What it is |
| --- | --- |
| `move-fx.ts` | The effects: `MOVE_FX`, `fxFor`, `drawMoveFx`, `drawMoveFxStill`, `MOVE_FX_MS` |
| `preview.ts`, `index.html` | The preview page |
| `move-fx.patch` | The change for the game, ready to apply |
| `move-fx.png` | The picture above |

## Apply it

Apply with `git apply docs/design/move-fx/move-fx.patch`. Cameron (lead) decides.

The fight screen belongs to Cameron (lead). The patch has three files:

- `src/ui/move-fx.ts` is a copy of `move-fx.ts` with the imports of the game.
- `src/ui/move-fx.test.ts` checks that every move of `combat.json` has an effect,
  that every effect draws on whole pixels with game colors, and that the enemy
  still acts as fast as before.
- `src/ui/battle-screen.ts` has a small change: it picks the effect when the
  enemy starts to act, and draws it after the rail.

After you apply it, run `npm run check`.
