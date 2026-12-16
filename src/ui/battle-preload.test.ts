import { afterEach, describe, expect, it, vi } from 'vitest';
import { cardById, ENEMIES } from '../combat';
import { createBattleScreen } from './battle-screen';
import { checkFit } from './fit-check';

const silent = { say: () => undefined, remove: () => undefined };

// A stand-in for the Image of a browser: it records what was requested and decodes when the test says so.
class FakeImage {
  static made: FakeImage[] = [];
  src = '';
  complete = false;
  naturalWidth = 0;
  private settle: (() => void) | null = null;
  constructor() {
    FakeImage.made.push(this);
  }
  decode(): Promise<void> {
    return new Promise((resolve) => {
      this.settle = resolve;
    });
  }
  finish(): void {
    this.complete = true;
    this.naturalWidth = 1;
    this.settle?.();
  }
}

function fight(ids: readonly string[]) {
  const [enemy] = ENEMIES;
  if (!enemy) throw new Error('combat.json needs an enemy');
  const screen = createBattleScreen({ announcer: silent, deck: ids.map(cardById), enemy });
  const texts = (timeMs: number) => checkFit((ctx) => screen.draw(ctx, timeMs)).texts.map((drawn) => drawn.text);
  return { screen, texts };
}

describe('the card pictures of a fight', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeImage.made = [];
  });

  it('asks for the scene and the fight portrait of each card of the deck, and for no other picture', () => {
    vi.stubGlobal('Image', FakeImage);
    fight(['exploit-kit', 'exploit-kit', 'mirai-botnet']);
    const asked = FakeImage.made.map((image) => image.src);
    expect(asked).toHaveLength(4);
    expect(asked.filter((src) => src.includes('exploit-kit'))).toHaveLength(2);
    expect(asked.filter((src) => src.includes('small'))).toHaveLength(2);
  });

  it('shows the backdrop alone and takes no key until the pictures of the first hand are decoded', async () => {
    vi.stubGlobal('Image', FakeImage);
    const { screen, texts } = fight(['rogue-insider']);
    expect(screen.needsFrame?.(0)).toBe(true);
    expect(texts(1000)).toEqual([]);
    expect(screen.key?.('Escape')).toBe(false);
    for (const image of FakeImage.made) image.finish();
    await Promise.resolve();
    await Promise.resolve();
    expect(texts(1500).join(' ')).toContain('TURN 1');
  });

  it('starts with what has loaded when the pictures take too long, with the whole turn still on the clock', () => {
    vi.stubGlobal('Image', FakeImage);
    const { texts } = fight(['rogue-insider']);
    expect(texts(1000)).toEqual([]);
    expect(texts(3900)).toEqual([]);
    expect(texts(4000).join(' ')).toContain('TURN 1');
    // One second of play after a wait of three: the turn has not run out.
    expect(texts(5000).join(' ')).toContain('TURN 1');
  });

  it('does not wait where there are no pictures to load', () => {
    const { texts } = fight(['rogue-insider']);
    expect(texts(1000).join(' ')).toContain('TURN 1');
  });
});
