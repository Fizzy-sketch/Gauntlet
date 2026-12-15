// The Game Boy style: two pulses, a triangle and noise, chords as fast arpeggios. Owner: unassigned (DESIGN.md O-8).
import { echo, type KitMaker, noise, vibrato } from './kit';
import { type DrumEvent, type NoteEvent, toHz } from './notation';

const ARP_SEC = 0.035;
const VIBRATO_AFTER_STEPS = 4;

type Voice = { wave: 'triangle' | PeriodicWave; gain: number; release: number };

function pulse(ctx: AudioContext, duty: number): PeriodicWave {
  const harmonics = 48;
  const real = new Float32Array(harmonics);
  const imag = new Float32Array(harmonics);
  for (let n = 1; n < harmonics; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
  return ctx.createPeriodicWave(real, imag);
}

export const gameBoyKit: KitMaker = (ctx, out, song, stepSec) => {
  const buffer = noise(ctx);
  const wet = song.echo ? ctx.createGain() : undefined;
  if (wet && song.echo) {
    wet.connect(out);
    wet.connect(echo(ctx, out, stepSec * 3, song.echo));
  }
  const lead: Voice = { wave: pulse(ctx, 0.25), gain: 0.16, release: 0.05 };
  const harmony: Voice = { wave: pulse(ctx, 0.125), gain: 0.07, release: 0.03 };
  const bass: Voice = { wave: 'triangle', gain: 0.32, release: 0.02 };

  function note(event: NoteEvent, voice: Voice, at: number, dest: AudioNode): void {
    const end = at + event.length * stepSec;
    const osc = ctx.createOscillator();
    if (voice.wave === 'triangle') osc.type = 'triangle';
    else osc.setPeriodicWave(voice.wave);
    const hz = event.midi.map(toHz);
    for (let t = at, i = 0; t < end; t += ARP_SEC, i++) {
      osc.frequency.setValueAtTime(hz[i % hz.length] ?? 0, t);
      if (hz.length === 1) break;
    }
    if (hz.length === 1 && event.length > VIBRATO_AFTER_STEPS) {
      vibrato(ctx, [osc.detune], at + VIBRATO_AFTER_STEPS * stepSec - 0.25, end + voice.release, 18);
    }
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(voice.gain, at + 0.004);
    env.gain.setTargetAtTime(voice.gain * 0.7, at + 0.01, 0.08);
    env.gain.setTargetAtTime(0, end - 0.01, voice.release / 4);
    osc.connect(env).connect(dest);
    osc.start(at);
    osc.stop(end + voice.release);
  }

  function drum(event: DrumEvent, at: number): void {
    const env = ctx.createGain();
    env.connect(out);
    if (event.drum === 'k') {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(150, at);
      osc.frequency.exponentialRampToValueAtTime(40, at + 0.12);
      env.gain.setValueAtTime(0.5, at);
      env.gain.exponentialRampToValueAtTime(0.001, at + 0.15);
      osc.connect(env);
      osc.start(at);
      osc.stop(at + 0.16);
      return;
    }
    const hat = event.drum === 'h';
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = hat ? 'highpass' : 'bandpass';
    filter.frequency.value = hat ? 7000 : 1800;
    const length = hat ? 0.04 : 0.14;
    env.gain.setValueAtTime(hat ? 0.12 : 0.3, at);
    env.gain.exponentialRampToValueAtTime(0.001, at + length);
    src.connect(filter).connect(env);
    src.start(at, Math.random() * 0.5);
    src.stop(at + length);
  }

  return {
    lead: (event, at) => note(event, lead, at, wet ?? out),
    harmony: (event, at) => note(event, harmony, at, wet ?? out),
    bass: (event, at) => note(event, bass, at, out),
    drum,
  };
};
