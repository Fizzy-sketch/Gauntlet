// Checks of the deck and menu keys of a top bar, on the shop. Owner: Cameron (lead).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createShopScreen } from '../shop/shop-screen';
import { BAR_H, BAR_WELL, createBarKeys } from './bar-keys';

const noop = () => undefined;

function shopWith(fired: string[]) {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({}) }) });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
  return createShopScreen({
    seed: 1,
    onLeave: noop,
    onDeck: () => fired.push('deck'),
    onMenu: () => fired.push('menu'),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('the keys of a top bar', () => {
  it('fire on the release, from the whole height of the bar, with the well left of them', () => {
    const fired: string[] = [];
    const keys = createBarKeys({ onDeck: () => fired.push('deck'), onMenu: () => fired.push('menu') });
    expect(keys.pointer({ kind: 'down', x: 586, y: 0 })).toBe(true);
    expect(fired).toEqual([]);
    keys.pointer({ kind: 'up', x: 586, y: 0 });
    keys.pointer({ kind: 'down', x: 624, y: BAR_H + 1 });
    keys.pointer({ kind: 'up', x: 624, y: BAR_H + 1 });
    expect(fired).toEqual(['deck', 'menu']);
    expect(keys.pointer({ kind: 'move', x: BAR_WELL.x + 10, y: 8 })).toBe(false);
    expect(keys.pointer({ kind: 'move', x: BAR_WELL.x + BAR_WELL.w - 1, y: 8 })).toBe(false);
  });

  it('fire nothing when the pointer leaves the key before the release', () => {
    const fired: string[] = [];
    const keys = createBarKeys({ onDeck: () => fired.push('deck'), onMenu: () => fired.push('menu') });
    keys.pointer({ kind: 'down', x: 624, y: 10 });
    keys.pointer({ kind: 'up', x: 300, y: 150 });
    expect(fired).toEqual([]);
  });
});

describe('the shop', () => {
  it('opens the deck and the pause menu from its top bar', () => {
    const fired: string[] = [];
    const shop = shopWith(fired);
    shop.pointer?.({ kind: 'down', x: 586, y: 8 });
    shop.pointer?.({ kind: 'up', x: 586, y: 8 });
    shop.pointer?.({ kind: 'down', x: 624, y: 8 });
    shop.pointer?.({ kind: 'up', x: 624, y: 8 });
    expect(fired).toEqual(['deck', 'menu']);
  });

  it('opens them with D, P and Escape, and leaves the other keys alone', () => {
    const fired: string[] = [];
    const shop = shopWith(fired);
    expect(shop.key?.('d')).toBe(true);
    expect(shop.key?.('P')).toBe(true);
    expect(shop.key?.('Escape')).toBe(true);
    expect(shop.key?.('Enter')).toBe(false);
    expect(fired).toEqual(['deck', 'menu', 'menu']);
  });

  it('has no such keys without a run to open them', () => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({}) }) });
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    const shop = createShopScreen({ seed: 1, onLeave: noop });
    expect(shop.key?.('d')).toBe(false);
    expect(shop.key?.('Escape')).toBe(false);
  });
});
