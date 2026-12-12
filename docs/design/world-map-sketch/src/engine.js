// World map sketch engine. Shared by the three concepts. Throwaway design code.
// A concept file sets window.CONCEPT = { levels, boss, ground, bossGround, path(api), paint(ctx, api) }.
// ground: how far below its stop a sprite's base sits. Leave it out to center the sprite on its stop.
(() => {
  const D = window.GAUNTLET_DATA;
  const CONCEPT = window.CONCEPT;
  const K = D.colors;
  const RUN = D.run;
  const W = D.grid.width;
  const H = D.grid.height;
  const MAP = { x: 0, y: 22, w: W, h: 290 };
  const BANNER_MS = 1500; // Not a token yet. A banner hold time needs one.
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PALETTE = new Set(D.palette);

  function P(hex) {
    const value = hex.startsWith('#') ? hex.toLowerCase() : `#${hex.toLowerCase()}`;
    if (!PALETTE.has(value)) throw new Error(`${value} is not in the master palette`);
    return value;
  }

  // ---------- canvases

  const mk = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const screen = document.getElementById('game');
  const sctx = screen.getContext('2d');
  const low = mk(W, H);
  const ctx = low.getContext('2d');
  const over = mk(W, H);
  const octx = over.getContext('2d');
  const bg = mk(W, H);
  let scale = 2;

  // Whole-number scale when there is room for 2 or more. In a smaller window, draw one step up and
  // shrink to fit, so a narrow preview pane still shows the whole frame (the idea in O-13).
  function fitFrame() {
    const demo = document.querySelector('.demo');
    const room = innerHeight - (demo ? demo.offsetHeight : 0) - 34;
    const exact = Math.max(0.5, Math.min((innerWidth - 8) / W, room / H));
    const shown = exact >= 2 ? Math.floor(exact) : exact;
    scale = Math.min(4, Math.ceil(shown));
    screen.width = W * scale;
    screen.height = H * scale;
    screen.style.width = `${Math.floor(W * shown)}px`;
    screen.style.height = `${Math.floor(H * shown)}px`;
    screen.style.imageRendering = Number.isInteger(shown) ? 'pixelated' : 'auto';
    document.getElementById('crt').style.setProperty('--u', `${Math.max(2, Math.round(shown))}px`);
  }

  // ---------- pixel helpers

  function bake(rows, pal) {
    const c = mk(rows[0].length, rows.length);
    const x = c.getContext('2d');
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = pal[row[i]];
        if (!color) continue;
        x.fillStyle = color;
        x.fillRect(i, j, 1, 1);
      }
    });
    return c;
  }

  function silhouette(src, color) {
    const c = mk(src.width, src.height);
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function slab(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x + 1, y, w - 2, h);
    c.fillRect(x, y + 1, w, h - 2);
  }

  function rng(seed) {
    let a = seed | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- crisp text: draw at native size, then make every pixel on or off

  const FONTS = {
    body: { family: 'Departure Mono', size: 11 },
    heading: { family: 'Departure Mono', size: 22 },
    display: { family: 'Jersey 15', size: 27 },
  };
  const textCache = new Map();
  const capCache = new Map();

  function rasterText(str, style, spacing) {
    const f = FONTS[style];
    const probe = mk(1, 1).getContext('2d');
    probe.font = `${f.size}px "${f.family}"`;
    if (spacing) probe.letterSpacing = `${spacing}px`;
    const w = Math.max(1, Math.ceil(probe.measureText(str).width)) + 2;
    const h = Math.ceil(f.size * 1.4);
    const c = mk(w, h);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = probe.font;
    if (spacing) x.letterSpacing = `${spacing}px`;
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff';
    x.fillText(str, 0, f.size);
    return { c, x, w, h, textW: w - 2 - (spacing || 0) };
  }

  function capBox(style) {
    if (capCache.has(style)) return capCache.get(style);
    const { x, w, h } = rasterText('H', style, 0);
    const d = x.getImageData(0, 0, w, h).data;
    let top = h;
    let bottom = 0;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (d[(j * w + i) * 4 + 3] < 96) continue;
        top = Math.min(top, j);
        bottom = Math.max(bottom, j);
      }
    }
    const box = { top, height: bottom - top + 1 };
    capCache.set(style, box);
    return box;
  }

  function bakeText(str, style, color, spacing) {
    const key = `${str}|${style}|${color}|${spacing}`;
    const hit = textCache.get(key);
    if (hit) return hit;
    const r = rasterText(str, style, spacing);
    const img = r.x.getImageData(0, 0, r.w, r.h);
    const d = img.data;
    const n = Number.parseInt(color.slice(1), 16);
    for (let i = 0; i < d.length; i += 4) {
      const on = d[i + 3] >= 96;
      d[i] = n >> 16;
      d[i + 1] = (n >> 8) & 255;
      d[i + 2] = n & 255;
      d[i + 3] = on ? 255 : 0;
    }
    r.x.putImageData(img, 0, 0);
    const baked = { c: r.c, textW: r.textW };
    textCache.set(key, baked);
    return baked;
  }

  // y is the top of the capital letters.
  function text(c, str, x, y, o = {}) {
    const style = o.style || 'body';
    const spacing = o.spacing || 0;
    const img = bakeText(str, style, o.color || K.text, spacing);
    let dx = Math.round(x);
    if (o.align === 'center') dx = Math.round(x - img.textW / 2);
    if (o.align === 'right') dx = Math.round(x - img.textW);
    const dy = Math.round(y) - capBox(style).top;
    if (o.shadow) c.drawImage(bakeText(str, style, K.ink, spacing).c, dx, dy + 1);
    c.drawImage(img.c, dx, dy);
    return img.textW;
  }
  const textWidth = (str, style = 'body', spacing = 0) => bakeText(str, style, K.text, spacing).textW;

  // ---------- the path

  function buildPath(spec) {
    const pts = spec.points;
    const dense = [];
    const stopIndex = [];
    if (spec.smooth) {
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[i + 2] || p2;
        if (p1[2]) stopIndex.push(dense.length);
        for (let s = 0; s < 16; s++) {
          const t = s / 16;
          const t2 = t * t;
          const t3 = t2 * t;
          const f = (a, b, c2, d2) =>
            0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d2) * t2 + (-a + 3 * b - 3 * c2 + d2) * t3);
          dense.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
        }
      }
      const last = pts[pts.length - 1];
      if (last[2]) stopIndex.push(dense.length);
      dense.push({ x: last[0], y: last[1] });
    } else {
      pts.forEach((p) => {
        if (p[2]) stopIndex.push(dense.length);
        dense.push({ x: p[0], y: p[1] });
      });
    }
    let total = 0;
    dense.forEach((p, i) => {
      if (i > 0) total += Math.hypot(p.x - dense[i - 1].x, p.y - dense[i - 1].y);
      p.s = total;
    });
    const stops = stopIndex.map((i) => ({ x: Math.round(dense[i].x), y: Math.round(dense[i].y), s: dense[i].s }));
    if (stops.length !== RUN.length) throw new Error(`The path has ${stops.length} stops, the run has ${RUN.length}`);
    return { dense, stops, total };
  }

  function pointAt(s) {
    const d = PATH.dense;
    if (s <= 0) return d[0];
    for (let i = 1; i < d.length; i++) {
      if (d[i].s < s) continue;
      const span = d[i].s - d[i - 1].s || 1;
      const t = (s - d[i - 1].s) / span;
      return { x: d[i - 1].x + (d[i].x - d[i - 1].x) * t, y: d[i - 1].y + (d[i].y - d[i - 1].y) * t };
    }
    return d[d.length - 1];
  }

  // Puts stops on a polyline at the given shares of its length. For concepts with straight roads.
  function withStops(poly, shares) {
    const lens = poly.map((p, i) => (i ? Math.hypot(p[0] - poly[i - 1][0], p[1] - poly[i - 1][1]) : 0));
    const total = lens.reduce((a, b) => a + b, 0);
    const marks = shares.map((f) => f * total);
    const out = [[poly[0][0], poly[0][1]]];
    let walked = 0;
    for (let i = 1; i < poly.length; i++) {
      for (const m of marks) {
        if (m <= walked || m > walked + lens[i]) continue;
        const t = (m - walked) / lens[i];
        out.push([
          Math.round(poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * t),
          Math.round(poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * t),
          true,
        ]);
      }
      walked += lens[i];
      out.push([poly[i][0], poly[i][1]]);
    }
    return out;
  }

  // ---------- sprites

  const NODE_ROWS = [
    '..kkkkkkkkk..',
    '.klllllllllk.',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    'klbbbbbbbbbdk',
    '.kdddddddddk.',
    '..kkkkkkkkk..',
  ];
  const GATE_ROWS = [
    'kkk...kkk...kkk',
    'klk...klk...kdk',
    'klk...klk...kdk',
    'klkkkkklkkkkkdk',
    'klllllllllllldk',
    'klbbbbbbbbbbbdk',
    'klbbbbbbbbbbbdk',
    'klbbbbkkkbbbbdk',
    'klbbbkwwwkbbbdk',
    'klbbkwwwwwkbbdk',
    'klbbkwwwwwkbbdk',
    'klbbkwwwwwkbbdk',
    'klbbkwwwwwkbbdk',
    'klbbkwwwwwkbbdk',
    'klbbkwwwwwkbbdk',
    'kkkkkkkkkkkkkkk',
  ];
  const GATE_CHECK_ROWS = ['....p', '...pp', 'p.pp.', 'ppp..'];
  const CHECK_ROWS = ['.....kk', '....kk.', 'kk.kk..', '.kkk...', '..k....'];
  const MARKER_ROWS = [
    '...kkkkk...',
    '..klllllk..',
    '.klpppppdk.',
    'klppkkkppdk',
    'klppkkkppdk',
    'klppkkkppdk',
    '.kpppppddk.',
    '..kpppddk..',
    '...kpddk...',
    '....kdk....',
    '.....k.....',
  ];

  // Cool and dim while a defense still stands. Blue for the next fight. Warm once the player holds it.
  const STATE = {
    locked: { k: K.ink, l: K['surface-raised'], b: K.surface, d: K.surface, w: P('8fd3ff'), mark: K['text-muted'] },
    current: {
      k: K.ink,
      l: D.ramps.primary.light,
      b: D.ramps.primary.base,
      d: D.ramps.primary.deep,
      w: K['text-strong'],
      mark: K.ink,
    },
    cleared: { k: K.ink, l: K.paper, b: K['paper-shade'], d: P('cd683d'), w: K.ink, mark: K.ink },
  };
  const BOSS_STATE = {
    locked: { k: K.ink, l: P('ae2334'), b: P('6e2727'), d: P('45293f'), w: P('fbb954') },
    current: { k: K.ink, l: P('f68181'), b: P('e83b3b'), d: P('ae2334'), w: P('fbff86') },
    cleared: STATE.cleared,
  };

  function citadel(pal) {
    const c = mk(47, 42);
    const x = c.getContext('2d');
    const block = (bx, by, bw, bh) => {
      x.fillStyle = pal.k;
      x.fillRect(bx, by, bw, bh);
      x.fillStyle = pal.b;
      x.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
      x.fillStyle = pal.l;
      x.fillRect(bx + 1, by + 1, bw - 2, 1);
      x.fillRect(bx + 1, by + 1, 1, bh - 2);
      x.fillStyle = pal.d;
      x.fillRect(bx + bw - 2, by + 2, 1, bh - 3);
    };
    const merlons = (from, to, y) => {
      for (let mx = from; mx + 3 <= to; mx += 5) block(mx, y, 3, 4);
    };
    merlons(0, 13, 12);
    merlons(34, 47, 12);
    merlons(12, 35, 1);
    block(0, 15, 13, 27);
    block(34, 15, 13, 27);
    block(12, 4, 23, 38);
    x.fillStyle = pal.k;
    x.fillRect(19, 28, 9, 14);
    x.fillStyle = pal.w;
    x.fillRect(20, 29, 7, 12);
    x.fillStyle = pal.k;
    x.fillRect(20, 29, 1, 1);
    x.fillRect(26, 29, 1, 1);
    for (const [wx, wy] of [
      [5, 21],
      [39, 21],
      [17, 11],
      [27, 11],
      [22, 18],
    ]) {
      x.fillStyle = pal.k;
      x.fillRect(wx - 1, wy - 1, 5, 7);
      x.fillStyle = pal.w;
      x.fillRect(wx, wy, 3, 5);
    }
    return c;
  }

  const SPRITES = { battle: {}, 'mini-boss': {}, boss: {} };
  for (const state of Object.keys(STATE)) {
    SPRITES.battle[state] = bake(NODE_ROWS, STATE[state]);
    SPRITES['mini-boss'][state] = bake(GATE_ROWS, STATE[state]);
    SPRITES.boss[state] = CONCEPT.bossSprite
      ? CONCEPT.bossSprite(BOSS_STATE[state], { mk, P, K })
      : citadel(BOSS_STATE[state]);
  }
  const SHADOWS = Object.fromEntries(Object.entries(SPRITES).map(([kind, s]) => [kind, silhouette(s.locked, K.ink)]));
  const CHECK = Object.fromEntries(Object.keys(STATE).map((s) => [s, bake(CHECK_ROWS, { k: STATE[s].mark })]));
  const GATE_CHECK = bake(GATE_CHECK_ROWS, { p: K.paper });
  const MARKER = bake(MARKER_ROWS, { k: K.ink, l: K['text-strong'], p: K.paper, d: K['paper-shade'] });

  // ---------- state

  const query = new URLSearchParams(location.search);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let pos = clamp(Number(query.get('pos') ?? 7) || 0, 0, RUN.length);
  let sel = Math.min(pos, RUN.length - 1);
  let hover = -1;
  let button = { hover: false, down: false };
  let travel = null;
  let banner = null;
  let keyboard = false;
  let PATH;

  const BOSS_AT = RUN.length - 1;
  const bossPlace = CONCEPT.bossPlace || CONCEPT.boss;
  let reachedAt = null;
  const bossKnown = () => !CONCEPT.bossHidden || pos >= BOSS_AT;
  const stateOf = (i) => (i < pos ? 'cleared' : i === pos ? 'current' : 'locked');
  const levelName = (stop) => (stop.kind === 'boss' ? bossPlace : CONCEPT.levels[stop.level - 1]);

  // The boss has no name on screen until the player reaches it. Glitch is allowed here: it is the boss.
  const GLITCH = '#%&$@?!<>/=+*';
  function glitchText(base, now) {
    if (REDUCED) return '?'.repeat(base.length);
    let out = '';
    for (let i = 0; i < base.length; i++) {
      const roll = Math.imul(Math.floor((now + i * 131) / 340) + i * 7, 2654435761) >>> 0;
      out += roll % 100 < 45 ? GLITCH[roll % GLITCH.length] : base[i];
    }
    return out;
  }
  function glyphs(c, str, x, y, color, now, shadow) {
    const step = textWidth('0');
    const tear = !REDUCED && now % 2600 < 140;
    [...str].forEach((ch, i) => {
      const gx = x + i * step;
      if (shadow) text(c, ch, gx, y + 1, { color: K.ink });
      if (tear) {
        text(c, ch, gx - 1, y, { color: P('e83b3b') });
        text(c, ch, gx + 1, y, { color: P('30e1b9') });
      }
      text(c, ch, gx, y, { color });
    });
    return str.length * step;
  }
  const wonCount = () => Math.min(pos, RUN.length);

  function box(i, lift = 0) {
    const stop = PATH.stops[i];
    const sprite = SPRITES[RUN[i].kind].locked;
    const x = Math.round(stop.x - sprite.width / 2);
    const ground = RUN[i].kind === 'boss' && CONCEPT.bossGround !== undefined ? CONCEPT.bossGround : CONCEPT.ground;
    const y = ground === undefined ? Math.round(stop.y - sprite.height / 2) : stop.y + ground - sprite.height;
    return { x, y: y - lift, w: sprite.width, h: sprite.height };
  }

  const BUTTON = { x: W - 8 - 152, y: 324, w: 152, h: 24 };
  const WELL = { x: 8, y: 320, w: W - 8 - 152 - 8 - 8, h: 32 };

  function buttonLabel() {
    if (pos >= RUN.length) return 'RUN COMPLETE';
    return { battle: 'ENTER BATTLE', 'mini-boss': 'FIGHT MINI BOSS', boss: 'FIGHT WORLD BOSS' }[RUN[pos].kind];
  }

  function describe(i) {
    const stop = RUN[i];
    const state = { cleared: 'WON', current: 'NEXT FIGHT', locked: 'LOCKED' }[stateOf(i)];
    if (stop.kind === 'boss') {
      if (!CONCEPT.bossHidden) return { head: bossPlace, line: 'THE LAST FIGHT OF THE RUN', state };
      return {
        head: bossPlace,
        line: bossKnown() ? `WORLD BOSS: ${CONCEPT.boss}` : 'WORLD BOSS: ',
        hidden: !bossKnown(),
        state,
      };
    }
    const what =
      stop.kind === 'mini-boss'
        ? `BATTLE ${stop.battle} OF ${D.battlesPerLevel}: MINI BOSS`
        : `BATTLE ${stop.battle} OF ${D.battlesPerLevel}`;
    return { head: `LEVEL ${stop.level}: ${levelName(stop)}`, line: what, state };
  }

  function announce() {
    const d = describe(sel);
    document.getElementById('live').textContent =
      `${d.head}. ${d.line}${d.hidden ? 'name hidden' : ''}. ${d.state}. ${wonCount()} of ${RUN.length} fights won.`;
  }

  // ---------- actions

  function showBanner(top, main) {
    banner = { top, main, until: performance.now() + BANNER_MS };
  }

  function arrive() {
    travel = null;
    if (pos >= BOSS_AT && reachedAt === null) reachedAt = performance.now();
    if (pos >= RUN.length) return showBanner('THE WORLD BOSS IS DOWN', 'RUN COMPLETE');
    const stop = RUN[pos];
    if (stop.kind === 'boss') showBanner(CONCEPT.bossPlace ? bossPlace : 'THE LAST FIGHT', CONCEPT.boss);
    else if (stop.battle === 1) showBanner(`LEVEL ${stop.level}`, levelName(stop));
  }

  function win() {
    if (travel) return arrive();
    if (pos >= RUN.length) return;
    banner = null;
    pos += 1;
    sel = Math.min(pos, RUN.length - 1);
    announce();
    if (pos >= RUN.length) return arrive();
    const from = PATH.stops[pos - 1].s;
    const to = PATH.stops[pos].s;
    const changesLevel = RUN[pos].level !== RUN[pos - 1].level;
    if (REDUCED) return arrive();
    travel = {
      from,
      to,
      t0: performance.now(),
      dur: changesLevel ? D.motion.dramatic : D.motion.settle + D.motion.base,
    };
  }

  function jump(to) {
    travel = null;
    banner = null;
    reachedAt = null;
    pos = clamp(to, 0, RUN.length);
    sel = Math.min(pos, RUN.length - 1);
    announce();
    arrive();
  }

  // ---------- drawing

  function drawTrail(walked) {
    const first = PATH.stops[0].s;
    for (let s = 0; s <= PATH.total; s += 8) {
      if (PATH.stops.some((stop) => Math.abs(stop.s - s) < 9)) continue;
      const p = pointAt(s);
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      ctx.fillStyle = K.ink;
      ctx.fillRect(x - 2, y - 2, 4, 4);
      ctx.fillStyle = s <= walked || s < first ? K.paper : K['text-muted'];
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  function ring(c, b, grow, color) {
    c.fillStyle = color;
    c.fillRect(b.x - grow, b.y - grow, b.w + grow * 2, 1);
    c.fillRect(b.x - grow, b.y + b.h + grow - 1, b.w + grow * 2, 1);
    c.fillRect(b.x - grow, b.y - grow, 1, b.h + grow * 2);
    c.fillRect(b.x + b.w + grow - 1, b.y - grow, 1, b.h + grow * 2);
  }

  function drawNodes(now) {
    RUN.forEach((stop, i) => {
      const state = stateOf(i);
      const lifted = i === hover ? 2 : 0;
      const rest = box(i);
      const b = box(i, lifted);
      ctx.drawImage(SHADOWS[stop.kind], rest.x, rest.y + 2);
      ctx.drawImage(SPRITES[stop.kind][state], b.x, b.y);
      if (stop.kind === 'mini-boss' && state === 'cleared') ctx.drawImage(GATE_CHECK, b.x + 5, b.y + 10);
      if (stop.kind === 'battle') {
        if (state === 'cleared') ctx.drawImage(CHECK[state], b.x + 3, b.y + 4);
        else text(ctx, String(stop.battle), b.x + 6.5, b.y + 3, { color: STATE[state].mark, align: 'center' });
      }
      if (i === pos && !travel) {
        const beat = REDUCED ? 0 : Math.floor(now / 400) % 2;
        ring(ctx, b, 3 + beat, K['text-strong']);
      }
      if (i === sel && (keyboard || sel !== pos)) {
        ring(ctx, b, 2, K['text-strong']);
        ring(ctx, b, 1, K.ink);
      }
    });
  }

  function drawButton(c) {
    const disabled = pos >= RUN.length;
    const b = BUTTON;
    const down = button.down && !disabled ? 2 : 0;
    slab(c, b.x, b.y, b.w, b.h, K.ink);
    if (disabled) {
      c.fillStyle = K.surface;
      c.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    } else {
      c.fillStyle = D.ramps.primary.deep;
      c.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      c.fillStyle = down ? K.ink : button.hover ? D.ramps.primary.light : D.ramps.primary.base;
      if (down) c.fillRect(b.x + 1, b.y + 1, b.w - 2, 2);
      c.fillStyle = button.hover ? D.ramps.primary.light : D.ramps.primary.base;
      c.fillRect(b.x + 1, b.y + 1 + down, b.w - 2, b.h - 4);
    }
    const cap = capBox('body').height;
    const bodyH = disabled ? b.h - 2 : b.h - 4;
    text(c, buttonLabel(), b.x + b.w / 2, b.y + 1 + down + Math.floor((bodyH - cap) / 2), {
      color: disabled ? K.line : K.ink,
      align: 'center',
      spacing: 1,
    });
  }

  function drawBars(now) {
    ctx.fillStyle = K.surface;
    ctx.fillRect(0, 0, W, MAP.y - 2);
    ctx.fillStyle = K.ink;
    ctx.fillRect(0, MAP.y - 2, W, 2);
    const here = RUN[Math.min(pos, RUN.length - 1)];
    let x = 8;
    x += text(ctx, 'WORLD MAP', x, 6, { color: K['text-muted'], spacing: 1 }) + 20;
    const where = here.kind === 'boss' ? bossPlace : `LEVEL ${here.level}: ${levelName(here)}`;
    text(ctx, where, x, 6, { color: K.text });
    const won = `${wonCount()} OF ${RUN.length}`;
    const tail = ' FIGHTS WON';
    const tailW = textWidth(tail);
    text(ctx, tail, W - 8, 6, { color: K['text-muted'], align: 'right' });
    text(ctx, won, W - 8 - tailW, 6, { color: K['text-strong'], align: 'right' });

    const top = MAP.y + MAP.h;
    ctx.fillStyle = K.ink;
    ctx.fillRect(0, top, W, 1);
    ctx.fillStyle = K.surface;
    ctx.fillRect(0, top + 1, W, H - top - 1);
    slab(ctx, WELL.x, WELL.y, WELL.w, WELL.h, K.ink);
    const d = describe(sel);
    const tone = { WON: K.paper, 'NEXT FIGHT': D.ramps.primary.light, LOCKED: K['text-muted'] }[d.state];
    text(ctx, d.head, WELL.x + 8, WELL.y + 6, { color: K['text-strong'] });
    const lineW = text(ctx, d.line, WELL.x + 8, WELL.y + 19, { color: K.text });
    if (d.hidden)
      glyphs(
        ctx,
        glitchText(String(CONCEPT.bossHidden), now),
        WELL.x + 8 + lineW,
        WELL.y + 19,
        K['text-strong'],
        now,
        false,
      );
    text(ctx, d.state, WELL.x + WELL.w - 8, WELL.y + 12, { color: tone, align: 'right', spacing: 1 });
    drawButton(ctx);
  }

  function drawBanner(now) {
    octx.clearRect(0, 0, W, H);
    if (!banner) return;
    if (now > banner.until) {
      banner = null;
      return;
    }
    const y = MAP.y + Math.floor(MAP.h / 2) - 26;
    octx.fillStyle = K.ink;
    octx.fillRect(0, y, W, 52);
    octx.fillStyle = K.surface;
    octx.fillRect(0, y + 2, W, 1);
    octx.fillRect(0, y + 49, W, 1);
    text(octx, banner.top, W / 2, y + 9, { color: K['text-muted'], align: 'center', spacing: 1 });
    text(octx, banner.main, W / 2, y + 24, { style: 'display', color: K['text-strong'], align: 'center' });
  }

  function drawMarker(now, at, lift) {
    const bob = REDUCED || travel ? 0 : Math.sin((now / 1000) * D.idle['bob-hz'] * Math.PI * 2) * D.idle.bob;
    const x = (at.x - MARKER.width / 2) * scale;
    const y = (at.y - lift - MARKER.height - 2 + bob) * scale;
    sctx.drawImage(MARKER, travel ? x : Math.round(x), y, MARKER.width * scale, MARKER.height * scale);
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  function frame(now) {
    const resting = Math.min(pos, RUN.length - 1);
    let at = PATH.stops[resting];
    let walked = at.s;
    let lift = at.y - box(resting).y;
    if (travel) {
      const t = clamp((now - travel.t0) / travel.dur, 0, 1);
      walked = travel.from + (travel.to - travel.from) * ease(t);
      at = pointAt(walked);
      const a = PATH.stops[pos - 1].y - box(pos - 1).y;
      lift = a + (lift - a) * ease(t);
      if (t >= 1) arrive();
    }
    const view = {
      pos,
      reached: pos >= BOSS_AT,
      reachedFor: reachedAt === null ? null : now - reachedAt,
      reduced: REDUCED,
    };
    ctx.drawImage(bg, 0, 0);
    if (CONCEPT.live) CONCEPT.live(ctx, now, view, api);
    drawTrail(walked);
    drawNodes(now);
    drawBars(now);
    drawBanner(now);
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(low, 0, 0, W * scale, H * scale);
    if (CONCEPT.sky) {
      sctx.save();
      sctx.beginPath();
      sctx.rect(0, MAP.y * scale, W * scale, MAP.h * scale);
      sctx.clip();
      CONCEPT.sky(
        (img, x, y) => sctx.drawImage(img, x * scale, y * scale, img.width * scale, img.height * scale),
        now,
        view,
        api,
      );
      sctx.restore();
    }
    drawMarker(now, at, lift);
    sctx.drawImage(over, 0, 0, W * scale, H * scale);
    requestAnimationFrame(frame);
  }

  // ---------- input

  const inside = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
  const toDp = (e) => {
    const r = screen.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const stopAt = (p) =>
    RUN.findIndex((_, i) => {
      const b = box(i);
      return inside(p, { x: b.x - 3, y: b.y - 3, w: b.w + 6, h: b.h + 6 });
    });

  screen.addEventListener('pointermove', (e) => {
    const p = toDp(e);
    hover = stopAt(p);
    button.hover = inside(p, BUTTON);
    screen.style.cursor = hover >= 0 || (button.hover && pos < RUN.length) ? 'pointer' : 'default';
  });
  screen.addEventListener('pointerleave', () => {
    hover = -1;
    button = { hover: false, down: false };
  });
  screen.addEventListener('pointerdown', (e) => {
    keyboard = false;
    const p = toDp(e);
    if (banner) banner = null;
    if (inside(p, BUTTON)) {
      button.down = true;
      return;
    }
    const hit = stopAt(p);
    if (hit >= 0) {
      sel = hit;
      announce();
    }
  });
  screen.addEventListener('pointerup', (e) => {
    const fire = button.down && inside(toDp(e), BUTTON);
    button.down = false;
    if (fire) win();
  });
  screen.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step) {
      keyboard = true;
      sel = clamp(sel + step, 0, RUN.length - 1);
      announce();
    } else if (e.key === 'Home') {
      keyboard = true;
      sel = Math.min(pos, RUN.length - 1);
      announce();
    } else if (e.key === 'Enter' || e.key === ' ') {
      keyboard = true;
      win();
    } else return;
    e.preventDefault();
  });

  document.querySelectorAll('.demo button').forEach((el) => {
    el.addEventListener('click', () => {
      if (el.dataset.jump) jump(Number(el.dataset.jump));
      else if (el.dataset.act === 'win') win();
      else if (el.dataset.act === 'reset') jump(0);
      else if (el.dataset.act === 'crt') document.getElementById('crt').classList.toggle('off');
    });
  });
  if (query.get('crt') === '0') document.getElementById('crt').classList.add('off');
  addEventListener('resize', fitFrame);

  // ---------- start

  const api = {
    D,
    K,
    P,
    MAP,
    W,
    H,
    RUN,
    FIELDS: D.fields,
    bake,
    slab,
    rng,
    text,
    textWidth,
    withStops,
    mk,
    glyphs,
    glitchText,
  };

  Promise.all([document.fonts.load('11px "Departure Mono"'), document.fonts.load('27px "Jersey 15"')]).then(() => {
    PATH = buildPath(CONCEPT.path(api));
    api.path = PATH;
    const b = bg.getContext('2d');
    b.fillStyle = K.ink;
    b.fillRect(0, 0, W, H);
    CONCEPT.paint(b, api);
    // The game takes its map picture and its path from here (src/levels/assets/world, src/levels/world-map.json).
    window.MAP_SKETCH = { backdrop: bg, path: PATH };
    fitFrame();
    announce();
    if (query.get('banner') === '1' || pos >= BOSS_AT) arrive();
    requestAnimationFrame(frame);
  });
})();
