// Sketch sheets for the enemies of level 1. A proposal by Cameron (aqua); enemies belong to Tony.
// Open with npm run dev at /docs/design/enemy-sketch/index.html?page=N. Level 1 is pages 1 to 3, level 2 pages 4 to 6, level 3 pages 7 to 9, level 4 pages 10 to 12, the final boss page 13, the win screen page 14.
import tokens from '../../../design/tokens.json';
import { BOSS_ART, BOSS_INK } from '../../../src/boss/boss-art';
import { P } from '../../../src/cards/palette';
import { drawText, drawTextCentered, textWidth, wrap } from '../../../src/cards/pixel-font';
import { drawSprite, Pen, type Sprite } from '../../../src/cards/sprites';
import { OVERWATCH_INK, OVERWATCH_ROWS, OVERWATCH_SIZE } from './overwatch-art';
import { ART, ART_INK } from './pixel-art';

const W = 640;
const H = 360;

// The Null Route Wastes palette: the field and surfaces of level 1 (DESIGN.md, D-39), with Juniper-green lights.
const C = tokens.colors;
const WASTES = {
  ink: C.ink,
  light: C['text-muted'],
  base: C.line,
  shade: C['surface-raised'],
  dark: C.surface,
  bone: C.text,
  port: C.field['indigo-dark'],
  moss: C.field['moss-light'],
  mossDark: C.field['moss-dark'],
  rust: C.field['rust-light'],
  rustDark: C.field['rust-dark'],
  glow: C.health.light,
  glowDeep: C.health.base,
  spark: C.energy.light,
  berry: C.shield.deep,
};
// Firewall Ridge: rust ground, basalt and lava (DESIGN.md, D-39 and D-49), with lights in the red and white of the Fortinet mark.
const RIDGE = {
  ink: C.ink,
  light: C['text-muted'],
  base: C.line,
  shade: C['surface-raised'],
  dark: C.surface,
  basalt: C.field['indigo-dark'],
  lava: C.warning.light,
  lavaHot: C.warning.base,
  red: C.damage.base,
  redDeep: C.damage.deep,
  steam: C.text,
};

// Proxy Marsh: teal water, reeds and boardwalks (DESIGN.md, D-39), with SentinelOne-purple lights.
const MARSH = {
  ink: C.ink,
  light: C['text-muted'],
  base: C.line,
  shade: C['surface-raised'],
  field: C.field['teal-dark'],
  water: C.field['teal-light'],
  mint: C.energy.base,
  mintLit: C.energy.light,
  reed: C.field['pine-light'],
  reedDark: C.field['pine-dark'],
  leaf: C.health.light,
  moss: C.field['moss-light'],
  mossDark: C.field['moss-dark'],
  wood: C.field['rust-dark'],
  woodLit: C.warning.deep,
  beak: C.warning.light,
  purple: C.status.base,
  purpleDeep: C.status.deep,
  purpleLit: C.status.light,
  eel: C.shield.deep,
  eelDark: C.field['indigo-light'],
  eelDeep: C.field['indigo-dark'],
  white: C['text-strong'],
  bone: C.text,
};

/** The mini boss, Threat Labs: a lattice relay tower with a core switch for a head, wrapped in cable. */

/** The mini boss of level 2: the gate of the Firewall, two towers with fire on top. */
// Subnet Sprawl: the megacorp city, where each security team fields its own war mechs in its own colors.
const CITY = {
  field: C.field['plum-dark'],
  ink: C.ink,
};

// OverWatch: a giant war falcon coming in to land. Its pixels are in overwatch-art.ts.
function falconMech(): Sprite {
  const p = new Pen(OVERWATCH_SIZE, OVERWATCH_SIZE);
  p.rows(0, 0, OVERWATCH_ROWS, OVERWATCH_INK);
  p.outline(CITY.ink);
  return p.done();
}

// A sprite from pixel-art.ts: the shapes of a detailed concept image, as beveled plates.
function art(slug: string): Sprite {
  const rows = ART[slug];
  if (!rows) throw new Error(`no art for ${slug}`);
  const p = new Pen(rows.length, rows.length);
  p.rows(0, 0, rows, ART_INK);
  p.outline(C.ink);
  return p.done();
}

interface Entry {
  sprite: Sprite;
  scale?: number;
  name: string;
  kind: string;
  hp: number;
  weak: string;
  resist: string;
  moves: readonly string[];
  note: string;
}

interface Page {
  title: string;
  subtitle: string;
  field: string;
  cast: readonly Entry[];
}

const WASTES_SUB = 'NULL ROUTE WASTES - JUNIPER - SKETCH';
const RIDGE_SUB = 'FIREWALL RIDGE - FORTINET - SKETCH';
const MARSH_SUB = 'PROXY MARSH - SENTINELONE - SKETCH';
const CITY_SUB = 'SUBNET SPRAWL - FIVE TEAMS - SKETCH';

const DRAWN_PAGES: readonly Page[] = [
  {
    title: 'LEVEL 1  BATTLE 1',
    subtitle: WASTES_SUB,
    field: WASTES.mossDark,
    cast: [
      {
        sprite: art('mx-router'),
        scale: 1,
        name: 'MX ROUTER',
        kind: 'DEFENSE',
        hp: 24,
        weak: 'EXPLOIT',
        resist: 'FLOOD',
        moves: ['NULL-ROUTE THE SOURCE: SHIELD 4', 'LOG THE SESSION: DETECT 3', 'RAISE AN ALARM: DETECT 5'],
        note: 'A BACKBONE ROUTER ON A LEANING RELAY MAST. EXPOSED AND UNPATCHED.',
      },
      {
        sprite: art('ex-switch'),
        scale: 1,
        name: 'EX SWITCH',
        kind: 'DEFENSE',
        hp: 22,
        weak: 'CREDENTIAL',
        resist: 'NONE',
        moves: ['LOCK THE PORT: SHIELD 4', 'SEND A TRAP: DETECT 3', 'SHUT THE VLAN: DETECT 5'],
        note: 'A SWITCH IN A BROKEN RACK, STILL ON ITS FACTORY PASSWORD.',
      },
      {
        sprite: art('junos-rat'),
        scale: 1,
        name: 'JUNOS RAT',
        kind: 'CREATURE',
        hp: 20,
        weak: 'FLOOD',
        resist: 'PHISH',
        moves: ['GNAW THE UPLINK: DETECT 3', 'SCURRY: SHIELD 3', 'CHEW THROUGH: DETECT 5'],
        note: 'A SCAVENGER OF THE RUINS. IT CHEWS LIVE CABLE AND TRIPS ALARMS.',
      },
    ],
  },
  {
    title: 'LEVEL 1  BATTLES 2 AND 3',
    subtitle: WASTES_SUB,
    field: WASTES.mossDark,
    cast: [
      {
        sprite: art('mist-ap'),
        scale: 1,
        name: 'MIST AP',
        kind: 'BATTLE 2',
        hp: 26,
        weak: 'PHISH',
        resist: 'STEALTH',
        moves: ['SCAN THE AIR: DETECT 3', 'KICK A CLIENT: SHIELD 4', 'ROGUE ALERT: DETECT 5'],
        note: 'A CLOUD-RUN ACCESS POINT ON A DEAD LAMP POST. IT HEARS EVERY DEVICE, BUT TRUSTS A FRIENDLY LOGIN PAGE.',
      },
      {
        sprite: art('mist-moth'),
        scale: 1,
        name: 'MIST MOTH',
        kind: 'BATTLE 2 CREATURE',
        hp: 24,
        weak: 'EXPLOIT',
        resist: 'FLOOD',
        moves: ['FLUTTER: SHIELD 3', 'SWARM THE SIGNAL: DETECT 4', 'WHITE NOISE: DETECT 5'],
        note: 'DRAWN TO RADIO NOISE. A FLOOD OF TRAFFIC ONLY FEEDS IT.',
      },
      {
        sprite: art('ptx-dish'),
        scale: 1,
        name: 'PTX DISH',
        kind: 'BATTLE 3',
        hp: 28,
        weak: 'INJECTION',
        resist: 'EXPLOIT',
        moves: ['LOCK ON: SHIELD 5', 'BEAM THE LOGS: DETECT 4', 'WIDE SWEEP: DETECT 5'],
        note: 'A CRACKED DISH ON THE CRATER RIM. IT RELAYS ANY SIGNAL IT IS SENT.',
      },
      {
        sprite: art('qfx-crawler'),
        scale: 1,
        name: 'QFX CRAWLER',
        kind: 'BATTLE 3 CREATURE',
        hp: 26,
        weak: 'STEALTH',
        resist: 'FLOOD',
        moves: ['BURROW: SHIELD 4', 'LASH OUT: DETECT 4', 'COIL AND STRIKE: DETECT 6'],
        note: 'SOMETHING THE PIT CHANGED. FIBER GLOWS UNDER ITS SHELL. IT HUNTS BY SOUND.',
      },
    ],
  },
  {
    title: 'LEVEL 1  BATTLE 4, BOSS',
    subtitle: WASTES_SUB,
    field: WASTES.mossDark,
    cast: [
      {
        sprite: art('session-smart'),
        scale: 1,
        name: 'SESSION SMART',
        kind: 'DEFENSE',
        hp: 30,
        weak: 'STEALTH',
        resist: 'CREDENTIAL',
        moves: ['DROP THE SESSION: SHIELD 5', 'CHECK THE TOKEN: DETECT 4', 'REVOKE ACCESS: DETECT 6'],
        note: 'A HEAVY ROUTER THAT CHECKS EVERY LOGIN. IT TRUSTS NOTHING IT SEES, SO IT MISSES WHAT IT CANNOT SEE.',
      },
      {
        sprite: art('threat-labs'),
        scale: 1,
        name: 'THREAT LABS',
        kind: 'JUNIPER MINI BOSS',
        hp: 70,
        weak: 'INJECTION',
        resist: 'FLOOD, EXPLOIT',
        moves: [
          'WAIL ON EVERY PORT: DETECT 8',
          'COIL THE CABLES: SHIELD 8',
          'TRACE THE ROUTE: DETECT 5',
          'SCREAM THROUGH THE WASTES: DETECT 10',
        ],
        note: 'THE WATCHTOWER OF JUNIPER THREAT LABS: A RELAY TOWER WITH A CORE SWITCH FOR A HEAD, WRAPPED IN LIVE CABLE. ITS ALARM CARRIES ACROSS THE WASTES TO SCARE OFF ATTACKERS.',
      },
    ],
  },
  {
    title: 'LEVEL 2  BATTLES 1 AND 2',
    subtitle: RIDGE_SUB,
    field: RIDGE.dark,
    cast: [
      {
        sprite: art('fortigate'),
        scale: 1,
        name: 'FORTIGATE',
        kind: 'BATTLE 1',
        hp: 32,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['DROP PACKET: SHIELD 5', 'INSPECT: DETECT 4', 'BLOCK THE IP: DETECT 6'],
        note: 'IT STOPS ATTACKS, NOT STOLEN LOGINS.',
      },
      {
        sprite: art('fortibat'),
        scale: 1,
        name: 'FORTIBAT',
        kind: 'BATTLE 1 CREATURE',
        hp: 30,
        weak: 'STEALTH',
        resist: 'FLOOD',
        moves: ['SWOOP: DETECT 4', 'ASH CLOUD: SHIELD 5', 'EMBER BITE: DETECT 6'],
        note: 'IT ROOSTS IN WARM VENTS AND HUNTS BY NOISE.',
      },
      {
        sprite: art('fortiweb'),
        scale: 1,
        name: 'FORTIWEB',
        kind: 'BATTLE 2',
        hp: 34,
        weak: 'PHISH',
        resist: 'INJECTION',
        moves: ['FILTER: SHIELD 6', 'FLAG PAYLOAD: DETECT 5', 'BAN SESSION: DETECT 7'],
        note: 'IT BLOCKS BAD REQUESTS, NOT TRICKED USERS.',
      },
      {
        sprite: art('fortibeetle'),
        scale: 1,
        name: 'FORTIBEETLE',
        kind: 'BATTLE 2 CREATURE',
        hp: 32,
        weak: 'INJECTION',
        resist: 'EXPLOIT',
        moves: ['HARDEN SHELL: SHIELD 6', 'RAM: DETECT 5', 'MOLTEN SPIT: DETECT 7'],
        note: 'IT REARS UP TO SHOW THE FORTINET MARK ON ITS BELLY. LAVA RUNS IN ITS SHELL.',
      },
    ],
  },
  {
    title: 'LEVEL 2  BATTLES 3 AND 4',
    subtitle: RIDGE_SUB,
    field: RIDGE.dark,
    cast: [
      {
        sprite: art('fortisandbox'),
        scale: 1,
        name: 'FORTISANDBOX',
        kind: 'BATTLE 3',
        hp: 36,
        weak: 'STEALTH',
        resist: 'EXPLOIT',
        moves: ['DETONATE: DETECT 5', 'QUARANTINE: SHIELD 7', 'SHARE HASH: DETECT 8'],
        note: 'IT RUNS SAMPLES TO SEE WHAT THEY DO. QUIET CODE SLIPS BY.',
      },
      {
        sprite: art('forticrab'),
        scale: 1,
        name: 'FORTICRAB',
        kind: 'BATTLE 3 CREATURE',
        hp: 34,
        weak: 'FLOOD',
        resist: 'PHISH',
        moves: ['CLAMP: SHIELD 7', 'PINCH: DETECT 5', 'ROCKSLIDE: DETECT 8'],
        note: 'IT WEARS A SHELL OF BASALT FROM THE LAVA FIELDS.',
      },
      {
        sprite: art('fortianalyzer'),
        scale: 1,
        name: 'FORTIANALYZER',
        kind: 'BATTLE 4',
        hp: 38,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['CORRELATE: DETECT 6', 'INDEX LOGS: SHIELD 7', 'INCIDENT: DETECT 8'],
        note: 'IT READS EVERY LOG. A FLOOD OF EVENTS BURIES IT.',
      },
      {
        sprite: art('fortiworm'),
        scale: 1,
        name: 'FORTIWORM',
        kind: 'BATTLE 4 CREATURE',
        hp: 36,
        weak: 'EXPLOIT',
        resist: 'CREDENTIAL',
        moves: ['STEAM BURST: DETECT 6', 'BURROW: SHIELD 7', 'SCALD: DETECT 8'],
        note: 'IT RISES FROM THE STEAM VENTS OF THE VOLCANO.',
      },
    ],
  },
  {
    title: 'LEVEL 2  MINI BOSS',
    subtitle: RIDGE_SUB,
    field: RIDGE.dark,
    cast: [
      {
        sprite: art('fortiguard-labs'),
        scale: 1,
        name: 'FORTIGUARD LABS',
        kind: 'FORTINET MINI BOSS',
        hp: 90,
        weak: 'PHISH',
        resist: 'FLOOD, EXPLOIT',
        moves: ['SEAL THE GATE: SHIELD 10', 'DEEP INSPECTION: DETECT 7', 'GEO-BLOCK: DETECT 9', 'FIRESTORM: DETECT 12'],
        note: 'THE GATE OF THE FIREWALL IS ALIVE. ITS TOWERS ARE EYES, ITS DOOR IS A MOUTH, AND IT WEARS THE FORTINET MARK. A FIREWALL STOPS ATTACKS, NOT PEOPLE.',
      },
    ],
  },
  {
    title: 'LEVEL 3  BATTLES 1 AND 2',
    subtitle: MARSH_SUB,
    field: MARSH.field,
    cast: [
      {
        sprite: art('sentinel-agent'),
        scale: 1,
        name: 'SENTINEL AGENT',
        kind: 'BATTLE 1',
        hp: 40,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['KILL PROCESS: DETECT 5', 'QUARANTINE: SHIELD 7', 'BEHAVIOR AI: DETECT 8'],
        note: 'IT WATCHES WHAT CODE DOES. A VALID LOGIN LOOKS NORMAL.',
      },
      {
        sprite: art('sentinel-frog'),
        scale: 1,
        name: 'SENTINEL FROG',
        kind: 'BATTLE 1 CREATURE',
        hp: 38,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['TONGUE LASH: DETECT 5', 'MUD COAT: SHIELD 7', 'CROAK ALARM: DETECT 8'],
        note: 'IT SITS STILL AND SEES EVERY RIPPLE.',
      },
      {
        sprite: art('ranger'),
        scale: 1,
        name: 'RANGER',
        kind: 'BATTLE 2',
        hp: 42,
        weak: 'STEALTH',
        resist: 'CREDENTIAL',
        moves: ['SWEEP: DETECT 6', 'ISOLATE: SHIELD 8', 'FINGERPRINT: DETECT 9'],
        note: 'IT MAPS EVERY DEVICE IT CAN SEE. HIDE AND IT FINDS NOTHING.',
      },
      {
        sprite: art('ranger-heron'),
        scale: 1,
        name: 'RANGER HERON',
        kind: 'BATTLE 2 CREATURE',
        hp: 40,
        weak: 'INJECTION',
        resist: 'FLOOD',
        moves: ['SPEAR: DETECT 6', 'WADE OFF: SHIELD 8', 'DIVE: DETECT 9'],
        note: 'IT STALKS THE SHALLOWS ON LONG LEGS.',
      },
    ],
  },
  {
    title: 'LEVEL 3  BATTLES 3 AND 4',
    subtitle: MARSH_SUB,
    field: MARSH.field,
    cast: [
      {
        sprite: art('storyline'),
        scale: 1,
        name: 'STORYLINE',
        kind: 'BATTLE 3',
        hp: 44,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['LINK EVENTS: DETECT 6', 'ROLLBACK: SHIELD 9', 'FULL STORY: DETECT 10'],
        note: 'IT LINKS EVENTS INTO ONE STORY. A FLOOD TANGLES IT.',
      },
      {
        sprite: art('storyline-eel'),
        scale: 1,
        name: 'STORYLINE EEL',
        kind: 'BATTLE 3 CREATURE',
        hp: 42,
        weak: 'EXPLOIT',
        resist: 'INJECTION',
        moves: ['COIL: SHIELD 9', 'SHOCK: DETECT 6', 'CHAIN BOLT: DETECT 10'],
        note: 'LIGHTS RUN DOWN ITS BODY, LINKED IN A LINE.',
      },
      {
        sprite: art('purple-ai'),
        scale: 1,
        name: 'PURPLE AI',
        kind: 'BATTLE 4',
        hp: 46,
        weak: 'INJECTION',
        resist: 'PHISH',
        moves: ['ASK: DETECT 7', 'AUTO TRIAGE: SHIELD 10', 'HUNT: DETECT 11'],
        note: 'AN AI ANALYST. FEED IT THE WRONG WORDS AND IT OBEYS.',
      },
      {
        sprite: art('purple-gator'),
        scale: 1,
        name: 'PURPLE GATOR',
        kind: 'BATTLE 4 CREATURE',
        hp: 44,
        weak: 'PHISH',
        resist: 'EXPLOIT',
        moves: ['SNAP: DETECT 7', 'SINK: SHIELD 10', 'DEATH ROLL: DETECT 11'],
        note: 'IT WAITS UNDER THE BOARDWALK FOR BAIT.',
      },
    ],
  },
  {
    title: 'LEVEL 3  MINI BOSS',
    subtitle: MARSH_SUB,
    field: MARSH.field,
    cast: [
      {
        sprite: art('sentinellabs'),
        scale: 1,
        name: 'SENTINELLABS',
        kind: 'SENTINELONE MINI BOSS',
        hp: 110,
        weak: 'STEALTH',
        resist: 'EXPLOIT, INJECTION',
        moves: [
          'ROLLBACK: SHIELD 12',
          'REVERSE ENGINEER: DETECT 8',
          'HUNT QUERY: DETECT 11',
          'PUBLISH THE REPORT: DETECT 14',
        ],
        note: 'A STORM CLOUD WITH ONE GIANT RANGER EYE. IT HANGS OVER THE MARSH AND SCANS EVERYTHING BELOW. IT STUDIES WHAT IT CAN SEE, SO STAY UNSEEN.',
      },
    ],
  },
  {
    title: 'LEVEL 4  BATTLES 1 AND 2',
    subtitle: CITY_SUB,
    field: CITY.field,
    cast: [
      {
        sprite: art('cortex-xdr'),
        scale: 1,
        name: 'CORTEX XDR',
        kind: 'BATTLE 1 UNIT 42',
        hp: 48,
        weak: 'CREDENTIAL',
        resist: 'EXPLOIT',
        moves: ['TRACK: DETECT 6', 'ISOLATE HOST: SHIELD 9', 'XDR VOLLEY: DETECT 10'],
        note: 'THE FRONT-LINE MECH OF UNIT 42. IT SEES EVERY ENDPOINT, BUT A REAL LOGIN WALKS PAST.',
      },
      {
        sprite: art('prisma-cloud'),
        scale: 1,
        name: 'PRISMA CLOUD',
        kind: 'BATTLE 1 UNIT 42',
        hp: 46,
        weak: 'STEALTH',
        resist: 'INJECTION',
        moves: ['GUARD THE CLOUD: SHIELD 9', 'SLASH: DETECT 6', 'POSTURE CHECK: DETECT 10'],
        note: 'A HORNED CLOUD GUARD WITH A SHIELD AND A BLADE. IT CHECKS WHAT IT CAN SEE.',
      },
      {
        sprite: art('qradar'),
        scale: 1,
        name: 'QRADAR',
        kind: 'BATTLE 2 X-FORCE',
        hp: 52,
        weak: 'FLOOD',
        resist: 'STEALTH',
        moves: ['CORRELATE: DETECT 7', 'OFFENSE RAISED: DETECT 11', 'HOLD THE LINE: SHIELD 10'],
        note: 'A HEAVY SIEM MECH WITH A RADAR ON ITS BACK. TOO MANY ALERTS JAM IT.',
      },
      {
        sprite: art('guardium'),
        scale: 1,
        name: 'GUARDIUM',
        kind: 'BATTLE 2 X-FORCE',
        hp: 54,
        weak: 'PHISH',
        resist: 'INJECTION',
        moves: ['VAULT SHUT: SHIELD 11', 'AUDIT: DETECT 7', 'DATA LOCK: DETECT 10'],
        note: 'IT GUARDS THE DATA VAULTS. IT TRUSTS ANYONE WITH THE RIGHT KEY.',
      },
    ],
  },
  {
    title: 'LEVEL 4  BATTLES 3 AND 4',
    subtitle: CITY_SUB,
    field: CITY.field,
    cast: [
      {
        sprite: art('secops'),
        scale: 1,
        name: 'SECOPS',
        kind: 'BATTLE 3 GOOGLE',
        hp: 56,
        weak: 'INJECTION',
        resist: 'FLOOD',
        moves: ['SEARCH IT ALL: DETECT 8', 'PLAYBOOK: SHIELD 11', 'HUNT: DETECT 12'],
        note: 'THE HUNTER MECH OF GOOGLE. NO FLOOD IS TOO BIG FOR ITS SEARCH.',
      },
      {
        sprite: art('virustotal'),
        scale: 1,
        name: 'VIRUSTOTAL',
        kind: 'BATTLE 3 GOOGLE',
        hp: 54,
        weak: 'STEALTH',
        resist: 'EXPLOIT',
        moves: ['SCAN THE FILE: DETECT 8', 'SEVENTY ENGINES: SHIELD 11', 'VERDICT: DETECT 12'],
        note: 'IT CHECKS EVERY FILE AGAINST WHAT IS KNOWN. NEW TRICKS SLIP BY.',
      },
      {
        sprite: art('managed-defense'),
        scale: 1,
        name: 'MANAGED DEFENSE',
        kind: 'BATTLE 4 MANDIANT',
        hp: 58,
        weak: 'FLOOD',
        resist: 'CREDENTIAL',
        moves: ['RESPOND: DETECT 9', 'CONTAIN: SHIELD 12', 'EVICT: DETECT 13'],
        note: 'THE INCIDENT RESPONSE MECH. IT ARRIVES AFTER THE BREACH, JAW OPEN, BLADE FIRST.',
      },
      {
        sprite: art('advantage'),
        scale: 1,
        name: 'ADVANTAGE',
        kind: 'BATTLE 4 MANDIANT',
        hp: 56,
        weak: 'CREDENTIAL',
        resist: 'PHISH',
        moves: ['ATTRIBUTE: DETECT 9', 'INTEL FEED: SHIELD 12', 'TWIN FIRE: DETECT 13'],
        note: 'IT KNOWS EVERY THREAT ACTOR BY NAME. A STOLEN LOGIN HAS NO NAME.',
      },
    ],
  },
  {
    title: 'LEVEL 4  MINI BOSS',
    subtitle: CITY_SUB,
    field: CITY.field,
    cast: [
      {
        sprite: falconMech(),
        scale: 1,
        name: 'OVERWATCH',
        kind: 'CROWDSTRIKE MINI BOSS',
        hp: 130,
        weak: 'CREDENTIAL',
        resist: 'STEALTH, EXPLOIT',
        moves: ['WINGS UP: SHIELD 14', 'HUNT FROM ABOVE: DETECT 10', 'TALON STRIKE: DETECT 13', 'STOOP: DETECT 16'],
        note: 'CROWDSTRIKE OVERWATCH: A GIANT WAR FALCON OF ARMOR, CABLES AND RED BLADE FEATHERS, COMING IN TO LAND WITH ITS TALONS OPEN. IT HUNTS HANDS ON THE KEYBOARD, SO LOG IN LIKE A REAL USER.',
      },
    ],
  },
];

// The small enemies are drawn 48 pixels wide and shown three times larger. They are kept at the size they are shown,
// so the fight screen, which bakes each sprite at the size it is stored (src/ui/enemy-art/bake.mjs), shows them as large.
const SHOWN = 3;

function grown(sprite: Sprite, by: number): Sprite {
  const w = sprite.w * by;
  const px = Array.from({ length: w * sprite.h * by }, (_, at) => {
    const x = Math.floor((at % w) / by);
    const y = Math.floor(Math.floor(at / w) / by);
    return sprite.px[y * sprite.w + x] ?? null;
  });
  return { w, h: sprite.h * by, px, hat: { x: sprite.hat.x * by, y: sprite.hat.y * by } };
}

const PAGES: readonly Page[] = DRAWN_PAGES.map((page) => ({
  ...page,
  cast: page.cast.map((entry) =>
    entry.scale === undefined ? { ...entry, sprite: grown(entry.sprite, SHOWN), scale: 1 } : entry,
  ),
}));

// The final boss, a proposal for Tony. He starts as a man and turns into a machine as he loses health:
// three pictures, one for each third of his health. The page plays a 26 second loop of the whole fight.
const FINALE = {
  name: 'HSIAWEN HULL',
  hp: 200,
  loop: 31,
  // When each stage starts in the loop, and when the lose screen starts.
  stage2: 7,
  stage3: 14,
  lost: 21,
  // The two eyes of each stage: x, y, width and height in pixels of the sprite.
  eyes: [
    [
      [83, 40, 8, 4],
      [105, 41, 8, 4],
    ],
    [
      [83, 40, 8, 4],
      [106, 41, 8, 4],
    ],
    [
      [83, 40, 8, 5],
      [105, 40, 8, 5],
    ],
  ],
} as const;
const FINALE_ART = ['boss-1', 'boss-2', 'boss-3'].map((slug): Sprite => {
  const rows = BOSS_ART[slug] ?? [];
  const p = new Pen(rows.length, rows.length);
  p.rows(0, 0, rows, BOSS_INK);
  return p.done();
});

const noise = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// The Claude Code mascot, as it is drawn in the terminal: each character of that art is two pixels wide here.
const CRITTER = ((): Sprite => {
  const art = [
    '...111111111111...',
    '...11e111111e11...',
    '.1111111111111111.',
    '...111111111111...',
    '....1.1....1.1....',
  ];
  const p = new Pen(18, 10);
  art.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== '.') p.box(x, y * 2, 1, 2, cell === 'e' ? C.ink : C.warning.deep);
    });
  });
  return p.done();
})();

// The mascot shows up now and then: it slides in from an edge, looks on for a moment, and leaves.
function drawCritter(t: number): void {
  const every = 8;
  const stay = 3.4;
  const visit = Math.floor(t / every);
  const at = t % every;
  if (at > stay) return;
  const scale = 3;
  const w = CRITTER.w * scale;
  const h = CRITTER.h * scale;
  const slide = Math.min(1, at / 0.35, (stay - at) / 0.35);
  const ease = slide * slide * (3 - 2 * slide);
  const edge = Math.floor(noise(visit, 4) * 3);
  const along = noise(visit, 5);
  const bob = Math.round(Math.sin(t * 9) * 1.5);
  const [sheet] = bake(CRITTER);
  let x = 0;
  let y = 0;
  if (edge === 0) {
    x = Math.round(20 + along * (W - 40 - w));
    y = Math.round(H - (h + 4) * ease) + bob;
  } else if (edge === 1) {
    x = Math.round(-w + (w + 6) * ease);
    y = Math.round(50 + along * (H - 100 - h)) + bob;
  } else {
    x = Math.round(W - (w + 6) * ease);
    y = Math.round(50 + along * (H - 100 - h)) + bob;
  }
  ctx.drawImage(sheet, x, y, w, h);
}

function drawLasers(
  eyes: readonly (readonly [number, number, number, number])[],
  x: number,
  y: number,
  at: number,
): void {
  const sweep = Math.sin(at * Math.PI);
  const aim = W / 2 + Math.sin(at * Math.PI * 2) * 150;
  for (const [ex, ey, ew, eh] of eyes) {
    const fromX = x + ex + ew / 2;
    const fromY = y + ey + eh / 2;
    for (const [wide, color, alpha] of [
      [16, C.damage.deep, 0.5],
      [9, C.damage.base, 0.9],
      [3, C['text-strong'], 1],
    ] as const) {
      ctx.globalAlpha = alpha * (0.75 + 0.25 * noise(Math.floor(at * 40), wide));
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(fromX - 1, fromY);
      ctx.lineTo(fromX + 1, fromY);
      ctx.lineTo(aim + wide * sweep, H);
      ctx.lineTo(aim - wide * sweep, H);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C['text-strong'];
    ctx.fillRect(Math.round(fromX) - 2, Math.round(fromY) - 2, 4, 4);
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? C.warning.light : C['text-strong'];
    const spark = noise(i, Math.floor(at * 30));
    ctx.fillRect(
      Math.round(aim + (spark - 0.5) * 60),
      H - 4 - Math.round(noise(i + 9, Math.floor(at * 30)) * 22),
      2,
      2,
    );
  }
}

// Honey runs down the screen from the top and covers the game, like the death screen of an old arcade game.
function drawHoney(at: number): void {
  const columns = 40;
  const wide = W / columns;
  for (let i = 0; i < columns; i++) {
    const speed = 0.22 + noise(i, 5) * 0.3;
    const drop = Math.min(H + 20, Math.max(0, at - noise(i, 6) * 1.6) * speed * 110);
    if (drop <= 0) continue;
    const x = Math.round(i * wide);
    const w = Math.ceil(wide) + 1;
    ctx.fillStyle = C.currency.deep;
    ctx.fillRect(x, 0, w, Math.round(drop));
    ctx.fillStyle = C.currency.base;
    ctx.fillRect(x, 0, w - 2, Math.round(drop) - 3);
    ctx.fillStyle = C.currency.light;
    ctx.fillRect(x + 2, 0, 2, Math.max(0, Math.round(drop) - 10));
    ctx.fillStyle = C.currency.base;
    for (let row = 0; row < 6; row++) {
      const half = Math.round((w / 2) * Math.sqrt(1 - (row / 6) ** 2));
      ctx.fillRect(x + Math.floor(w / 2) - half, Math.round(drop) + row - 3, half * 2, 1);
    }
  }
  if (at > 3.5) {
    const text = 'GAME OVER';
    const size = 5;
    const wide = textWidth(text) * size;
    ctx.fillStyle = C.currency.deep;
    ctx.fillRect((W - wide) / 2 - 14, 118, wide + 28, 104);
    ctx.fillStyle = C.currency.base;
    ctx.fillRect((W - wide) / 2 - 12, 120, wide + 24, 100);
    drawText(ctx, text, (W - wide) / 2, 134, C.ink, size, C.currency.deep);
    if (Math.floor(at * 2) % 2 === 0) drawTextCentered(ctx, 'HSIAWEN HULL WINS', W / 2, 196, C.ink, 2);
  }
}

// Every other loop the player wins: at the end of the fight he crumbles to dust, instead of the honey.
function finaleWon(t: number): boolean {
  return Math.floor(t / FINALE.loop) % 2 === 1;
}

function crumble(x: number, y: number, at: number): void {
  const sprite = FINALE_ART[2];
  if (!sprite) return;
  const [normal, white] = bake(sprite);
  const size = sprite.w;
  if (at < 0.4) {
    ctx.drawImage(Math.floor(at / 0.06) % 2 ? normal : white, x, y);
    return;
  }
  const fall = Math.min(1, (at - 0.4) / 2.6);
  for (let top = 0; top < size; top += 2) {
    for (let left = 0; left < size; left += 12) {
      const late = noise(left, top) * 0.6 + (1 - top / size) * 0.3;
      const go = Math.max(0, (fall - late) / (1 - late));
      if (go >= 1) continue;
      ctx.globalAlpha = 1 - go;
      ctx.drawImage(
        normal,
        left,
        top,
        12,
        2,
        x + left + Math.round((noise(top, left) - 0.5) * 30 * go),
        y + top + Math.round(go * go * 140),
        12,
        2,
      );
    }
  }
  ctx.globalAlpha = 1;
}

function finalBoss(x: number, y: number, t: number): void {
  const at = t % FINALE.loop;
  if (at >= FINALE.lost && finaleWon(t)) {
    crumble(x, y, at - FINALE.lost);
    return;
  }
  const stage = at < FINALE.stage2 ? 0 : at < FINALE.stage3 ? 1 : 2;
  const since = at - (stage === 0 ? 0 : stage === 1 ? FINALE.stage2 : FINALE.stage3);
  const sprite = FINALE_ART[stage];
  const earlier = FINALE_ART[Math.max(0, stage - 1)];
  if (!sprite || !earlier) return;
  const [normal, white] = bake(sprite);
  const [before] = bake(earlier);
  const size = sprite.w;
  const fought = Math.min(at, FINALE.lost) / FINALE.lost;
  const hp = Math.max(1, Math.round(FINALE.hp * (1 - fought * 0.97)));
  const breathe = Math.round(Math.sin(t * 2.2) * 1.2);
  const hitAt = (at % 2.3) - 1.6;
  const hit = at < FINALE.lost && hitAt > 0 && hitAt < 0.22;
  const shake = hit ? (Math.floor(at / 0.04) % 2 ? 2 : -2) : 0;
  const changing = stage > 0 && since < 1.1;

  if (changing) {
    const done = since / 1.1;
    const tick = Math.floor(at * 24);
    for (let row = 0; row < size; row += 2) {
      const newer = noise(row, tick) < done;
      const slip = Math.round((noise(row + 7, tick) - 0.5) * 18 * (1 - Math.abs(done - 0.5) * 2 + 0.2));
      const flash = noise(row + 3, tick) > 0.93;
      ctx.drawImage(flash ? white : newer ? normal : before, 0, row, size, 2, x + slip, y + row + breathe, size, 2);
    }
  } else {
    ctx.drawImage(hit && Math.floor(at / 0.06) % 2 === 0 ? white : normal, x + shake, y + breathe);
  }

  const eyes = FINALE.eyes[stage] ?? [];
  if (!changing && t % 3.4 < 0.15) {
    for (const [ex, ey, ew, eh] of eyes) {
      ctx.fillStyle = sprite.px[(ey - 2) * size + ex + Math.floor(ew / 2)] ?? C.ink;
      ctx.fillRect(x + ex + shake, y + ey + breathe, ew, eh);
      ctx.fillStyle = C.ink;
      ctx.fillRect(x + ex + shake, y + ey + breathe + eh - 1, ew, 1);
    }
  }
  if (stage === 2 && !changing) {
    const pulse = 0.25 + 0.2 * Math.sin(t * 9);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = C.damage.light;
    for (const [ex, ey, ew, eh] of eyes) ctx.fillRect(x + ex - 2, y + ey + breathe - 2, ew + 4, eh + 4);
    ctx.globalAlpha = 1;
  }

  const firing = stage === 1 ? since - 3.2 : stage === 2 ? (since - 2) % 3 : -1;
  const lasers = stage === 1 ? eyes.slice(1) : eyes;
  if (!changing && firing > 0 && firing < 1.3 && at < FINALE.lost) {
    drawLasers(
      lasers.map(([ex, ey, ew, eh]) => [ex, ey + breathe, ew, eh] as const),
      x,
      y,
      firing / 1.3,
    );
  }

  const barW = size - 16;
  ctx.fillStyle = C.ink;
  ctx.fillRect(x + 7, CARD_TOP + 11, barW + 2, 8);
  ctx.fillStyle = stage === 0 ? C.health.base : stage === 1 ? C.warning.base : C.damage.base;
  ctx.fillRect(x + 8, CARD_TOP + 12, Math.round((barW * hp) / FINALE.hp), 6);
  drawText(ctx, `HP ${hp}  STAGE ${stage + 1}`, x + 8, CARD_TOP + 22, C['text-strong']);
}

const FINALE_PAGE: Page = {
  title: 'FINAL BOSS',
  subtitle: 'CCC SECURITY CENTER - SKETCH FOR TONY',
  field: C.field['wine-dark'],
  cast: [
    {
      sprite: FINALE_ART[0] ?? art('threat-labs'),
      scale: 1,
      name: FINALE.name,
      kind: 'SOC COMMANDER',
      hp: FINALE.hp,
      weak: 'STEALTH',
      resist: 'FLOOD, PHISH',
      moves: [
        'ALL-HANDS CALL: SHIELD 16',
        'PULL THE LOGS: DETECT 10',
        'LOCK EVERY ACCOUNT: DETECT 13',
        'ESCALATE TO P1: DETECT 16',
        'CONTAINMENT: DETECT 20',
      ],
      note: 'HE LOOKS NORMAL UNTIL YOU HURT HIM. AT TWO THIRDS HEALTH THE MACHINE SHOWS. AT ONE THIRD IT IS ALL THAT IS LEFT.',
    },
  ],
};
// The win screen, a proposal: the attacker wins, and it does not feel like winning. The city burns behind
// falling green code, and the screen counts what it cost. It plays in a 26 second loop.
const WIN_PAGE: Page = {
  title: 'WIN SCREEN',
  subtitle: 'YOU WIN, BUT AT WHAT COST - SKETCH',
  field: C.ink,
  cast: [],
};
const WIN_LOOP = 26;
const COST = [
  'POWER GRID ........ OFFLINE',
  'HOSPITAL RECORDS .. LEAKED',
  'PAYROLL ........... ENCRYPTED',
  'HOLIDAY PARTY ..... CANCELLED',
] as const;
const RAIN = '01ABCDEF0123456789XZ';
const WINDOW_STEP = 7;
const RAIN_COLUMN = 8;
const RAIN_ROW = 9;
const RAIN_TAIL = 13;
const PANEL_PAD = 12;

function mixWinColor(from: string, to: string, amount: number): string {
  const channel = (color: string, offset: number) => Number.parseInt(color.slice(offset, offset + 2), 16);
  const blend = (offset: number) => Math.round(channel(from, offset) * (1 - amount) + channel(to, offset) * amount);
  return `rgb(${blend(1)}, ${blend(3)}, ${blend(5)})`;
}

function drawSkyline(
  t: number,
  ground: number,
  seed: number,
  tall: number,
  color: string,
  lit: number,
  warm = false,
): void {
  let x = -6;
  for (let i = 0; x < W; i++) {
    const wide = 18 + Math.floor(noise(i, seed) * 18);
    const high = 30 + Math.floor(noise(i, seed + 1) * tall);
    const roof = ground - high;
    const style = Math.floor(noise(i, seed + 2) * 4);
    ctx.fillStyle = color;
    ctx.fillRect(x, roof + 5, wide, high - 5);
    if (style === 0) {
      ctx.fillRect(x + 2, roof, wide - 4, 5);
      ctx.fillRect(x + 4, roof - 5, wide - 8, 5);
    } else if (style === 1) {
      ctx.fillRect(x, roof + 2, wide, 3);
      ctx.fillRect(x + 3, roof, wide - 6, 2);
      ctx.fillRect(x + Math.floor(wide / 2), roof - 12, 2, 12);
      ctx.fillRect(x + Math.floor(wide / 2) - 2, roof - 12, 6, 1);
    } else if (style === 2) {
      ctx.fillRect(x, roof, wide, 5);
      ctx.fillRect(x + 2, roof - 3, 3, 3);
      ctx.fillRect(x + wide - 5, roof - 6, 3, 6);
    } else {
      ctx.fillRect(x, roof + 2, Math.floor(wide * 0.4), 3);
      ctx.fillRect(x + Math.floor(wide * 0.4), roof + 4, 5, 1);
      ctx.fillRect(x + wide - 8, roof, 8, 5);
      ctx.fillRect(x + wide - 5, roof - 3, 3, 3);
    }
    if (warm) {
      for (let row = Math.max(roof + 5, ground - 48); row < ground; row += 2) {
        const heat = (row - (ground - 48)) / 48;
        ctx.fillStyle = mixWinColor(color, heat < 0.65 ? C.damage.deep : C.warning.base, 0.2 + heat * 0.38);
        ctx.fillRect(x, row, wide, 2);
      }
    }
    for (let wy = roof + 11; wy < ground - 4; wy += WINDOW_STEP) {
      for (let wx = x + 4; wx < x + wide - 3; wx += WINDOW_STEP) {
        const key = wx * 7 + wy * 13;
        const dies = noise(key, seed + 3) * WIN_LOOP;
        if (noise(key, seed + 4) < lit && t < dies) {
          ctx.fillStyle = noise(key, Math.floor(t * 6)) > 0.06 ? C.currency.base : C.warning.base;
          ctx.fillRect(wx, wy, 2, 2);
        }
      }
    }
    x += wide + 1;
  }
}

function drawFireHalo(t: number, x: number, base: number, size: number): void {
  const pulse = 1 + 0.08 * Math.sin(t * 7 + x);
  for (const [reach, alpha] of [
    [2.5, 0.1],
    [1.8, 0.16],
    [1.15, 0.24],
  ] as const) {
    const radius = Math.round(size * reach * pulse);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = reach > 2 ? C.damage.base : reach > 1.5 ? C.warning.base : C.currency.base;
    for (let row = -radius; row <= radius; row += 3) {
      const half = Math.round(Math.sqrt(radius * radius - row * row));
      ctx.fillRect(x - half, base - size + row, half * 2, 3);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFire(t: number, x: number, base: number, size: number): void {
  const flameHeight = size * 2;
  const slice = 3;
  const flicker = Math.floor(t * 9);
  for (let tongue = -1; tongue <= 1; tongue++) {
    const height = Math.round(flameHeight * (tongue === 0 ? 1 : 0.57 + noise(x + tongue, flicker) * 0.22));
    const center = x + tongue * Math.round(size * 0.35);
    for (let rise = 0; rise < height; rise += slice) {
      const taper = 1 - rise / height;
      const sway = Math.round(Math.sin(t * 7 + rise * 0.25 + tongue * 2) * (1 + rise / 12));
      const width = Math.max(1, Math.round(size * (tongue === 0 ? 0.52 : 0.3) * taper));
      const px = Math.round(center + sway);
      const py = base - rise - slice;
      ctx.fillStyle = C.damage.base;
      ctx.fillRect(px - width, py, width * 2, slice);
      if (taper > 0.22 && width > 2) {
        ctx.fillStyle = C.warning.base;
        ctx.fillRect(px - width + 2, py, (width - 2) * 2, slice);
      }
      if (taper > 0.58 && width > 5) {
        ctx.fillStyle = C.warning.light;
        ctx.fillRect(px - Math.floor(width / 3), py, Math.floor(width / 3) * 2, slice);
      }
    }
  }
  for (let spark = 0; spark < 3; spark++) {
    const rise = (t * (10 + spark * 3) + noise(spark, x) * flameHeight) % flameHeight;
    ctx.fillStyle = spark === 0 ? C.warning.light : C.damage.base;
    ctx.fillRect(Math.round(x + (noise(spark, Math.floor(t * 6)) - 0.5) * size), Math.round(base - rise), 2, 2);
  }
}

function drawCodeRain(t: number): void {
  for (let col = 0; col * RAIN_COLUMN < W; col++) {
    const speed = 7 + noise(col, 11) * 11;
    const head = Math.floor(t * speed + noise(col, 12) * 60) % 54;
    for (let k = 0; k < RAIN_TAIL; k++) {
      const row = head - k;
      if (row < 0 || row * RAIN_ROW > H) continue;
      const glyph = RAIN[Math.floor(noise(col * 31 + row, Math.floor(t * 5 + col)) * RAIN.length)] ?? '0';
      drawText(ctx, glyph, col * RAIN_COLUMN, row * RAIN_ROW, k === 0 ? C['text-strong'] : k < 4 ? P.lime : P.green);
    }
  }
}

function drawWin(now: number): void {
  const t = now % WIN_LOOP;
  ctx.fillStyle = P.void;
  ctx.fillRect(0, 0, W, H);
  const pulse = 0.025 * Math.sin(t * 2);
  for (let y = 48; y < H; y++) {
    const color =
      y < 150
        ? mixWinColor(P.void, C.damage.deep, Math.min(1, (y - 48) / 102 + pulse))
        : y < 270
          ? mixWinColor(C.damage.deep, C.warning.base, Math.min(1, (y - 150) / 120 + pulse))
          : mixWinColor(C.warning.base, C.currency.base, Math.min(1, (y - 270) / 70 + pulse));
    ctx.fillStyle = color;
    ctx.fillRect(0, y, W, 1);
  }
  const far = [
    [60, 210, 22],
    [150, 250, 16],
    [215, 172, 28],
    [330, 226, 20],
    [455, 186, 30],
    [540, 248, 16],
    [590, 216, 24],
  ] as const;
  drawSkyline(t, 300, 40, 150, P.dusk, 0.45, true);
  for (const [x, base, size] of far) drawFireHalo(t, x, base, size);
  for (const [x, base, size] of far) drawFire(t, x, base, size);
  const near = [
    [110, 20],
    [290, 26],
    [410, 18],
    [530, 24],
  ] as const;
  drawSkyline(t, H, 70, 95, P.void, 0.18);
  for (const [x, size] of near) drawFireHalo(t + 3, x, H - 34, size);
  for (const [x, size] of near) drawFire(t + 3, x, H - 34, size);
  for (let i = 0; i < 70; i++) {
    const life = (t * (0.05 + noise(i, 21) * 0.09) + noise(i, 22)) % 1;
    ctx.fillStyle = i % 3 ? C.warning.base : C.currency.base;
    ctx.fillRect(Math.round(noise(i, 23) * W + Math.sin(t + i) * 10), Math.round(H - life * H), 2, 2);
  }
  drawCodeRain(t);

  const plate = (y: number, tall: number, contentWidth: number) => {
    const wide = Math.min(W - 16, Math.max(400, Math.ceil(contentWidth) + PANEL_PAD * 2));
    const left = Math.floor((W - wide) / 2);
    ctx.fillStyle = P.void;
    ctx.fillRect(left, y, wide, tall);
    ctx.fillStyle = P.green;
    ctx.fillRect(left, y, 2, tall);
    ctx.fillRect(left + wide - 2, y, 2, tall);
  };
  const typed = (text: string, from: number, rate = 22) => text.slice(0, Math.max(0, Math.floor((t - from) * rate)));
  if (t > 1.5 && t < 5) {
    plate(140, 30, textWidth('SECURITY CENTER DOWN', 2));
    drawTextCentered(ctx, typed('SECURITY CENTER DOWN', 1.5), W / 2, 144, P.lime, 2);
    drawTextCentered(ctx, typed('ACCESS GRANTED', 2.8), W / 2, 158, P.green);
  }
  if (t >= 5) {
    const sour = t > 9;
    const tick = Math.floor(t * 12);
    const slip = sour && noise(tick, 31) > 0.8 ? Math.round((noise(tick, 32) - 0.5) * 12) : 0;
    plate(28, 60, textWidth('YOU WIN', 6) + 12);
    drawTextCentered(
      ctx,
      'YOU WIN',
      W / 2 + slip,
      38,
      sour ? C.damage.base : P.lime,
      6,
      sour ? C.damage.deep : P.forest,
    );
  }
  if (t >= 9) {
    plate(90, 30, textWidth('BUT AT WHAT COST?', 3));
    drawTextCentered(ctx, typed('BUT AT WHAT COST?', 9, 14), W / 2, 96, C.warning.light, 3);
  }
  if (t >= 12) {
    const costWidth = Math.max(...COST.map((line) => textWidth(line, 2)));
    const left = Math.floor((W - costWidth) / 2);
    plate(122, 14 + COST.length * 18, costWidth);
    COST.forEach((line, i) => {
      const shown = typed(line, 12 + i * 1.3, 30);
      const split = line.lastIndexOf(' ') + 1;
      drawText(ctx, shown.slice(0, split), left, 130 + i * 18, P.mist, 2);
      if (shown.length > split) {
        drawText(
          ctx,
          shown.slice(split),
          left + textWidth(line.slice(0, split), 2) + 2,
          130 + i * 18,
          C.damage.base,
          2,
        );
      }
    });
  }
  if (t >= 18.5) {
    plate(
      210,
      50,
      Math.max(textWidth('THREAT ACTORS NEVER REALLY WIN.', 2), textWidth('WAKE UP AND GO PATCH SOMETHING', 2)),
    );
    drawTextCentered(ctx, typed('THREAT ACTORS NEVER REALLY WIN.', 18.5), W / 2, 218, C['text-strong'], 2);
    if (t > 20.5 && Math.floor(t * 2) % 2 === 0) {
      drawTextCentered(ctx, 'WAKE UP AND GO PATCH SOMETHING', W / 2, 240, P.lime, 2);
    }
  }
}

const ALL_PAGES: readonly Page[] = [...PAGES, FINALE_PAGE, WIN_PAGE];

const found = document.querySelector<HTMLCanvasElement>('#sheet');
if (!found) throw new Error('#sheet canvas missing');
const canvas: HTMLCanvasElement = found;
const context = canvas.getContext('2d');
if (!context) throw new Error('2D canvas unavailable');
const ctx: CanvasRenderingContext2D = context;
const pageNumber = Number(new URLSearchParams(location.search).get('page') ?? '1');
const page = ALL_PAGES[Math.min(Math.max(pageNumber, 1), ALL_PAGES.length) - 1] ?? ALL_PAGES[0];

const CARD_TOP = 32;
const CARD_H = 320;
const ART_H = 150;
const PAD = 6;
const LINE = 10;

function panel(x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = P.void;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = P.deep;
  ctx.fillRect(x, y, w, h);
}

function lines(text: string, x: number, y: number, width: number, color: string): number {
  let at = y;
  for (const line of wrap(text, width)) {
    drawText(ctx, line, x, at, color);
    at += LINE;
  }
  return at;
}

function details(entry: Entry, x: number, top: number, width: number): void {
  const mid = x + width / 2;
  const fits = textWidth(entry.name, 2) <= width - 4;
  const names =
    fits || !entry.name.startsWith('FORTI') ? wrap(entry.name, width - 4, 2) : ['FORTI', entry.name.slice(5)];
  names.forEach((line, i) => {
    drawTextCentered(ctx, line, mid, top + i * 16, P.mist, 2, P.void);
  });
  const at = top + (names.length - 1) * 16;
  drawTextCentered(ctx, `${entry.kind}  HP ${entry.hp}`, mid, at + 20, P.aqua);
  drawText(ctx, `WEAK: ${entry.weak}`, x + PAD, at + 36, P.lime);
  drawText(ctx, `RESISTS: ${entry.resist}`, x + PAD, at + 48, P.rose);
  let y = at + 64;
  for (const move of entry.moves) y = lines(move, x + PAD, y, width - PAD * 2, P.ice);
  lines(entry.note, x + PAD, y + 4, width - PAD * 2, P.steel);
}

// Simple animations, all made by moving the one sprite of an enemy: an idle motion for its kind, a lunge
// for its attack, and a white flash with a shake when it is hit. Add ?anim=0 to the address for a still.
type Motion = 'bob' | 'hover' | 'sway' | 'hum' | 'hop' | 'breathe';
const MOTION: Readonly<Record<string, Motion>> = {
  'MX ROUTER': 'hum',
  'EX SWITCH': 'hum',
  'JUNOS RAT': 'hop',
  'MIST AP': 'hum',
  'MIST MOTH': 'hover',
  'PTX DISH': 'hum',
  'QFX CRAWLER': 'sway',
  'SESSION SMART': 'hum',
  'THREAT LABS': 'breathe',
  FORTIGATE: 'hum',
  FORTIBAT: 'hover',
  FORTIWEB: 'hum',
  FORTIBEETLE: 'bob',
  FORTISANDBOX: 'hum',
  FORTICRAB: 'bob',
  FORTIANALYZER: 'hum',
  FORTIWORM: 'sway',
  'FORTIGUARD LABS': 'breathe',
  'SENTINEL AGENT': 'hum',
  'SENTINEL FROG': 'hop',
  RANGER: 'hum',
  'RANGER HERON': 'bob',
  STORYLINE: 'hum',
  'STORYLINE EEL': 'sway',
  'PURPLE AI': 'hover',
  'PURPLE GATOR': 'bob',
  SENTINELLABS: 'hover',
  OVERWATCH: 'hover',
};
// A face that moves: the eyes to shut for a blink, and the two rows of teeth that meet for a bite.
// Each box is x, y, width and height in pixels of the sprite.
interface Face {
  eyes: readonly (readonly [number, number, number, number])[];
  lid: string;
  slit: string;
  jaw?: {
    upper: readonly [number, number, number, number];
    lower: readonly [number, number, number, number];
    throat: readonly [number, number, number, number];
  };
  // A scan beam: its tip, then the row and the half width of its foot.
  scan?: { tip: readonly [number, number]; foot: number; half: number };
  // Parts that shake in short bursts, such as cables.
  loose?: readonly (readonly [number, number, number, number])[];
}
const FACE: Readonly<Record<string, Face>> = {
  'THREAT LABS': {
    eyes: [
      [58, 29, 24, 11],
      [110, 29, 24, 11],
    ],
    lid: P.night,
    slit: C.health.deep,
    loose: [
      [0, 62, 46, 98],
      [146, 62, 46, 98],
    ],
  },
  'FORTIGUARD LABS': {
    eyes: [
      [27, 74, 22, 12],
      [139, 74, 22, 12],
    ],
    lid: C.ink,
    slit: C.damage.deep,
    jaw: {
      upper: [68, 126, 58, 16],
      lower: [68, 160, 58, 14],
      throat: [68, 140, 58, 22],
    },
  },
  SENTINELLABS: {
    eyes: [[71, 61, 51, 39]],
    lid: P.plum,
    slit: C.ink,
    scan: { tip: [96, 126], foot: 178, half: 44 },
  },
};

function drawFace(face: Face, sheet: HTMLCanvasElement, x: number, y: number, scale: number, t: number): void {
  const oval = (bx: number, by: number, bw: number, bh: number, color: string) => {
    ctx.fillStyle = color;
    for (let row = 0; row < bh; row++) {
      const half = (bw / 2) * Math.sqrt(Math.max(0, 1 - ((row + 0.5 - bh / 2) / (bh / 2)) ** 2));
      const from = Math.round(bx + bw / 2 - half);
      ctx.fillRect(x + from * scale, y + (by + row) * scale, Math.round(half * 2) * scale, scale);
    }
  };
  const bite = t % 2.6;
  const shut = bite < 0.6 ? Math.abs(Math.sin((bite / 0.6) * Math.PI * 2)) : 0;
  if (face.jaw && shut > 0) {
    const [ux, uy, uw, uh] = face.jaw.upper;
    const [tx, ty, tw, th] = face.jaw.throat;
    oval(ux + 1, uy + 1, uw - 2, uh * 2, C.damage.deep);
    ctx.fillStyle = C.damage.deep;
    ctx.fillRect(x + tx * scale, y + ty * scale, tw * scale, th * scale);
    const down = Math.round(shut * uh * 0.35);
    ctx.drawImage(
      sheet,
      ux + 2,
      uy,
      uw - 4,
      uh,
      x + (ux + 2) * scale,
      y + (uy + down) * scale,
      (uw - 4) * scale,
      uh * scale,
    );
    const [lx, ly, lw, lh] = face.jaw.lower;
    const up = Math.round(shut * lh * 0.6);
    ctx.drawImage(sheet, lx, ly, lw, lh, x + lx * scale, y + (ly - up) * scale, lw * scale, lh * scale);
  }
  const rattle = t % 3;
  if (face.loose && rattle < 0.55) {
    const step = Math.floor(rattle / 0.06);
    const middle = sheet.width / 2;
    ctx.fillStyle = page?.field ?? WASTES.mossDark;
    for (const [bx, by, bw, bh] of face.loose) {
      ctx.fillRect(x + bx * scale, y + (by - 4) * scale, bw * scale, (bh + 8) * scale);
    }
    for (const [bx, by, bw, bh] of face.loose) {
      const root = bx < middle ? bx + bw : bx;
      for (let col = bx; col < bx + bw; col++) {
        const reach = Math.abs(col - root) / bw;
        const lift = Math.round(Math.sin(step * 2.1 + reach * 4) * 4 * reach);
        ctx.drawImage(sheet, col, by, 1, bh, x + col * scale, y + (by + lift) * scale, scale, bh * scale);
      }
    }
  }
  if (face.scan) {
    const sweep = (t % 4) / 1.4;
    if (sweep < 1) {
      const [tipX, tipY] = face.scan.tip;
      const row = Math.round(tipY + (face.scan.foot - tipY) * sweep);
      const half = Math.round(face.scan.half * sweep);
      ctx.fillStyle = C.health.light;
      ctx.globalAlpha = 0.28;
      for (let r = tipY; r < row; r++) {
        const w = Math.round((face.scan.half * (r - tipY)) / (face.scan.foot - tipY));
        ctx.fillRect(x + (tipX - w) * scale, y + r * scale, w * 2 * scale, scale);
      }
      ctx.globalAlpha = 1;
      ctx.fillRect(x + (tipX - half) * scale, y + row * scale, half * 2 * scale, 2 * scale);
      ctx.fillStyle = C['text-strong'];
      ctx.fillRect(x + (tipX - half + 2) * scale, y + row * scale, Math.max(0, half * 2 - 4) * scale, scale);
    }
  }
  if (t % 3.2 < 0.18) {
    for (const [ex, ey, ew, eh] of face.eyes) {
      oval(ex, ey, ew, eh, face.lid);
      ctx.fillStyle = face.slit;
      ctx.fillRect(x + (ex + 4) * scale, y + (ey + eh / 2) * scale, (ew - 8) * scale, scale);
    }
  }
}

const ANIMATE = typeof requestAnimationFrame === 'function' && new URLSearchParams(location.search).get('anim') !== '0';
const CYCLE = 8;
// The defeat: from this time in the loop the enemy falls, for DEFEAT_FOR seconds, then it is back.
const DEFEAT_FROM = 6;
const DEFEAT_FOR = 1.8;
type Defeat = 'power-down' | 'flee' | 'break-apart';

// Machines power down, creatures run away, and mini bosses and the mechs of level 4 break apart.
function defeatOf(entry: Entry): Defeat {
  if (entry.kind.includes('MINI BOSS') || page?.title.startsWith('LEVEL 4')) return 'break-apart';
  return entry.kind.includes('CREATURE') ? 'flee' : 'power-down';
}

function drawSparks(cx: number, cy: number, reach: number, at: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = noise(i, 41) * Math.PI * 2;
    const far = reach * at * (0.5 + noise(i, 42) * 0.5);
    ctx.globalAlpha = Math.max(0, 1 - at);
    ctx.fillStyle = i % 3 ? C.currency.base : C['text-strong'];
    ctx.fillRect(Math.round(cx + Math.cos(angle) * far), Math.round(cy + Math.sin(angle) * far), 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawDefeat(
  kind: Defeat,
  sheets: readonly HTMLCanvasElement[],
  sprite: Sprite,
  x: number,
  y: number,
  scale: number,
  at: number,
): void {
  const [normal, white, , dark] = sheets;
  if (!normal || !white || !dark) return;
  const w = sprite.w * scale;
  const h = sprite.h * scale;
  const unit = Math.max(1, Math.round(3 / scale)) * scale;
  if (kind === 'power-down') {
    if (at < 0.6) {
      const flicker = Math.floor(at / 0.05) % 2 === 0;
      ctx.drawImage(flicker ? white : normal, x + (flicker ? unit : 0), y, w, h);
      drawSparks(x + w * noise(Math.floor(at * 10), 7), y + h * 0.4, w * 0.4, (at % 0.2) / 0.2, 8);
      return;
    }
    const off = Math.min(1, (at - 0.6) / 0.8);
    ctx.drawImage(normal, x, y + Math.round(off * 2 * unit), w, h);
    ctx.globalAlpha = 0.82 * off;
    ctx.drawImage(dark, x, y + Math.round(off * 2 * unit), w, h);
    for (let puff = 0; puff < 3; puff++) {
      const rise = ((at - 0.6) * 0.8 + puff / 3) % 1;
      const size = Math.round((3 + rise * 7) * unit * 0.5);
      ctx.globalAlpha = 0.45 * (1 - rise) * off;
      ctx.fillStyle = C.line;
      ctx.fillRect(Math.round(x + w * (0.35 + puff * 0.15) - size / 2), Math.round(y - rise * h * 0.5), size, size);
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (kind === 'flee') {
    if (at < 0.25) {
      ctx.drawImage(Math.floor(at / 0.06) % 2 === 0 ? white : normal, x, y, w, h);
      return;
    }
    const run = (at - 0.25) / (DEFEAT_FOR - 0.25);
    const away = noise(Math.floor(x), 3) > 0.5 ? 1 : -1;
    const hop = Math.round(Math.abs(Math.sin(run * Math.PI * 5)) * 3 * unit);
    ctx.globalAlpha = Math.max(0, 1 - run);
    ctx.drawImage(normal, Math.round(x + away * run * (w + 40)), y - hop, w, h);
    ctx.globalAlpha = 1;
    return;
  }
  if (at < 0.2) {
    ctx.drawImage(white, x, y, w, h);
    drawSparks(x + w / 2, y + h / 2, w * 0.7, at / 0.2, 24);
    return;
  }
  const fall = (at - 0.2) / (DEFEAT_FOR - 0.2);
  const band = Math.max(4, Math.round(sprite.h / 12));
  for (let top = 0, piece = 0; top < sprite.h; top += band, piece++) {
    const drift = (noise(piece, 51) - 0.5) * w * 0.5 * fall;
    const drop = fall * fall * h * (0.4 + noise(piece, 52) * 0.6);
    ctx.globalAlpha = Math.max(0, 1 - fall * 1.1);
    const rows = Math.min(band, sprite.h - top);
    ctx.drawImage(
      normal,
      0,
      top,
      sprite.w,
      rows,
      Math.round(x + drift),
      Math.round(y + top * scale + drop),
      w,
      rows * scale,
    );
  }
  ctx.globalAlpha = 1;
  drawSparks(x + w / 2, y + h / 2, w * 0.9, Math.min(1, fall * 1.5), 30);
}
const baked = new Map<Sprite, readonly [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement]>();

function bake(sprite: Sprite): readonly [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement] {
  const done = baked.get(sprite);
  if (done) return done;
  const make = (tint: string | null): HTMLCanvasElement => {
    const sheet = document.createElement('canvas');
    sheet.width = sprite.w;
    sheet.height = sprite.h;
    const pen = sheet.getContext('2d');
    if (!pen) throw new Error('2D canvas unavailable');
    if (tint) {
      const all = sprite.px.map((c) => (c ? tint : null));
      drawSprite(pen, { ...sprite, px: all }, 0, 0, 1);
    } else {
      drawSprite(pen, sprite, 0, 0, 1);
    }
    return sheet;
  };
  const pair = [make(null), make(C['text-strong']), make(C.damage.base), make(C.ink)] as const;
  baked.set(sprite, pair);
  return pair;
}

// The stoop of OverWatch: it rises and charges, dives at the player with red afterimages, strikes with
// three talon slashes, then pulls back up. The numbers are seconds into the move.
const STOOP = { name: 'OVERWATCH', from: 1.4, core: [64, 94], eye: [37, 80] } as const;

function stoop(sheets: readonly HTMLCanvasElement[], x: number, y: number, scale: number, at: number): boolean {
  const [normal, white, red] = sheets;
  if (!normal || !white || !red || at < 0 || at > 2.1) return false;
  const size = normal.width * scale;
  const ease = (v: number) => v * v * (3 - 2 * v);
  const pose = (time: number): readonly [number, number] => {
    if (time < 0.9) return [1, -10 * ease(time / 0.9)];
    if (time < 1.15) return [1 + 0.42 * ((time - 0.9) / 0.25), -10 + 26 * ease((time - 0.9) / 0.25)];
    if (time < 1.5) return [1.42, 16];
    const back = ease((time - 1.5) / 0.6);
    return [1.42 - 0.42 * back, 16 - 16 * back];
  };
  const place = (sheet: HTMLCanvasElement, time: number, dx: number) => {
    const [grow, drop] = pose(time);
    const side = size * grow;
    ctx.drawImage(
      sheet,
      Math.round(x + (size - side) / 2 + dx),
      Math.round(y + (size - side) / 2 + drop * scale),
      side,
      side,
    );
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 4, CARD_TOP + 4, size + 8, CARD_H - 8);
  ctx.clip();
  if (at >= 0.9 && at < 1.5) {
    for (const [lag, fade] of [
      [0.21, 0.18],
      [0.14, 0.3],
      [0.07, 0.45],
    ] as const) {
      ctx.globalAlpha = fade;
      place(red, Math.max(0.9, Math.min(at, 1.15) - lag), 0);
    }
    ctx.globalAlpha = 1;
  }
  const striking = at >= 1.15 && at < 1.5;
  const shake = striking ? (Math.floor(at / 0.04) % 2 ? 3 : -3) * scale : 0;
  place(striking && Math.floor(at / 0.06) % 2 === 0 ? white : normal, at, shake);
  if (at < 0.9) {
    const [, drop] = pose(at);
    const pulse = 0.45 + 0.3 * Math.sin(at * 30);
    for (const [gx, gy, reach] of [
      [STOOP.core[0], STOOP.core[1], 6 + 18 * (at / 0.9)],
      [STOOP.eye[0], STOOP.eye[1], 3 + 8 * (at / 0.9)],
    ] as const) {
      for (const [part, color, glow] of [
        [1, C.damage.base, pulse * 0.6],
        [0.6, C.damage.light, pulse],
        [0.3, C['text-strong'], 0.9],
      ] as const) {
        ctx.globalAlpha = glow;
        ctx.fillStyle = color;
        const r = Math.round(reach * part);
        for (let row = -r; row <= r; row++) {
          const half = Math.round(Math.sqrt(r * r - row * row));
          ctx.fillRect(x + (gx - half) * scale, y + (gy + row + drop) * scale, half * 2 * scale, scale);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  if (striking) {
    const cut = (at - 1.15) / 0.35;
    ctx.globalAlpha = 1 - cut * 0.7;
    for (const lane of [-1, 0, 1]) {
      const long = Math.round(Math.min(1, cut * 3) * 60);
      for (let i = 0; i < long; i++) {
        const sx = x + size * 0.78 + lane * 26 * scale - i * 2 * scale;
        const sy = y + size * 0.12 + lane * 8 * scale + i * 2.4 * scale;
        const wide = (3 + Math.round(4 * Math.sin((i / 60) * Math.PI))) * scale;
        ctx.fillStyle = C.damage.base;
        ctx.fillRect(Math.round(sx) - scale, Math.round(sy), wide + 2 * scale, 3 * scale);
        ctx.fillStyle = C['text-strong'];
        ctx.fillRect(Math.round(sx), Math.round(sy), wide, 2 * scale);
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return true;
}

function drawEnemy(entry: Entry, x: number, y: number, scale: number, t: number): void {
  const { sprite } = entry;
  if (!ANIMATE) {
    drawSprite(ctx, sprite, x, y, scale);
    return;
  }
  const sheets = bake(sprite);
  const [normal, white] = sheets;
  if (entry.name === FINALE.name) {
    finalBoss(x, y, t);
    return;
  }
  const fallen = (t % CYCLE) - DEFEAT_FROM;
  if (fallen >= 0) {
    if (fallen < DEFEAT_FOR) drawDefeat(defeatOf(entry), sheets, sprite, x, y, scale, fallen);
    return;
  }
  if (entry.name === STOOP.name && stoop(sheets, x, y, scale, (t % CYCLE) - STOOP.from)) return;
  const unit = Math.max(1, Math.round(3 / scale)) * scale;
  const motion = MOTION[entry.name] ?? 'breathe';
  const phase = t % CYCLE;
  let dx = 0;
  let dy = 0;
  let wave = 0;
  let flash = false;
  if (phase > 4 && phase < 4.4) {
    dy = Math.round(Math.sin(((phase - 4) / 0.4) * Math.PI) * 4) * unit;
  } else if (phase > 5 && phase < 5.4) {
    flash = Math.floor((phase - 5) / 0.07) % 2 === 0;
    dx = (Math.floor((phase - 5) / 0.05) % 2 ? 1 : -1) * unit;
  } else if (motion === 'bob') {
    dy = Math.round(Math.sin(t * 5)) * unit * 0.5;
  } else if (motion === 'breathe') {
    dy = Math.round(Math.sin(t * 2.4) * 0.6) * unit;
  } else if (motion === 'hover') {
    dy = Math.round(Math.sin(t * 3) * 2) * unit;
  } else if (motion === 'hop') {
    const hop = (t % 1.6) / 0.5;
    dy = hop < 1 ? -Math.round(Math.sin(hop * Math.PI) * 4) * unit : 0;
  } else if (motion === 'hum') {
    dx = t % 1.8 < 0.25 && Math.floor(t / 0.06) % 2 ? unit : 0;
  } else {
    wave = unit;
  }
  const sheet = flash ? white : normal;
  if (!wave) {
    ctx.drawImage(sheet, Math.round(x + dx), Math.round(y + dy), sprite.w * scale, sprite.h * scale);
    const face = FACE[entry.name];
    if (face) drawFace(face, sheet, Math.round(x + dx), Math.round(y + dy), scale, t);
    return;
  }
  for (let row = 0; row < sprite.h; row++) {
    const lean = 1 - row / sprite.h;
    const shift = Math.round(Math.sin(t * 3 + row / (sprite.h / 6)) * 1.5 * lean) * wave;
    ctx.drawImage(sheet, 0, row, sprite.w, 1, Math.round(x + shift), y + row * scale, sprite.w * scale, scale);
  }
}

let clock = 0;
let slot = 0;

function card(entry: Entry, x: number, width: number): void {
  slot += 0.7;
  panel(x, CARD_TOP, width, CARD_H);
  const scale = entry.scale ?? 3;
  const art = entry.sprite.w * scale;
  if (width >= 400) {
    ctx.fillStyle = page?.field ?? WASTES.mossDark;
    ctx.fillRect(x + 4, CARD_TOP + 4, art + 8, CARD_H - 8);
    drawEnemy(entry, x + 8, CARD_TOP + (CARD_H - art) / 2, scale, clock + slot);
    details(entry, x + art + 12, CARD_TOP + 8, width - art - 14);
    return;
  }
  ctx.fillStyle = page?.field ?? WASTES.mossDark;
  ctx.fillRect(x + 4, CARD_TOP + 4, width - 8, ART_H);
  drawEnemy(entry, x + (width - art) / 2, CARD_TOP + 6, scale, clock + slot);
  details(entry, x, CARD_TOP + ART_H + 10, width);
}

function draw(): void {
  if (!page) return;
  slot = 0;
  const scale = Math.max(1, Math.floor(Math.min(window.innerWidth / W, window.innerHeight / H)));
  canvas.width = W * scale;
  canvas.height = H * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (page === WIN_PAGE) {
    drawWin(ANIMATE ? clock : 22);
    return;
  }
  ctx.fillStyle = P.night;
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, page.title, 10, 8, P.pink, 2, P.plum);
  drawText(ctx, page.subtitle, W - 10 - textWidth(page.subtitle), 12, P.steel);
  if (page.cast.length === 4) {
    page.cast.forEach((entry, i) => {
      card(entry, 10 + i * 157, 152);
    });
  } else if (page.cast.length === 3) {
    page.cast.forEach((entry, i) => {
      card(entry, 10 + i * 210, 200);
    });
  } else {
    const [first, boss] = page.cast;
    if (first && !boss) {
      card(first, 115, 410);
      if (ANIMATE && page === FINALE_PAGE) {
        const at = (clock + slot) % FINALE.loop;
        drawCritter(clock);
        if (at >= FINALE.lost && !finaleWon(clock + slot)) drawHoney(at - FINALE.lost);
      }
      return;
    }
    if (first) card(first, 10, 200);
    if (boss) card(boss, 220, 410);
  }
}

function tick(now: number): void {
  clock = now / 1000;
  draw();
  requestAnimationFrame(tick);
}

const frozen = new URLSearchParams(location.search).get('t');
if (frozen !== null) {
  clock = Number(frozen);
  draw();
} else if (ANIMATE) requestAnimationFrame(tick);
else draw();
window.addEventListener('resize', draw);
