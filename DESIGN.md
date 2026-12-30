---
version: alpha
name: Gauntlet
description: "Pixel-art cybersecurity card battler. Balatro's juice and CRT warmth, a threat-intel dossier for a card, a SOC at 3am for a room."
colors:
  primary: "#4d9be6"
  ink: "#2e222f"
  surface: "#3e3546"
  surface-raised: "#625565"
  line: "#7f708a"
  text: "#c7dcd0"
  text-strong: "#ffffff"
  text-muted: "#9babb2"
  paper: "#fdcbb0"
  paper-shade: "#fca790"
  damage:
    deep: "#ae2334"
    base: "#e83b3b"
    light: "#f68181"
  shield:
    deep: "#4d65b4"
    base: "#4d9be6"
    light: "#8fd3ff"
  health:
    deep: "#239063"
    base: "#1ebc73"
    light: "#91db69"
  energy:
    deep: "#0b8a8f"
    base: "#30e1b9"
    light: "#8ff8e2"
  currency:
    deep: "#c98a1b"
    base: "#ffd23f"
    light: "#fff27a"
  status:
    deep: "#905ea9"
    base: "#a884f3"
    light: "#eaaded"
  warning:
    deep: "#cd683d"
    base: "#fb6b1d"
    light: "#fbb954"
  rarity:
    commodity: "#8b93a1"
    opportunistic: "#4fe08a"
    targeted: "#4ddef8"
    advanced: "#9756f2"
    persistent: "#ff8a3d"
    zero-day: "#ffd23f"
  type:
    flood: "#6be9f7"
    exploit: "#ff4d6d"
    injection: "#4fe08a"
    phish: "#ff8a3d"
    credential: "#ffd23f"
    stealth: "#9756f2"
  card:
    face: "#171936"
    plate: "#0b121e"
    text: "#ebe9f7"
    ink: "#040711"
  field:
    indigo-dark: "#323353"
    indigo-light: "#484a77"
    teal-dark: "#0b5e65"
    teal-light: "#0b8a8f"
    moss-dark: "#374e4a"
    moss-light: "#547e64"
    plum-dark: "#45293f"
    plum-light: "#6b3e75"
    rust-dark: "#4c3e24"
    rust-light: "#9e4539"
    pine-dark: "#165a4c"
    pine-light: "#239063"
    wine-dark: "#6e2727"
    wine-light: "#ae2334"
typography:
  display-lg:
    fontFamily: Jersey 15
    fontSize: 54px
    lineHeight: 54px
  display:
    fontFamily: Jersey 15
    fontSize: 27px
    lineHeight: 27px
  heading:
    fontFamily: Departure Mono
    fontSize: 22px
    lineHeight: 28px
  body:
    fontFamily: Departure Mono
    fontSize: 11px
    lineHeight: 14px
  label:
    fontFamily: Departure Mono
    fontSize: 11px
    lineHeight: 14px
    letterSpacing: 1px
spacing:
  xs: 2px
  sm: 4px
  md: 8px
  lg: 16px
  xl: 24px
rounded:
  none: 0px
  step: 2px
motion:
  snap:
    duration: 60ms
    timingFunction: linear
  quick:
    duration: 120ms
    timingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)"
  base:
    duration: 200ms
    timingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)"
  pop:
    duration: 200ms
    timingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)"
  settle:
    duration: 320ms
    timingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)"
  dramatic:
    duration: 600ms
    timingFunction: "cubic-bezier(0.65, 0, 0.35, 1)"
components:
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.step}"
    padding: 8px
  panel-raised:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-strong}"
    rounded: "{rounded.step}"
  well:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text-strong}"
    padding: 4px
  well-muted:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text-muted}"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text}"
    rounded: "{rounded.step}"
    padding: 8px
    width: 208px
  divider:
    backgroundColor: "{colors.line}"
    height: 1px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.step}"
    height: 24px
  button-primary-lip:
    backgroundColor: "{colors.shield.deep}"
  button-confirm:
    backgroundColor: "{colors.health.base}"
    textColor: "{colors.ink}"
    rounded: "{rounded.step}"
    height: 24px
  button-confirm-lip:
    backgroundColor: "{colors.health.deep}"
  button-buy:
    backgroundColor: "{colors.currency.base}"
    textColor: "{colors.ink}"
    rounded: "{rounded.step}"
    height: 24px
  button-buy-lip:
    backgroundColor: "{colors.currency.deep}"
  button-danger:
    backgroundColor: "{colors.damage.deep}"
    textColor: "{colors.text-strong}"
    rounded: "{rounded.step}"
    height: 24px
  button-neutral:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text-strong}"
    rounded: "{rounded.step}"
    height: 24px
  price-tag:
    backgroundColor: "{colors.currency.base}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
  stat-damage:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.damage.light}"
  stat-shield:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.shield.light}"
  stat-health:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.health.light}"
  stat-energy:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.energy.light}"
  stat-currency:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.currency.light}"
  stat-status:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.status.light}"
  stat-warning:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.warning.light}"
  bar-shield:
    backgroundColor: "{colors.shield.base}"
    textColor: "{colors.ink}"
  bar-energy:
    backgroundColor: "{colors.energy.base}"
    textColor: "{colors.ink}"
  bar-energy-lip:
    backgroundColor: "{colors.energy.deep}"
  bar-status:
    backgroundColor: "{colors.status.base}"
    textColor: "{colors.ink}"
  bar-status-lip:
    backgroundColor: "{colors.status.deep}"
  damage-flash:
    backgroundColor: "{colors.damage.base}"
  telegraph:
    backgroundColor: "{colors.warning.base}"
    textColor: "{colors.ink}"
  telegraph-lip:
    backgroundColor: "{colors.warning.deep}"
  card-face:
    backgroundColor: "{colors.card.face}"
    textColor: "{colors.card.text}"
    width: 100px
    height: 124px
  card-face-shade:
    backgroundColor: "{colors.card.plate}"
    textColor: "{colors.card.text}"
  card-nameplate:
    backgroundColor: "{colors.card.plate}"
    textColor: "{colors.card.text}"
  rarity-commodity:
    backgroundColor: "{colors.rarity.commodity}"
    textColor: "{colors.card.ink}"
  rarity-opportunistic:
    backgroundColor: "{colors.rarity.opportunistic}"
    textColor: "{colors.card.ink}"
  rarity-targeted:
    backgroundColor: "{colors.rarity.targeted}"
    textColor: "{colors.card.ink}"
  rarity-advanced:
    backgroundColor: "{colors.rarity.advanced}"
    textColor: "{colors.card.ink}"
  rarity-persistent:
    backgroundColor: "{colors.rarity.persistent}"
    textColor: "{colors.card.ink}"
  rarity-zero-day:
    backgroundColor: "{colors.rarity.zero-day}"
    textColor: "{colors.card.ink}"
  type-flood:
    backgroundColor: "{colors.type.flood}"
    textColor: "{colors.card.ink}"
  type-exploit:
    backgroundColor: "{colors.type.exploit}"
    textColor: "{colors.card.ink}"
  type-injection:
    backgroundColor: "{colors.type.injection}"
    textColor: "{colors.card.ink}"
  type-phish:
    backgroundColor: "{colors.type.phish}"
    textColor: "{colors.card.ink}"
  type-credential:
    backgroundColor: "{colors.type.credential}"
    textColor: "{colors.card.ink}"
  type-stealth:
    backgroundColor: "{colors.type.stealth}"
    textColor: "{colors.card.ink}"
  field-indigo:
    backgroundColor: "{colors.field.indigo-dark}"
    textColor: "{colors.text}"
  field-indigo-swirl:
    backgroundColor: "{colors.field.indigo-light}"
    textColor: "{colors.text-strong}"
  field-teal:
    backgroundColor: "{colors.field.teal-dark}"
    textColor: "{colors.text-strong}"
  field-teal-swirl:
    backgroundColor: "{colors.field.teal-light}"
  field-moss:
    backgroundColor: "{colors.field.moss-dark}"
    textColor: "{colors.text}"
  field-moss-swirl:
    backgroundColor: "{colors.field.moss-light}"
  field-plum:
    backgroundColor: "{colors.field.plum-dark}"
    textColor: "{colors.text}"
  field-plum-swirl:
    backgroundColor: "{colors.field.plum-light}"
    textColor: "{colors.text-strong}"
  field-rust:
    backgroundColor: "{colors.field.rust-dark}"
    textColor: "{colors.text}"
  field-rust-swirl:
    backgroundColor: "{colors.field.rust-light}"
    textColor: "{colors.text-strong}"
  field-pine:
    backgroundColor: "{colors.field.pine-dark}"
    textColor: "{colors.text}"
  field-pine-swirl:
    backgroundColor: "{colors.field.pine-light}"
  field-wine:
    backgroundColor: "{colors.field.wine-dark}"
    textColor: "{colors.text}"
  field-wine-swirl:
    backgroundColor: "{colors.field.wine-light}"
    textColor: "{colors.text-strong}"
gauntlet:
  grid:
    width: 640
    height: 360
    unit: 4
    margin: 8
    min-scale: 2
  card:
    width: 100
    height: 124
    art-width: 88
    art-height: 42
    name-lines: 2
    name-chars-per-line: 9
    hover-lift: 4
    hover-scale: 1.06
    select-lift: 12
    trigger-scale: 1.15
    hover-tilt-deg: 6
    drag-tilt-deg: 12
  sprite:
    icon: 12
    icon-large: 24
    crate: 48
    enemy: 48
    elite: 64
    boss: 128
  font:
    body-native: 11
    display-native: 27
  shadow:
    rest: 2
    hover: 4
    drag: 8
    lip: 2
  timing:
    stagger: 50
    hitstop: 60
    hitstop-big: 120
    tooltip-delay: 150
    count-step: 30
    card-resolve-max: 600
    crate-reel: 1800
    intro-max: 3000
  shake:
    small: 1
    medium: 2
    large: 4
    max: 6
    small-ms: 150
    medium-ms: 250
    large-ms: 400
  idle:
    bob: 1
    bob-hz: 0.4
  crt:
    scanline: 0.06
    curvature: 0.03
    aberration: 0.5
    vignette: 0.1
    bloom: 0.15
    noise: 0.03
  layer:
    field: 0
    field-fx: 10
    enemies: 20
    table: 30
    hand: 40
    hud: 50
    drag: 60
    tooltip: 70
    modal: 80
    banner: 90
    post-fx: 100
---

# Gauntlet design contract

This is the one place for how Gauntlet looks, moves and reads. Every doctrine
and every design decision lives in this file. If you are about to put a pixel,
a color, a word or a motion on screen, the rule for it is here, or it is
listed under [Open decisions](#open-decisions) with the person who decides it.

- The values in the block at the top of this file are the source of truth.
  `design/tokens.json` and `design/tokens.css` are generated from them. Code
  reads the generated files. Nobody types a hex value or a duration by hand.
- All sizes in this file are in **design pixels (dp)**: one pixel of the
  640×360 design grid. See [Layout](#layout).
- Who decides what is in [docs/RESPONSIBILITIES.md](docs/RESPONSIBILITIES.md).
  Each decision in the [Decision log](#decision-log) is either **set** or
  **proposed**, with its owner. A proposed rule is the default until its owner
  changes it.
- To see all of this rendered, open `design/sheet.html`.
- What we looked at to get here is in `design/references.md`.

## Overview

Gauntlet is a cybersecurity card battler in pixel art. The player attacks with
threat-actor cards through four levels and then one boss fight. Each level is
five battles, and the fifth battle is a mini boss. A map shows the way to the
boss. After every battle the shop opens: Cookies buy cards from the market or
open loot crates.

Balatro is the soul of the game. That means its habits, not its assets. These
five pillars are what we take from it. When a rule below does not cover your
case, pick the option that serves these.

1. **Everything is an object.** Cards have weight, tilt and a shadow. Panels
   are slabs with a lip. Buttons press down. Nothing is a flat rectangle
   floating in space.
2. **Numbers are the fireworks.** Damage, combos and Cookies count up, pop and
   escalate. The bigger the number, the bigger the reaction. Feedback is
   proportional to what happened, never decoration.
3. **Show the order, teach the rule.** Effects resolve one at a time, in a
   visible order, each with its own beat. A player who watches one turn should
   understand why the total came out the way it did.
4. **Low-res art, high-res motion.** Sprites are strict pixel art. Movement,
   rotation and scaling are smooth. Things snap to the pixel grid only when
   they come to rest.
5. **The screen is always alive.** The background drifts, cards breathe, and
   one CRT layer sits over everything and makes it one picture.

Three things are Gauntlet's own, and are where we leave Balatro behind:

- **Attackers are animals, defenses are architecture.** Cards are warm,
  organic and asymmetric: a bear, a spider, a paper dossier. Enemies are cool,
  geometric and symmetric: firewalls, gateways, machines. The player should
  feel like the living thing getting into the building. A level can also
  have creatures among its enemies (D-61, in [Levels](#levels)).
- **The dossier.** A card is a threat-intel file: a mugshot window on a neon
  grid, a stamped name, a rarity frame. The rest of the screen is the cold
  glow of a SOC at 3am.
- **Glitch means harm.** Glitch and corruption effects are a reserved
  language. They appear when the player takes damage and when the boss acts.
  They are never used as decoration, so they keep their meaning. There is
  one exception on the map: the break in the Firewall (D-64).

The holiday dressing on crates and the shop (stockings, Krampus, Santa-hat
foil) is a **skin, not the skeleton**. It lives in the shop, on crates, on
foil variants and on the boss. Core tokens, type, HUD and cards do not change
with the season.

## Colors

**Master palette.** All art and all UI use the 64 colors in
`design/palette/gauntlet-64.hex`. This is Resurrect 64 by Kerrie Lake. Every
color token below is one of those 64. A color that is not in the palette does
not go in a sprite or a UI element. The only exception is blending done by
shaders and post-processing (glow, CRT, fades), which runs on top of
palette-clean art.

**Card palette (D-22).** The game's palette is moving to the Cyber Punk swatch
set chosen by Cameron (aqua): 30 swatches of cyan, blue, violet and pink, plus
four darks, in `design/palette/gauntlet-cyber.hex`. Twelve neon accents (red,
orange, gold and green, three stops each) and three greys for Commodity
frames were added so cards, rarities and damage types do not all look alike.
That is 49 colors. `src/cards/palette.ts` is the same list for code, and a
test keeps the two identical. Cards, rarity colors and
damage type colors use it now. Surfaces, stat roles and fields still hold
their Resurrect 64 values until Cameron (lead) confirms the shared token values (see O-10). Until then
a color token may come from either file, and `node design/build.mjs` accepts
both. Card art uses only the card palette.

There is no pure black. The darkest color is `ink` (#2e222f), a plum-black. It
is the outline, the shadow and the deepest surface.

**Surfaces and text**

| Token | Hex | Use |
| --- | --- | --- |
| `ink` | #2e222f | Outlines, shadows, wells (sunken number boxes), tooltips |
| `surface` | #3e3546 | Panels |
| `surface-raised` | #625565 | Raised or hovered panels, neutral buttons |
| `line` | #7f708a | Dividers and disabled text. Decorative only, never for text that must be read |
| `text-muted` | #9babb2 | Secondary text |
| `text` | #c7dcd0 | Body text. A soft phosphor white |
| `text-strong` | #ffffff | Numbers, titles, the one thing to look at |
| `paper`, `paper-shade` | #fdcbb0, #fca790 | Card stock and its shadow side |
| `primary` | #4d9be6 | The main action on a screen |

**Stat roles.** Each role has three stops: `deep`, `base`, `light`. A role
means one thing everywhere in the game.

| Role | Base | Means | Current game term |
| --- | --- | --- | --- |
| `damage` | #e83b3b | Harm to the player | Cover lost |
| `health` | #1ebc73 | The player's life | Cover |
| `shield` | #4d9be6 | Defense that absorbs hits | Shields |
| `energy` | #30e1b9 | What the player spends to act | Bandwidth |
| `currency` | #ffd23f | Money | Cookies |
| `status` | #a884f3 | Effects that last over time | Damage over time, debuffs |
| `warning` | #fb6b1d | Something is about to happen | Enemy intent |

If combat renames a term, the role keeps its color and only the last column
changes. A new mechanic takes an existing role. A new hue needs an amendment
to this file.

**Rarity** (order and names from `src/cards/card-rules.json`)

| Rarity | Hex | Frame |
| --- | --- | --- |
| Commodity | #8b93a1 | Grey |
| Opportunistic | #4fe08a | Green |
| Targeted | #4ddef8 | Cyan |
| Advanced | #9756f2 | Purple |
| Persistent | #ff8a3d | Orange |
| Zero-Day | #ffd23f | Gold, animated |

Rarity's second signal is its name, written on every card and beside every
odds row. Rarity pips are not used.

Each rarity also has a light and a dark stop for the frame's bevel. They are
in `src/cards/card-rules.json`. Zero-Day trim cycles through gold, lemon, pink,
aqua, lime and lavender (the holographic set in `src/cards/palette.ts`).

Rarity follows the real world: the harder an attacker is to find, the rarer
the card. Tools are Commodity; BEAR, PANDA and CHOLLIMA are Advanced or
higher.

**Damage types**

| Type | Hex | Icon idea (not drawn yet) |
| --- | --- | --- |
| Flood | #6be9f7 | Wave |
| Exploit | #ff4d6d | Cracked shield |
| Injection | #4fe08a | Syringe |
| Phish | #ff8a3d | Hook |
| Credential | #ffd23f | Keycard |
| Stealth | #9756f2 | Eye, half closed |

Today a damage type is shown as a chip in its color with the type's name on
it, and the art window's grid is tinted the same color. The name is the
second signal until the icons exist.

**Fields.** A field is a background pair, dark and light, that the swirl
shader blends. Seven are defined: `indigo`, `teal`, `moss`, `plum`, `rust`,
`pine` and `wine`. `wine` is reserved for the boss. `pine` was meant for the
shop; the shop as built uses the card palette's `night` instead (see O-10).

**Color rules**

1. **Bright fills take `ink` text. Deep fills take `text-strong`.** Every
   pairing in the components block is checked for contrast by
   `node design/build.mjs`.
2. **Type and rarity colors are for shapes, not small text.** They color
   icons, chips, frames, bars and `display`-size numbers. The name beside
   them is written in the normal text color. Red and pink are the reason:
   `damage.base`, `type.exploit` and `type.credential` reach 3:1 against
   `ink`, which is enough for a shape or a big number, but not the 4.5:1 that
   body text needs. For body-size red text use `damage.light`.
3. **Never color alone.** Rarity also has its name. Damage types also have
   their name on the chip (an icon later). Weak and resisted hits also have a label and a size. Some hues are
   shared between rarity, type and stat roles, so the second signal is not
   optional.
4. **Each color system has one home.** Rarity colors appear on card frames,
   rarity names, odds rows and the reveal flash. Type colors appear on the type badge
   and on damage numbers. Stat colors appear on the HUD and in rules text.
5. **Saturation is a budget.** Surfaces are muted so the few saturated things
   on screen are the things that matter.

## Typography

Two typefaces, both pixel fonts, both in `design/fonts/` with their licenses.

| Token | Face | Size | Use |
| --- | --- | --- | --- |
| `display-lg` | Jersey 15 | 54 | Titles, boss names, the room banner |
| `display` | Jersey 15 | 27 | Damage numbers, combo names, big totals |
| `heading` | Departure Mono | 22 | Screen and panel headings, HUD numbers |
| `body` | Departure Mono | 11, line 14 | Everything else |
| `label` | Departure Mono | 11, caps, +1 spacing | Buttons, tags, column heads |

- **Native sizes only.** Departure Mono is drawn on an 11 px grid and Jersey
  15 on a 27 px grid. Use each at its native size or a whole multiple of it:
  11, 22, 33 and 27, 54, 81. Any other size blurs or breaks the pixels.
- **Draw text crisp.** Render text at its native size on whole-pixel
  positions with smoothing off, then scale it up with the rest of the frame.
  Browser canvas text is antialiased, so use a bitmap glyph atlas or an
  offscreen canvas that is scaled with nearest-neighbor.
- **Numbers that change use Departure Mono** unless they are a one-off pop.
  It is monospaced, so a counter does not jitter as it ticks. Jersey 15
  digits have different widths, so use it for numbers that appear once and
  leave.
- **Shadowed text.** Text on a field or over art gets a 1 dp `ink` drop
  shadow, straight down. Text inside a panel or a well gets none.
- **Cards and the shop use a third face** (D-23): the 5×7 pixel font built
  into `src/cards/pixel-font.ts`, capitals only. Its sizes are 1× (7 dp tall)
  on a card face and 2× (14 dp tall) for everything in the shop. Departure
  Mono and Jersey 15 are not used there yet.
- Letter spacing is whole pixels only. No italics, no faux bold, no
  underline. Emphasis is color, size or caps.

## Layout

**The design grid is 640×360.** Everything is drawn and placed on this grid.
The game scales the whole frame by a whole number: 2 for 1280×720, 3 for
1920×1080, 4 for 2560×1440, 6 for 3840×2160. Leftover space is letterboxed
in black. Below scale 2 the game shows a "window too small" message instead
of shrinking.

- **One pixel density.** One art pixel is one dp. Never place a sprite that
  was scaled up or down next to one that was not. Text at a whole multiple of
  its native size is the only thing that is allowed to be bigger.
- **Spacing** is in steps of 4: `xs` 2, `sm` 4, `md` 8, `lg` 16, `xl` 24.
  Screen edge margin is 8.
- **Sprite sizes:** icon 12, large icon 24, crate 48, enemy 48, elite 64,
  boss 128, card 100×124, mini card 28×38, card character 40×33. On the
  fight screen an enemy is shown at the size of its sketch, and some sketches
  are bigger than these sizes: a mech of level 4 is 144 and a mini boss is 192
  (D-74, a trial).
- **Layers,** back to front: field, field effects, enemies, table, hand, HUD,
  dragged card, tooltip, modal, banner, post-processing. The values are in
  `gauntlet.layer`. Nothing invents its own layer number.

**Default combat screen.** Set by Cameron (lead) (D-13).

```
+-----+--------------------------------------------------+
| RAIL|  ENEMIES              intent, shield, weak and   |
| 72  |                       resist marks               |
| time +--------------------------------------------------+
| Bandw|  TABLE               the stage: status | attacks |
| Cookies+-------------------------------------+----------+
| deck |  HAND    up to 5 cards at 76 wide     | toasts   |
+-----+----------------------------------------+----------+
  0  72                                      480        640
```

The rail holds the numbers of the player: the turn, the time left in the
turn, Bandwidth, the Cookies that ending the turn now would pay, the deck and
the End turn button. It shows icons and numbers and no captions. In a fight a
card is drawn compact, 76 wide (D-50), so five cards with 4 dp gaps are 396
wide and fit the 408 dp hand. Cards never overlap and never shrink (D-43). A
fight starts with 5 cards and the hand holds at most 5 (D-66). A hand that is
wider than its area, which a card can still cause, is a strip that scrolls
sideways: drag or swipe it, use the wheel, or move the focus with the arrow
keys.

**The stage** (D-66). The table is the stage: one panel with two lanes. A
card that the player plays moves from the hand to the stage and stays there
for the turn. A status card goes to the narrow lane on the left at half size,
flashes when it acts, and then stays dim. An attack card goes to the wide
lane on the right at full size, with a red edge and a number for its place in
the queue. Each lane has a dashed edge in its color, gold for status and red
for attacks, and a faint icon in its middle. The panel is half transparent,
so the backdrop of the level shows through it.

**Time** (D-66). Cover is the time of a turn, in seconds. The rail shows the
seconds left as a number beside the hourglass, and a bar under it. On the
bar, bright green is the time left in this turn, dark green is the rest of
the turn, a blinking orange end is what the enemy's next detection takes, and
a dark hatched end is time that is gone for the rest of the fight. The sand
of the hourglass follows the time left in this turn, out of the full 45
seconds: it moves down one step for each third of the 45, and it is all at
the bottom for the last 5 seconds. A turn that the enemy has cut short starts
with part of its sand already down (D-69). The bar is
all green at the start of a fight. The orange is the orange of the move
chip beside the enemy. The number and the bar turn red at 10 seconds.

**Toasts, the terminal and intel** (D-67). The column right of the hand shows
the last two events as toasts: a few words on a dark band that is partly
transparent, with a cyan bar for the player and an orange bar for the enemy.
A toast goes after a few seconds. Everything a toast said stays in the
terminal. A key at the bottom right opens the terminal: a popout with the
whole log of the fight, newest line at the bottom. A key at the top right
opens intel: a popout with the enemy, its next move, the six damage types
with what is known of each, and the moves seen so far. A popout has a title
bar and a close key, the play area behind it is dark, and it closes with its
key, a click outside it, or Escape. The terminal has its own scroll bar, in
the colors of the screen: a dark track and a cyan thumb with a bevel.

**The deck** (D-78). The pile in the rail is the draw pile, with the number
of cards left in it. A click on the pile, or the D key, opens the deck
popout: every card of the deck at half size, in rows of five, in the order of
cost and then name, so the list never tells which card comes next. A card
that is still in the draw pile is bright, and a card that is in the hand, on
the stage or used is dark. The title bar counts the bright ones: "5 / 10".
The card under the pointer or the focus has a ring, and the left of the
popout says what the details popup says of a card. The popout has no button
that plays a card, and the turn clock runs on while it is open, as with the
terminal and intel. A deck with more than four rows scrolls, with the scroll
bar of the terminal. The pile is brighter under the pointer and while the
popout is open.

**The raised key** (D-67). Intel, the terminal, the close key of a popout and
End turn are raised keys: an `indigo` face, a 2 dp bevel that is `periwinkle`
on the top and left and `navy` on the bottom and right, and a dark lip under
it. Under the pointer the face is `iris` and the bevel is `ice` and `cobalt`.
A pressed key moves down by its lip. The colored bevel sets a key apart from
a panel, which has a grey bevel. The Play and Recycle buttons of the details
popup keep their gold and silver.

**Playing a card** (D-68). A click on a card of the hand opens its details
popup, and a second click on the card closes it. A click on a card never
plays it. A card is played with the Play button of the popup, or by a drag
from the hand to the stage. While a card is held, the edge of its lane is
solid and bright. While it is over the stage, the slot it would take is
tinted, and a chip above the stage says what a drop does: "Drop to play for
2", or why the card cannot be played. A card that is dropped anywhere else
goes back to the hand.

**Keyboard focus** (D-68). The focus ring is always on one thing that Enter
would use. Left and right go round End turn, the deck, the cards of the
hand, the terminal key and the intel key. Up and down go between the terminal
key and the intel key. While the details popup is open, the ring is on its
Play or Recycle button and the arrow keys move between the two. While a
popout is open, the ring is on its close key. The deck popout is the
exception: its ring is on a card of the list and the four arrow keys move it
(D-78).

The enemy stands in the middle of the play area, above the middle of the
stage. Its slot is 128 dp, the size of a boss, and a smaller picture is in
the middle of the slot. A taller picture starts at the top of the slot and
its foot is under the stage (D-74). The plate with the enemy's name, shield and health is
in the top left corner of the play area, so the enemy has the whole height
above the stage (D-72). The chip of the enemy's move is left of the enemy
only while the enemy makes that move (D-84), and it moves under the plate
where the two would meet. The stage, the plate, the
popouts and the rail each have a 2 dp grey bevel: light on the top and
left, dark on the bottom and right, and dimmer than the edge of the details
popup. The bevel keeps them apart from the picture behind them (D-65).

Each level has its own backdrop: a side view of the level that fills the
play area, behind everything else. The code of the level draws it and gives
it to the fight screen (`backdrop` in `BattleOptions`, `src/ui`). With no
backdrop, the fight screen draws a dark grid in the field color of the
level. The pictures belong to Tony, with the rest of the level art.

**Room display.** `src/shop/shop.json` describes a banner shown to the whole
room on a projector. Anything meant for a shared screen uses `display-lg`,
stays on screen for at least 3 seconds and sits on a solid `ink` band, so it
reads from the back of a room. The shop's banner as built is a little
different: the card font at 2× on a band in the pull's rarity color, and it
stays until the player clicks.

## Elevation & Depth

Depth is drawn, not blurred.

- **Shadows are hard.** One flat `ink` shape, offset straight down, no blur,
  no gradient. Offset is the height: 2 at rest, 4 hovered, 8 dragged. A
  shader may render it at partial opacity; the shape stays hard-edged.
- **The lip.** Panels and buttons have a 2 dp bottom edge in the `deep` stop
  of their color (`ink` for neutral surfaces). A pressed button moves down
  2 dp and its lip disappears.
- **Wells go in.** A well is an `ink` box with no lip, used for numbers and
  slots. Slabs come out, wells go in. Those are the only two depths UI has.
- **Cards cast the longest shadows.** A card is always the highest thing on
  the table, apart from a tooltip.

## Shapes

- **Outlines.** Every sprite and every UI element has a 1 dp `ink` outline.
  Cards have 1 dp `ink`, 2 dp rarity trim, then 1 dp `ink`.
- **Corners are stepped.** The `step` corner is a 2 dp chamfer drawn in
  pixels: one pixel in, one pixel down. No antialiased curves and no CSS
  border-radius on anything that is game art.
- **Straight lines** run at 0, 45 or 90 degrees, or use clean pixel steps
  (1:1, 2:1, 3:1). No wobbly lines ("jaggies").
- Shapes are chunky. If a detail is 1 dp wide and not an outline, ask whether
  it will survive the CRT layer.

## Motion & Micro-interaction

**Low-res art, high-res motion.** Sprites keep their pixels, but they move,
rotate and scale smoothly at the screen's real resolution. When a thing comes
to rest it snaps to a whole dp and to 0 degrees.

**Timing tokens**

| Token | Time | Curve | Use |
| --- | --- | --- | --- |
| `snap` | 60 ms | linear | Press, tick, flash |
| `quick` | 120 ms | ease out | Hover in and out, small moves |
| `base` | 200 ms | ease out | Most moves |
| `pop` | 200 ms | overshoot | Things arriving, triggering or scoring |
| `settle` | 320 ms | ease out | Cards dealing, panels sliding |
| `dramatic` | 600 ms | ease in-out | Level and boss transitions |

Other timings are in `gauntlet.timing`: stagger 50 ms between cards in a
sequence, hit-stop 60 ms (120 ms for a kill or a boss hit), tooltip delay
150 ms.

**Card feel**

- Rest: bobs 1 dp at 0.4 Hz. Each card is offset in phase from its neighbor.
- Hover: lifts 4 dp, scales to 1.06, tilts up to 6 degrees toward the cursor.
- Selected: lifts 12 dp and stays there.
- Dragged: follows the cursor on a spring, tilts up to 12 degrees with its
  speed, shadow drops to 8 dp.
- Triggered: pops to 1.15 with a small wiggle, then settles.
- Unplayable: dimmed with a flat `ink` overlay. It still hovers, so its
  tooltip can say why.

**The juice stack.** One event can fire up to five channels: motion, number,
color flash, screen shake, sound. How many it fires depends on how much it
matters.

| Event | Channels |
| --- | --- |
| Routine (draw, hover, small hit) | Motion, sound |
| Notable (normal hit, shield break, purchase) | Plus number pop and color flash |
| Big (weak-spot hit, combo, kill) | Plus small or medium shake and hit-stop |
| Peak (boss phase, Zero-Day pull, boss kill) | All five, large shake |

**Sequencing.** Effects resolve one at a time, left to right, 50 ms apart.
Each source pulses when it adds its part and the running total updates on
that beat. Resolving one card takes at most 600 ms at normal speed.

**Screen shake** is information. Small 1 dp, medium 2, large 4, never more
than 6. It decays to zero in 150, 250 or 400 ms. It moves the table and the
field, never the HUD text.

**Glitch is reserved.** Tearing, channel splitting and corrupted tiles are
used only when the player takes damage and when the boss acts. The one
exception is the break in the Firewall on the world map (D-64).

**Rules for all motion**

1. Every duration goes through one game-speed multiplier.
2. Everything longer than `settle` can be skipped with a click or a key.
3. Input is never blocked for longer than 600 ms.
4. Nothing flashes more than three times in a second, and a full-screen
   flash is at most 40% opacity for at most 120 ms.
5. A reduced-motion setting (on by default when the browser asks for it)
   turns off shake, bob, tilt, glitch and CRT flicker, and replaces pops with
   fades. No information may exist only in the motion that it removes.

## Voice & Content Strategy

- **Casing.** Adversary names are ALL CAPS, as in the card data (FANCY BEAR).
  Tools and exploits keep their real casing (Log4Shell). Labels and buttons
  are caps. Sentences are sentence case.
- **Rules text is short.** One or two sentences. Numbers are digits. Use `+3`,
  `×2`, `4 × 3 turns`. A keyword is colored with its stat role every time it
  appears.
- **Game terms** come from [docs/CARDS.md](docs/CARDS.md): Cover, Bandwidth,
  Cookies, shields. Spell them the same way everywhere.
- **Buttons say what happens:** "Play", "End turn", "Open crate", "Buy 250".
  Never "OK".
- **Flavor is dry.** It reads like an analyst's margin note, not a movie
  trailer.
- **Real groups, real care.** Cards name real threat actors and countries.
  Facts on a card must match its listed source. Art and text never use
  national flags, ethnic caricature or real people's faces. They never use
  vendor artwork or logos, including CrowdStrike's adversary art. Exception
  (Tony, 2026-12-15): the final boss Hsiawen Hull uses his picture, and the
  Fortinet mark on FortiBeetle and FortiGuard Labs and the Claude Code mascot
  on the boss are allowed, redrawn in pixels.
- **Nothing from Balatro.** No ripped sprites, fonts, shaders, sounds or
  traced layouts. We reference how it feels. We do not copy what it shipped.

## Components

Colors, sizes and type for each component are in the block at the top.

- **Panel.** A `surface` slab with a 1 dp `ink` outline, stepped corners and
  a 2 dp `ink` lip. Padding 8. A panel title is a `label` in `text-muted`.
- **Well.** An `ink` inset inside a panel. Holds one number or one slot.
  Numbers in wells are `heading` size in their stat color.
- **Button.** 24 dp tall, `label` text, colored lip. One `button-primary` per
  screen. `button-confirm` for spending Bandwidth or accepting,
  `button-buy` for spending Cookies, `button-danger` for anything that
  cannot be undone, `button-neutral` for the rest. Disabled is `surface`
  with `line` text and no lip.
- **Tooltip.** An `ink` box, 208 dp wide, with a 1 dp `line` border. It
  appears 150 ms after hover or keyboard focus, beside the thing it explains
  and never on top of it. A tooltip is for small HUD items only. It is never
  the only way to reach information, because a touch screen has no hover.
- **Details popup.** How a card is read in combat (D-29). Selecting a card
  by click, tap or keyboard lifts it and opens a popup above it, 176 dp wide,
  in the 5×7 pixel font of the cards. The edge of the popup has the rarity
  color of the card. Everything else in the play area goes dark, so the
  popup does not mix with the log behind it. The hand keeps its width.
  Order inside: name, rarity, family and specialty, also-known-as, a row
  with the Bandwidth cost and the damage, the damage type with what is known
  of it against this enemy, the ability, flavor in `text-muted` where there
  is room, then the Play and Recycle buttons. The popup repeats everything
  that is on the card face. Selecting the card again, or anything else,
  closes it.
- **Price tag.** A `currency` tab with `ink` text and the Cookie icon,
  attached to the top edge of what it prices. If the player cannot afford
  it, the tag turns `surface-raised` with `damage.light` text.
- **Stat readout.** Icon, then number, in a well. The icon is the second
  signal for the color.
- **Type badge.** A 12 dp `ink` icon on a chip of its type color. The
  damage number beside it is written in the normal text color of whatever
  it sits on.
- **Rarity label.** The rarity's name in its light color: on the bottom bar
  of a card, and beside a 10 dp square of the rarity color in an odds list.
  Pips are not used.
- **Banner.** A full-width `ink` band across the table with `display` or
  `display-lg` text. Used for combo names, turn changes, phase changes and
  the room display. One banner at a time.
- **In the shop** these are drawn differently for now. See
  [Shop & Economy](#shop--economy).
- **Focus ring.** 1 dp `text-strong` outside a 1 dp `ink` line, so it shows
  on any background. Everything clickable can take focus.

## Pixel Art

- **Palette:** only palette colors. Card art uses the card palette
  (`design/palette/gauntlet-cyber.hex`). Other art uses the 64 master colors
  until O-10 is settled. Import `design/palette/` into your editor before
  drawing.
- **No partial transparency.** A pixel is fully opaque or fully clear.
  Soft edges, glows and fades are done by the engine.
- **No antialiasing, no gradients, no blur, no filters.** Shade with flat
  steps from a ramp in the palette. Dither only on large backgrounds, never
  on cards, icons or UI.
- **Light comes from the top left.** Shadows fall down and to the right.
- **Shading:** three stops per material (shade, base, light), plus the `ink`
  outline. A fourth is allowed on sprites 64 dp and larger.
- **Silhouette first.** A sprite must read as a solid `ink` shape before any
  detail goes in.
- **Animation:** 8 frames per second for idle loops, 12 for actions. Timing
  comes from holding frames, not from adding in-betweens.
- **Files:** PNG, sprite sheets in a single row, frame size in the name.
  Lowercase kebab-case: `card-fancy-bear.png`, `enemy-waf-idle-48x48.png`.
  Keep the editor source file (`.aseprite` or similar) beside the export.
- **Drawn in code.** Card characters (`src/cards/sprites.ts`) and crates
  (`src/shop/crate-art.ts`) are built from shaded shapes in code (D-24), so
  they have no PNG or editor file. The rules above still apply to them.
- **Where they live:** beside the code that owns them, in an `assets/`
  folder inside the owner's area (`src/cards/assets/`, `src/boss/assets/`).
  Shared UI pieces live in `src/ui/assets/`.
- **Generated or converted images** are not pixel art until they are
  redrawn on the grid, reduced to the master palette without dithering, and
  cleaned by hand. Check them against every rule in this section.

## Cards

Owner: Cameron (aqua). The face layout below is set (D-16). The renderer is
`src/cards/card-art.ts`; `npm run dev` then `/src/cards/preview.html` shows
every card, and `docs/design/cards.png` is a still of it.

A card is 100×124, drawn as a game cartridge (D-81): a bevelled navy casing
inside a 1 dp rarity trim, two screws and a gold connector at the bottom, and
a CRT screen in the middle. Inside it:

```
+--------------------------------------+
| <2>  [   FANCY BEAR   ]       <11>   |  24  cost, engraved name plate, damage
| +==================================+ |
| | [PHISH]                   TOOL   | |
| |      scene + character 88 x 48   | |  48  type chip, family tag, scene, character
| | **                         [x3]  | |      stars, turns chip
| +==================================+ |
| |||          [BRUISER]          ||| |  11  label strip: specialty chip
| [         SPEARPHISH               ] |  18  ability display, one or two lines
| ///        ADVANCED            ///   |  10  rarity stripe
|  o          ::::::::           o     |   5  screws, connector
+--------------------------------------+
```

- **The face carries the character, three numbers and five labels.** Numbers:
  cost (top left, under the Bandwidth icon, in `aqua`), damage (top right,
  under the damage icon, in the damage red) and turns when a
  card lasts more than one (`×3` chip). Labels: name, family, damage type,
  specialty, and the ability's name. The ability's rules text, also-known-as
  and flavor live in the tooltip. Rules text never goes on the face.
- **Name:** two lines of up to nine characters, centred between the cost and the damage.
  Adversary names break between the two words. All 36 current names fit. A
  new card name must fit too.
- **Type on cards** is the built-in 5×7 pixel font in
  `src/cards/pixel-font.ts`, drawn at whole-pixel positions (D-23). Cards do
  not use Departure Mono or Jersey 15.
- **Frame:** rarity is the 2 dp frame with a lit top-left edge and a shaded
  bottom-right edge, plus the rarity name on the bottom bar. Zero-Day frames
  are animated.
- **Screen:** the card's own scene, 88×48 drawn at half-pixel size
  (`src/cards/scenes/<id>.png`, in the card palette), with the character in
  front of it, outlined in `void`, under faint scanlines. Until a scene has
  loaded, the screen shows the old neon perspective grid in the damage type
  color. **Every card has its own character**, 40×33, in
  `src/cards/card-pixels.ts`, and its own scene.
- **Family tag:** shown at the top right of the screen only when the name
  and the rarity stripe do not already say it (FANCY BEAR, a Zero-Day). If it
  does not fit beside the type chip, it moves to the bottom right.
  Adversary families are their animal (bear, panda, chollima, kitten, spider,
  jackal) wearing or holding something that shows that group's tradecraft:
  FANCY BEAR has a top hat, monocle and a sealed letter; WIZARD SPIDER has a
  hat and wand; OPERATOR PANDA wears a telephone headset. Tools are objects.
  The insider is a hooded, faceless figure. Zero-days are an artifact, not a
  creature. Characters are our own designs. Do not copy a vendor's adversary
  artwork.
- **Stars** (duplicate level 2 and 3) are 5 dp sprites at the bottom left of
  the screen.
- **Foil** is a layer over the card, with a slow diagonal shimmer done by the
  engine. The festive foil adds its hat to the character and changes nothing
  else.
- **Mini card** (28×38) is used on the crate reel and anywhere a full card
  does not fit. It shows the frame, the character at half size and the
  damage. It carries no other text.
- **Reading size.** A card face at 1× has 7 dp letters, below the 11 dp
  minimum for body text. Wherever a card must be read it is shown at 2×
  (the crate reveal) or beside its details (the pane of the shop, D-94).
- **Speed.** `src/cards/card-cache.ts` renders each card once to a bitmap
  and reuses it. Foil cards are drawn live because their shine moves.
- **Card back:** one design for the whole game: `ink` with the Gauntlet mark
  in `line`. It is not drawn yet.

## Combat

Owner: Cameron (lead). These rules are about what combat must show, not how
it works.

- **A move is shown when it happens** (D-84). The chip of a move, a
  `warning` icon and a number, is beside the enemy from its wind-up until
  about a second and a half after, and then it fades. It is not on the
  screen for the rest of the turn. What the enemy will do next is still in
  the intel popout, and the blinking end of the time bar is what the next
  detection takes.
- **Each kind of move has its own chip, and what it leaves behind stays on
  the screen** (D-90). A detection is the eye on `warning` with its seconds;
  a trace is the same with a card icon after the number, because it takes
  its seconds for each card placed, and the blinking end of the time bar
  grows as cards are placed. A shield is the shield on blue. A throttle is
  the Bandwidth icon on the Bandwidth colour, and the faint pips of the next
  turn are fewer. A heal is a plus on the health colour. A decoy is a dashed
  target, and it stays on the plate of the enemy until a card lands on it. A
  lock is the padlock on `warning`, and each card of the locked type is dark
  with a padlock on it for that turn. No kind has a caption on the screen:
  the words are in the intel popout and in the terminal.
- **Weak and resisted types** sit under each enemy as type badges with an
  up or down chevron. Every badge starts as `?` (D-30). A badge turns over
  the first time that damage type hits the enemy, or when a card reveals it.
- **Damage numbers** are `display` size in the damage type's color, with a
  1 dp `ink` outline all the way round so they read on any field. A
  weak-spot hit is drawn at double size with a "WEAK" label. A resisted hit
  is drawn in `text-muted` with a "RESIST" label. Damage to the player is
  `damage` red with a glitch.
- **Combos** show their name ("PACK HUNT") on a banner, and every card in
  the combo pulses together.
- **Bars.** Cover is `health`, shown as the time bar of the rail (D-66).
  Shields are `shield` segments stacked over the enemy's health. Bars drain in two steps: the value drops at once, and a `text-strong`
  ghost follows over `settle`.
- **Bandwidth** is shown as pips, not a bar. Spent pips are empty wells.
- **A kill** gets a hit-stop, a shake sized to the overkill, and Cookies
  that fly to the counter on the rail.
- **An effect that waits is seen** (D-70). A staged card stays lit with a
  blinking `cookies` gold edge while what it gave still waits for an attack
  card: two lit status cards are two effects stacked. A card that the
  effect applies to, in the hand or on the stage, shows its lower cost in
  gold with a small down arrow, and its higher damage in gold with a small
  up arrow. No words are used.
- **Whose turn it is** is never in doubt: the hand dims and the End turn key
  goes grey while the queued cards land and the enemy acts.
- **A played card is seen to move** (D-66). A card slides from the hand to
  its place on the stage over `base`. At the end of the turn each attack
  card in the queue flies to the enemy in turn and shrinks, the enemy
  flashes, and the damage number rises beside it. Then the enemy dips
  forward as it makes its move. Any key or press skips these animations;
  the result is the same.
- **Reading a card** uses the details popup in [Components](#components)
  (D-29). Nothing in combat depends on hover.
- **Landscape first** (D-31). Combat has one landscape layout for laptops,
  tablets and phones. A phone held upright shows a "turn your phone" card.
  An upright phone layout may follow later, so screens are built from
  regions (rail, enemies, table, hand) that can be placed again, not from
  fixed coordinates spread through the code.
- **Touch** (D-32). Every action works by touch as well as mouse and
  keyboard. A touch target is at least 24 dp. A list that scrolls with the
  wheel also scrolls with a drag on the list itself: the hand, the terminal,
  the deck popout and the inventory of the deck view. Only the first finger
  of a touch counts.
- **Event log for screen readers** (D-33). A hidden live text region repeats
  each turn change, card played, hit and result as a short sentence
  ("FANCY BEAR hits WAF for 22, weak"). Combat sends every event through one
  place, so the log and the animations read the same list.

## Shop & Economy

Owner: Cameron (aqua). This describes the shop as built in `src/shop/`. Try
it with `npm run dev` at `/src/shop/preview.html`. The numbers are in
`src/shop/shop.json` and `src/economy/economy.json`; the rules are in
`src/shop/shop-logic.ts`, apart from the drawing code.

- **The shop is drawn with the pieces of the fight and the map** (D-94):
  Departure Mono 11 for words on keys and in the bubble, the card font at
  1× for the rest, the full card at 1× (D-96), raised keys and
  the gold button. Only the crate reveal is still at double size.
- **Field.** The `surface` ground of the fight. The top bar and the belt are
  those of the world map (D-80). The top bar says SHOP in `pink` and
  nothing else.
- **Cookies** are gold with the Cookie icon in a dark well, top right, and
  always count up or down, never swapped in one frame. Right of the well
  are the deck key and the menu key of the map, in the same places (D-98).
- **The store.** The goods are in a framed panel on the left. Its top is the
  cabin of the merchant's ship, seen from the front: a steel bulkhead, two
  portholes on the night sea, each in the middle of a wall panel, cargo and
  a jar of Cookies on a shelf, and a string of lights. The merchant stands
  behind a counter with a `rust` edge. The Crates tab has its own music, and
  its own room: the hold of the ship, darker, with a hazard beam, stacked
  cargo, a crate on a hook and lights in gold, orange and magenta. A room is
  painted once to bitmaps (`src/shop/cabin-art.ts`).
- **The ship is on the water.** The sea in the portholes rises and falls by
  1 dp, the colors of the lights step one bulb to the right every 600 ms,
  and the merchant and his bubble bob by 1 dp, the bubble a little after
  him. Reduced motion stops all four.
- **The merchant speaks in a bubble** beside him, never in a toast. Each tab
  has a greeting: "FRESH STOCK, FRIEND!", "FEELING LUCKY?", "NICE
  COLLECTION!". After a purchase, a sale, a star or a press on a key the
  player cannot afford, he says a line about it in his own voice, picked at
  random from a few. The line stays for 6 seconds, then the greeting comes
  back. A new action or a change of tab replaces it at once. A greeting is
  `lilac` on `deep`; good news is on `pink`; a refusal is on `rose`. The
  lines are in `src/shop/shop.json`, under `merchant`.
- **The pane** on the right, 188 dp wide, says everything about the selected
  card or crate and has the key that acts on it. It stands in for the
  tooltip and replaces the full-screen inspect view.
- **Three tabs** as raised keys in the belt, each with an icon: Market,
  Crates, My Cards. The tab that is open is the pressed key with a `pink`
  icon and underline. BACK TO MAP is the key at the right of the belt. The
  shop opens from the world map (D-58). The market shelf gets new cards each
  time the player wins a battle, not each time the shop opens.
- **Market.** A shelf of three full cards on the counter. A click selects
  a card: it rises 12 dp and has a focus ring. Under each is a gold key with
  its price and the Cookie icon. A slot that was bought says SOLD. REROLL
  replaces the shelf. Persistent and Zero-Day cards are never on the shelf;
  they come only from crates.
- **Crates.** Four 48 dp sprites that get visibly richer by tier. The
  Stocking Stuffer is a red Christmas stocking stuffed with a candy cane and
  a present. The Holiday Haul is a green gift box with a red ribbon. The
  Krampus Crate is a horned monster chest with angry eyes, teeth and a
  tongue. The fourth and rarest, the Nightmare Eclipse, has no holiday
  dressing: it is a bomb-headed figure with a lit fuse, a pull-pin choker and
  a dynamite belt, in front of an eclipse ring. It is fan art of Reze's bomb
  form from Chainsaw Man (Tatsuki Fujimoto), drawn by us at Cameron (aqua)'s
  request. Each crate is a tile with its sprite, its name, a bar of its odds
  in the rarity colors and a gold key with its price.
- **Odds.** A click on a crate puts its odds table in the pane: one row per
  rarity, in rarity order, each with a square of the rarity color, the
  rarity's name and its percentage. Under it is the pity timer: one pip for
  each open without a Targeted card or better, then an arrow and what the
  last pip pays.
- **My Cards.** Every card owned, rarest first, as full cards at half
  size, 16 to a page, with a scroll bar. Duplicates show a count or stars
  under the card. A well in the cabin says how many of all the cards the
  player has found. The pane has a silver SELL key with the Cookies it pays.
  After the last copy of a card is sold the pane is empty, so a second press
  cannot sell a different card.
- **Buttons.** A key that spends Cookies is the gold button of the fight.
  One the player cannot afford is off, and a press on it makes the merchant
  say how many Cookies are missing.
- **The reveal** runs in this order and can be skipped at any point:
  1. The crate shakes for 400 ms.
  2. The reel of mini cards scrolls and slows for 1800 ms. Every card on it
     is rolled at the crate's real odds.
  3. It stops. The card pops from 1.15 to its 2× size over 200 ms.
  4. One flash in the rarity color: 40% opacity, 120 ms.
  5. Persistent and Zero-Day add a large shake (4 dp, 400 ms), a burst in
     the rarity color, and the room banner.
  6. **The jackpot.** A festive foil Zero-Day is the rarest pull in the game
     and gets its own sequence: a 700 ms hold on a blank card ("NO WAY..."),
     then one flash, a long large shake, the card slamming in, spinning rays,
     fireworks, confetti, a cycling holographic border, a bouncing "JACKPOT!"
     and a bonus of Cookies that counts up. It still obeys the flash limits:
     the excitement comes from motion and color that build, never from
     strobing.
- **Reveal intensity follows rarity,** using the juice stack: Commodity is
  routine, Zero-Day is peak. A common pull must feel fast.
- **Duplicates and shards.** The reveal says "DUPLICATE: +1 SHARD" or
  "DUPLICATE: STAR LEVEL 2!", and the card shows its stars.
- **Motion.** Movement is at the screen's real resolution (pillar 4): the
  reel, the crate bob and the confetti glide; art stays on the pixel grid.
  Hovering a market card lifts it 2 dp. Reduced motion turns off shake, bob,
  fireworks and confetti.
- **Keyboard** (D-99). The arrow keys reach every key of the shop, and
  Enter uses the one with the focus ring.
- **Not built yet:** sound, the game-speed multiplier, hover tilt and idle
  bob on cards, and `price-tag` and tooltip components (the shop uses
  buttons and the pane instead).

## Levels

Owner: Tony.

**The run** is four levels, then one boss fight (D-34).

| Stop | Fights |
| --- | --- |
| Levels 1 to 4 | Five battles each. Battles 1 to 4 are regular battles. Battle 5 is the mini boss of the level. |
| Boss | One fight, after the mini boss of level 4. It ends the run. |

That is 16 regular battles, 4 mini bosses and 1 boss: 21 fights.

Use these words: a **level** is one of the four stages, a **battle** is one
fight in a level, a **mini boss** is battle 5 of a level, and the **boss** is
the last fight of the run. On the map the boss is the world boss.
A **wave** is one group of enemies in a battle (D-57).
`src/economy/economy.json` and the shop use these words too (D-62).

**The levels** (D-39). The four names are set. The order is proposed.

| Level | Name | Biome | Field |
| --- | --- | --- | --- |
| 1 | Null Route Wastes | The wasteland outside the city, around a huge sinkhole: dead racks, broken dishes, craters | `moss` |
| 2 | Firewall Ridge | A ridge of volcanoes that ends at the Firewall. Fortinet holds it | `rust` |
| 3 | Proxy Marsh | The delta at the head of the bay, crossed on boardwalks | `teal` |
| 4 | Subnet Sprawl | The megacorp city on the main land, east of the Firewall. Each battle has a district with its own vendor (D-82) | `plum` |
| Boss | CCC Security Center | The main tower in the plaza in the middle of the city (D-81) | `wine` |

The sea is `indigo`.

**Waves** (D-53). A regular battle is played as waves: battles 1 to 4 have
one, two, three and four waves. The last wave is the enemy of that battle,
drawn at random from the pool of the battle, and earlier waves are enemies of
earlier battles of the level. A mini boss and the boss fight alone.

**A loss** (D-54) does not end the run. A player who loses in a battle starts
that battle again at wave 1. A player who loses to a mini boss or to the boss
fights it again. The player keeps the cards and the Cookies of the try that
failed. The difficulty targets in `docs/COMBAT.md` are the starting values
for the first playtest, one target for each battle (D-55).

**Between battles** (D-58). The world map is the full screen between battles.
A summary screen shows after each battle that the player wins. The shop opens
from the map at any time.

**Cookies** (D-59) drop after each wave that the player wins, with an amount
that is rolled, and again when the battle is won. Cameron (aqua) owns the
amounts.

**Placeholders.** The battles and the mini bosses are placeholders
until Tony designs each one. The boss is Hsiawen Hull (docs/VENDORS.md). A placeholder has its final place in the run and
a name that shows it is a placeholder. Build against the structure, not
against a placeholder name.

![The world map sketch: the coast, the five places and the path](docs/design/world-map.png)

The picture is a sketch drawn in code. It fixes the geography, the path and
the stops. The art will be redrawn (D-42).

- **The map is a world map** with one winding path (D-35). The path has no
  branches and no choices. It goes through the four levels in order, shows
  the five battles in each level as stops, and ends at the world boss. The
  player moves along the path after each battle won.
- **The world is one coast** (D-38), drawn like an illustrated overworld map
  of a cyberpunk city and the land around it. The ground is seen from above.
  Landmarks are small side-on pictures that stand on it. The coast is
  irregular, with bays, capes and islands, and the land runs off the west
  edge of the map. The land is never a plain oval.
- **The geography.** The wastes are in the south-west. The ridge is in the
  north-west. A bay cuts in from the south, and the marsh is at its head. The
  city is the main land in the east (D-80). It runs off the north, east and
  south edges of the map, so no sea shows on those sides. The security center
  is in the middle of the city.
- **The city** (D-80 to D-83). Water shows only on its west side: the channel
  of the Firewall, where the docks are, and the bay of the marsh. The middle
  of the city is a round plaza with a large hologram above it. The towers of
  the five vendors stand in a ring around the plaza, and a ring canal with one
  gate closes it. The main tower in the middle is the CCC Security Center.
  The gate is at the CrowdStrike tower, and it is the mini boss of level 4.
  The fog of D-41 stays on the main tower: the hologram is a separate display.
  Each battle has a district with one vendor: the docks (Unit 42), the
  mainframe works (X-Force), the campus on a hill (Google threat hunting) and
  the red-light quarter (Mandiant). The city has its own network of
  expressways, avenues and streets, and the path follows these roads: two
  times around the city, then in through the gate. The crossing from Proxy
  Marsh is wide open water, and the picture shows why it is dangerous.
- **The Firewall** (D-40) is a wall with fire on top. It closes each neck of
  land between the outer levels (1 and 2) and the inner levels (3 and 4). It
  has two entrances (D-63). The official one is the sea gate at the harbour
  of level 2: ships cross a channel from there to the city, and the player
  never goes through it. The other is a break in the wall at its south end,
  a vulnerability, where the wall glitches (D-64). The mini boss of level 2
  is at the break.
- **The volcano** (D-49) is the landmark of level 2, with the Firewall. It is
  massive and it blocks the direct way. The path bends around it to the
  harbour, where the stone road ends. A beaten track goes on to the break in
  the Firewall, and through the break into Proxy Marsh.
- **The wastes do not touch the marsh** (D-47). A moat cuts the neck of land
  between them, and the south arm of the Firewall stands on its far side.
  Nobody can cross there. The only way in for the player is through the
  break in the Firewall on the ridge (D-63), and from there the run goes
  around the city through Proxy Marsh.
- **Vendors** (D-44). The defenses of a level are the products of a security
  vendor, and the vendor of a level shows in its landmark. The names are the
  real names for now and can change. The art is our own: no vendor logo and
  no vendor artwork, as in [Voice](#voice--content-strategy), with one
  exception agreed by Tony on 2026-12-15: the Fortinet mark, redrawn in
  pixels, on FortiBeetle and FortiGuard Labs, and the Claude Code mascot on
  the final boss, which is Anthropic's mark.

  | Level | Vendor | Landmark |
  | --- | --- | --- |
  | 1 | Juniper | The Null Route (D-45) |
  | 2 | Fortinet | A massive volcano (D-49), and the Firewall, made more prominent, with its gate |
  | 3 | SentinelOne | The delta and its boardwalks |
  | 4 | CrowdStrike, Mandiant, Google threat hunting, X-Force, Unit 42 | The plaza and its hologram, with five towers in a ring, one for each team (D-81) |

- **The run goes from the outside in** (D-46): the open internet
  in the wastes, the perimeter at the ridge, the endpoints in the marsh, the
  inside network in the city (endpoints, servers, identity, Active
  Directory), then the security center. In a level with a vendor, battles 1
  to 4 are four products of that layer and the mini boss is the main product
  of the vendor. A mini boss is still a defense: a building or a machine,
  never a mascot or a person. The world boss, Hsiawen Hull, is the exception
  (Tony, 2026-12-15): he is a person who turns into a machine as he loses
  health.
- **The Null Route** (D-45) is the landmark of level 1: a huge sinkhole in
  the middle of the wastes, about 88 by 60 dp. Old roads and cables run to
  its edge and stop. Debris drifts down into it, and a faint light shows far
  below. The wastes have two heights: a low basin in the south and a high
  shelf in the north, with a scarp between them that the sinkhole breaks.
  The path is straight runs with sharp turns, not one curve: it leaves the
  dead highway at the rim, takes a low road by the sea around the sinkhole,
  then climbs the scarp in switchbacks to the high shelf. Fields of dead racks and broken dishes are the
  scenery around it. The mini boss of level 1 is Threat Labs, a Juniper
  device: the one building in the wastes that still has its lights on.
- **The text of the map is one layer** (D-48). The names of the levels and
  of the places are written by the game above every picture. No picture of
  the map has text in it, so a picture never cuts a word.
- **Each level is a biome** with its own theme, so each part of the world
  map looks different from the others.
- **Each level has one field.** The field is the color of the biome on the
  map and in a battle, so no two levels share one. All five battles of a
  level use its field. `indigo` is the sea, so no level uses it.
- **Where the path leaves the land** there is always something to walk on: a
  boardwalk in the marsh, a deck across the water to the city, a bridge at
  the gate of the ring canal.
- **Map art** (D-42) keeps hard pixels and gets richer. These rules are for
  the world map only:
  - Shade with ramps that change hue: shadows go toward blue and purple,
    lights go toward yellow and orange. A material can have up to five stops.
  - Light is warm and shadow is cool. Put a 1 dp rim of light on the lit edge
    of a landmark. Put a dark contact shadow under it.
  - Keep saturation for the things that matter: fire, lit windows, water
    glints, the path and the stops. The ground stays muted.
  - Fire, water and trees are animated. Use 8 frames a second for loops.
  - The outline stays `ink`. All other rules in [Pixel Art](#pixel-art) stay.
- **A mini boss** is a defense, like every enemy, and follows the rules for
  enemies below. It uses the elite sprite size, 64 dp (D-36). It does not
  use the `wine` field and it does not touch the interface. Those two belong
  to the boss.
- **Enemies are defenses**, and defenses are architecture: geometric,
  symmetric, cool or neutral in color, lit from within. They never look like
  a person.
- **A level can also have creatures** among its enemies (D-61): animals that
  live in the place of the level. A creature is not a card: it keeps the
  cool or neutral colors of an enemy, so the player does not take it for an
  attacker. A mini boss and the boss are still defenses. The wastes have
  two kinds: scavengers that live in the ruins, and things that the pit has
  changed. The creatures of the other levels are not decided yet.
- **Enemy sprites** are 48 dp, or 64 for an elite. Each needs five states:
  idle, telegraph, act, hit, down. A sixth, "shield broken", is needed for
  enemies that have a shield.
- **The level track** on the rail shows the player's place on the map during
  a battle: all five stops, four levels and the boss, from the first second
  of the run, and the battle number in the current level. The current stop
  pulses.
- **Entering a level** is a `dramatic` field change with a banner that gives
  the level's name and its defense. A new battle in the same level keeps the
  field and does not get this banner.
- **Cookie drops** fly from where they were earned to the rail counter.

## Bosses

Owner: Tony.

- **There is one boss.** The boss fight comes after the mini boss of level 4
  and ends the run. It is the world boss at the end of the path on the map.
  The mini bosses are in [Levels](#levels).
- **The boss is at the CCC Security Center** (D-41). The map shows the
  building and its name from the start of the run. It does not show who the
  boss is. Fog covers the building, and the name of the boss is letters that
  glitch, until the player reaches the last stop. Then the fog lifts and the
  name is shown. With reduced motion, the hidden name is a row of question
  marks. The boss has no name yet.
- **The boss takes the screen.** The field changes to `wine`. No level uses
  that field, so the color alone says where the player is.
- **Size:** 128 dp. Up to 160 wide if the design needs it.
- **Phases** each change three things at once: the boss's silhouette, the
  field, and the intent icons. Each phase starts with a `display-lg` banner
  and ends with a hit-stop.
- **The boss can touch the interface.** It may glitch a panel, cover a
  card, or lock a slot. Regular enemies never do this. Anything it changes
  is still shown as an intent first.
- **Intro:** 3 seconds at most, and skippable.
- **Defeat** is the biggest moment in the game: 120 ms hit-stop, one flash,
  the largest shake, then the field returns to calm before the Cookies pay
  out.

## Post-Processing

One CRT pass runs over the whole frame, HUD included. It is what makes
separate sprites look like one picture.

| Setting | Default |
| --- | --- |
| Scanlines | 0.12 |
| Curvature | 0.03 |
| Chromatic aberration | 0.5 dp |
| Vignette | 0.25 |
| Bloom | 0.15 |
| Noise | 0.03 |

- There is one implementation, in one place. No screen adds its own filter.
- **How the frame is drawn** (D-37). Every screen draws with the 2D canvas
  API onto one frame canvas, at a whole-number scale of the design grid, 2
  at most (D-86). One WebGL pass then draws that frame to the screen: it fits
  the frame to the window, keeps the pixels sharp when it stretches the
  frame, and adds the CRT. The game uses no rendering library. If WebGL is
  not available, the frame is shown without the CRT.
- **What a frame may cost** (D-87, D-88, D-91). The shell draws 30 frames a
  second at most, and keeps the last frame up while a screen says that its
  picture is still. Text, icons, sprites and cards are painted once to a
  bitmap and copied after that. The rules for new drawing code are in
  `docs/CODING_STANDARDS.md`, Drawing and frame cost.
- The player can turn its strength from 0 to 100%. At 0 the game must still
  look finished.
- Flicker is off by default.
- The swirling field is the only other full-screen shader.

## Accessibility

- **Contrast.** Text that must be read meets 4.5:1 against its background,
  or 3:1 at `heading` size and above. `node design/build.mjs` checks every
  pairing in the components block.
- **Never color alone.** See the color rules.
- **Keyboard.** Every action can be done from the keyboard. Focus is always
  visible.
- **Motion, flashes and speed.** See the motion rules. Settings must include
  CRT strength, screen shake, reduced motion and game speed.
- **Minimum size.** Body text is never smaller than 11 dp, and the frame is
  never scaled below 2.
- **Time.** Nothing the player must read disappears on a timer, except
  banners, and those repeat their content somewhere that stays.

## Do's and Don'ts

- **Do** read values from `design/tokens.json` or `design/tokens.css`.
- **Do** check new art against [Pixel Art](#pixel-art) before committing it.
- **Do** give every signal a second channel besides color.
- **Do** size a reaction to the event that caused it.
- **Do** ask the area's owner when this file does not cover your case, then
  add the answer here.
- **Don't** type a hex value, a font size or a duration into code or CSS.
- **Don't** use a color outside the master palette.
- **Don't** scale a sprite to make it fit. Redraw it or change the layout.
- **Don't** use a font size that is not a whole multiple of the native size.
- **Don't** use glitch effects for decoration.
- **Don't** add a filter, a shadow style or a layer number of your own.
- **Don't** put rules text on a card face.
- **Don't** copy assets from Balatro or from any vendor.

## Decision Log

**Set** means the owner has decided it. **Proposed** means it is the default
until the named owner confirms or changes it. Build to proposed rules; do not
wait for them.

| ID | Decision | Owner | Status |
| --- | --- | --- | --- |
| D-01 | Balatro is the soul: the five pillars in the Overview | Tony | Set |
| D-02 | All design doctrine and decisions live in this one file | Tony | Set |
| D-03 | Master palette is Resurrect 64; no color outside it | Tony | Proposed |
| D-04 | Design grid is 640×360 with whole-number scaling, minimum 2 | Tony | Proposed; the minimum is replaced by D-52 |
| D-05 | Low-res art, high-res motion; snap at rest | Tony | Set |
| D-06 | Fonts are Departure Mono and Jersey 15, native sizes only | Tony | Set |
| D-07 | Glitch is reserved for player damage and the boss | Tony | Proposed |
| D-08 | One CRT pass over everything, adjustable down to zero | Tony | Set |
| D-09 | Attackers are animals, defenses are architecture | Tony | Proposed |
| D-10 | Holiday content is a skin limited to shop, crates, foil and boss | Tony | Proposed; set for one part: the skin can be switched off. Where it shows in the UI is O-20 |
| D-11 | Values come from the token block; generated files are never edited by hand | Tony | Set |
| D-12 | Stat role colors and their mapping to Cover, Bandwidth, Cookies, shields | Cameron (lead) | Set for the mapping; Tony approved the overall card-palette direction, exact hex values wait for Cameron (lead) under O-10 |
| D-13 | Default combat screen: 72 dp rail of icons and numbers, enemies, table, hand | Cameron (lead) | Set |
| D-14 | Combat readability rules in [Combat](#combat) | Cameron (lead) | Proposed |
| D-15 | Shared UI components as listed in [Components](#components) | Cameron (lead) | Set |
| D-16 | Card is 100×124: character, three numbers and five labels on its face, as drawn in [Cards](#cards) | Cameron (aqua) | Set |
| D-17 | Rarity colors come from the card palette; rarity follows real-world rarity | Cameron (aqua) | Set |
| D-18 | Damage type colors from the card palette; icon ideas | Cameron (aqua) | Set |
| D-19 | Crate reveal order and intensity by rarity, as built in [Shop & Economy](#shop--economy) | Cameron (aqua) | Set |
| D-20 | One field per level; `wine` reserved for the boss | Tony | Proposed |
| D-21 | Enemy and boss sprite sizes and required states | Tony | Proposed |
| D-22 | The game's palette is the Cyber Punk swatch set plus neon accents and greys, 49 colors (`gauntlet-cyber.hex`). Cards and the shop use it now; other areas move to it under O-10. Amends D-03 | Cameron (aqua) | Set for cards and shop; Tony approved the overall direction elsewhere, exact shared token values await Cameron (lead) under O-10 |
| D-23 | Cards and the shop use the built-in 5×7 pixel font, 1× on a card and 2× in the shop. Amends D-06 for those two | Cameron (aqua) | Set |
| D-24 | Every card has its own character, drawn from shaded shapes in code. Crates are drawn the same way | Cameron (aqua) | Set |
| D-25 | The shop is three tabs (Market, Crates, My Cards) with everything at 2×, and an inspect view in place of tooltips | Cameron (aqua) | Replaced in part by D-94: the three tabs and the reveal at 2× stay |
| D-26 | Persistent and Zero-Day cards are crate-only; the reel is honest; a foil Zero-Day is the jackpot | Cameron (aqua) | Set |
| D-27 | Rarity's second signal is its name, not pips. Damage types show their name until icons are drawn | Cameron (aqua) | Set |
| D-28 | Cookies and buy buttons are the card palette's gold; the `currency` token holds that value | Cameron (aqua) | Set |
| D-29 | In combat a selected card opens a details popup above the card, with the Play button in it, an edge in the rarity color of the card, and the rest of the play area dark. Tooltips are for small HUD items only | Cameron (lead) | Set |
| D-30 | An enemy's weak and resisted badges start hidden and turn over when found. Answers O-4 | Cameron (lead) | Set; Tony confirmed it for levels, mini bosses and the boss |
| D-31 | One landscape layout for every device first; an upright phone layout may follow | Cameron (lead) | Set |
| D-32 | Touch input is supported; targets are at least 24 dp. Answers O-6 | Cameron (lead) | Set |
| D-33 | A hidden live text region mirrors combat events for screen readers. Answers O-7 | Cameron (lead) | Set |
| D-34 | A run is four levels, then one boss fight. Each level is five battles, and battle 5 is a mini boss. Answers O-11 | Tony | Set |
| D-35 | The map is a world map with one winding path and no branches. Each level is a biome with its own theme. The path ends at the world boss, and the player moves along it after each battle won | Tony | Set |
| D-36 | A mini boss uses the elite size (64 dp), keeps the field of its level and does not touch the interface | Tony | Proposed |
| D-37 | Screens draw with the 2D canvas API onto one frame canvas; one WebGL pass fits it to the window and adds the CRT. No rendering library. Answers O-5 | Cameron (lead) | Set |
| D-38 | The world map is an illustrated overworld of a cyberpunk coast, with ground seen from above and side-on landmarks. The coast is irregular and is never a plain oval | Tony | Set |
| D-39 | The levels are Null Route Wastes (`moss`), Firewall Ridge (`rust`), Proxy Marsh (`teal`) and Subnet Sprawl (`plum`). The sea is `indigo`. Answers O-3 | Tony | Set for the four names; the order is proposed |
| D-40 | The Firewall is a wall across each neck of land between the outer and the inner levels. The mini boss of level 2 is its gate | Tony | Proposed |
| D-41 | The world boss is at the CCC Security Center. The map shows and names the building. The boss stays hidden, with a name that glitches, until the player reaches it | Tony | Set |
| D-42 | World map art keeps hard pixels and gets richer: ramps that change hue, warm light on cool shadow, rim light, and animated fire, water and trees | Tony | Set for the direction; the rules in [Levels](#levels) are proposed |
| D-43 | Cards in the hand never overlap. A hand that is wider than its area scrolls sideways and is cut at the edges, with a count of the cut cards. While the details popup is open, the other cards are dimmed | Cameron (lead) | Set |
| D-44 | The defenses of a level are the products of a security vendor, with real names for now and our own art. Level 1 is Juniper, level 2 is Fortinet, level 3 is SentinelOne, level 4 is CrowdStrike, Mandiant, Google threat hunting, X-Force and Unit 42. The Fortinet mark on FortiBeetle and FortiGuard Labs, and the Claude Code mascot on the final boss, are allowed, redrawn in pixels | Tony | Set |
| D-45 | The landmark of level 1 is the Null Route, a huge sinkhole. Dead racks and broken dishes are the scenery, and the mini boss is Threat Labs, a Juniper device | Tony | Set |
| D-46 | The run goes from the outside in: open internet, perimeter, endpoints, inside network, security center. Battles 1 to 4 of a vendor level are products of that layer, and the mini boss is the main product of the vendor | Tony | Set |
| D-47 | The wastes do not touch Proxy Marsh: a moat and the south arm of the Firewall close that neck. The only way in is the gate on the ridge, then through the marsh | Tony | Set |
| D-48 | All the text of the world map is one layer above every picture. The pictures have no text in them | Tony | Set |
| D-49 | A massive volcano is a landmark of level 2, with the Firewall. It blocks the direct way: the path bends around it to the gate of the Firewall, and then goes into Proxy Marsh | Tony | Set |
| D-50 | In a fight a card is drawn compact, 76×96: the frame, picture and colors of the D-16 card, with the Bandwidth cost and the damage as a colored icon and number on the top corners, the damage type, the name, the family and the weak or resist mark. The rest is in the details popup (D-29). The shop keeps the D-16 card | Cameron (lead) | Set; Cameron (aqua) to confirm |
| D-51 | The fight screen takes its colors from the card palette (D-22). Damage keeps the red of D-12. The Cover icon is an hourglass, because Cover is a timer: the sand is on top at full Cover and moves down one step for each third that is lost | Cameron (lead) | Set |
| D-52 | Small windows: the frame is drawn at the next whole-number scale up and then shrunk smoothly to fit the window. There is no minimum scale. Answers O-13 and replaces the minimum of D-04. Cameron (lead) changes `gauntlet.grid.min-scale`, Layout and Accessibility together with the shell | Tony | Set |
| D-53 | A regular battle is played as waves: battles 1 to 4 have one, two, three and four waves. The last wave is the enemy of that battle, drawn at random from the pool of the battle, and earlier waves are enemies of earlier battles of the level. A mini boss and the boss fight alone. Answers question 2 of `docs/COMBAT.md` and the waves proposal of 2026-12-15 | Tony | Set |
| D-54 | In normal mode, a loss does not end the run. A player who loses in a battle starts that battle again at wave 1. A player who loses to a mini boss or to the boss fights it again. The player keeps the cards and the Cookies of the try that failed. Hardcore mode is the exception for a lost world-boss fight (D-93) | Tony | Set |
| D-55 | The difficulty targets in `docs/COMBAT.md` are the starting values for the first playtest. A target is for one battle with its three waves, and it is tuned against D-54. Answers question 1 of `docs/COMBAT.md` | Tony | Set for the first playtest |
| D-56 | There is no room display. What a room would show is part of the view of each player. Answers O-9 | Tony | Set |
| D-57 | The words of D-34 stay: level, battle, mini boss, boss. One word is new: a **wave** is one group of enemies in a battle (D-53). The code, the data and the docs of each area use these words. Answers the words of O-15 | Tony | Set |
| D-58 | The world map is the full screen between battles. A summary screen shows after each battle that the player wins. The shop opens from the map at any time. Answers O-14. Cameron (lead) builds the summary screen, and Cameron (aqua) decides when the shelf of the shop gets new cards | Tony | Set |
| D-59 | Cookies drop after each wave that the player wins, with an amount that is rolled, and again when the battle is won. The amounts, the range of the roll and what a battle pays when the player wins it again are for Cameron (aqua) | Tony | Set for where the Cookies drop |
| D-60 | The table of resisted and weak damage types for each level and the boss idea "Krampus, the Zero Trust Gatekeeper" in `docs/CARDS.md` wait. Tony decides them after the map sections are complete, when he designs the enemies and the bosses. Work on the placeholder enemies can start now | Tony | Set |
| D-61 | A level can have creatures among its enemies: animals that live in the place of the level. This changes D-09 and the rule "enemies never look like an animal". A creature keeps the cool or neutral colors of an enemy, so it is not taken for a card. A mini boss and the boss are still defenses. Null Route Wastes has scavengers that live in the ruins and things that the pit has changed. The creatures of the other levels are open | Tony | Set; the look of the creatures is open |
| D-62 | The economy and the shop use level, battle, wave, mini boss and boss. Each wave won drops a rolled amount by level; a battle, a mini boss and the boss pay on the win; a wave or a win that was already paid pays a quarter. The shelf of the market gets new cards after each battle won. Amounts are in `src/economy/economy.json`. Answers O-15 and the shelf question of D-58 | Cameron (aqua) | Set |
| D-63 | The Firewall has two entrances. The official one is the sea gate at the harbour of level 2: ships cross a channel to the city, and the player never uses it. The other is a break in the wall at its south end, a vulnerability that leads into Proxy Marsh. The stone road ends at the harbour and a beaten track goes on to the break. The mini boss of level 2 is at the break. This changes D-40, D-47 and D-49, which name one gate | Tony | Set |
| D-64 | The break in the Firewall glitches on the world map. It is the one exception to D-07: glitch stays reserved for player damage and the boss everywhere else | Tony | Set |
| D-65 | On the fight screen the enemy is in the middle of the play area. The log, the enemy plate, the intel box and the rail have a 2 dp grey bevel, dimmer than the edge of the details popup. Each level has a full-scene backdrop behind the fight. The level code draws it and hands it to the fight screen | Cameron (lead) | Set for the layout and the bevel; Tony designs and keeps the backdrops |
| D-66 | A fight has a stage and a turn clock, after the team's review of the fight. The hand holds at most 5 cards. A played card goes to the stage: a status card acts when it is placed and deals no damage, an attack card waits and lands at the end of the turn, in the order placed. The last attack card placed can be taken back. Cover is the seconds of a turn, 45 at the start: a detection takes seconds off every later turn, the turn ends by itself at 0 seconds left, and the fight is lost when a turn has 0 seconds. Changes the hand of 8 in D-43 and D-50, and the play-at-once rule of `docs/COMBAT.md`. Which cards are status cards is in `src/combat/abilities.ts` | Cameron (lead) | Set by the team; the printed text of the status cards waits for Cameron (aqua) |
| D-67 | The log of the fight is a terminal popout, with toasts for the last two events. Intel is a popout too. Their keys, the close key and End turn are raised keys: indigo face, periwinkle and navy bevel, dark lip. The stage and the toasts are partly transparent to show the backdrop. The hourglass has a 1 dp frame and its sand is drawn in its own pale yellow, with loose grains. Replaces the log on the table and the intel box of D-65; the hourglass steps of D-51 stay | Cameron (lead) | Set |
| D-68 | On the fight screen a click on a card only opens or closes its details. A card is played with the Play button or by a drag to the stage, which shows where the card lands and what the drop does. The arrow keys reach End turn, the terminal key and the intel key, and stay inside the details popup or a popout while one is open. The sand of the hourglass follows the time left in the turn, in thirds of that turn's time. Changes the hourglass steps of D-51 and D-67, which followed the Cover that the enemy had taken | Cameron (lead) | Set |
| D-69 | The sand of the hourglass follows the time left in the turn out of the full 45 seconds, in thirds, and is all at the bottom for the last 5 seconds. Changes the hourglass of D-68, which measured against the time of that turn | Cameron (lead) | Set |
| D-70 | What a card gives to "your next card" waits for the next attack card. A status card does not use it or clear it, so discounts and bonuses from several cards add up on that attack card. Changes the order rule of D-66, where a status card used the discount itself. The giving card keeps a blinking gold edge while its effect waits, and a card it applies to shows the changed cost or damage in gold with an arrow | Cameron (lead) | Set; Cameron (aqua) agreed to the new text on MUMMY SPIDER, PROPHET SPIDER and PIONEER KITTEN |
| D-71 | The panel at the end of a fight shows the result in pictures, with no sentences. A win: the turns as cells on a track, grouped by the rings of the turn bonus with the amount of each ring and a marker on the turn of the win; one tile with an icon, an amount and a one-word label for each source of Cookies; the total, which counts up; the Cookies in the bank. A loss: the HP bar of the enemy with what was left. The run pays the Cookies of a won fight when it is won, and a stop that was already paid pays the repeat share | Cameron (lead) | Set; the amounts are for Cameron (aqua) |
| D-72 | The plate of the enemy is in the top left corner of the play area, and no longer under the enemy. The slot of the enemy grows from 96 dp to 128 dp, the size of a boss, and fills the height above the stage. A sketch that is bigger than the slot is baked at two thirds of its size, so a 192 pixel mini boss is 128 dp and a 144 pixel mech is 96 dp. A regular enemy, sketched at 48 pixels, is baked at twice its size, 96 dp, with each of its pixels 2 dp. Changes the place of the plate in D-65 | Cameron (lead) | Set |
| D-73 | An enemy moves in a fight, as in the sketches of Cameron (aqua) (docs/VENDORS.md, Animations). Idle, by kind: hum, bob, hop, hover, sway or breathe. When it acts it lunges down toward the player, and when it is hit it flashes white and shakes for 400 ms. A step is 1 dp, and 2 dp for a picture above 64 dp. An enemy at 0 HP stands still. With reduced motion in the browser there is no idle motion, no shake, no moving part and no stoop. The mini bosses have parts that move on their own while they are alive: Threat Labs blinks and shakes its cables, FortiGuard Labs blinks and chomps, SentinelLabs blinks and sweeps its scan beam. OverWatch does its stoop in place of the lunge when its move is a detection: it charges, dives with red afterimages, and its move lands at the strike, 1.15 s in | Cameron (lead) | Set for the fight screen; the motions are those of Cameron (aqua) |
| D-74 | Each enemy is shown at the size of its sketch, one pixel of the sketch to one dp, so that the sizes of the enemies compare: a regular enemy is 48 dp, a mech of level 4 is 144 dp and a mini boss is 192 dp. A picture that is taller than the 128 dp slot starts at the top of the play area and its foot is under the stage: the enemy is drawn before the stage, which is partly transparent. The plate of the enemy is smaller, 132 by 29 dp, and partly transparent like the toasts: the name in the pixel font, the shield beside it, and the health bar with its number below. The plate shows the name of the picture of the enemy, as the sketch names it. Changes the sizes of the pictures in D-72 | Cameron (lead) | Proposed; a trial to look at |
| D-75 | Not used. The number was skipped | | |
| D-76 | What the player clicks on the world map is raised above the picture. A battle and a mini boss are raised keys like those of the fight screen (D-67), with a dark shadow on the ground below: a locked stop is a grey key with its number, or a skull for a mini boss, and is partly transparent, less than the stand-in markers were; the next fight is the bright key with a gold ring that pulses; a won stop is a solid indigo key with a green check, so the way behind the player shows. The marker of the player is a gold pin, 13 dp, above the next fight. The button under the map is a raised key. All the text on the map has an ink outline and a 2 dp shadow. Changes the faint stops of the stand-in markers; the stop and pin sprites of `assets/world` are no longer drawn, the building of the boss still is | Cameron (lead) | Set; Tony agreed on 2026-12-15 |
| D-77 | The run saves itself in the storage of the browser after each won fight: the fights won, the Cookies, the cards, the pity count, the shelf and the stops that were paid. The entry is sealed (AES-GCM, key in the page), so it cannot be read or edited by hand, and an entry that does not open or does not fit the game is dropped and the run starts fresh; a notice in the top right corner of the map tells the player, in the look of a fight toast, for 8 seconds. The same notice says when the browser cannot save. A fight is not saved part way: a page that is loaded again in a fight opens on the map. This is not proof against a player who reads the code, and a copy of an entry still loads; a page with no server cannot stop either. "Reset Data" in the pause menu erases the entry after a question; "Start over" in the Menu of the dev server does the same (D-100). A browser with no storage, or a page not on HTTPS, plays without saving | Cameron (lead) | Set |
| D-78 | The player can look at the deck during a fight. A click on the pile of the rail, or the D key, opens a popout with every card of the deck at half size, sorted by cost and name so that the draw order stays hidden. A card still in the draw pile is bright and any other card is dark; the title bar counts the cards left to draw. The card under the pointer or the focus is described on the left, with the text of the details popup. Nothing is played from the popout and the turn clock does not stop for it. The deck is one more stop of the keyboard focus, between End turn and the hand | Cameron (lead) | Set; the look was checked in a software render only, not in a browser |
| D-79 | Cards are conserved in a fight, to playtest. A used card does not come back: the used pile is not shuffled into the draw pile, and the next fight starts with the whole deck again. Recycling has no limit in a turn, and each swap costs the card. A fight is lost when no card is left to play, with the title "OUT OF CARDS"; there is no way to buy the used pile back, and the player starts the fight again (D-54). The starter deck is twenty cards, each card of the old deck twice. The enemies of `docs/VENDORS.md` fight in the run with their proposed numbers. Changes the reshuffle and the one recycle a turn of `docs/COMBAT.md`. Waves come back as a proposal in `docs/COMBAT.md` (Waves), which changes D-53 if the team agrees | Cameron (lead) | Set for the playtest; Tony agreed on 2026-12-15 |
| D-80 | Level 4 is the main land, not an island. The city fills the east of the map and runs off its north, east and south edges. Water shows only in the west: the channel of the Firewall (D-63) and the bay of the marsh. The security center is in the middle of the city, not on an island, and there is no bridge to it. This changes the geography of the map and the two last rows of the table of the levels (D-39) | Tony | Set |
| D-81 | The middle of the city is a round plaza with a large hologram above it. The towers of the five vendors of level 4 stand in a ring around the plaza, and a ring canal with one gate closes it. The main tower in the middle is the CCC Security Center, where the world boss is. The gate is at the CrowdStrike tower and is the mini boss of level 4. The fog of D-41 stays on the main tower: the hologram is a separate display | Tony | Set |
| D-82 | Each battle of level 4 has a district of the city with one vendor: battle 1 the docks (Unit 42), battle 2 the mainframe works (X-Force), battle 3 the campus on a hill (Google threat hunting), battle 4 the red-light quarter (Mandiant). The order of the teams is that of docs/VENDORS.md | Tony | Set |
| D-83 | The city has its own network of expressways, avenues and streets, and the path of level 4 follows these roads. It goes two times around the city, then in through the gate to the plaza. The crossing from Proxy Marsh to the city is wide open water, and the picture shows why it is dangerous | Tony | Set |
| D-80 | The things of the player on the world map are in the top bar, and the map says less in words. Top left: the name of the level the player is in. Top right: the Cookies in a dark well, then the deck (card icon; no count since D-85, the deck is always twenty cards) and the menu, as two flat keys in the colors of a raised key; a key in the bar is 16 dp tall and its touch target is the 22 dp of the bar. Under the map: a plate with the name of the selected battle above a track of 21 pips in the colors of the levels (won is filled, the next fight is gold, locked is hollow, a mini boss and the boss are larger, the selected stop is underlined), and the Enter key. The track replaces the count of fights won and the words NEXT FIGHT, WON and LOCKED; the STAND-IN UI and ROUGH SKETCH labels go, and the dev server says DEV BUILD in the pause menu. The deck key and D open the deck. The menu key, Escape and P open the pause menu, on the map and in a fight: Resume, the music and SFX sliders (0 to 100 percent, kept in the browser, set by Left and Right in steps of 10 or by a press or drag on the bar), the CRT shader (an on-off switch, on by default), reduced motion (an on-off switch, D-92), Back to map in a fight, and Reset Data, which both ask "Are you sure?" in a popup over the menu (Yes, Reset All Data or Yes, Leave the Fight / Nevermind). A paused fight stops its clock and does not draw its cards, toasts and popouts; the backdrop, the enemy, the stage and the rail stay (`paused` in `BattleOptions`). The pieces are in `src/ui` (`map-hud.ts`, `deck-view.ts`, `pause-menu.ts`); the map of `src/levels` draws the HUD and the run hosts the deck and the menu. In a fight the menu key is left of the intel key, and Escape opens the menu where it left the fight before; a fight that is over still goes back to the map with Escape. A battle with no name in `levels.json` shows BATTLE and its number, or MINI BOSS; the boss shows WORLD BOSS until the player reaches it. Whether the glow is on is not saved. The shop is a place on the map and belongs to Cameron (aqua) | Cameron (lead) | Built. Tony agreed to the layout on 2026-12-15. The names of the battles are still to write |
| D-81 | The card face is a game cartridge: a bevelled navy casing in a rarity trim, an engraved name plate, a CRT screen with a scene of its own behind every character (made with Higgsfield, cut to the card palette), a label strip, an ability display and a hatched rarity stripe. The card stays 100×124 and keeps the labels of D-16; the family tag is left off when the name or the rarity already says it | Cameron (aqua) | Set. Cameron (aqua) chose it from four concepts on 2026-12-15 |
| D-82 | The compact card of the fight shows the scene of the cartridge (D-81) in its art window, cut to the window with no scaling and with the character outlined on it; a card whose scene has not loaded shows the neon grid. The orb quiz of the map is drawn in the frame of the pause menu (title bar, close key, dark scrim), and the P key opens the pause menu over it | Cameron (lead) | Set. The look was checked in tests and the build only, not in a browser |
| D-84 | The chip of the enemy's move (icon and number, orange for a detection, blue for a shield) is beside the enemy only while the enemy makes that move: from the wind-up until 1.6 s after, with a short fade. Before, the chip of the next move stayed there for the whole fight, and it was hard to tell what it was for during the player's turn. The next move stays in the intel popout and in the blinking end of the time bar | Cameron (lead) | Built on 2026-12-16. Checked in tests only, not in a browser |
| D-85 | The deck is twenty cards and does not grow. A card from the shop, a crate or the orb goes to the inventory. The deck popout of the world map (D-80) shows the deck in three rows above the inventory, which scrolls with the wheel, the arrow keys or a drag up or down on it, with the count of each. A press on a card holds it, at the release, so that a drag holds none: it lifts and gets a gold edge, and the cards of the other group blink at their edge. A press on one of those swaps the two; a press on the held card puts it back. Enter and Space do the same for the card in focus, and the up and down keys cross between the two groups. The deck cannot be changed in a fight. The deck key of the top bar shows the card icon with no count. A card from the orb's questions goes to the inventory as well. The rule is in `src/combat/loadout.ts` (docs/COMBAT.md, The deck and the inventory) | Cameron (lead) | Built on 2026-12-16, to playtest. Checked in tests only, not in a browser |
| D-86 | The frame canvas is 2× the design grid at most, 1280×720, because the whole canvas is copied into WebGL every frame and a 6× canvas made that copy slow on large screens. On a larger screen the WebGL pass stretches the frame with a sharp bilinear filter: each art pixel stays a hard block and only the last screen pixel of an edge is blended. Without WebGL the stretched frame is drawn with no smoothing. What is drawn between art pixels, such as a card in flight or smooth motion, moves in steps of half a dp on every screen. Changes the frame scales of D-37 and D-52, not the size of the game in the window | Cameron (lead) | Set; the look on a 1440p or 4K display is not checked yet |
| D-87 | The shell draws 30 frames a second at most, on every display, and draws nothing while the tab is hidden (`FRAME_MS` and `frameDue` in `src/ui/shell.ts`). Before, each screen did its full work at the rate of the monitor: 60, 120 or 144 times a second. The art moves at 8 and 12 frames a second, so only the drag of a card and a card in flight move less smoothly. The screens did not change: the fight still advances inside its draw, by the time that passed | Cameron (lead) | Built on 2026-12-16. Checked in tests only; whether a card drag feels slow at 30 is to check in a browser |
| D-88 | A screen can say that its picture is still: `needsFrame` of `Screen` returns false, and the shell keeps the last frame up. The shell draws a still screen after each input, a new size or a new screen, and once a second, so an image or a font that loads late still shows. A screen without `needsFrame` is drawn every frame, as before. Only two pictures are still today: a paused fight, and the prompt to turn the phone. The world map and the shop are never still (backdrop loop, merchant ship, pulse of the stops, bob of the pin and of the cards), so they are drawn 30 times a second as in D-87 | Cameron (lead) | Built on 2026-12-16. Checked in tests only, not in a browser |
| D-89 | A fight loads only the pictures of its deck: the scene and the fight-size portrait of each card, 40 requests for a deck of 20 and not the 288 of every card (`preloadCards` in `src/cards/card-scenes.ts`). Each picture is decoded as it loads, off the draw path. The fight shows its backdrop alone, takes no input and keeps its turn clock stopped until the pictures of the first hand are ready, for 3 seconds at most (`ART_WAIT_MS`), so no card is drawn with stand-in art. The shop and the deck view load a picture when they first draw it, as before. `preloadScenes` is no longer called | Cameron (lead) | Built on 2026-12-16. `card-scenes.ts` is a file of Cameron (aqua), who agreed to the addition. Checked in tests only, not in a browser |
| D-90 | An enemy has seven kinds of move: detect, shield, throttle, decoy, lock, heal and trace (`docs/COMBAT.md`, Enemy moves). Each has its own chip, and what a move leaves behind shows until it ends: a decoy on the plate of the enemy, a lock on each card of the locked type, fewer faint Bandwidth pips after a throttle, and a blinking end of the time bar that grows with each card placed before a trace. The icons `heal` and `decoy` are new in `src/ui/icons.ts`. The types and moves of the 36 enemies of the run changed with it (`docs/VENDORS.md`, Types and moves) | Cameron (lead) | Built on 2026-12-16, to playtest. Checked in tests only, not in a browser. The types and moves of the enemies wait for Tony; four of the new moves borrow a sound that was there (O-21, Emma) |
| D-91 | What is drawn pixel by pixel is painted once to a bitmap and copied after that: a pixel-font string (`src/cards/pixel-font.ts`, by text, colour, size and shadow), an icon in a colour (`drawIcon`), outlined text with its 12 outline copies (`drawOutlinedText`), the marker of the player, and the merchant's ship, figure and portrait (`drawSpriteAt`). The trail and the stops of the world map are on a layer of their own, drawn again only on a step of the walk, a hover, a selection, a win and the pulse of the ring. The shop gives `needsFrame` (D-88): it is still between the steps of the merchant's bob, of the crates and of a holo card, and needs every frame during a crate reveal, a toast, a Cookie count and while a foil card shows. Canvas calls for one frame, counted with a stand-in canvas: the ship 1,539 to 29, the map overlay and HUD 1,929 to 153, the Market 4,451 to 47 and drawn about 1 frame in 20. D-88 said the shop is never still; that part is replaced. The world map still draws every frame | Cameron (lead) | Built on 2026-12-16. Tony and Cameron (aqua) agreed to the changes in their files. Checked in tests only, not in a browser |
| D-92 | A wipe carries the player into a fight and back to the map (`src/ui/screen-wipe.ts`). A target frame closes on the stop of the map, an emblem holds on the cover, and the fight opens from the middle of the screen; out of a fight the frame closes on the middle and opens on the stop. Into a fight the cover has the dark color of the field of the fight and a sword; after a win it is dark with a gold trophy, after a loss dark with a red skull, and on Back to map dark with the way on a map in `muted`: a dotted line that wanders to an X. The same wipe carries the player into the shop and back: the frame closes on the merchant ship, the cover is dark with a `pink` Cookie, and out of the shop it has the map and opens on the ship. It lasts 900 ms (close 325, hold 250, open 325), which is longer than `dramatic`: a click or a key ends it at once, so input is not blocked. One frame of it costs 20 canvas calls at most. Reduced motion is a setting of the player (`src/ui/motion.ts`): it starts as the browser asks, the switch in the pause menu changes it, and the choice is kept in the browser. With it on the wipe is a plain fade of the same length. The wipe, the pause menu and the fight (D-95) read the setting; the map and the shop still read the browser only | Cameron (lead) | Built. The map and the shop are still to follow the setting |
| D-93 | Hardcore is an optional mode chosen at the start of a run. A lost world-boss fight ends the run; losing to a mini boss still retries that fight under D-54. Normal mode is unchanged | Tony | Set; Tony approved on 2026-12-16 |
| D-94 | The shop is drawn with the pieces of the fight and the map, in place of everything at 2× (D-25): the top bar and the belt of the map, the compact card of the fight with no matchup mark, raised keys and the gold button, Departure Mono 11 and the card font at 1×. The goods are in a panel on the left under the cabin of the merchant's ship, and a pane on the right with the details and the key of the selected card or crate replaces the inspect view. The merchant speaks in a bubble: a greeting for each tab, and a line in his own voice after a purchase, a sale, a star or a refusal, picked at random, that gives way to the greeting after 6 seconds. The tabs, the goods, the prices and the crate reveal are as they were | Cameron (aqua), Cameron (lead) | Set |
| D-95 | Reduced motion acts on the whole fight, and the fight reads the setting in each frame, so the switch of the pause menu acts on the fight that runs. With it on: the enemy has no idle motion, no moving part, no lunge, no shake, no stoop and no fall (D-73); a card fades in on its slot and does not slide there, and at the end of the turn it fades out on its slot and does not fly to the enemy; a status card has its flash and no ring that grows; the number of the damage stays in place and fades; the foil of a card and the backdrop stand still; the lasers and the mascot of the final boss are not drawn, and the game over screen of the final boss fades in whole. What stays: the white flash of a hit, the blink of the time bar and of a charged card, the toasts and the sounds, so nothing is told by the motion alone (Motion, rule 5). The glitch, the blink and the idle loop of the final boss himself still play: they are drawn in `src/boss/final-boss.ts` | Cameron (lead) | Built. The final boss himself is still to follow the setting |
| D-96 | The shop shows the full card (100×124) and not the compact card of the fight that D-94 put there: the rarity of a card counts most in the shop, and the full card shows it in its frame and its rarity band. The shelf and the pane show it at 1×, with the foil shine and the stars of a card the player owns. My Cards shows it at half size, 16 to a page, with no foil shine so that the grid stays a grid of bitmaps. The pane still gives the details in words, because the letters of a card at 1× are smaller than body text | Cameron (aqua), Cameron (lead) | Set |
| D-97 | The full card shows its cost and its damage as the compact card of the fight does (D-50): the Bandwidth icon over the cost at the top left and the damage icon over the damage at the top right, each in a dark well. They replace the cyan and pink gems, so a number means the same thing on the shelf of the shop as in the hand of a fight | Cameron (aqua), Cameron (lead) | Set |
| D-98 | The top bar of the shop has the deck key and the menu key of the map (D-80), in the same places, with the Cookies well left of them. The deck key and D open the deck of the run over the shop, so a card that was just bought can go into the deck there; the menu key, Escape and P open the pause menu. A crate reveal covers the keys: they come back when it ends. The keys are one piece for the two screens (`src/ui/bar-keys.ts`); the run gives the shop what they open (`onDeck` and `onMenu` of `ShopOptions`), and a shop with no run has no keys and keeps its well at the right end. One frame of the shop costs 12 canvas calls more | Cameron (lead) | Built on 2026-12-16. Checked in tests only, not in a browser. Cameron (aqua) to confirm |
| D-99 | The arrow keys reach every key of the world map and of the shop, in rows. Up and Down go through the rows and stop at the first and the last; Left and Right stay in a row; Enter and Space use what has the focus ring, and there is one ring (D-68). The rows of the map, from the top: the deck key and the menu key; the battles, where Left and Right select a battle as before; the merchant ship, which shows its SHOP sign and a ring; the Enter key. Left and Right on the ship or on the Enter key still select a battle. Home goes back to the next fight. The rows of the shop: the deck key and the menu key; REROLL, in the market only; the cards of the shelf, the crates or the cards of My Cards, where the four arrows move in the grid and the page follows; the three tabs and BACK TO MAP. Enter on a card of the shelf buys it, on a crate opens it, on a card of My Cards sells it: what the key of the pane does. A press of the pointer hides the ring and puts the focus back on the battles or on the goods. Changes D-80, where Up and Down also selected a battle. The orb has no stop: it is hidden on purpose | Cameron (lead) | Built on 2026-12-16. Checked in tests only, not in a browser. Cameron (aqua) and Tony to confirm |
| D-100 | The built game has no parts for developers. The Menu button in the top left corner (the screen list, "Start over", "Bare map (B)", the links to the preview pages), the F2 key and the address options `screen`, `at` and `biome` work on the dev server only; the built game always shows the run and reads `crt` only. Every stop open on the map, the B key and DEV BUILD in the pause menu were dev server only before. The site on GitHub Pages is `dist/` and nothing else: the preview pages, `docs/` and `design/sheet.html` are not on it. A check after the build fails when a part for developers is in `dist/` (`scripts/check-dist.mjs`). A release is published, and a push to `main` alone is not: a tag `vX.Y.Z` on a commit of `main`, made with `npm run release` (docs/RUNNING.md, Deploy) | Cameron (lead) | Set |
| D-101 | In the built game the player selects and enters the next fight or a stop that is won, and no stop past the next fight: a press on a locked stop does nothing, it does not lift under the pointer, and Right stops at the next fight. A won stop is fought again for Cookies; it pays the repeat share (`payWin`, docs/CARDS.md) and does not move the player on the path. The button under the map names the selected stop. When the run is won, the button starts a new run only with the world boss selected. The name of a level shows only the first time the player reaches it. The dev server keeps every stop open (D-100) | Cameron (lead) | Built on 2026-12-16. Checked in tests only, not in a browser |
| D-102 | A new run opens on How to play, five pages with a real piece of the game beside a few lines (`src/ui/tutorial-screen.ts`), then on the difficulty screen (`src/ui/difficulty-screen.ts`). Easy is for seeing the art: enemies at 40% health and half moves, 400 Cookies, five showpiece cards from the start, a cheap market of every rarity, no crate needed. Medium is a fair fight: enemies at 65% health and 75% moves (D-104), and the player needs the market to keep up. Hard is the data files' enemies with less pay, a market of only Commodity and Opportunistic cards, and replays that pay 60%: the player grinds Cookies and gambles on crates. The numbers are in `src/economy/difficulty.json`; a save made before has no difficulty and keeps the old numbers. New run and Start over open the difficulty screen. Asked for after playtest feedback that the game was too confusing and too hard | Cameron (aqua), with the OK of Cameron (lead) and Tony | Built on 2026-12-18. Simulated: a casual player who never shops wins every stop on Easy; on Medium one who buys at the market beats the boss about half the time; on Hard a first try at the boss nearly always fails |
| D-103 | Combos are readable in a fight. The popup of a card, and the deck popout, say the card's family combo in gold under its ability (`comboOf`). A card in the hand that would get a combo if it were placed now has a gold tag above it, such as +2 MOB, +1 WEB, -1 COST AUTOMATION or DRAW 1 TOOLKIT (`comboHints` in src/combat/fight.ts, worked out as the strike will). A fight starts with the Bandwidth of the difficulty (D-102): the most a turn holds (8) on Easy, half (4) on Medium, the normal 3 on Hard. Asked for after playtest feedback that combos and what cards do were hard to read | Cameron (aqua), with the OK of Cameron (lead) | Built on 2026-12-18. Checked in a browser and in tests that the tag matches the bonus the strike pays |
| D-104 | On Easy and Medium every card the player owns fights: there is no deck of twenty to choose, and the DECK key shows all the cards, read but not swapped. On Hard the player still chooses a deck of twenty. How to play has a sixth page, Combos: the eight family combos in a few words each. With every card in the deck the Medium boss got harder (16% for a market buyer), so Medium enemies went to 65% health and 75% moves: about 53% for a market buyer and 75% for one who mixes market and crates | Cameron (aqua), with the OK of Cameron (lead) and Tony | Built on 2026-12-18 |
| D-105 | A Credits screen (`src/ui/credits-screen.ts`) opens from a Credits key on the difficulty screen and a Credits row in the pause menu, above Reset Data. It names the team as the team asked: Cameron Wichman, UI; Tony Veliz, level design; Cameron Acquaviva, character design; Emma Franco, music; Jacqueline Ponce, level design; Jake Mancilla, executive director and quality control, with full names as the team asked. Then Hsiawen Hull as the final boss, the tools the game is made with (Higgsfield, Claude Code, Codex), the fonts and their license, the palettes, the fan-art note of the Nightmare Eclipse crate, and that vendor and threat-group names belong to their owners | Cameron (aqua), with the OK of Cameron (lead) | Built on 2026-12-18 |
| D-106 | The three difficulties are tuned to targets of their own (docs/COMBAT.md, The three difficulties). Easy is a long fight, not a weak enemy: more health than on Hard, slow detection, about 90% at most stops for a player who does not plan, the mini bosses and the world boss the longest fights. Medium is a softer Hard and has the deck of twenty again: the game fills it with the player's strongest cards until the player chooses one (`autoDeck`), because every owned card in the fight made Medium harder, not easier. Hard has a falling curve for a player with a plan: the mini bosses have more HP and battle 4 of levels 3 and 4 less. The world boss has 180 HP (was 200) in `combat.json`, for about one win in three with a plan on Hard; Hard is his baseline, Medium has 90% of his moves and Easy twice his health. A mode can give the mini bosses and the world boss numbers of their own, and one number for each level (`tuneEnemy`). Changes D-102 (the numbers of Easy and Medium) and D-104 (every card fights on Easy only) | Cameron (lead) | Built on 2026-12-18. Simulated, not played. Cameron (aqua) and Tony to confirm |
| D-107 | Players can write to the team in the game (`src/levels/report-popup.ts`). A Feedback key in the top bar of the map, left of the Cookies, asks "Would you play Gauntlet again?" (Yes, Maybe, No); the answer is sent at once and a note is optional. The same popup has a Report a bug key, for what breaks outside a fight. In a fight the pause menu has Report a bug in the place of Credits, which stays in the menu of the map: the player writes what went wrong, and the state of the fight, the browser and the screen size go with it, which the popup says. A picture of the fight from before the menu opened goes with it too. Neither opens by itself. The game sends play data unless the player turns it off with SEND PLAY DATA in the menu of the map; it does not follow Do Not Track, so the difficulty screen says what it sends, and a player with a saved run is told once. The text field is a real one over the canvas, so a phone shows its keyboard. Changes D-80 and D-105 | Tony; the bar and the menu are Cameron (lead)'s | Built on 2026-12-29. Cameron (lead) to confirm the two places |

## Open Decisions

These are not decided. Nobody should build on a guess.

| # | Question | Decides |
| --- | --- | --- |
| O-8 | Sound is not covered here yet: palette of sounds, pitch rising in a sequence, music per field. | Not assigned |
| O-10 | Tony approved the overall card-palette direction and the proposed role and field mappings on 2026-12-16. Exact shared token values and the UI migration remain for Cameron (lead) to confirm. | Cameron (lead) |
| O-18 | A leaderboard, and a way to watch the run of a different player. Tony wants the two. The leaderboard is first: a run sends one result at its end. The game is a static site, so each of them needs a server. Combat reports each change as an event (`src/combat/fight.ts`), so a view for a watcher can replay the events. Who owns this, and when is it built? No work waits for it. | Not assigned |
| O-20 | Tony approves showing the holiday skin on the start screen and post-battle summary, not the fight screen or world map; a player can switch it off manually. Cameron (lead) to confirm the final UI behavior. | Cameron (lead) |
| O-21 | Four of the enemy moves of D-90 have no sound of their own. A detect and a shield each have theirs (`detect`, `shield-up` in `src/audio/sfx.ts`). Until each new kind has one, `playFightSfx` plays a sound that was there: `shield-up` for a decoy that goes up, a lock and a heal, and `hit-resist` for a throttle and for a card that the decoy takes (Cameron (lead), 2026-12-16, with Emma's OK). Does each kind get its own sound? The events of `src/combat/fight.ts`: `throttle` (the enemy takes Bandwidth from the next turn; `amount` is how much), `decoy` (a decoy goes up) and `decoyed` (the decoy takes a card: the card deals no damage, and no `hit` event comes), `lock` (a damage type is locked for a turn; `damageType` is null when nothing was locked), `heal` (the enemy gets HP back; `amount` can be 0). A trace needs nothing: it is a detection, gives the `cover` event and plays `detect`. Asked by Cameron (lead) on 2026-12-16 | Emma |
| O-22 | The same enemy pictures are in the repo twice, about 4.6 MB. In `docs/design/enemy-anim/sheets`, 111 of the 148 sheets are the same files as in `src/ui/enemy-art/anim` and `src/boss/anim`. All 36 pictures of `docs/design/enemy-clean/sprites` are the same files as in `src/ui/enemy-art`. Can the copies in `docs/` go? Three cautions: the game loads the ones in `src/`; the other 37 sheets (36 idle sheets and `hsiawen-hull-3-defeat.png`) are only in `docs/`; and `docs/design/enemy-anim/preview.ts` plays the sheets from its own folder, so it needs the new paths first. Found on 2026-12-29 (Tony) | Cameron (aqua) |

Answered: O-3 by D-39, O-4 by D-30, O-5 by D-37, O-6 by D-32, O-7 by D-33, O-16 and O-17 by Tony on 2026-12-15 (O-16: the vendors of level 4 and the order of D-46 are in D-44 and D-46; O-17: the honeypot illusion as proposed, with the 2× map of level 1 as an exception to one pixel density).

Answered: O-11 by D-34. A run is four levels, then one boss fight. Each
level is five battles, and battle 5 is a mini boss.

Answered: O-9 by D-56, with the input of Cameron (lead): each player runs a
separate session on a static site, so there is no shared screen. The
leaderboard and the view for a watcher are O-18.

Answered: O-13 by D-52. O-14 by D-58. O-15 by D-57 for the words and D-62
for the renaming and the reward amounts.

Answered: O-12 by D-50 and D-66. The hand holds at most 5 cards. A fight
shows the compact card at 1×, and five fit the hand side by side.

Answered: O-19 by D-93. Hardcore is optional; only losing the world-boss
fight ends the run. Mini-boss losses still retry, and normal mode is unchanged.

Answered: O-2. The reel is honest: every card on it is rolled at the crate's
real odds, with no staged near-misses (`src/shop/shop-logic.ts`).

Answered: O-1. `card-rules.json` keeps its rarity colors, and a test in
`src/cards/design-tokens.test.ts` fails if they differ from the tokens here.

## Changing This Document

1. Change this file first, then the code or art. Not the other way round.
2. Token values change in the block at the top. Then run
   `node design/build.mjs` and commit the regenerated files with it.
3. A change inside one area needs that area's owner. A change to anything
   marked Set, or to the tokens every area shares (palette, grid, fonts,
   motion), needs a message to all three people first.
4. Add a row to the Decision log, or change a row's status. Move answered
   questions out of Open decisions.
5. Never delete a decision. If it is replaced, mark it "Replaced by D-nn".
