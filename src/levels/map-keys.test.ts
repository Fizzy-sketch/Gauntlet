// Checks of the keyboard focus of the world map (DESIGN.md, D-99). Owner: Cameron (lead).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWorldMap } from './world-map';

function mapWith(fired: string[], shop = true, unlocked = true, position = 3) {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
  vi.stubGlobal('Image', class {});
  const map = createWorldMap({
    announcer: { say: () => undefined, remove: () => undefined },
    position: () => position,
    unlocked,
    cookies: () => 0,
    onEnter: (_stop, index) => fired.push(`fight ${index}`),
    onNewRun: () => fired.push('new run'),
    onDeck: () => fired.push('deck'),
    onMenu: () => fired.push('menu'),
    ...(shop ? { onShop: () => fired.push('shop') } : {}),
  });
  map.arrive(position);
  return map;
}

function press(map: ReturnType<typeof mapWith>, ...keys: string[]): void {
  for (const key of keys) expect(map.key?.(key), key).toBe(true);
}

afterEach(() => vi.unstubAllGlobals());

describe('the keys of the world map', () => {
  it('select a battle with Left and Right, and enter it with Enter', () => {
    const fired: string[] = [];
    const map = mapWith(fired);
    press(map, 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Enter');
    expect(fired).toEqual(['fight 4']);
  });

  it('go up to the deck key and the menu key, and Left and Right go between the two', () => {
    const fired: string[] = [];
    const map = mapWith(fired);
    press(map, 'ArrowUp', 'Enter', 'ArrowRight', 'Enter', 'ArrowUp', 'ArrowLeft', ' ');
    expect(fired).toEqual(['deck', 'menu', 'deck']);
  });

  it('go down to the shop and then to the Enter key, and stop there', () => {
    const fired: string[] = [];
    const map = mapWith(fired);
    press(map, 'ArrowDown');
    expect(map.shopFocused()).toBe(true);
    press(map, 'Enter', 'ArrowDown', 'ArrowDown');
    expect(map.shopFocused()).toBe(false);
    press(map, 'ArrowRight', 'Enter');
    expect(fired).toEqual(['shop', 'fight 4']);
  });

  it('go back to the battles with Left and Right from the shop, and with Up from the Enter key', () => {
    const fired: string[] = [];
    const map = mapWith(fired);
    press(map, 'ArrowDown', 'ArrowLeft');
    expect(map.shopFocused()).toBe(false);
    press(map, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter');
    expect(fired).toEqual(['fight 2', 'deck']);
  });

  it('have no stop for a shop that the map does not have', () => {
    const fired: string[] = [];
    const map = mapWith(fired, false);
    press(map, 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'Enter');
    expect(map.shopFocused()).toBe(false);
    expect(fired).toEqual(['deck']);
  });

  it('put the focus back on the battles after a press of the pointer', () => {
    const fired: string[] = [];
    const map = mapWith(fired);
    press(map, 'ArrowUp');
    map.pointer?.({ kind: 'down', x: 2, y: 100 });
    press(map, 'Enter');
    expect(fired).toEqual(['fight 3']);
  });

  it('stop at the next fight in the built game, and enter a won battle to fight it again', () => {
    const fired: string[] = [];
    const map = mapWith(fired, true, false);
    press(map, 'ArrowRight', 'ArrowRight', 'Enter', 'ArrowLeft', 'ArrowLeft', 'Enter');
    expect(fired).toEqual(['fight 3', 'fight 1']);
  });

  it('start a new run from the world boss of a run that is won, and fight a battle before it again', () => {
    const fired: string[] = [];
    const map = mapWith(fired, true, false, 99);
    press(map, 'Enter', 'ArrowLeft', 'Enter');
    expect(fired[0]).toBe('new run');
    expect(fired[1]).toMatch(/^fight \d+$/);
    expect(fired).toHaveLength(2);
  });

  it('take no press on a stop past the next fight in the built game, and take one on a won stop', () => {
    const fired: string[] = [];
    const map = mapWith(fired, true, false);
    map.pointer?.({ kind: 'down', ...map.spot(5) });
    press(map, 'Enter');
    map.pointer?.({ kind: 'down', ...map.spot(1) });
    press(map, 'Enter');
    expect(fired).toEqual(['fight 3', 'fight 1']);
  });
});
