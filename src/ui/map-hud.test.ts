// Map HUD checks. Owner: Cameron (lead).
import { describe, expect, it } from 'vitest';
import { checkFit } from './fit-check';
import { createMapHud, MAP_HUD, type MapHudView, type MapPip } from './map-hud';

const PIPS: MapPip[] = Array.from({ length: 21 }, (_, index) => ({
  kind: index === 20 ? 'boss' : index % 5 === 4 ? 'mini-boss' : 'battle',
  state: index < 7 ? 'cleared' : index === 7 ? 'current' : 'locked',
  field: 'moss',
  first: index % 5 === 0,
}));
const VIEW: MapHudView = {
  level: 'FIREWALL RIDGE',
  title: 'THE BREAK IN THE FIREWALL',
  pips: PIPS,
  selected: 7,
  enter: 'Fight world boss',
  focus: 'enter',
};

function hudWith(fired: string[]) {
  return createMapHud({
    cookies: () => 12345,
    onDeck: () => fired.push('deck'),
    onMenu: () => fired.push('menu'),
    onEnter: () => fired.push('enter'),
  });
}

function click(hud: ReturnType<typeof hudWith>, x: number, y: number): boolean {
  const down = hud.pointer({ kind: 'down', x, y });
  hud.pointer({ kind: 'up', x, y });
  return down;
}

describe('the map HUD', () => {
  it('shows the level, the battle and the key, with no text out of place', () => {
    const report = checkFit((ctx) => hudWith([]).draw(ctx, VIEW));
    const texts = report.texts.map((drawn) => drawn.text);
    expect(texts).toContain('FIREWALL RIDGE');
    expect(texts).toContain('THE BREAK IN THE FIREWALL');
    expect(texts).toContain('FIGHT WORLD BOSS');
    expect(report.overflows).toEqual([]);
  });

  it('has the Feedback key only when the map gives it, and it takes no press without it', () => {
    const fired: string[] = [];
    const without = hudWith(fired);
    expect(checkFit((ctx) => without.draw(ctx, VIEW)).texts.map((drawn) => drawn.text)).not.toContain('FEEDBACK');
    expect(click(without, 470, 8)).toBe(false);
    const noop = () => undefined;
    const hud = createMapHud({
      cookies: () => 12345,
      onDeck: noop,
      onMenu: noop,
      onEnter: noop,
      onFeedback: () => fired.push('feedback'),
    });
    const report = checkFit((ctx) => hud.draw(ctx, { ...VIEW, focus: 'feedback' }));
    expect(report.texts.map((drawn) => drawn.text)).toContain('FEEDBACK');
    expect(report.overflows).toEqual([]);
    click(hud, 470, 8);
    expect(fired).toEqual(['feedback']);
  });

  it('keeps its text out of the picture of the map', () => {
    const report = checkFit((ctx) => hudWith([]).draw(ctx, VIEW));
    for (const drawn of report.texts) {
      expect(drawn.y + drawn.h <= MAP_HUD.top || drawn.y >= MAP_HUD.bottom, drawn.text).toBe(true);
    }
  });

  it('opens the deck and the menu from the whole height of the bar, and enters from the key', () => {
    const fired: string[] = [];
    const hud = hudWith(fired);
    expect(click(hud, 586, 0)).toBe(true);
    expect(click(hud, 624, MAP_HUD.top - 1)).toBe(true);
    expect(click(hud, 556, 335)).toBe(true);
    expect(fired).toEqual(['deck', 'menu', 'enter']);
  });

  it('leaves a press on the map to the map, and fires nothing when the pointer leaves the key', () => {
    const fired: string[] = [];
    const hud = hudWith(fired);
    expect(click(hud, 300, 150)).toBe(false);
    hud.pointer({ kind: 'down', x: 624, y: 10 });
    hud.pointer({ kind: 'up', x: 300, y: 150 });
    expect(fired).toEqual([]);
  });
});
