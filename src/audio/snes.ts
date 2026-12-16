// The SNES style: layered, filtered voices, real chords, stereo, echo and reverb. Owner: unassigned (DESIGN.md O-8).
// The SNES played samples at 32 kHz, so its top end was dull. The lowpass at the end imitates that.
import { echo, type KitMaker, noise, reverb, vibrato } from './kit';
import { type DrumEvent, type NoteEvent, toHz } from './notation';

const VIBRATO_AFTER_SEC = 0.35;

type Patch = {
  wave: OscillatorType;
  detune: number;
  gain: number;
  attack: number;
  release: number;
  cutoff: [start: number, peak: number, rest: number];
  pan: number;
};

const BRASS: Patch = {
  wave: 'sawtooth',
  detune: 7,
  gain: 0.07,
  attack: 0.02,
  release: 0.12,
  cutoff: [700, 4200, 2400],
  pan: -0.2,
};
const STRINGS: Patch = {
  wave: 'sawtooth',
  detune: 11,
  gain: 0.03,
  attack: 0.12,
  release: 0.3,
  cutoff: [1400, 2400, 2000],
  pan: 0.3,
};
const BASS: Patch = {
  wave: 'sawtooth',
  detune: 0,
  gain: 0.16,
  attack: 0.005,
  release: 0.06,
  cutoff: [1600, 1600, 380],
  pan: 0,
};

export const snesKit: KitMaker = (ctx, out, song, stepSec) => {
  const dull = ctx.createBiquadFilter();
  dull.type = 'lowpass';
  dull.frequency.value = 11000;
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -16;
  glue.ratio.value = 3;
  dull.connect(glue).connect(out);
  const room = reverb(ctx, dull, 1.8, 0.22);
  const delay = echo(ctx, dull, stepSec * 3, 0.32 + (song.echo ?? 0), 0.35 + (song.echo ?? 0));
  const buffer = noise(ctx);
  const kickPitch = song.kickPitch ?? 1;

  function channel(pan: number, sends: number): AudioNode {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(dull);
    const send = ctx.createGain();
    send.gain.value = sends;
    panner.connect(send);
    send.connect(room);
    send.connect(delay);
    return panner;
  }
  const lead = channel(BRASS.pan, 0.6);
  const pads = channel(STRINGS.pan, 0.7);
  const low = channel(BASS.pan, 0.1);
  const kit = channel(0, 0.25);
  const snare = channel(0.05, 0.7);
  const hats = channel(0.3, 0.2);

  function voice(midi: number, patch: Patch, at: number, end: number, dest: AudioNode): void {
    const hz = toHz(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 1.5;
    const [start, peak, rest] = patch.cutoff;
    filter.frequency.setValueAtTime(start, at);
    filter.frequency.linearRampToValueAtTime(peak, at + patch.attack + 0.01);
    filter.frequency.setTargetAtTime(rest, at + patch.attack + 0.01, 0.12);
    const attack = Math.min(patch.attack, (end - at) * 0.4);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(patch.gain, at + attack);
    env.gain.setTargetAtTime(patch.gain * 0.8, at + attack, 0.2);
    env.gain.setTargetAtTime(0, end, patch.release / 4);
    const detunes = patch.detune ? [-patch.detune, patch.detune] : [0];
    const oscs = detunes.map((cents) => {
      const osc = ctx.createOscillator();
      osc.type = patch.wave;
      osc.frequency.value = hz;
      osc.detune.value = cents;
      osc.connect(filter);
      osc.start(at);
      osc.stop(end + patch.release);
      return osc;
    });
    if (patch === BASS) {
      const sub = ctx.createOscillator();
      sub.frequency.value = hz;
      sub.connect(env);
      sub.start(at);
      sub.stop(end + patch.release);
    }
    if (patch === BRASS && end - at > VIBRATO_AFTER_SEC) {
      vibrato(
        ctx,
        oscs.map((o) => o.detune),
        at + VIBRATO_AFTER_SEC,
        end + patch.release,
        16,
      );
    }
    filter.connect(env).connect(dest);
  }

  function play(event: NoteEvent, patch: Patch, at: number, dest: AudioNode): void {
    const end = at + event.length * stepSec;
    for (const midi of event.midi) voice(midi, patch, at, end, dest);
  }

  function hit(at: number, length: number, gain: number, type: BiquadFilterType, hz: number, dest: AudioNode): void {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, at);
    env.gain.exponentialRampToValueAtTime(0.001, at + length);
    src.connect(filter).connect(env).connect(dest);
    src.start(at, Math.random() * 0.5);
    src.stop(at + length);
  }

  function tone(at: number, from: number, to: number, length: number, gain: number, dest: AudioNode): void {
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, at);
    env.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(env).connect(dest);
    osc.start(at);
    osc.stop(at + length);
  }

  function drum(event: DrumEvent, at: number): void {
    if (event.drum === 'k') {
      tone(at, 170 * kickPitch, 45 * kickPitch, 0.22 / kickPitch, 0.8, kit);
      hit(at, 0.015, 0.25, 'lowpass', 3000, kit);
    } else if (event.drum === 's') {
      tone(at, 200, 150, 0.09, 0.3, snare);
      hit(at, 0.2, 0.35, 'bandpass', 2600, snare);
    } else {
      hit(at, 0.05, 0.1, 'highpass', 8000, hats);
    }
  }

  return {
    lead: (event, at) => play(event, BRASS, at, lead),
    harmony: (event, at) => play(event, STRINGS, at, pads),
    bass: (event, at) => play(event, BASS, at, low),
    drum,
  };
};
