// Pause menu checks. Owner: Cameron (lead).
import { describe, expect, it } from 'vitest';
import { checkFit } from './fit-check';
import { createPauseMenu } from './pause-menu';

const silent = { say: () => undefined, remove: () => undefined };

function menuWith(inFight: boolean, glow = true) {
  const fired: string[] = [];
  const menu = createPauseMenu({
    announcer: silent,
    inFight: () => inFight,
    onResume: () => fired.push('resume'),
    onMap: () => fired.push('map'),
    onStartOver: () => fired.push('over'),
    glow: 0.5,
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
      expect.arrayContaining(['PAUSED', 'RESUME', 'SCREEN GLOW', 'BACK TO MAP', 'START OVER', 'DEV BUILD']),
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

  it('changes the glow with left and right, inside its limits', () => {
    const { menu, fired } = menuWith(true);
    menu.key('ArrowDown');
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) menu.key(key);
    expect(fired).toEqual(['glow 0.75', 'glow 1', 'glow 1', 'glow 0.75']);
  });

  it('goes back to the map from the third row of a fight', () => {
    const { menu, fired } = menuWith(true);
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(fired).toEqual(['map']);
  });

  it('asks a second time before it starts over, and Escape keeps the run', () => {
    const { menu, fired } = menuWith(false);
    menu.key('ArrowUp');
    menu.key('Enter');
    expect(fired).toEqual([]);
    expect(texts(menu)).toEqual(expect.arrayContaining(['ERASE RUN', 'KEEP']));
    menu.key('Escape');
    expect(fired).toEqual([]);
    expect(texts(menu)).toContain('START OVER');
    menu.key('Enter');
    menu.key('Enter');
    expect(fired).toEqual(['over']);
  });

  it('forgets the question when the focus moves or the menu opens again', () => {
    const { menu, fired } = menuWith(false);
    menu.key('ArrowUp');
    menu.key('Enter');
    menu.key('ArrowUp');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(fired).toEqual([]);
    menu.open();
    expect(texts(menu)).toContain('START OVER');
  });

  it('resumes on a press outside the menu', () => {
    const { menu, fired } = menuWith(false);
    menu.pointer({ kind: 'down', x: 5, y: 5 });
    menu.pointer({ kind: 'up', x: 5, y: 5 });
    expect(fired).toEqual(['resume']);
  });
});
