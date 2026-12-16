// Pause menu checks. Owner: Cameron (lead).
import { afterEach, describe, expect, it } from 'vitest';
import { checkFit } from './fit-check';
import { reducedMotion, setReducedMotion } from './motion';
import { createPauseMenu } from './pause-menu';

const silent = { say: () => undefined, remove: () => undefined };

afterEach(() => setReducedMotion(null));

function menuWith(inFight: boolean, glow = true, strength = 0.5) {
  const fired: string[] = [];
  const menu = createPauseMenu({
    announcer: silent,
    inFight: () => inFight,
    onResume: () => fired.push('resume'),
    onMap: () => fired.push('map'),
    onStartOver: () => fired.push('over'),
    glow: strength,
    ...(glow ? { setGlow: (strength: number) => fired.push(`glow ${strength}`) } : {}),
    dev: true,
  });
  menu.open();
  return { menu, fired };
}

function texts(menu: ReturnType<typeof menuWith>['menu']): string[] {
  const report = checkFit((ctx) => menu.draw(ctx));
  expect(report.overflows).toEqual([]);
  return report.texts.map((drawn) => drawn.text);
}

describe('the pause menu', () => {
  it('has Back to map only in a fight', () => {
    expect(texts(menuWith(false).menu)).not.toContain('BACK TO MAP');
    expect(texts(menuWith(true).menu)).toEqual(
      expect.arrayContaining([
        'PAUSED',
        'RESUME',
        'SCREEN GLOW',
        'REDUCED MOTION',
        'BACK TO MAP',
        'RESET DATA',
        'DEV BUILD',
      ]),
    );
  });

  it('has no row for the glow when nothing can change it', () => {
    expect(texts(menuWith(true, false).menu)).not.toContain('SCREEN GLOW');
  });

  it('resumes with Enter on the first row, with Escape and with P', () => {
    const { menu, fired } = menuWith(true);
    menu.key('Enter');
    menu.key('Escape');
    menu.key('p');
    expect(fired).toEqual(['resume', 'resume', 'resume']);
  });

  it('shows the glow state it is given and switches it', () => {
    const { menu, fired } = menuWith(true, true, 0);
    expect(texts(menu)).toContain('OFF');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(texts(menu)).toContain('ON');
    menu.key('ArrowLeft');
    menu.key('ArrowLeft');
    menu.key('ArrowRight');
    expect(fired).toEqual(['glow 1', 'glow 0', 'glow 0', 'glow 1']);
  });

  it('switches reduced motion from the row under the glow, and shows what is set', () => {
    const { menu, fired } = menuWith(true);
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    expect(reducedMotion()).toBe(false);
    menu.key('Enter');
    expect(reducedMotion()).toBe(true);
    expect(texts(menu).filter((text) => text === 'ON')).toHaveLength(2);
    menu.key('ArrowLeft');
    expect(reducedMotion()).toBe(false);
    menu.key('ArrowRight');
    expect(reducedMotion()).toBe(true);
    expect(fired).toEqual([]);
    expect(texts(menuWith(true, false).menu)).toContain('REDUCED MOTION');
  });

  it('goes back to the map from the fourth row of a fight', () => {
    const { menu, fired } = menuWith(true);
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(fired).toEqual(['map']);
  });

  it('asks in a popup before it resets, and Nevermind is the default', () => {
    const { menu, fired } = menuWith(false);
    menu.key('ArrowUp');
    menu.key('Enter');
    expect(fired).toEqual([]);
    expect(texts(menu)).toEqual(
      expect.arrayContaining(['RESET DATA', 'ARE YOU SURE?', 'YES, RESET ALL DATA', 'NEVERMIND']),
    );
    menu.key('Enter');
    expect(fired).toEqual([]);
    expect(texts(menu)).not.toContain('ARE YOU SURE?');
  });

  it('resets only after Yes, and Escape keeps the data', () => {
    const { menu, fired } = menuWith(false);
    menu.key('ArrowUp');
    menu.key('Enter');
    menu.key('Escape');
    expect(fired).toEqual([]);
    expect(texts(menu)).not.toContain('ARE YOU SURE?');
    menu.key('Enter');
    menu.key('ArrowUp');
    menu.key('Enter');
    expect(fired).toEqual(['over']);
  });

  it('ignores the rows under the popup', () => {
    const { menu, fired } = menuWith(false);
    menu.key('ArrowUp');
    menu.key('Enter');
    menu.pointer({ kind: 'down', x: 5, y: 5 });
    menu.pointer({ kind: 'up', x: 5, y: 5 });
    expect(fired).toEqual([]);
  });

  it('forgets the question when the menu opens again', () => {
    const { menu } = menuWith(false);
    menu.key('ArrowUp');
    menu.key('Enter');
    menu.open();
    expect(texts(menu)).not.toContain('ARE YOU SURE?');
  });

  it('resumes on a press outside the menu', () => {
    const { menu, fired } = menuWith(false);
    menu.pointer({ kind: 'down', x: 5, y: 5 });
    menu.pointer({ kind: 'up', x: 5, y: 5 });
    expect(fired).toEqual(['resume']);
  });
});
