import { describe, expect, it } from 'vitest';
import { createDifficultyScreen } from './difficulty-screen';
import { createTutorialScreen, TUTORIAL_PAGES } from './tutorial-screen';

const announcer = { say: () => undefined, remove: () => undefined };

describe('the tutorial', () => {
  it('goes through every page and then ends', () => {
    let done = 0;
    const tutorial = createTutorialScreen({ announcer, onDone: () => (done += 1) });
    for (let page = 1; page < TUTORIAL_PAGES; page += 1) tutorial.key?.('ArrowRight');
    expect(done).toBe(0);
    tutorial.key?.('Enter');
    expect(done).toBe(1);
  });

  it('can be skipped at once', () => {
    let done = 0;
    createTutorialScreen({ announcer, onDone: () => (done += 1) }).key?.('Escape');
    expect(done).toBe(1);
  });
});

describe('the difficulty screen', () => {
  const pick = (keys: readonly string[]) => {
    const picked: string[] = [];
    const screen = createDifficultyScreen({ announcer, onPick: (id) => picked.push(id), onHowToPlay: () => undefined });
    for (const key of keys) screen.key?.(key);
    return picked;
  };

  it('starts on medium', () => {
    expect(pick(['Enter'])).toEqual(['medium']);
  });

  it('moves to the other modes with the arrows', () => {
    expect(pick(['ArrowRight', 'Enter'])).toEqual(['hard']);
    expect(pick(['ArrowLeft', 'Enter'])).toEqual(['easy']);
  });

  it('picks a mode when its panel is clicked', () => {
    const picked: string[] = [];
    const screen = createDifficultyScreen({ announcer, onPick: (id) => picked.push(id), onHowToPlay: () => undefined });
    screen.pointer?.({ kind: 'down', x: 100, y: 120 });
    screen.pointer?.({ kind: 'up', x: 100, y: 120 });
    expect(picked).toEqual(['easy']);
  });
});
