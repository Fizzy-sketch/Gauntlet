// Pixel sound effects of the crate opening and the game over: unlock, a tick for every card the reel passes, and a reveal that grows with rarity. Owner: unassigned (DESIGN.md O-8).
// How the reel of the shop moves. The shop owns these numbers and its travel curve; the sounds only follow them.
export type CrateReelPlan = {
  shakeMs: number;
  landMs: number;
  jackpotHoldMs: number;
  cards: number;
  travel: (ms: number, skippedAt?: number) => number;
  endsAt: (skippedAt?: number) => number;
};

export type CratePull = { tier: number; foil?: boolean; jackpot?: boolean };

export type CrateReveal = { skip(skippedAt: number): void; jump(): void; stop(): void };

const VOLUME = 0.45;
const NOISE_HOLD = 6;
const SPARKLE_FROM_TIER = 5;
const COINS = 14;
const CHIME = [72, 76, 79, 84, 88, 91, 96];
const BUILD_STEP_SEC = 0.1;
const BUILD_STEPS_PER_RISE = 8;
const BUILD_ROOT = 48;
const BUILD_ARP = [0, 7, 12, 15, 12, 7];
const BUILD_REST_BEFORE_LAND_SEC = 0.45;

let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let muted = false;
let level = 1;
let crunch: AudioBuffer | undefined;
const pulses = new Map<number, PeriodicWave>();

function audio(): AudioContext {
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

export function setCrateSoundsMuted(on: boolean): void {
  muted = on;
  applyLevel();
}

export function setCrateSoundsVolume(volume: number): void {
  level = Math.min(1, Math.max(0, volume));
  applyLevel();
}

// The NES noise channel held each random value for several samples, which made its hiss crunchy.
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

function bus(c: AudioContext): GainNode {
  const gain = c.createGain();
  gain.gain.value = VOLUME;
  gain.connect(output(c));
  return gain;
}

function blip(
  c: AudioContext,
  out: AudioNode,
  at: number,
  duty: number,
  from: number,
  to: number,
  length: number,
  gain: number,
): void {
  const osc = c.createOscillator();
  osc.setPeriodicWave(pulse(c, duty));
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
  sweep?: [number, number],
): void {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(sweep?.[0] ?? 6000, at);
  if (sweep) filter.frequency.exponentialRampToValueAtTime(sweep[1], at + length);
  const env = c.createGain();
  env.gain.setValueAtTime(gain, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter).connect(env).connect(out);
  src.start(at, Math.random() * 0.5);
  src.stop(at + length + 0.01);
}

function unlock(c: AudioContext, out: AudioNode, at: number, seconds: number): void {
  blip(c, out, at, 0.25, 1400, 1400, 0.02, 0.12);
  blip(c, out, at + 0.07, 0.25, 900, 900, 0.03, 0.12);
  hiss(c, out, at + 0.1, Math.max(0.1, seconds - 0.1), 0.18, [700, 6000]);
}

function tick(c: AudioContext, out: AudioNode, at: number): void {
  blip(c, out, at, 0.25, 1760, 1180, 0.022, 0.11);
  hiss(c, out, at, 0.01, 0.12);
}

// The build under the spin: an arpeggio that climbs a half step at a time and grows louder, then stops short of the landing so the last ticks stand alone.
function build(c: AudioContext, out: AudioNode, from: number, until: number): void {
  const steps = Math.floor((until - from) / BUILD_STEP_SEC);
  for (let i = 0; i < steps; i++) {
    const at = from + i * BUILD_STEP_SEC;
    const rise = Math.floor(i / BUILD_STEPS_PER_RISE);
    const grow = i / Math.max(1, steps - 1);
    const root = BUILD_ROOT + rise;
    const midi = root + 12 + (BUILD_ARP[i % BUILD_ARP.length] ?? 0);
    blip(c, out, at, 0.125, hz(midi), hz(midi), BUILD_STEP_SEC * 0.8, 0.025 + 0.045 * grow);
    if (i % 4 === 0) blip(c, out, at, 0.5, hz(root), hz(root), BUILD_STEP_SEC * 3, 0.06 + 0.06 * grow);
    if (i % 2 === 1) hiss(c, out, at, 0.02, 0.03 + 0.05 * grow, [8000, 8000]);
  }
}

function thunk(c: AudioContext, out: AudioNode, at: number): void {
  blip(c, out, at, 0.5, 220, 90, 0.06, 0.2);
}

function bells(c: AudioContext, out: AudioNode, at: number, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.05) hiss(c, out, at + t, 0.035, 0.1 * (1 - t / seconds), [9000, 9000]);
}

function sparkle(c: AudioContext, out: AudioNode, at: number): void {
  hiss(c, out, at, 0.6, 0.3, [3000, 9000]);
  for (let i = 0; i < 10; i++) {
    const midi = CHIME[(i * 3) % CHIME.length] ?? 84;
    blip(c, out, at + 0.1 + i * 0.045, 0.125, hz(midi + 12), hz(midi + 12), 0.04, 0.05);
  }
}

function chime(c: AudioContext, out: AudioNode, at: number, tier: number): number {
  const notes = CHIME.slice(0, Math.min(CHIME.length, tier + 1));
  notes.forEach((midi, i) => {
    blip(c, out, at + i * 0.055, 0.25, hz(midi), hz(midi), 0.06, 0.1);
  });
  const last = notes.at(-1) ?? 84;
  const hold = 0.25 + tier * 0.08;
  const from = at + notes.length * 0.055;
  blip(c, out, from, 0.5, hz(last), hz(last), hold, 0.07);
  blip(c, out, from, 0.125, hz(last - 12), hz(last - 12), hold, 0.05);
  return from + hold;
}

// The opening of the chorus of Jingle Bells (James Lord Pierpont, 1857, public domain), as [note, eighths].
const JINGLE: readonly [number, number][] = [
  [88, 1],
  [88, 1],
  [88, 2],
  [88, 1],
  [88, 1],
  [88, 2],
  [88, 1],
  [91, 1],
  [84, 1.5],
  [86, 0.5],
  [88, 4],
];
const JINGLE_EIGHTH_SEC = 0.12;

function jingle(c: AudioContext, out: AudioNode, at: number): void {
  let t = at;
  for (const [midi, eighths] of JINGLE) {
    const length = eighths * JINGLE_EIGHTH_SEC;
    blip(c, out, t, 0.25, hz(midi), hz(midi), length * 0.85, 0.09);
    blip(c, out, t, 0.125, hz(midi - 12), hz(midi - 12), length * 0.85, 0.03);
    t += length;
  }
  const total = t - at;
  for (let i = 0; i * 2 * JINGLE_EIGHTH_SEC < total - JINGLE_EIGHTH_SEC * 4; i++) {
    const root = i % 2 === 0 ? 48 : 43;
    blip(c, out, at + i * 2 * JINGLE_EIGHTH_SEC, 0.5, hz(root), hz(root), JINGLE_EIGHTH_SEC * 1.2, 0.08);
  }
  blip(c, out, t - JINGLE_EIGHTH_SEC * 4, 0.5, hz(48), hz(48), JINGLE_EIGHTH_SEC * 4, 0.08);
  bells(c, out, at, total + 0.3);
  [96, 91, 96].forEach((midi, i) => {
    blip(c, out, t + i * 0.06, 0.125, hz(midi), hz(midi), 0.05, 0.05);
  });
}

function drumroll(c: AudioContext, out: AudioNode, at: number, seconds: number): void {
  for (let t = 0; t < seconds; t += 0.035) hiss(c, out, at + t, 0.03, 0.08 + 0.25 * (t / seconds), [2500, 2500]);
}

function coin(c: AudioContext, out: AudioNode, at: number): void {
  blip(c, out, at, 0.5, hz(83), hz(83), 0.05, 0.07);
  blip(c, out, at + 0.05, 0.5, hz(88), hz(88), 0.16, 0.07);
}

function jackpot(c: AudioContext, out: AudioNode, at: number, holdSec: number): void {
  drumroll(c, out, at, holdSec);
  const hit = at + holdSec;
  hiss(c, out, hit, 0.5, 0.4, [8000, 1500]);
  blip(c, out, hit, 0.5, 160, 45, 0.3, 0.25);
  [60, 64, 67, 72, 76, 79, 84].forEach((midi, i) => {
    blip(c, out, hit + i * 0.06, 0.25, hz(midi), hz(midi), 0.06, 0.09);
  });
  for (const midi of [72, 76, 79, 84]) blip(c, out, hit + 0.45, 0.5, hz(midi), hz(midi), 1.1, 0.04);
  sparkle(c, out, hit);
  bells(c, out, hit, 1.6);
  for (let i = 0; i < COINS; i++) coin(c, out, hit + 0.5 + i * 0.09);
  jingle(c, out, hit + 0.6 + COINS * 0.09);
}

function reveal(c: AudioContext, out: AudioNode, at: number, pull: CratePull, holdSec: number): void {
  if (pull.jackpot) {
    jackpot(c, out, at + 0.05, holdSec);
    return;
  }
  const chimed = chime(c, out, at + 0.05, pull.tier);
  if (pull.tier >= SPARKLE_FROM_TIER) sparkle(c, out, at + 0.05);
  if (pull.foil) jingle(c, out, chimed + 0.05);
}

// A tick for every card edge that passes the pointer, in ms after the reel starts.
export function reelTickTimesMs(plan: CrateReelPlan, skippedAt?: number, fromMs = 0): number[] {
  const end = plan.endsAt(skippedAt);
  const ticks: number[] = [];
  let before = plan.travel(fromMs, skippedAt) * plan.cards;
  for (let ms = Math.floor(fromMs) + 1; ms <= end; ms++) {
    const now = plan.travel(ms, skippedAt) * plan.cards;
    if (Math.floor(now - 0.5) > Math.floor(before - 0.5)) ticks.push(ms);
    before = now;
  }
  return ticks;
}

export function playCrateReveal(plan: CrateReelPlan, pull: CratePull): CrateReveal {
  const c = audio();
  const holdSec = plan.jackpotHoldMs / 1000;
  let origin = c.currentTime + 0.02;
  let reel = bus(c);
  let result = bus(c);
  const at = (reelMs: number) => origin + (plan.shakeMs + reelMs) / 1000;
  function schedule(skippedAt?: number, fromMs = 0): void {
    for (const ms of reelTickTimesMs(plan, skippedAt, fromMs)) tick(c, reel, at(ms));
    const land = at(plan.endsAt(skippedAt));
    if (skippedAt === undefined) build(c, reel, at(0), land - BUILD_REST_BEFORE_LAND_SEC);
    thunk(c, result, land);
    reveal(c, result, land + plan.landMs / 1000, pull, holdSec);
  }
  function cut(node: GainNode): void {
    node.gain.setTargetAtTime(0, c.currentTime, 0.01);
    setTimeout(() => node.disconnect(), 200);
  }
  unlock(c, reel, origin, plan.shakeMs / 1000);
  schedule();
  return {
    skip(skippedAt) {
      cut(reel);
      cut(result);
      reel = bus(c);
      result = bus(c);
      origin = c.currentTime - (plan.shakeMs + skippedAt) / 1000;
      schedule(skippedAt, skippedAt);
    },
    jump() {
      cut(reel);
      cut(result);
      reel = bus(c);
      result = bus(c);
      reveal(c, result, c.currentTime + 0.01, pull, holdSec);
    },
    stop() {
      cut(reel);
      cut(result);
    },
  };
}

// Losing a fight: a crash, a power-down, then a falling tune that ends on a low minor chord.
export function playGameOver(): void {
  const c = audio();
  const out = bus(c);
  const t = c.currentTime + 0.05;
  hiss(c, out, t, 0.6, 0.5, [3000, 200]);
  blip(c, out, t, 0.5, hz(72), hz(36), 0.7, 0.35);
  [67, 66, 65, 64].forEach((note, i) => {
    blip(c, out, t + 0.8 + i * 0.25, 0.25, hz(note), hz(note), 0.22, 0.3);
  });
  blip(c, out, t + 1.8, 0.25, hz(63), hz(62), 0.55, 0.3);
  for (const note of [55, 60, 63]) blip(c, out, t + 2.4, 0.125, hz(note), hz(note), 1.6, 0.18);
  blip(c, out, t + 2.4, 0.5, hz(36), hz(24), 1.8, 0.3);
}
