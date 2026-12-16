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

const servo = (
  c: AudioContext,
  out: AudioNode,
  at: number,
  from: number,
  peak: number,
  length: number,
  gain: number,
) => {
  const half = length / 2;
  for (let t = 0; t < length; t += 0.03) {
    const f = t < half ? from + (peak - from) * (t / half) : peak - (peak - from) * 0.6 * ((t - half) / half);
    blip(c, out, at + t, 0.25, f, f * 1.03, 0.032, gain);
  }
};

const clank = (c: AudioContext, out: AudioNode, at: number, gain: number) => {
  thump(c, out, at, gain, 70);
  blip(c, out, at, 0.125, 1180, 1150, 0.09, gain * 0.35);
  blip(c, out, at, 0.125, 1180 * 2.76, 1180 * 2.7, 0.06, gain * 0.2);
};

// The man turns into a machine: his picture glitches, servos whine, armor plates clank shut, hydraulics hiss, and the machine powers up and boots.
const bossGlitch: Voice = (c, out, at) => {
  for (let i = 0; i < 10; i++) {
    const t = at + i * 0.045;
    const midi = 60 + Math.floor(Math.random() * 36);
    blip(c, out, t, [0.125, 0.25, 0.5][i % 3] ?? 0.5, hz(midi), hz(midi + (i % 2 === 0 ? 12 : -12)), 0.04, 0.05);
    if (i % 2 === 0) hiss(c, out, t, 0.03, 0.06, [1000 + Math.random() * 7000, 400]);
  }
  servo(c, out, at + 0.15, 180, 620, 0.55, 0.05);
  servo(c, out, at + 0.3, 260, 900, 0.45, 0.035);
  for (const [t, gain] of [
    [0.35, 0.14],
    [0.52, 0.16],
    [0.66, 0.16],
    [0.8, 0.2],
  ] as const) {
    clank(c, out, at + t, gain);
  }
  hiss(c, out, at + 0.85, 0.35, 0.16, [3000, 500]);
  blip(c, out, at + 0.2, 0.5, 60, 420, 0.9, 0.07);
  const boot = at + GLITCH_SEC;
  thump(c, out, boot, 0.22, 45);
  for (const midi of [36, 48, 54]) blip(c, out, boot, 0.5, hz(midi), hz(midi), 0.5, 0.06);
  blip(c, out, boot, 'triangle', hz(24), hz(24), 0.6, 0.14);
  blip(c, out, boot + 0.3, 0.25, hz(81), hz(81), 0.06, 0.07);
  blip(c, out, boot + 0.4, 0.25, hz(88), hz(88), 0.1, 0.07);
  for (let t = 0; t < 0.4; t += 0.04)
    blip(c, out, boot + 0.55 + t, 0.5, 110 - t * 40, 110 - t * 40, 0.025, 0.06 * (1 - t / 0.5));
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

const MOVE_KIND: Record<string, 'machine' | 'creature' | 'mech'> = {
  'power-down': 'machine',
  flee: 'creature',
  'break-apart': 'mech',
};

const machineAttack: Voice = (c, out, at) => {
  for (let i = 0; i < 3; i++) blip(c, out, at + i * 0.05, 0.25, 300 + i * 220, 420 + i * 260, 0.045, 0.05 + i * 0.02);
  hiss(c, out, at + 0.16, 0.18, 0.16, [8000, 1500]);
  blip(c, out, at + 0.16, 0.5, 900, 120, 0.16, 0.12);
  thump(c, out, at + 0.2, 0.12, 80);
};

const creatureAttack: Voice = (c, out, at) => {
  for (let i = 0; i < 4; i++) {
    const f = 1500 - i * 120 + Math.random() * 200;
    blip(c, out, at + i * 0.035, 0.125, f, f * 0.7, 0.035, 0.05);
  }
  blip(c, out, at + 0.15, 0.25, 2200, 600, 0.14, 0.08);
  hiss(c, out, at + 0.12, 0.16, 0.12, [2500, 7000]);
  thump(c, out, at + 0.24, 0.08, 120);
};

const mechAttack: Voice = (c, out, at) => {
  hiss(c, out, at, 0.22, 0.1, [700, 2500]);
  blip(c, out, at, 'triangle', 90, 260, 0.22, 0.1);
  thump(c, out, at + 0.22, 0.2, 55);
  thump(c, out, at + 0.34, 0.16, 45);
  blip(c, out, at + 0.22, 0.125, hz(86), hz(84), 0.05, 0.03);
};

const machineDefeat: Voice = (c, out, at) => {
  for (let i = 0; i < 8; i++) {
    const t = at + i * 0.075;
    if (i % 2 === 0) blip(c, out, t, 0.5, 700 - i * 40, 700 - i * 40, 0.04, 0.06);
    hiss(c, out, t, 0.03, 0.1 * Math.random(), [3000 + Math.random() * 5000, 2000]);
  }
  blip(c, out, at, 'triangle', 900, 60, 1.3, 0.12);
  blip(c, out, at + 0.05, 0.125, 1800, 120, 1.2, 0.03);
  thump(c, out, at + 0.82, 0.14, 60);
  for (let i = 0; i < 3; i++) hiss(c, out, at + 1 + i * 0.25, 0.2, 0.05, [800, 300]);
};

const creatureDefeat: Voice = (c, out, at) => {
  blip(c, out, at, 0.25, 900, 2600, 0.12, 0.09);
  blip(c, out, at + 0.12, 0.25, 2600, 1800, 0.08, 0.06);
  for (let i = 0; i < 5; i++) {
    const t = at + 0.3 + i * 0.2;
    const fade = 1 - i / 6;
    blip(c, out, t, 0.5, 520, 260, 0.04, 0.09 * fade);
    hiss(c, out, t, 0.04, 0.08 * fade, [2500, 1200]);
    blip(c, out, t + 0.08, 0.5, 600, 300, 0.035, 0.06 * fade);
  }
};

const mechDefeat: Voice = (c, out, at) => {
  const crack = at + 0.2;
  blip(c, out, at, 0.125, hz(90), hz(78), 0.2, 0.05);
  hiss(c, out, crack, 0.5, 0.35, [7000, 400]);
  thump(c, out, crack, 0.22, 50);
  blip(c, out, crack, 'triangle', 160, 35, 0.9, 0.16);
  for (let i = 0; i < 12; i++) {
    const t = crack + 0.1 + (i / 12) ** 1.3 * 1.3 + Math.random() * 0.04;
    const midi = 80 + Math.floor(Math.random() * 14) - i;
    blip(c, out, t, 0.125, hz(midi), hz(midi - 1), 0.05, 0.05 * (1 - i / 14));
    if (i % 3 === 0) hiss(c, out, t, 0.04, 0.06, [5000, 2500]);
  }
};

const DEFEAT_FRAME_MS = 90;
// The frame of each defeat sheet where the fireball starts, read from the sheets in src/ui/enemy-art/anim.
export const EXPLODE_FRAME: Readonly<Record<string, number>> = {
  'ex-switch': 10,
  fortianalyzer: 8,
  fortigate: 9,
  fortisandbox: 10,
  fortiweb: 11,
  'mist-ap': 12,
  'mx-router': 11,
  'ptx-dish': 9,
  'purple-ai': 9,
  ranger: 12,
  'sentinel-agent': 11,
  'session-smart': 9,
  storyline: 12,
};

function explosion(c: AudioContext, out: AudioNode, at: number): void {
  hiss(c, out, at, 0.9, 0.45, [5000, 150]);
  hiss(c, out, at, 0.12, 0.3, [9000, 3000]);
  blip(c, out, at, 'triangle', 180, 28, 0.8, 0.3);
  blip(c, out, at, 0.5, 120, 30, 0.35, 0.18);
  thump(c, out, at, 0.3, 45);
  for (let i = 0; i < 10; i++) {
    const t = at + 0.1 + (i / 10) ** 1.5 * 0.8 + Math.random() * 0.03;
    hiss(c, out, t, 0.04, 0.12 * (1 - i / 11), [1500 + Math.random() * 4000, 800]);
  }
  hiss(c, out, at + 0.3, 1, 0.06, [400, 120]);
}

const blowUp =
  (frame: number): Voice =>
  (c, out, at) => {
    const boom = at + frame * (DEFEAT_FRAME_MS / 1000);
    for (let t = at; t < boom - 0.05; t += 0.075) {
      if (Math.random() < 0.6) blip(c, out, t, 0.5, 700 - (t - at) * 300, 600 - (t - at) * 300, 0.035, 0.05);
      hiss(c, out, t, 0.03, 0.09 * Math.random(), [3000 + Math.random() * 5000, 2000]);
    }
    blip(c, out, at, 'triangle', 300, 900, boom - at, 0.06);
    blip(c, out, boom - 0.25, 0.125, 400, 2400, 0.25, 0.05);
    explosion(c, out, boom);
  };

const ATTACK_FRAME_MS = 70;

let hissNoise: AudioBuffer | undefined;

function airNoise(c: AudioContext): AudioBuffer {
  if (hissNoise) return hissNoise;
  hissNoise = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const data = hissNoise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return hissNoise;
}

// One unbroken "sss": only the top of the noise, where the s of a hiss lives, so it reads as a hiss and not as static.
function sss(
  c: AudioContext,
  out: AudioNode,
  at: number,
  swell: number,
  surge: number,
  end: number,
  gain: number,
): void {
  const src = c.createBufferSource();
  src.buffer = airNoise(c);
  src.loop = true;
  const high = c.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 4200;
  high.Q.value = 0.9;
  const edge = c.createBiquadFilter();
  edge.type = 'peaking';
  edge.frequency.value = 7000;
  edge.Q.value = 1.2;
  edge.gain.value = 9;
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain * 0.2, swell);
  env.gain.exponentialRampToValueAtTime(gain, surge);
  env.gain.linearRampToValueAtTime(gain * 0.75, surge + (end - surge) * 0.6);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  const anger = c.createGain();
  anger.gain.value = 0.8;
  const lfo = c.createOscillator();
  lfo.frequency.value = 9;
  const depth = c.createGain();
  depth.gain.value = 0.2;
  lfo.connect(depth).connect(anger.gain);
  src.connect(high).connect(edge).connect(anger).connect(env).connect(out);
  src.start(at, Math.random() * 0.5);
  src.stop(end + 0.01);
  lfo.start(at);
  lfo.stop(end + 0.01);
}

// Junos Rat crouches for 4 frames, lunges with its mouth open on frame 4, swipes on frame 5 and closes its mouth after frame 8.
const ratAttack: Voice = (c, out, at) => {
  const lunge = at + 4 * (ATTACK_FRAME_MS / 1000);
  const shut = at + 9 * (ATTACK_FRAME_MS / 1000);
  const tail = shut + 0.35;
  sss(c, out, at + 0.02, lunge - 0.02, lunge + 0.04, tail, 0.9);
  for (let t = at; t < lunge; t += 0.04) {
    const grow = (t - at) / (lunge - at);
    blip(c, out, t, 0.125, 70 + grow * 20, 65 + grow * 20, 0.04, 0.02 + 0.03 * grow);
  }
  blip(c, out, lunge, 0.25, 2600, 700, 0.18, 0.05);
  for (let t = lunge; t < shut; t += 0.03) {
    const fade = 1 - (t - lunge) / (shut - lunge);
    blip(c, out, t, 0.125, 82 + Math.random() * 14, 70, 0.035, 0.05 * fade);
  }
  hiss(c, out, lunge + 0.07, 0.12, 0.14, [2000, 9000]);
  thump(c, out, lunge + 0.09, 0.08, 120);
};

const AF = ATTACK_FRAME_MS / 1000;
const DF = DEFEAT_FRAME_MS / 1000;

const flap = (c: AudioContext, out: AudioNode, at: number, gain: number) => {
  hiss(c, out, at, 0.09, gain, [500, 1600]);
  blip(c, out, at, 'triangle', 120, 80, 0.05, gain * 0.5);
};
const click = (c: AudioContext, out: AudioNode, at: number, gain: number, high = 3200) =>
  blip(c, out, at, 0.125, high, high * 0.8, 0.012, gain);
const screech = (
  c: AudioContext,
  out: AudioNode,
  at: number,
  from: number,
  to: number,
  length: number,
  gain: number,
) => {
  blip(c, out, at, 0.125, from, to, length, gain);
  blip(c, out, at, 0.25, from * 1.06, to * 1.06, length, gain * 0.5);
};
const chomp = (c: AudioContext, out: AudioNode, at: number, gain: number, low = 100) => {
  thump(c, out, at, gain, low);
  hiss(c, out, at, 0.08, gain, [2500, 700]);
  click(c, out, at, gain * 0.4, 1800);
};
const zap = (c: AudioContext, out: AudioNode, at: number, length: number, gain: number) => {
  for (let t = 0; t < length; t += 0.02) {
    const f = 300 + Math.random() * 900;
    blip(c, out, at + t, 0.5, f, f * 1.5, 0.02, gain);
  }
  hiss(c, out, at, length, gain, [7000, 3000]);
};
const scurry = (c: AudioContext, out: AudioNode, at: number, steps: number, gap: number, gain: number, high = 2600) => {
  for (let i = 0; i < steps; i++) {
    const fade = 1 - i / steps;
    click(c, out, at + i * gap, gain * fade, high + Math.random() * 400);
    if (i % 2 === 0) hiss(c, out, at + i * gap, 0.02, gain * 0.6 * fade, [3000, 2000]);
  }
};
const slither = (c: AudioContext, out: AudioNode, at: number, length: number, gain: number) => {
  for (let t = 0; t < length; t += 0.06) {
    const fade = 1 - t / length;
    hiss(c, out, at + t, 0.1, gain * fade * (0.6 + Math.random() * 0.4), [1800, 900]);
  }
};
const hop = (c: AudioContext, out: AudioNode, at: number, gain: number) => {
  blip(c, out, at, 'triangle', 200, 700, 0.1, gain);
  thump(c, out, at + 0.16, gain * 0.6, 140);
};

const creatureMoves: Readonly<Record<string, { attack: Voice; defeat: Voice }>> = {
  'junos-rat': {
    attack: ratAttack,
    defeat: (c, out, at) => {
      screech(c, out, at + 8 * DF, 2400, 3200, 0.1, 0.06);
      scurry(c, out, at + 9 * DF, 12, 0.045, 0.07);
    },
  },
  'mist-moth': {
    attack: (c, out, at) => {
      for (let i = 0; i < 6; i++) flap(c, out, at + i * AF, 0.05);
      hiss(c, out, at + 6 * AF, 0.35, 0.16, [1500, 6000]);
      blip(c, out, at + 6 * AF, 0.25, 600, 1500, 0.12, 0.05);
      for (let i = 0; i < 4; i++) blip(c, out, at + 6 * AF + 0.05 + i * 0.05, 0.125, 2800 + i * 300, 3000, 0.03, 0.03);
    },
    defeat: (c, out, at) => {
      blip(c, out, at, 0.25, 1600, 900, 0.1, 0.04);
      for (let i = 0; i < 8; i++) flap(c, out, at + 11 * DF + i * 0.07, 0.06 * (1 - i / 9));
    },
  },
  'qfx-crawler': {
    attack: (c, out, at) => {
      scurry(c, out, at, 10, 0.035, 0.05, 3000);
      blip(c, out, at + 2 * AF, 0.25, 200, 500, 0.2, 0.05);
      chomp(c, out, at + 6 * AF, 0.16, 110);
      chomp(c, out, at + 7.5 * AF, 0.12, 120);
      screech(c, out, at + 6 * AF, 1800, 1300, 0.12, 0.04);
    },
    defeat: (c, out, at) => {
      thump(c, out, at, 0.1, 140);
      blip(c, out, at, 0.25, 1500, 600, 0.12, 0.06);
      scurry(c, out, at + 2 * DF, 24, 0.045, 0.06, 3000);
    },
  },
  fortibat: {
    attack: (c, out, at) => {
      for (let i = 0; i < 3; i++) flap(c, out, at + i * 2 * AF, 0.07);
      hiss(c, out, at + 6 * AF, 0.08, 0.1, [800, 3000]);
      screech(c, out, at + 7 * AF, 3600, 2400, 0.22, 0.08);
      chomp(c, out, at + 8 * AF, 0.1, 130);
    },
    defeat: (c, out, at) => {
      screech(c, out, at + 3 * DF, 3800, 2000, 0.2, 0.07);
      hiss(c, out, at + 7 * DF, 0.12, 0.08, [1200, 500]);
      for (let i = 0; i < 6; i++) flap(c, out, at + 10 * DF + i * 0.09, 0.08 * (1 - i / 7));
    },
  },
  fortibeetle: {
    attack: (c, out, at) => {
      for (let t = 0; t < 5 * AF; t += 0.025) blip(c, out, at + t, 0.5, 140 + t * 300, 140 + t * 300, 0.025, 0.04);
      blip(c, out, at + 5 * AF, 'triangle', 600, 1200, 0.06, 0.06);
      for (let i = 0; i < 3; i++) chomp(c, out, at + (6 + i) * AF, 0.11, 150);
    },
    defeat: (c, out, at) => {
      thump(c, out, at + 3 * DF, 0.14, 90);
      blip(c, out, at + 3 * DF, 0.125, 3000, 2600, 0.05, 0.04);
      hiss(c, out, at + 5 * DF, 0.3, 0.06, [5000, 3000]);
      for (let t = 0; t < 0.6; t += 0.025) blip(c, out, at + 8 * DF + t, 0.5, 160, 150, 0.025, 0.03 * (1 - t / 0.6));
      scurry(c, out, at + 9 * DF, 10, 0.06, 0.05, 1800);
    },
  },
  forticrab: {
    attack: (c, out, at) => {
      scurry(c, out, at, 4, 0.06, 0.05, 2200);
      hiss(c, out, at + 3.5 * AF, 0.06, 0.08, [1000, 3000]);
      chomp(c, out, at + 4 * AF, 0.18, 160);
      click(c, out, at + 4 * AF, 0.1, 4200);
      chomp(c, out, at + 7 * AF, 0.14, 170);
      click(c, out, at + 7 * AF, 0.08, 4200);
    },
    defeat: (c, out, at) => {
      for (let i = 0; i < 3; i++) click(c, out, at + 2 * DF + i * 0.04, 0.06, 4500);
      scurry(c, out, at + 8 * DF, 16, 0.04, 0.07, 2000);
    },
  },
  fortiworm: {
    attack: (c, out, at) => {
      slither(c, out, at, 6 * AF, 0.06);
      blip(c, out, at + 4 * AF, 'triangle', 90, 180, 3 * AF, 0.1);
      hiss(c, out, at + 7 * AF, 0.35, 0.22, [600, 2500]);
      for (let t = 0; t < 0.35; t += 0.03) blip(c, out, at + 7 * AF + t, 0.5, 70 + Math.random() * 30, 60, 0.03, 0.1);
      hiss(c, out, at + 7 * AF, 0.4, 0.06, [4000, 1500]);
    },
    defeat: (c, out, at) => {
      blip(c, out, at, 0.25, 800, 300, 0.15, 0.06);
      blip(c, out, at + 4 * DF, 'triangle', 300, 120, 0.15, 0.08);
      slither(c, out, at + 6 * DF, 0.9, 0.1);
    },
  },
  'sentinel-frog': {
    attack: (c, out, at) => {
      blip(c, out, at, 0.5, 110, 95, 0.12, 0.08);
      blip(c, out, at + 0.15, 0.5, 115, 95, 0.12, 0.08);
      blip(c, out, at + 4 * AF, 'triangle', 200, 900, 0.12, 0.1);
      blip(c, out, at + 5 * AF, 0.25, 1400, 300, 0.1, 0.06);
      chomp(c, out, at + 6.5 * AF, 0.12, 120);
      hiss(c, out, at + 6.5 * AF, 0.1, 0.08, [1500, 600]);
    },
    defeat: (c, out, at) => {
      blip(c, out, at, 0.5, 130, 90, 0.18, 0.08);
      for (const f of [9, 11, 13, 15]) hop(c, out, at + f * DF, 0.08 * (1 - (f - 9) / 9));
    },
  },
  'ranger-heron': {
    attack: (c, out, at) => {
      hiss(c, out, at + 3 * AF, 0.15, 0.04, [800, 1600]);
      screech(c, out, at + 6 * AF, 1200, 900, 0.14, 0.07);
      hiss(c, out, at + 6 * AF, 0.08, 0.12, [1500, 6000]);
      click(c, out, at + 7 * AF, 0.14, 2400);
      thump(c, out, at + 7 * AF, 0.08, 180);
    },
    defeat: (c, out, at) => {
      screech(c, out, at + 8 * DF, 1100, 800, 0.2, 0.07);
      for (let i = 0; i < 6; i++) flap(c, out, at + 8 * DF + i * 0.13, 0.1 * (1 - i / 7));
    },
  },
  'storyline-eel': {
    attack: (c, out, at) => {
      slither(c, out, at, 5 * AF, 0.05);
      chomp(c, out, at + 6 * AF, 0.16, 120);
      zap(c, out, at + 8 * AF, 0.18, 0.06);
    },
    defeat: (c, out, at) => {
      zap(c, out, at + DF, 0.2, 0.05);
      blip(c, out, at + 5 * DF, 'triangle', 250, 90, 0.15, 0.08);
      slither(c, out, at + 5 * DF, 0.9, 0.08);
    },
  },
  'purple-gator': {
    attack: (c, out, at) => {
      hiss(c, out, at + 3 * AF, 0.25, 0.08, [1500, 4000]);
      blip(c, out, at + 6 * AF, 0.125, 90, 70, 0.1, 0.12);
      chomp(c, out, at + 7 * AF, 0.24, 80);
      hiss(c, out, at + 7 * AF, 0.05, 0.25, [9000, 5000]);
      blip(c, out, at + 7 * AF, 'triangle', 120, 50, 0.25, 0.12);
    },
    defeat: (c, out, at) => {
      thump(c, out, at + 2 * DF, 0.12, 80);
      blip(c, out, at + 2 * DF, 0.125, 90, 60, 0.2, 0.08);
      for (let i = 0; i < 6; i++) thump(c, out, at + 10 * DF + i * 0.12, 0.08 * (1 - i / 7), 70);
    },
  },
};

export const CREATURE_IDS = Object.keys(creatureMoves);

const ATTACKS = { machine: machineAttack, creature: creatureAttack, mech: mechAttack };
const DEFEATS = { machine: machineDefeat, creature: creatureDefeat, mech: mechDefeat };

// An enemy's attack and defeat animations each get a sound that fits its kind, read from the way it leaves a fight. A machine whose sheet blows up gets an explosion on its fireball frame, and each creature has sounds timed to its own sheets.
export function playEnemySfx(move: 'attack' | 'defeat', defeat: string, id = ''): void {
  if (muted || level === 0) return;
  const c = audio();
  if (!c) return;
  const kind = MOVE_KIND[defeat] ?? 'machine';
  const bus = c.createGain();
  bus.gain.value = VOLUME;
  bus.connect(output(c));
  const frame = EXPLODE_FRAME[id];
  const own = creatureMoves[id]?.[move];
  const voice = own ?? (move === 'attack' ? ATTACKS[kind] : frame === undefined ? DEFEATS[kind] : blowUp(frame));
  voice(c, bus, c.currentTime + 0.01, 0);
}

export function playFightSfx(event: FightSfxEvent, boss = false): void {
  if (event.kind === 'played') playSfx('play-card');
  else if (event.kind === 'hit')
    playSfx(event.matchup === 'weak' ? 'hit-weak' : event.matchup === 'resist' ? 'hit-resist' : 'hit');
  else if (event.kind === 'shield') playSfx('shield-up');
  // The enemy moves of D-90 borrow the sounds that were there, until each has its own (DESIGN.md, O-21). Hooked up by Cameron (lead) on 2026-12-16 with Emma's OK.
  else if (event.kind === 'decoy' || event.kind === 'lock' || event.kind === 'heal') playSfx('shield-up');
  else if (event.kind === 'throttle' || event.kind === 'decoyed') playSfx('hit-resist');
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
