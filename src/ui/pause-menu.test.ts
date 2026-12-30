// Pause menu checks. Owner: Cameron (lead).
import { afterEach, describe, expect, it } from 'vitest';
import { checkFit } from './fit-check';
import { reducedMotion, setReducedMotion } from './motion';
import { createPauseMenu } from './pause-menu';

const silent = { say: () => undefined, remove: () => undefined };

afterEach(() => setReducedMotion(null));

function menuWith(inFight: boolean, glow = true, strength = 0.5, withSound = false) {
  const fired: string[] = [];
  const level = { music: 0.5, effects: 1 };
  const setGlow = (next: number) => {
    strength = next;
    fired.push(`glow ${next}`);
  };
  const menu = createPauseMenu({
    announcer: silent,
    inFight: () => inFight,
    onResume: () => fired.push('resume'),
    onMap: () => fired.push('map'),
    onStartOver: () => fired.push('over'),
    get glow() {
      return strength;
    },
    ...(withSound
      ? {
          sound: {
            music: () => level.music,
            effects: () => level.effects,
            setMusic: (v) => {
              level.music = v;
              fired.push(`music ${v}`);
            },
            setEffects: (v) => {
              level.effects = v;
              fired.push(`effects ${v}`);
            },
          },
        }
      : {}),
    ...(glow ? { setGlow } : {}),
    dev: true,
  });
  menu.open();
  return { menu, fired, setGlow };
}

function texts(menu: ReturnType<typeof menuWith>['menu']): string[] {
  const report = checkFit((ctx) => menu.draw(ctx));
  expect(report.overflows).toEqual([]);
  return report.texts.map((drawn) => drawn.text);
}

describe('the pause menu', () => {
  it('has a music and a sound effects slider that the arrow keys move in steps of ten percent', () => {
    const { menu, fired } = menuWith(false, true, 0.5, true);
    expect(texts(menu)).toEqual(expect.arrayContaining(['MUSIC', 'SFX']));
    menu.key('ArrowDown');
    menu.key('ArrowLeft');
    menu.key('ArrowLeft');
    menu.key('ArrowRight');
    menu.key('ArrowDown');
    menu.key('ArrowRight');
    menu.key('ArrowLeft');
    menu.key('Enter');
    expect(fired).toEqual(['music 0.4', 'music 0.3', 'music 0.4', 'effects 0.9']);
  });

  it('sets a volume from a press and a drag on the bar, and stops at the ends', () => {
    const { menu, fired } = menuWith(false, true, 0.5, true);
    const label = checkFit((ctx) => menu.draw(ctx)).texts.find((drawn) => drawn.text === 'MUSIC');
    if (!label) throw new Error('no MUSIC label');
    const y = label.y + 3;
    menu.pointer({ kind: 'down', x: 216 + 12 + 62 + 80, y });
    menu.pointer({ kind: 'move', x: 1000, y });
    menu.pointer({ kind: 'up', x: 1000, y });
    expect(fired.at(-1)).toBe('music 1');
    menu.pointer({ kind: 'down', x: 216 + 12 + 62 + 80, y });
    menu.pointer({ kind: 'move', x: 0, y });
    menu.pointer({ kind: 'up', x: 0, y });
    expect(fired.at(-1)).toBe('music 0');
    expect(fired).not.toContain('resume');
  });

  it('has Back to map only in a fight', () => {
    expect(texts(menuWith(false).menu)).not.toContain('BACK TO MAP');
    expect(texts(menuWith(true).menu)).toEqual(
      expect.arrayContaining([
        'PAUSED',
        'RESUME',
        'CRT SHADER',
        'REDUCED MOTION',
        'BACK TO MAP',
        'RESET DATA',
        'DEV BUILD',
      ]),
    );
  });

  it('has no row for the glow when nothing can change it', () => {
    expect(texts(menuWith(true, false).menu)).not.toContain('CRT SHADER');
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

  it('reads glow changes made outside the pause menu and toggles from that state', () => {
    setReducedMotion(false);
    const { menu, fired, setGlow } = menuWith(true);
    expect(texts(menu)).toContain('ON');
    setGlow(0);
    expect(texts(menu)).not.toContain('ON');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(fired).toEqual(['glow 0', 'glow 1']);
    expect(texts(menu)).toContain('ON');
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

  it('goes back to the map from the fourth row of a fight, after asking', () => {
    const { menu, fired } = menuWith(true);
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(fired).toEqual([]);
    expect(texts(menu)).toEqual(expect.arrayContaining(['ARE YOU SURE?', 'YES, LEAVE THE FIGHT', 'NEVERMIND']));
    menu.key('ArrowUp');
    menu.key('Enter');
    expect(fired).toEqual(['map']);
  });

  it('stays in the fight on Nevermind or Escape when asked about the map', () => {
    const { menu, fired } = menuWith(true);
    for (let i = 0; i < 3; i++) menu.key('ArrowDown');
    menu.key('Enter');
    menu.key('Enter');
    expect(texts(menu)).not.toContain('ARE YOU SURE?');
    menu.key('Enter');
    menu.key('Escape');
    expect(texts(menu)).not.toContain('ARE YOU SURE?');
    expect(fired).toEqual([]);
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

describe('the Credits row of the pause menu (D-105)', () => {
  it('is there only when the run gives it, sits above Reset Data and opens the credits', () => {
    expect(texts(menuWith(false).menu)).not.toContain('CREDITS');
    const opened: string[] = [];
    const menu = createPauseMenu({
      announcer: silent,
      inFight: () => false,
      onResume: () => undefined,
      onMap: () => undefined,
      onStartOver: () => undefined,
      onCredits: () => opened.push('credits'),
    });
    menu.open();
    const shown = texts(menu);
    expect(shown.indexOf('CREDITS')).toBeGreaterThan(-1);
    expect(shown.indexOf('CREDITS')).toBeLessThan(shown.indexOf('RESET DATA'));
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(opened).toEqual(['credits']);
  });
});

describe('the Report a bug row of the pause menu', () => {
  it('is in a fight in the place of Credits, and the menu stays on the screen', () => {
    const opened: string[] = [];
    let inFight = true;
    const level = () => 0.5;
    const noop = () => undefined;
    const menu = createPauseMenu({
      announcer: silent,
      inFight: () => inFight,
      onResume: noop,
      onMap: noop,
      onStartOver: noop,
      onCredits: () => opened.push('credits'),
      onReport: () => opened.push('report'),
      setGlow: noop,
      sound: { music: level, effects: level, setMusic: noop, setEffects: noop },
      dev: true,
    });
    menu.open();
    const report = checkFit((ctx) => menu.draw(ctx));
    const shown = report.texts.map((drawn) => drawn.text);
    expect(shown).toContain('REPORT A BUG');
    expect(shown).not.toContain('CREDITS');
    for (const drawn of report.texts) expect(drawn.y >= 0 && drawn.y + drawn.h <= 360, drawn.text).toBe(true);
    menu.key('ArrowUp');
    menu.key('ArrowUp');
    menu.key('Enter');
    expect(opened).toEqual(['report']);
    inFight = false;
    expect(texts(menu)).toContain('CREDITS');
    expect(texts(menu)).not.toContain('REPORT A BUG');
  });
});

describe('the play data switch of the pause menu', () => {
  it('is in the menu of the map only, and turns the data off and on', () => {
    let on = true;
    let inFight = false;
    const noop = () => undefined;
    const menu = createPauseMenu({
      announcer: silent,
      inFight: () => inFight,
      onResume: noop,
      onMap: noop,
      onStartOver: noop,
      playData: {
        on: () => on,
        set: (next) => {
          on = next;
        },
      },
    });
    menu.open();
    expect(texts(menu)).toContain('SEND PLAY DATA');
    menu.key('ArrowDown');
    menu.key('ArrowDown');
    menu.key('Enter');
    expect(on).toBe(false);
    menu.key('ArrowRight');
    expect(on).toBe(true);
    inFight = true;
    expect(texts(menu)).not.toContain('SEND PLAY DATA');
  });
});
