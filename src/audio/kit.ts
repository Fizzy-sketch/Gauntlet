// What a sound style must provide, and the effects that styles share. Owner: unassigned (DESIGN.md O-8).
import type { DrumEvent, NoteEvent } from './notation';
import type { Song } from './songs';

export type Kit = {
  lead(event: NoteEvent, at: number): void;
  harmony(event: NoteEvent, at: number): void;
  bass(event: NoteEvent, at: number): void;
  drum(event: DrumEvent, at: number): void;
};

export type KitMaker = (ctx: AudioContext, out: AudioNode, song: Song, stepSec: number) => Kit;

export function noise(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function echo(ctx: AudioContext, out: AudioNode, delaySec: number, feedback: number, wet = 1): GainNode {
  const input = ctx.createGain();
  const delay = ctx.createDelay(2);
  const loop = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const level = ctx.createGain();
  delay.delayTime.value = delaySec;
  loop.gain.value = Math.min(0.9, feedback);
  level.gain.value = wet;
  filter.type = 'lowpass';
  filter.frequency.value = 2400;
  input.connect(delay).connect(filter).connect(loop).connect(delay);
  filter.connect(level).connect(out);
  return input;
}

export function reverb(ctx: AudioContext, out: AudioNode, seconds: number, wet: number): GainNode {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  const input = ctx.createGain();
  const convolver = ctx.createConvolver();
  const level = ctx.createGain();
  convolver.buffer = impulse;
  level.gain.value = wet;
  input.connect(convolver).connect(level).connect(out);
  return input;
}

export function vibrato(ctx: AudioContext, targets: AudioParam[], from: number, until: number, cents: number): void {
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = 5.5;
  depth.gain.setValueAtTime(0, from);
  depth.gain.linearRampToValueAtTime(cents, from + 0.25);
  lfo.connect(depth);
  for (const target of targets) depth.connect(target);
  lfo.start(from);
  lfo.stop(until);
}
