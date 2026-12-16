// Pixel sound effects of the fight and the final boss, made with Web Audio like crate-sfx.ts. Owner: unassigned (DESIGN.md O-8).
export const SFX_IDS = [
  'play-card',
  'hit',
  'hit-weak',
  'hit-resist',
  'shield-up',
  'detect',
  'cover-low',
  'enemy-defeated',
  'battle-won',
  'battle-lost',
  'boss-glitch',
  'laser-charge',
  'laser-fire',
  'honey-drip',
  'ending-fanfare',
  'boss-hurt',
  'type-key',
] as const;

export type SfxId = (typeof SFX_IDS)[number];

// amount: seconds taken by a detect, or seconds left for cover-low. delaySec: wait before the sound starts.
export type SfxOptions = { readonly amount?: number; readonly delaySec?: number };

export type FightSfxEvent = { readonly kind: string; readonly matchup?: string; readonly amount?: number };

type Wave = number | 'triangle';
type Voice = (c: AudioContext, out: AudioNode, at: number, amount: number) => void;

const VOLUME = 0.35;
const NOISE_HOLD = 6;
const DETECT_MOST_SEC = 14;
const COVER_LOW_SEC = 10;
const COVER_LAST_SEC = 10;
const LASER_CHARGE_SEC = 0.5;
const LASER_SEC = 1.3;
const GLITCH_SEC = 1.1;
const HONEY_TEXT_SEC = 3.5;

let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let muted = false;
let level = 1;
let crunch: AudioBuffer | undefined;
let lastCover: number | undefined;
let laserState = { charging: false, firing: false };
const pulses = new Map<number, PeriodicWave>();

function audio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!ctx && typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === false) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function output(c: AudioContext): GainNode {
  if (!master) {
    master = c.createGain();
    master.gain.value = muted ? 0 : level;
    master.connect(c.destination);
  }
  return master;
}

function applyLevel(): void {
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : level, ctx.currentTime, 0.01);
}

export function setSfxMuted(on: boolean): void {
  muted = on;
  applyLevel();
}

export function setSfxVolume(volume: number): void {
  level = Math.min(1, Math.max(0, volume));
  applyLevel();
}

function noise(c: AudioContext): AudioBuffer {
  if (crunch) return crunch;
  crunch = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const data = crunch.getChannelData(0);
  let value = 0;
  for (let i = 0; i < data.length; i++) {
    if (i % NOISE_HOLD === 0) value = Math.random() < 0.5 ? -1 : 1;
    data[i] = value;
  }
  return crunch;
}

function pulse(c: AudioContext, duty: number): PeriodicWave {
  const known = pulses.get(duty);
  if (known) return known;
  const size = 32;
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  for (let n = 1; n < size; n++) imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  const wave = c.createPeriodicWave(real, imag);
  pulses.set(duty, wave);
  return wave;
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function blip(
  c: AudioContext,
  out: AudioNode,
  at: number,
  wave: Wave,
  from: number,
  to: number,
  length: number,
  gain: number,
): void {
  const osc = c.createOscillator();
  if (wave === 'triangle') osc.type = 'triangle';
  else osc.setPeriodicWave(pulse(c, wave));
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  const env = c.createGain();
  env.gain.setValueAtTime(gain, at);
  env.gain.setValueAtTime(gain, at + length * 0.7);
  env.gain.linearRampToValueAtTime(0, at + length);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.01);
}

function hiss(
  c: AudioContext,
  out: AudioNode,
  at: number,
  length: number,
  gain: number,
  sweep: readonly [number, number] = [6000, 6000],
): void {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(sweep[0], at);
  if (sweep[1] !== sweep[0]) filter.frequency.exponentialRampToValueAtTime(sweep[1], at + length);
  const env = c.createGain();
  env.gain.setValueAtTime(gain, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter).connect(env).connect(out);
  src.start(at, Math.random() * 0.5);
  src.stop(at + length + 0.01);
}

function thump(c: AudioContext, out: AudioNode, at: number, gain: number, low = 90): void {
  blip(c, out, at, 0.5, low * 2.4, low, 0.07, gain);
  hiss(c, out, at, 0.06, gain * 0.7, [3000, 900]);
}

function arpeggio(
  c: AudioContext,
  out: AudioNode,
  at: number,
  notes: readonly number[],
  step: number,
  length: number,
  gain: number,
  wave: Wave = 0.25,
): void {
  notes.forEach((midi, i) => {
    blip(c, out, at + i * step, wave, hz(midi), hz(midi), length, gain);
  });
}

const playCard: Voice = (c, out, at) => {
  blip(c, out, at, 0.25, hz(76), hz(83), 0.045, 0.09);
  hiss(c, out, at, 0.015, 0.06, [5000, 5000]);
};

const hit: Voice = (c, out, at) => thump(c, out, at, 0.18);

const hitWeak: Voice = (c, out, at) => {
  thump(c, out, at, 0.2, 110);
  thump(c, out, at + 0.075, 0.2, 130);
  arpeggio(c, out, at + 0.12, [84, 88, 91], 0.05, 0.07, 0.06, 0.125);
  hiss(c, out, at + 0.12, 0.25, 0.08, [3000, 9000]);
};

const hitResist: Voice = (c, out, at) => {
  blip(c, out, at, 'triangle', 130, 70, 0.11, 0.16);
  hiss(c, out, at, 0.05, 0.08, [500, 300]);
  blip(c, out, at + 0.01, 0.125, hz(96), hz(96), 0.015, 0.03);
};

const shieldUp: Voice = (c, out, at) => {
  blip(c, out, at, 'triangle', 300, 900, 0.18, 0.14);
  arpeggio(c, out, at + 0.08, [79, 86], 0.07, 0.1, 0.07, 0.5);
  hiss(c, out, at + 0.12, 0.14, 0.05, [5000, 9000]);
};

const detect: Voice = (c, out, at, amount) => {
  const power = clamp(amount / DETECT_MOST_SEC, 0.3, 1);
  const beeps = 2 + Math.round(power * 3);
  for (let i = 0; i < beeps; i++) {
    blip(c, out, at + i * 0.09, 0.5, hz(i % 2 === 0 ? 81 : 76), hz(i % 2 === 0 ? 81 : 76), 0.07, 0.05 + 0.06 * power);
  }
  const end = at + beeps * 0.09;
  thump(c, out, end, 0.08 + 0.14 * power, 70);
  hiss(c, out, end, 0.1 + 0.2 * power, 0.06 * power, [6000, 800]);
};

const coverLow: Voice = (c, out, at, amount) => {
  const urgent = amount <= COVER_LAST_SEC;
  const midi = urgent ? 88 + (COVER_LAST_SEC - clamp(amount, 0, COVER_LAST_SEC)) : 84;
  blip(c, out, at, 0.5, hz(midi), hz(midi), 0.045, urgent ? 0.1 : 0.07);
  blip(c, out, at + 0.075, 0.5, hz(midi), hz(midi), 0.045, urgent ? 0.1 : 0.07);
};

const enemyDefeated: Voice = (c, out, at) => {
  const start = at + 0.12;
  hiss(c, out, start, 0.5, 0.3, [6000, 300]);
  blip(c, out, start, 0.5, 300, 40, 0.4, 0.16);
  for (let i = 0; i < 6; i++) hiss(c, out, start + 0.15 + i * 0.09, 0.05, 0.12 * (1 - i / 7), [1800 - i * 200, 600]);
};

const battleWon: Voice = (c, out, at) => {
  const start = at + 0.6;
  arpeggio(c, out, start, [72, 76, 79, 84], 0.09, 0.08, 0.1);
  for (const midi of [79, 84, 88]) blip(c, out, start + 0.4, 0.5, hz(midi), hz(midi), 0.7, 0.045);
  blip(c, out, start + 0.4, 'triangle', hz(48), hz(48), 0.7, 0.12);
  arpeggio(c, out, start + 0.5, [96, 91, 96, 100], 0.07, 0.06, 0.04, 0.125);
  hiss(c, out, start + 0.4, 0.5, 0.1, [4000, 9000]);
};

const battleLost: Voice = (c, out, at) => {
  const start = at + 0.3;
  arpeggio(c, out, start, [67, 63, 60, 55], 0.2, 0.18, 0.1, 0.5);
  arpeggio(c, out, start, [55, 51, 48, 43], 0.2, 0.18, 0.09, 'triangle');
  blip(c, out, start + 0.8, 'triangle', hz(43), hz(31), 0.7, 0.14);
};

const bossGlitch: Voice = (c, out, at) => {
  const steps = Math.floor(GLITCH_SEC / 0.045);
  for (let i = 0; i < steps; i++) {
    const t = at + i * 0.045;
    const duty = [0.125, 0.25, 0.5][i % 3] ?? 0.5;
    const midi = 48 + Math.floor(Math.random() * 48);
    blip(c, out, t, duty, hz(midi), hz(midi + (i % 2 === 0 ? 12 : -12)), 0.04, 0.05);
    if (Math.random() < 0.5) hiss(c, out, t, 0.03, 0.07, [1000 + Math.random() * 7000, 400]);
  }
  thump(c, out, at + GLITCH_SEC, 0.16, 60);
};

const laserCharge: Voice = (c, out, at) => {
  const steps = 20;
  const step = LASER_CHARGE_SEC / steps;
  for (let i = 0; i < steps; i++) {
    const grow = i / (steps - 1);
    const f = 120 * (1400 / 120) ** grow;
    blip(c, out, at + i * step, 0.125, f, f * 1.05, step * 1.1, 0.03 + 0.07 * grow);
    if (i % 2 === 0) hiss(c, out, at + i * step, 0.02, 0.02 + 0.05 * grow, [2000 + grow * 6000, 2000 + grow * 6000]);
  }
};

const laserFire: Voice = (c, out, at) => {
  hiss(c, out, at, 0.25, 0.3, [9000, 1200]);
  blip(c, out, at, 0.5, 400, 90, 0.12, 0.16);
  const step = 0.03;
  for (let i = 0; i * step < LASER_SEC; i++) {
    const t = i * step;
    const f = 130 + 90 * Math.sin((t / LASER_SEC) * Math.PI * 2);
    const fade = clamp((LASER_SEC - t) / 0.25, 0, 1);
    blip(c, out, at + t, 0.5, f, f, step * 1.2, 0.08 * fade);
    blip(c, out, at + t, 0.125, f * 2, f * 2, step * 1.2, 0.035 * fade);
  }
  hiss(c, out, at + 0.2, LASER_SEC - 0.2, 0.05, [3000, 5000]);
};

const honeyDrip: Voice = (c, out, at) => {
  const start = at + 0.6;
  for (let i = 0; i < 36; i++) {
    const t = start + (i / 36) ** 1.4 * (HONEY_TEXT_SEC - 0.6) + Math.random() * 0.06;
    const from = 260 + Math.random() * 240;
    blip(c, out, t, 'triangle', from, from * 2.6, 0.07, 0.09);
    if (i % 5 === 0) hiss(c, out, t, 0.12, 0.04, [500, 200]);
  }
  hiss(c, out, start, HONEY_TEXT_SEC - 0.6, 0.05, [300, 200]);
  const sting = at + HONEY_TEXT_SEC;
  for (const midi of [43, 46, 50]) blip(c, out, sting, 0.5, hz(midi), hz(midi - 2), 1.2, 0.05);
  blip(c, out, sting, 'triangle', hz(31), hz(29), 1.2, 0.16);
};

const endingFanfare: Voice = (c, out, at) => {
  const phrase: readonly [number, number][] = [
    [57, 0.5],
    [60, 0.5],
    [64, 0.5],
    [69, 1.4],
    [67, 0.5],
    [64, 0.5],
    [60, 1.8],
  ];
  let t = at + 0.1;
  for (const [midi, length] of phrase) {
    blip(c, out, t, 0.25, hz(midi), hz(midi), length * 0.9, 0.09);
    blip(c, out, t, 0.125, hz(midi + 12), hz(midi + 12), length * 0.9, 0.03);
    t += length * 0.8;
  }
  blip(c, out, at, 'triangle', hz(33), hz(33), t - at + 1.5, 0.14);
  for (const midi of [57, 60, 64]) blip(c, out, t, 0.5, hz(midi), hz(midi), 1.8, 0.04);
  for (let i = 0; i < 14; i++)
    hiss(c, out, at + Math.random() * (t - at), 0.04, 0.04, [2500 + Math.random() * 3000, 800]);
};

// A scary grunt when the final boss is hit: a low human "uhh", gravelly, with a demon shadow an octave down just behind it.
function gruntVoice(c: AudioContext, out: AudioNode, at: number, pitch: number, length: number, loud: number): void {
  const voice = c.createGain();
  voice.gain.setValueAtTime(0.0001, at);
  voice.gain.linearRampToValueAtTime(0.6 * loud, at + 0.025);
  voice.gain.setValueAtTime(0.6 * loud, at + length * 0.3);
  voice.gain.exponentialRampToValueAtTime(0.0001, at + length);
  const fry = c.createOscillator();
  fry.frequency.setValueAtTime(11, at);
  fry.frequency.linearRampToValueAtTime(24, at + length);
  const fryDepth = c.createGain();
  fryDepth.gain.setValueAtTime(0.2 * loud, at);
  fryDepth.gain.linearRampToValueAtTime(0.4 * loud, at + length);
  fry.connect(fryDepth).connect(voice.gain);
  const wobble = c.createOscillator();
  wobble.frequency.value = 5.5;
  const wobbleDepth = c.createGain();
  wobbleDepth.gain.value = 3 * pitch;
  wobble.connect(wobbleDepth);
  for (const node of [fry, wobble]) {
    node.start(at);
    node.stop(at + length + 0.01);
  }
  for (const [from, to, gain] of [
    [125, 72, 0.6],
    [126.5, 73, 0.25],
    [88, 51, 0.15],
    [62, 36, 0.45],
  ] as const) {
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from * pitch, at);
    osc.frequency.linearRampToValueAtTime(from * pitch * 1.06, at + 0.06);
    osc.frequency.exponentialRampToValueAtTime(to * pitch, at + length);
    wobbleDepth.connect(osc.frequency);
    const level = c.createGain();
    level.gain.value = gain;
    osc.connect(level).connect(voice);
    osc.start(at);
    osc.stop(at + length + 0.01);
  }
  for (const [from, to, q, gain] of [
    [640, 560, 6, 1],
    [1190, 1080, 9, 0.45],
    [2390, 2300, 12, 0.18],
    [180, 140, 1.2, 0.6],
  ] as const) {
    const formant = c.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.value = q;
    formant.frequency.setValueAtTime(from * Math.sqrt(pitch), at);
    formant.frequency.exponentialRampToValueAtTime(to * Math.sqrt(pitch), at + length);
    const level = c.createGain();
    level.gain.value = gain;
    voice.connect(formant).connect(level).connect(out);
  }
}

const bossHurt: Voice = (c, out, at) => {
  const pitch = 0.92 + Math.random() * 0.16;
  hiss(c, out, at, 0.12, 0.18, [1400, 700]);
  gruntVoice(c, out, at, pitch, 1, 1);
  gruntVoice(c, out, at + 0.13, pitch * 0.5, 1.1, 0.55);
  hiss(c, out, at + 0.05, 0.8, 0.05, [3200, 1800]);
  hiss(c, out, at + 0.05, 0.7, 0.05, [1100, 500]);
};

// One old terminal key: a soft click with a small low beep, a little different each time.
const typeKey: Voice = (c, out, at) => {
  const midi = 64 + Math.floor(Math.random() * 5);
  hiss(c, out, at, 0.018, 0.09, [3800 + Math.random() * 1200, 2200]);
  blip(c, out, at, 0.5, hz(midi), hz(midi - 2), 0.035, 0.04);
  thump(c, out, at, 0.035, 140);
};

const VOICES: Record<SfxId, Voice> = {
  'play-card': playCard,
  hit,
  'hit-weak': hitWeak,
  'hit-resist': hitResist,
  'shield-up': shieldUp,
  detect,
  'cover-low': coverLow,
  'enemy-defeated': enemyDefeated,
  'battle-won': battleWon,
  'battle-lost': battleLost,
  'boss-glitch': bossGlitch,
  'laser-charge': laserCharge,
  'laser-fire': laserFire,
  'honey-drip': honeyDrip,
  'ending-fanfare': endingFanfare,
  'boss-hurt': bossHurt,
  'type-key': typeKey,
};

export function playSfx(id: SfxId, opts: SfxOptions = {}): void {
  if (muted || level === 0) return;
  const c = audio();
  if (!c) return;
  const bus = c.createGain();
  bus.gain.value = VOLUME;
  bus.connect(output(c));
  VOICES[id](c, bus, c.currentTime + 0.01 + (opts.delaySec ?? 0), opts.amount ?? 0);
}

export function playFightSfx(event: FightSfxEvent, boss = false): void {
  if (event.kind === 'played') playSfx('play-card');
  else if (event.kind === 'hit')
    playSfx(event.matchup === 'weak' ? 'hit-weak' : event.matchup === 'resist' ? 'hit-resist' : 'hit');
  else if (event.kind === 'shield') playSfx('shield-up');
  else if (event.kind === 'cover') playSfx('detect', { amount: event.amount });
  else if (event.kind === 'won') {
    playSfx('enemy-defeated');
    playSfx('battle-won');
  } else if (event.kind === 'lost') {
    playSfx('battle-lost');
    if (boss) playSfx('honey-drip');
  }
}

// The seconds left to warn about when the turn clock goes from `before` to `after`: once under 10, then every second under 5.
export function coverWarningFor(before: number, after: number): number | null {
  if (after <= 0 || after >= before) return null;
  return after <= COVER_LOW_SEC && Math.ceil(after) < Math.ceil(before) ? after : null;
}

export function playCoverWarning(secondsLeft: number): void {
  const warn = lastCover === undefined ? null : coverWarningFor(lastCover, secondsLeft);
  lastCover = secondsLeft;
  if (warn !== null) playSfx('cover-low', { amount: warn });
}

export type LaserCue = 'laser-charge' | 'laser-fire';

// `ahead` is how far into a sweep the laser will be in half a second, `now` how far it is, both null while the eyes do not fire.
export function laserCuesFor(
  was: { readonly charging: boolean; readonly firing: boolean },
  ahead: number | null,
  now: number | null,
): LaserCue[] {
  const cues: LaserCue[] = [];
  if (ahead !== null && !was.charging) cues.push('laser-charge');
  if (now !== null && !was.firing) cues.push('laser-fire');
  return cues;
}

export function playLaserCues(now: number | null, ahead: number | null): void {
  for (const cue of laserCuesFor(laserState, ahead, now)) playSfx(cue);
  laserState = { charging: ahead !== null, firing: now !== null };
}
