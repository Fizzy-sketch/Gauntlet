// Fight sound checks. Owner: unassigned (DESIGN.md O-8).
import { afterEach, describe, expect, it, vi } from 'vitest';
import enemyArt from '../ui/enemy-art/manifest.json';
import {
  CREATURE_IDS,
  coverWarningFor,
  EXPLODE_FRAME,
  laserCuesFor,
  playCoverWarning,
  playFightSfx,
  playSfx,
  SFX_IDS,
} from './sfx';

class FakeParam {
  value = 0;
  setValueAtTime(): void {}
  linearRampToValueAtTime(): void {}
  exponentialRampToValueAtTime(): void {}
  setTargetAtTime(): void {}
}

class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  Q = new FakeParam();
  type = '';
  buffer: unknown = null;
  loop = false;
  connect<T>(next: T): T {
    return next;
  }
  setPeriodicWave(): void {}
  start(): void {}
  stop(): void {}
}

const made: string[] = [];

class FakeContext {
  state = 'running';
  currentTime = 0;
  sampleRate = 8000;
  destination = new FakeNode();
  resume(): Promise<void> {
    return Promise.resolve();
  }
  createGain(): FakeNode {
    made.push('gain');
    return new FakeNode();
  }
  createOscillator(): FakeNode {
    made.push('oscillator');
    return new FakeNode();
  }
  createBufferSource(): FakeNode {
    made.push('noise');
    return new FakeNode();
  }
  createBiquadFilter(): FakeNode {
    return new FakeNode();
  }
  createPeriodicWave(): object {
    return {};
  }
  createBuffer(channels: number, length: number): { getChannelData: () => Float32Array } {
    return { getChannelData: () => new Float32Array(channels * length) };
  }
}

async function freshSfx(): Promise<typeof import('./sfx')> {
  vi.resetModules();
  return import('./sfx');
}

afterEach(() => {
  vi.unstubAllGlobals();
  made.length = 0;
});

describe('sfx ids', () => {
  it('has no id twice', () => {
    expect(new Set(SFX_IDS).size).toBe(SFX_IDS.length);
  });
});

describe('playSfx without an AudioContext', () => {
  it('does nothing and does not throw for every id', () => {
    for (const id of SFX_IDS) expect(() => playSfx(id, { amount: 9 })).not.toThrow();
    expect(() => playFightSfx({ kind: 'won' }, true)).not.toThrow();
    expect(() => playCoverWarning(4)).not.toThrow();
  });
});

describe('playSfx with a fake AudioContext', () => {
  it('plays a sound for every move of an enemy', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const sfx = await freshSfx();
    for (const kind of ['shield', 'cover', 'throttle', 'decoy', 'decoyed', 'lock', 'heal']) {
      made.length = 0;
      sfx.playFightSfx({ kind, amount: 3 });
      expect(made, kind).toContain('oscillator');
    }
  });

  it('schedules sound for every id', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const sfx = await freshSfx();
    for (const id of SFX_IDS) {
      made.length = 0;
      sfx.playSfx(id, { amount: 9 });
      expect(made, id).toContain('oscillator');
    }
  });

  it('makes no audio object before the first sound', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    await freshSfx();
    expect(made).toEqual([]);
  });

  it('makes no sound while muted or at volume zero', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const sfx = await freshSfx();
    sfx.setSfxMuted(true);
    sfx.playSfx('hit');
    sfx.setSfxMuted(false);
    sfx.setSfxVolume(0);
    sfx.playSfx('hit');
    expect(made).toEqual([]);
    sfx.setSfxVolume(0.5);
    sfx.playSfx('hit');
    expect(made).toContain('oscillator');
  });

  it('makes no sound before the first user gesture', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } });
    const sfx = await freshSfx();
    sfx.playSfx('hit');
    expect(made).toEqual([]);
  });

  it('plays a longer alarm for a bigger detect', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const sfx = await freshSfx();
    sfx.playSfx('detect', { amount: 7 });
    const small = made.filter((m) => m === 'oscillator').length;
    made.length = 0;
    sfx.playSfx('detect', { amount: 14 });
    expect(made.filter((m) => m === 'oscillator').length).toBeGreaterThan(small);
  });
});

describe('cover warning', () => {
  it('ticks once for each of the last ten seconds', () => {
    const ticks: number[] = [];
    let before = 12;
    for (let left = 11.9; left > 0; left = Math.round((left - 0.1) * 10) / 10) {
      const warn = coverWarningFor(before, left);
      if (warn !== null) ticks.push(Math.ceil(warn));
      before = left;
    }
    expect(ticks).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it('warns once when the clock passes ten seconds', () => {
    expect(coverWarningFor(10.02, 9.98)).toBe(9.98);
    expect(coverWarningFor(9.98, 9.95)).toBeNull();
    expect(coverWarningFor(30, 29.9)).toBeNull();
  });

  it('ticks every whole second under five and never at zero', () => {
    expect(coverWarningFor(5.01, 4.99)).toBe(4.99);
    expect(coverWarningFor(4.99, 4.9)).toBeNull();
    expect(coverWarningFor(1.02, 0.98)).toBe(0.98);
    expect(coverWarningFor(0.1, 0)).toBeNull();
  });

  it('is quiet when the clock goes up for a new turn', () => {
    expect(coverWarningFor(2, 30)).toBeNull();
  });
});

describe('laser cues', () => {
  it('charges half a second before the eyes fire, then fires once', () => {
    const idle = { charging: false, firing: false };
    expect(laserCuesFor(idle, 0, null)).toEqual(['laser-charge']);
    expect(laserCuesFor({ charging: true, firing: false }, 0.1, 0)).toEqual(['laser-fire']);
    expect(laserCuesFor({ charging: true, firing: true }, 0.2, 0.1)).toEqual([]);
    expect(laserCuesFor({ charging: true, firing: true }, null, 0.9)).toEqual([]);
  });
});

describe('enemy animation sounds', () => {
  it('times explosions only for enemies that power down, inside their 16 frame defeat', () => {
    for (const [id, frame] of Object.entries(EXPLODE_FRAME)) {
      expect(enemyArt.art.find((a) => a.id === id)?.defeat, id).toBe('power-down');
      expect(frame, id).toBeGreaterThan(0);
      expect(frame, id).toBeLessThan(16);
    }
  });

  it('times sounds to the sheets of every creature that runs off', () => {
    const creatures = enemyArt.art.filter((a) => a.defeat === 'flee').map((a) => a.id);
    expect([...CREATURE_IDS].sort()).toEqual(creatures.sort());
  });

  it('makes a sound for every move of every enemy', async () => {
    vi.stubGlobal('AudioContext', FakeContext);
    const { playEnemySfx } = await freshSfx();
    for (const a of enemyArt.art) {
      for (const move of ['attack', 'defeat'] as const) {
        made.length = 0;
        playEnemySfx(move, a.defeat, a.id);
        expect(made.length, `${a.id} ${move}`).toBeGreaterThan(0);
      }
    }
  });
});
