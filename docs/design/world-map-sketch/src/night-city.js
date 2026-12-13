// Night City. A coast, not a blob: the wastes run off the west edge of the map, a bay cuts in from the south,
// the city sits on a headland, and the CCC Security Center stands on its own island in the east.
// Top-down ground, with landmarks drawn as side-on icons standing on it.
window.CONCEPT = (() => {
  const LEVELS = ['NULL ROUTE WASTES', 'FIREWALL RIDGE', 'PROXY MARSH', 'SUBNET SPRAWL'];
  const BOSS_NAME = 'NAME TO COME';
  const HIDDEN_AS = 'UNIDENTIFIED';
  const BOSS = { x: 596, y: 196 };
  const { sin } = Math;

  // ---------- the shape of the land: lumps added together, and bites taken out
  // [x, y, reach, weight]. A negative weight is water.
  const LUMPS = [
    [22, 214, 104, 1],
    [150, 108, 70, 1],
    [78, 120, 40, 1],
    [146, 266, 58, 1],
    [262, 116, 62, 1],
    [236, 228, 42, 1],
    [392, 116, 66, 1],
    [478, 148, 58, 1],
    [506, 222, 32, 1],
    [400, 214, 36, 1],
    [338, 258, 15, 1.2],
    [598, 178, 37, 1.1],
    [578, 222, 13, 1.2],
    [118, 34, 16, 1.2],
    [552, 56, 13, 1.3],
    [564, 64, 9, 1.2],
    [446, 294, 12, 1.3],
    [458, 288, 8, 1.2],
    [612, 276, 9, 1.4],
    [602, 284, 7, 1.3],
    [300, 300, 9, 1.4],
    [310, 306, 7, 1.3],
    [556, 264, 11, 1.3],
    [566, 256, 8, 1.2],
    [636, 120, 13, 1.3],
    [552, 100, 15, 1],
    [338, 40, 34, -1.7],
    [332, 84, 16, -1.5],
    [62, 210, 13, -2.2],
    [551, 196, 13, -1.6],
    [208, 294, 30, -1.6],
    [188, 258, 13, -1.4],
    [444, 58, 20, -1.4],
    [10, 58, 40, -1.6],
    [0, 146, 24, -1.5],
    [204, 34, 16, -1.4],
    [92, 316, 26, -1.4],
    [542, 150, 20, -1.5],
    [468, 266, 15, -1.4],
    [334, 100, 14, -1.4],
  ];
  const hash = (i, j, seed) => {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const noise = (x, y, seed) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const sx = (x - i) * (x - i) * (3 - 2 * (x - i));
    const sy = (y - j) * (y - j) * (3 - 2 * (y - j));
    const top = hash(i, j, seed) + (hash(i + 1, j, seed) - hash(i, j, seed)) * sx;
    const bottom = hash(i, j + 1, seed) + (hash(i + 1, j + 1, seed) - hash(i, j + 1, seed)) * sx;
    return top + (bottom - top) * sy;
  };
  const height = (x, y) => {
    let f = 0;
    for (const [lx, ly, reach, weight] of LUMPS) {
      const t = Math.hypot(x - lx, y - ly) / (reach / 0.62);
      if (t < 1) f += weight * (1 - t * t) ** 2;
    }
    return (
      f +
      0.28 * (noise(x / 34, y / 34, 1) - 0.5) +
      0.16 * (noise(x / 13, y / 13, 2) - 0.5) +
      0.06 * (noise(x / 5, y / 5, 3) - 0.5)
    );
  };
  const isLand = (x, y) => height(x, y) > 0.4;

  // ---------- the stops, level by level. The last stop of a level is its mini boss.
  const STOPS = [
    [
      [44, 254],
      [104, 266],
      [160, 244],
      [122, 196],
      [70, 150],
    ],
    [
      [96, 104],
      [150, 74],
      [206, 86],
      [246, 120],
    ],
    [
      [250, 194],
      [226, 232],
      [254, 258],
      [338, 258],
      [398, 228],
    ],
    [
      [402, 176],
      [368, 126],
      [404, 82],
      [462, 112],
      [500, 170],
    ],
  ];
  // Each piece of land belongs to the level whose seed is nearest. The gate of the Firewall sits halfway
  // between the last seed of the ridge and the first seed of the marsh, so the wall runs through it.
  const GATE_SEEDS = [
    [254, 140],
    [286, 180],
  ];
  const SEEDS = [
    [...STOPS[0], [20, 200], [30, 290], [186, 296]],
    [...STOPS[1], GATE_SEEDS[0], [40, 70], [212, 44], [30, 110]],
    [...STOPS[2], GATE_SEEDS[1], [240, 290], [310, 232], [300, 300]],
    [...STOPS[3], [330, 66], [520, 110], [530, 232], [440, 150], [380, 140], [470, 214], [446, 294], [552, 56]],
  ];
  const LABELS = [
    { x: 72, y: 284 },
    { x: 168, y: 124 },
    { x: 322, y: 218 },
    { x: 484, y: 230 },
  ];
  const bend = (x, y) => [
    x + 5 * sin(y / 23 + 1.1) + 3 * sin(y / 9 + 0.3),
    y + 5 * sin(x / 26 + 0.7) + 3 * sin(x / 10 + 2.2),
  ];
  const unbend = (x, y) => {
    let p = [x, y];
    for (let n = 0; n < 8; n++) {
      const [u, v] = bend(p[0], p[1]);
      p = [p[0] + x - u, p[1] + y - v];
    }
    return [Math.round(p[0]), Math.round(p[1])];
  };
  const onIsle = (x, y) => x > 553 && y > 120 && y < 250;
  const levelOf = (x, y) => {
    if (onIsle(x, y)) return 4;
    const [u, v] = bend(x, y);
    let best = 0;
    let near = Infinity;
    SEEDS.forEach((seeds, k) => {
      for (const [sx, sy] of seeds) {
        const d = (u - sx) ** 2 + (v - sy) ** 2;
        if (d < near) {
          near = d;
          best = k;
        }
      }
    });
    return best;
  };
  const GATE = unbend((GATE_SEEDS[0][0] + GATE_SEEDS[1][0]) / 2, (GATE_SEEDS[0][1] + GATE_SEEDS[1][1]) / 2);

  const ART = {
    rack: [
      '.kkkkkkkkk.',
      'kllllllllbk',
      'kbkkkkkkbdk',
      'kbbbbbbbbdk',
      'kbkkkkkkbdk',
      'kbbbbbbrbdk',
      'kbkkkkkkbdk',
      'kbbbbbbbbdk',
      'kbkkkkkkbdk',
      'kbbrbbbbbdk',
      'kbkkkkkkbdk',
      'kbbbbbbbbdk',
      'kkkkkkkkkkk',
      '.kd.....dk.',
      '.kk.....kk.',
    ],
    array: [
      '....kkkkkkkkkkkkk....',
      '..kkwwwwwwwwwwwwwkk..',
      '.kwwlllllllllllllwwk.',
      'kwlllllllllllllllllwk',
      '.kllllllllbbbbbbbbbk.',
      '..kklllbbbbbbbbbbkk..',
      '....kkkbbbbbbkkkk....',
      '.......kkkkkkk.......',
      '.........kbk.........',
      '.........kbk.........',
      '........kkbkk........',
      '.......kkbbbkk.......',
      '......kbbbbbbbk......',
      '......kkkkkkkkk......',
    ],
    junk: ['...kk....', '.kkblk.k.', 'kblbbbkbk', 'kbbdbbbdk', 'kkkkkkkkk'],
    pole: [
      '....kk.',
      '...kbk.',
      '..kbk..',
      '..kbk..',
      '.kkbkk.',
      '..kbk..',
      '..kbk..',
      '.kkbkk.',
      '..kbk..',
      '..kbk..',
      '.kkbkk.',
      '.kkkkk.',
    ],
    peak: [
      '.......k.......',
      '......ksk......',
      '.....ksssk.....',
      '....klssbdk....',
      '...kllbsbddk...',
      '..kllbbbsbddk..',
      '.kllbbbbbbbddk.',
      'kllbbbbbbbbbddk',
      'kkkkkkkkkkkkkkk',
    ],
    volcano: [
      '.........kkkkk.........',
      '........kyfyfyk........',
      '.......kssfyfssk.......',
      '......klssssssbdk......',
      '.....kllsbssbsbddk.....',
      '....klllbbbbbbbbddk....',
      '...kllllbbbbbbbbdddk...',
      '..kllllbbbbbbbbbbdddk..',
      '.klllllbbbbbbbbbbbdddk.',
      'kllllllbbbbbbbbbbbbdddk',
      'kkkkkkkkkkkkkkkkkkkkkkk',
    ],
    brazier: [
      '..kfk..',
      '.kfyfk.',
      'kkkkkkk',
      'klbbbdk',
      'kkkkkkk',
      '.klbdk.',
      '.klbdk.',
      '.klbdk.',
      '.klbdk.',
      '.klbdk.',
      'kklbdkk',
      'klbbbdk',
      'kkkkkkk',
    ],
    vent: ['.kkkkk.', 'kfyyyfk', '.kfffk.', '..kkk..'],
    reeds: ['.kk..kk.', 'kwwkkwwk', 'kllkkllk', 'kllkkllk', 'kllkkllk', 'kkkkkkkk'],
    hut: [
      '......k......',
      '......k......',
      '...kkkkkkk...',
      '..klllllllk..',
      '.klllllllllk.',
      'kkkkkkkkkkkkk',
      '.kbwwbbwwbdk.',
      '.kbwwbbwwbdk.',
      '.kbbbbbbbbdk.',
      '.kkkkkkkkkkk.',
      '..k...k...k..',
      '..k...k...k..',
      '..k...k...k..',
      '..k...k...k..',
      '.kk..kkk..kk.',
    ],
    cables: [
      '..kkkkk..',
      '.klllllk.',
      'kllbbbbbk',
      'kbbbdbbdk',
      '.kdkbkdk.',
      '.k.kbk.k.',
      '...kbk...',
      '...kbk...',
      '..kkbkk..',
      '..kkkkk..',
    ],
    pylon: ['..r..', '.krk.', '.kbk.', '.kbk.', 'kkbkk', '.kbk.', '.kbk.', 'kkbkk', '.kbk.', '.kbk.', 'kkkkk'],
    rig: [
      '......kk.......',
      '......kr.......',
      '......kk.......',
      '.kkkkkkkkkkkkk.',
      '.klllllllllldk.',
      '.kbwwbbbbwwbdk.',
      '.kkkkkkkkkkkkk.',
      '..kb.......bk..',
      '..kb.......bk..',
      '..kb..kkk..bk..',
      '..kb.......bk..',
      '.kkbk.....kbkk.',
    ],
    buoy: ['..r..', '.krk.', 'kkkkk', 'klbdk', '.kkk.'],
    flameA: [
      '...o...',
      '..oy...',
      '..oyo..',
      '.oyyo..',
      '.oywyo.',
      'oyywyyo',
      'oywwwyo',
      'oyywyyo',
      '.oyyyo.',
      '..ooo..',
    ],
    flameB: [
      '....o..',
      '...yo..',
      '..oyo..',
      '..oyyo.',
      '.oywyo.',
      'oyywyyo',
      'oywwwyo',
      'oyywyyo',
      '.oyyyo.',
      '..ooo..',
    ],
  };
  for (const [name, rows] of Object.entries(ART)) {
    if (rows.some((row) => row.length !== rows[0].length))
      throw new Error(`Sprite ${name} has rows of different lengths`);
  }

  const live = { flames: [], pools: [], windows: [], lamps: [], waves: [] };
  const sky = { drift: [], fog: [] };
  let FLAME;

  function cloud(a, lobes, light, shade) {
    const R = Math.max(...lobes.map((l) => l[1]));
    const w = Math.max(...lobes.map((l) => l[0] + l[1])) + 1;
    const c = a.mk(w, R + 3);
    const x = c.getContext('2d');
    for (let j = 0; j < R + 3; j++) {
      for (let i = 0; i < w; i++) {
        if (!lobes.some(([cx, r]) => (i - cx) ** 2 + ((j - R) * 1.25) ** 2 <= r * r)) continue;
        x.fillStyle = j >= R - 2 ? shade : light;
        x.fillRect(i, j, 1, 1);
      }
    }
    return c;
  }

  // A tower of lit floors. One neon color for each building, so the city does not turn into static.
  function tower(a, roll, w, h, wall, glow) {
    const { K, P } = a;
    const img = a.mk(w, h);
    const x = img.getContext('2d');
    const put = (bx, by, bw, bh, color) => {
      x.fillStyle = color;
      x.fillRect(bx, by, bw, bh);
    };
    put(0, 0, w, h, K.ink);
    put(1, 1, w - 2, h - 2, wall);
    put(1, 1, w - 2, 1, P('905ea9'));
    put(1, 1, 1, h - 2, P('905ea9'));
    put(w - 2, 2, 1, h - 3, P('45293f'));
    const lit = [];
    for (let wy = 3; wy < h - 3; wy += 4) {
      const on = roll() < 0.4;
      put(2, wy, w - 4, 2, on ? glow : K.ink);
      if (on && roll() < 0.35) lit.push({ dx: 2, dy: wy, w: w - 4 });
    }
    return { img, lit };
  }

  return {
    levels: LEVELS,
    boss: BOSS_NAME,
    bossPlace: 'CCC SECURITY CENTER',
    bossHidden: HIDDEN_AS,
    bossGround: 0,
    debug: { isLand, levelOf, STOPS, GATE, BOSS, LABELS },

    // The security center: a wide bunker, a monitor hall with one long lit window, and a mast.
    bossSprite(pal, a) {
      const c = a.mk(47, 42);
      const x = c.getContext('2d');
      const fill = (bx, by, bw, bh, color) => {
        x.fillStyle = color;
        x.fillRect(bx, by, bw, bh);
      };
      const block = (bx, by, bw, bh) => {
        fill(bx, by, bw, bh, pal.k);
        fill(bx + 1, by + 1, bw - 2, bh - 2, pal.b);
        fill(bx + 1, by + 1, bw - 2, 1, pal.l);
        fill(bx + 1, by + 1, 1, bh - 2, pal.l);
        fill(bx + bw - 2, by + 2, 1, bh - 3, pal.d);
      };
      fill(22, 0, 3, 7, pal.k);
      fill(23, 1, 1, 5, pal.l);
      block(16, 5, 15, 12);
      block(6, 15, 35, 13);
      block(0, 26, 47, 16);
      fill(19, 8, 9, 5, pal.k);
      fill(20, 9, 7, 3, pal.w);
      fill(9, 19, 29, 6, pal.k);
      for (let wx = 10; wx < 37; wx += 7) fill(wx, 20, 6, 4, pal.w);
      fill(19, 31, 9, 11, pal.k);
      fill(20, 32, 7, 10, pal.w);
      for (const sx of [4, 35]) {
        fill(sx, 31, 8, 5, pal.k);
        fill(sx + 1, 32, 6, 3, pal.w);
      }
      return c;
    },

    path() {
      const stop = ([x, y]) => [x, y, true];
      return {
        smooth: true,
        points: [
          [0, 232],
          ...STOPS[0].map(stop),
          ...STOPS[1].map(stop),
          [GATE[0], GATE[1], true],
          ...STOPS[2].map(stop),
          ...STOPS[3].map(stop),
          [522, 208],
          [556, 214],
          [586, 210],
          [BOSS.x, BOSS.y, true],
        ],
      };
    },

    paint(c, a) {
      const { K, P, MAP, FIELDS, W } = a;
      const fill = (x, y, w, h, color) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      };
      const nearPath = (x, y, r) => a.path.dense.some((p) => Math.abs(p.x - x) < r && Math.abs(p.y - y) < r);

      // ---- which level every 2 dp block of land belongs to (-1 is sea, 4 is the island)
      const B = 2;
      const cols = W / B;
      const rows = MAP.h / B;
      const reg = new Int8Array(cols * rows).fill(-1);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * B + 1;
          const y = MAP.y + j * B + 1;
          if (isLand(x, y)) reg[j * cols + i] = levelOf(x, y);
        }
      }
      const at = (i, j) => (j >= rows || j < 0 ? -1 : reg[j * cols + Math.max(0, Math.min(cols - 1, i))]);
      const regionAt = (x, y) => at(Math.floor(x / B), Math.floor((y - MAP.y) / B));
      const around = (i, j, r, test) => {
        for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (test(at(i + di, j + dj))) return true;
        return false;
      };
      const side = (i, j, test) => test(at(i - 1, j)) || test(at(i + 1, j)) || test(at(i, j - 1)) || test(at(i, j + 1));
      const isSea = (v) => v < 0;
      const isGround = (v) => v >= 0;

      const { moss, rust, teal, plum, wine, indigo } = FIELDS;
      const ground = (x, y, r) => {
        const n = noise(Math.floor(x / 4) / 4.5, Math.floor(y / 4) / 4.5, r + 3);
        const speck = hash(x >> 1, y >> 1, r + 11);
        if (r === 0) return n > 0.64 ? P('313638') : speck > 0.975 ? moss.light : moss.dark;
        if (r === 1) return n > 0.74 ? rust.light : speck > 0.985 ? P('cd683d') : rust.dark;
        if (r === 2) return n > 0.58 ? teal.light : speck > 0.985 ? P('0eaf9b') : teal.dark;
        if (r === 3) return n > 0.7 ? P('694f62') : speck > 0.985 ? plum.light : plum.dark;
        return n > 0.55 ? wine.dark : speck > 0.985 ? wine.light : P('313638');
      };
      const rim = [moss.light, rust.light, teal.light, K['surface-raised'], wine.dark];
      const outside = (r) => r === 0 || r === 1;
      const inside = (r) => r === 2 || r === 3;

      const wall = [];
      const canal = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * B;
          const y = MAP.y + j * B;
          const r = at(i, j);
          if (r < 0) {
            // A south-facing coast is a cliff: the land stands above the water.
            let sea = indigo.dark;
            if (at(i, j - 1) >= 0) sea = P('694f62');
            else if (at(i, j - 2) >= 0) sea = K.surface;
            else if (around(i, j, 1, isGround) || at(i, j - 3) >= 0) sea = K.ink;
            else if (around(i, j, 2, isGround)) sea = hash(i >> 1, j, 21) > 0.45 ? P('4d65b4') : indigo.light;
            else if (around(i, j, 4, isGround)) sea = indigo.light;
            fill(x, y, B, B, sea);
            continue;
          }
          if (side(i, j, isSea)) {
            fill(x, y, B, B, rim[r]);
            continue;
          }
          let as = r;
          if (outside(r) && (i + j) % 2 === 0) {
            const other = r === 0 ? 1 : 0;
            if (around(i, j, 2, (v) => v === other)) as = other;
          }
          fill(x, y, B, B, ground(x, y, as));
          if (outside(r) && side(i, j, inside)) wall.push([x, y]);
          if (r === 3 && side(i, j, (v) => v === 2)) canal.push([x, y]);
        }
      }

      const swell = a.rng(11);
      for (let n = 0; n < 150; n++) {
        const i = Math.floor(swell() * (cols - 4));
        const j = Math.floor(swell() * rows);
        if (around(i + 2, j, 6, isGround)) continue;
        if (n % 3 === 0) live.waves.push({ x: i * B, y: MAP.y + j * B });
        else fill(i * B, MAP.y + j * B, 8, 2, indigo.light);
      }

      // ---- the canal between the marsh and the city, with a deck where the path crosses
      for (const [x, y] of canal) fill(x - 2, y - 2, 6, 6, K.ink);
      for (const [x, y] of canal) {
        const deck = nearPath(x + 1, y + 1, 7);
        fill(x - 1, y - 1, 4, 4, deck ? K['surface-raised'] : hash(x, y, 5) > 0.9 ? P('8ff8e2') : P('0eaf9b'));
      }

      // ---- the Firewall: one wall from coast to coast around the marsh and the city. The path goes through its gate.
      const stone = wall.filter(([x, y]) => !nearPath(x + 1, y + 1, 12));
      for (const [x, y] of stone) fill(x - 4, y - 5, 10, 11, K.ink);
      for (const [x, y] of stone) fill(x - 3, y - 4, 8, 8, K['surface-raised']);
      for (const [x, y] of stone) fill(x - 3, y + 3, 8, 2, K.surface);
      for (const [x, y] of stone) if ((x / B + (y - MAP.y) / B) % 4 === 0) fill(x - 2, y - 4, 4, 2, K.line);
      for (const [x, y] of stone) {
        if (hash(x, y, 9) < 0.7 || live.flames.some((f) => Math.abs(f.x - x) < 11 && Math.abs(f.y - y) < 14)) continue;
        live.flames.push({ x: x - 3, y: y - 13 });
      }

      // ---- wherever the path leaves the land: boardwalks in the marsh, and the bridge to the security center
      const lastLevelStop = a.path.stops[a.path.stops.length - 2].s;
      const over = a.path.dense.filter((p) => p.x > 4 && regionAt(p.x, p.y) < 0);
      const walk = over.filter((p) => p.s <= lastLevelStop);
      const span = over.filter((p) => p.s > lastLevelStop);
      for (const p of walk) fill(Math.round(p.x) - 4, Math.round(p.y) - 4, 8, 8, K.ink);
      for (const p of walk) fill(Math.round(p.x) - 3, Math.round(p.y) - 3, 6, 6, P('ab947a'));
      walk.forEach((p, n) => {
        if (n % 4 === 0) fill(Math.round(p.x) - 3, Math.round(p.y) - 1, 6, 2, P('966c6c'));
      });
      for (const p of span) fill(Math.round(p.x) - 6, Math.round(p.y) - 6, 12, 12, K.ink);
      for (const p of span) fill(Math.round(p.x) - 5, Math.round(p.y) - 5, 10, 10, K['surface-raised']);
      span.forEach((p, n) => {
        if (n % 5 === 0) fill(Math.round(p.x) - 5, Math.round(p.y) - 1, 10, 2, K.surface);
      });

      // ---- a lit road under the path through the city, so the path does not get lost between the towers
      const road = a.path.dense.filter((q) => regionAt(q.x, q.y) === 3);
      for (const q of road) fill(Math.round(q.x) - 5, Math.round(q.y) - 5, 10, 10, K.ink);
      for (const q of road) fill(Math.round(q.x) - 4, Math.round(q.y) - 4, 8, 8, K.surface);

      // ---- landmarks
      const greys = { k: K.ink, w: P('9babb2'), l: K.line, b: K['surface-raised'], d: K.surface, r: P('ae2334') };
      const fire = { k: K.ink, l: K.line, b: K['surface-raised'], d: K.surface, f: P('f57d4a'), y: P('f9c22b') };
      const lava = {
        k: K.ink,
        s: P('fbb954'),
        l: P('cd683d'),
        b: rust.light,
        d: P('6e2727'),
        f: P('f57d4a'),
        y: P('fbff86'),
      };
      const labels = LABELS.map((l, k) => {
        const w = a.textWidth(LEVELS[k]) + 10;
        return { x: l.x - w / 2, y: l.y - 4, w, h: 26 };
      });
      labels.push(
        { x: 546, y: 104, w: 88, h: 44 },
        { x: BOSS.x - 30, y: BOSS.y - 48, w: 60, h: 54 },
        { x: GATE[0] + 6, y: GATE[1] - 30, w: 94, h: 14 },
        { x: GATE[0] - 22, y: GATE[1] - 12, w: 44, h: 22 },
      );

      const placed = [];
      const pick = a.rng(2026);
      const fits = (x, y, w, h, region, gap, margin) => {
        const probes = [
          [x - 3, y],
          [x + w + 3, y],
          [x - 3, y + h + 3],
          [x + w + 3, y + h + 3],
          [x + w / 2, y + h / 2],
          [x + w / 2, y + h + 3],
        ];
        if (probes.some(([px, py]) => regionAt(px, py) !== region)) return false;
        const cx = x + w / 2;
        const cy = y + h / 2;
        if (a.path.dense.some((p) => Math.abs(p.x - cx) < w / 2 + margin && Math.abs(p.y - cy) < h / 2 + margin + 1))
          return false;
        if (labels.some((l) => x < l.x + l.w && x + w > l.x && y < l.y + l.h && y + h > l.y)) return false;
        return !placed.some((q) => Math.abs(q.cx - cx) < (gap + q.gap) / 2 && Math.abs(q.cy - cy) < (gap + q.gap) / 2);
      };
      const drop = (img, region, gap, margin, extra) => {
        for (let tries = 0; tries < 1500; tries++) {
          const x = Math.floor(pick() * W);
          const y = MAP.y + Math.floor(pick() * MAP.h);
          if (!fits(x, y, img.width, img.height, region, gap, margin)) continue;
          placed.push({ x, y, cx: x + img.width / 2, cy: y + img.height / 2, gap, img, ...extra });
          return { x, y };
        }
        return null;
      };
      const scatter = (img, region, want, gap, then) => {
        for (let n = 0; n < want; n++) {
          const spot = drop(img, region, gap, 12);
          if (spot && then) then(spot, n);
        }
      };

      // Pools are flat ground, so they go down first.
      for (let n = 0; n < 9; n++) {
        const w = 12 + Math.floor(pick() * 3) * 4;
        const spot = drop(a.mk(w, 7), 2, 20, 12, { pool: true });
        if (!spot) continue;
        a.slab(c, spot.x, spot.y, w, 7, K.ink);
        a.slab(c, spot.x + 1, spot.y + 1, w - 2, 5, P('0eaf9b'));
        live.pools.push({ x: spot.x + 2, y: spot.y + 2, w: w - 4, n });
      }

      for (let n = 0; n < 12; n++) {
        const w = 10 + Math.floor(pick() * 3) * 2;
        const spot = drop(a.mk(w, 5), 0, 16, 10, { pool: true });
        if (!spot) continue;
        a.slab(c, spot.x, spot.y, w, 5, K.ink);
        a.slab(c, spot.x + 1, spot.y + 1, w - 2, 3, P('313638'));
      }
      scatter(a.bake(ART.array, greys), 0, 3, 46);
      scatter(a.bake(ART.rack, greys), 0, 10, 22);
      scatter(a.bake(ART.pole, greys), 0, 9, 18);
      scatter(a.bake(ART.junk, greys), 0, 14, 15);

      const volcano = a.bake(ART.volcano, lava);
      const peak = a.bake(ART.peak, lava);
      const SPINE = [
        [34, 118],
        [70, 84],
        [118, 56],
        [176, 50],
        [226, 68],
        [262, 100],
      ];
      for (let leg = 0; leg < SPINE.length - 1; leg++) {
        const [x0, y0] = SPINE[leg];
        const [x1, y1] = SPINE[leg + 1];
        for (let n = 0; n < 7; n++) {
          const t = n / 7;
          const img = (leg * 7 + n) % 5 === 2 ? volcano : peak;
          const x = Math.round(x0 + (x1 - x0) * t + (pick() - 0.5) * 10 - img.width / 2);
          const y = Math.round(y0 + (y1 - y0) * t + (pick() - 0.5) * 22 - img.height / 2);
          if (fits(x, y, img.width, img.height, 1, 9, 11))
            placed.push({ x, y, cx: x + img.width / 2, cy: y + img.height / 2, gap: 9, img });
        }
      }
      scatter(peak, 1, 6, 16);
      scatter(a.bake(ART.brazier, fire), 1, 5, 24);
      scatter(a.bake(ART.vent, fire), 1, 8, 15);

      scatter(a.bake(ART.hut, { ...greys, w: P('8ff8e2') }), 2, 8, 19, (spot, n) =>
        live.lamps.push({ x: spot.x + 6, y: spot.y - 1, n }),
      );
      scatter(a.bake(ART.cables, { k: K.ink, l: P('30e1b9'), b: P('0b8a8f'), d: P('0b5e65') }), 2, 16, 13);
      scatter(a.bake(ART.reeds, { k: K.ink, w: P('8ff8e2'), l: P('30e1b9') }), 2, 22, 11);

      scatter(a.bake(ART.pylon, { k: K.ink, b: K['surface-raised'], r: P('e83b3b') }), 4, 7, 13);

      // The city: a few tall landmarks, then blocks packed on a loose grid so the whole district is built up.
      const neon = [P('eaaded'), P('8ff8e2'), P('fbb954'), P('f04f78')];
      const walls = [P('694f62'), K['surface-raised'], P('753c54'), plum.light];
      const build = (w, h, x, y, gap) => {
        const t = tower(
          a,
          pick,
          w,
          h,
          walls[Math.floor(pick() * walls.length)],
          neon[Math.floor(pick() * neon.length)],
        );
        if (!fits(x, y, w, h, 3, gap, 13)) return;
        placed.push({ x, y, cx: x + w / 2, cy: y + h / 2, gap, img: t.img });
        for (const l of t.lit)
          live.windows.push({
            x: x + l.dx,
            y: y + l.dy,
            w: l.w,
            period: 1400 + Math.floor(pick() * 2600),
            phase: Math.floor(pick() * 4000),
          });
      };
      for (let n = 0; n < 80; n++)
        build(13, 33 + Math.floor(pick() * 3) * 4, Math.floor(pick() * W), MAP.y + Math.floor(pick() * MAP.h), 44);
      for (let gy = MAP.y + 20; gy < MAP.y + MAP.h; gy += 12) {
        for (let gx = 290 + ((gy / 12) % 2) * 6; gx < 566; gx += 12) {
          const w = 7 + Math.floor(pick() * 3) * 2;
          const h = 11 + Math.floor(pick() * 6) * 2;
          build(w, h, gx + Math.floor(pick() * 3), gy + Math.floor(pick() * 4) - h, 9);
        }
      }

      placed.sort((p, q) => p.y + p.img.height - (q.y + q.img.height));
      for (const p of placed) if (!p.pool) c.drawImage(p.img, p.x, p.y);

      // ---- things standing in the sea
      const rig = a.bake(ART.rig, { ...greys, w: P('fbb954'), r: P('e83b3b') });
      const buoy = a.bake(ART.buoy, { k: K.ink, l: P('f68181'), b: P('e83b3b'), d: P('ae2334'), r: P('fbff86') });
      const afloat = (img, x, y) => {
        if (around(Math.floor(x / B) + 3, Math.floor((y - MAP.y) / B) + 3, 7, isGround)) return;
        c.drawImage(img, x, y);
        live.lamps.push({
          x: x + Math.floor(img.width / 2) - (img === rig ? 0 : 1),
          y: y + (img === rig ? 1 : 0),
          n: x,
        });
      };
      afloat(rig, 368, 286);
      afloat(rig, 598, 70);
      for (const [bx, by] of [
        [330, 60],
        [500, 286],
        [540, 120],
        [300, 284],
        [620, 240],
        [10, 34],
      ])
        afloat(buoy, bx, by);

      // ---- the gate of the Firewall: a fire tower on each side
      const post = a.bake(ART.brazier, fire);
      c.drawImage(post, GATE[0] - 19, GATE[1] - 9);
      c.drawImage(post, GATE[0] + 12, GATE[1] - 9);

      // The lettering is not in this picture. names() draws it above the picture, as its own layer (DESIGN.md, Levels, D-48).

      // ---- things that move
      FLAME = [ART.flameA, ART.flameB].map((r) => a.bake(r, { o: P('ea4f36'), y: P('f9c22b'), w: P('fbff86') }));
      const smog = [K.line, K['surface-raised']];
      const murk = [K['surface-raised'], K.surface];
      const big = [
        [8, 7],
        [18, 10],
        [30, 8],
        [40, 6],
      ];
      const mid = [
        [6, 5],
        [14, 8],
        [24, 6],
      ];
      sky.drift = [
        { img: cloud(a, big, ...smog), x: 250, y: 25, speed: 2 },
        { img: cloud(a, mid, ...smog), x: 420, y: 30, speed: 4 },
        { img: cloud(a, big, ...smog), x: 560, y: 24, speed: 3 },
        { img: cloud(a, big, ...smog), x: 260, y: 300, speed: 3 },
        { img: cloud(a, mid, ...smog), x: 400, y: 303, speed: 5 },
        { img: cloud(a, big, ...smog), x: 560, y: 298, speed: 2 },
      ];
      sky.fog = [
        { img: cloud(a, big, ...murk), x: BOSS.x - 34, y: BOSS.y - 46 },
        { img: cloud(a, mid, ...murk), x: BOSS.x - 4, y: BOSS.y - 35 },
        { img: cloud(a, mid, ...murk), x: BOSS.x - 28, y: BOSS.y - 27 },
      ];
    },

    names(c, a) {
      const { K, P } = a;
      // ---- lettering, on the land like a drawn map, with an outline so it reads on any ground
      const letter = (str, x, y, color, spacing) => {
        for (const [dx, dy] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
          [0, 2],
        ]) {
          a.text(c, str, x + dx, y + dy, { color: K.ink, align: 'center', spacing });
        }
        a.text(c, str, x, y, { color, align: 'center', spacing });
      };
      LABELS.forEach((l, k) => {
        letter(`LEVEL ${k + 1}`, l.x, l.y, K['text-muted'], 1);
        letter(LEVELS[k], l.x, l.y + 12, K['text-strong'], 0);
      });
      letter('THE FIREWALL', GATE[0] + 52, GATE[1] - 26, P('fbb954'), 0);
      letter('CCC SECURITY', BOSS.x - 6, 108, K['text-strong'], 0);
      letter('CENTER', BOSS.x - 6, 120, K['text-strong'], 0);
    },

    live(c, now, view, a) {
      window.CONCEPT.names(c, a);
      const { K, P, FIELDS } = a;
      const t = view.reduced ? 0 : now;
      const fill = (x, y, w, h, color) => {
        c.fillStyle = color;
        c.fillRect(x, y, w, h);
      };
      live.waves.forEach((wv, i) => {
        fill(wv.x + ((Math.floor(t / 900) + i) % 3) * 2, wv.y, 8, 2, FIELDS.indigo.light);
      });
      live.flames.forEach((f, i) => {
        c.drawImage(FLAME[(Math.floor(t / 250) + i) % 2], f.x, f.y);
      });
      live.pools.forEach((p) => {
        fill(p.x + ((Math.floor(t / 700) + p.n) % Math.max(1, Math.floor((p.w - 4) / 3))) * 3, p.y, 4, 2, P('8ff8e2'));
      });
      for (const w of live.windows) if (Math.floor((t + w.phase) / w.period) % 2) fill(w.x, w.y, w.w, 2, K.ink);
      live.lamps.forEach((l, i) => {
        fill(l.x, l.y, 2, 2, Math.floor(t / 600 + i) % 2 ? P('e83b3b') : K.ink);
      });
      fill(BOSS.x - 1, BOSS.y - 44, 2, 2, Math.floor(t / 500) % 2 ? P('fbff86') : P('ae2334'));

      if (view.reached) {
        a.text(c, BOSS_NAME, BOSS.x - 6, 134, { color: K['text-strong'], align: 'center', shadow: true });
        return;
      }
      const hidden = a.glitchText(HIDDEN_AS, now);
      a.glyphs(
        c,
        hidden,
        BOSS.x - 6 - Math.round((a.textWidth('0') * hidden.length) / 2),
        134,
        K['text-strong'],
        now,
        true,
      );
    },

    sky(put, now, view, a) {
      const t = view.reduced ? 0 : now;
      for (const cl of sky.drift) {
        const span = a.W + cl.img.width;
        put(cl.img, view.reduced ? cl.x : ((cl.x + (t / 1000) * cl.speed) % span) - cl.img.width, cl.y);
      }
      const gone = view.reachedFor === null ? 0 : Math.min(1, view.reachedFor / a.D.motion.dramatic);
      const away = view.reduced && view.reached ? 1 : gone * gone * (3 - 2 * gone);
      if (away >= 1) return;
      sky.fog.forEach((cl, i) => {
        put(cl.img, cl.x + sin(t / 2600 + i * 1.7) * 3 + away * 90, cl.y - away * 10 * i);
      });
    },
  };
})();
