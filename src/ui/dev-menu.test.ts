import { describe, expect, it } from 'vitest';
import { menuLinks } from './dev-menu';

const PAGES = ['../ui/preview.html', '../cards/preview.html', '../shop/preview.html', '../levels/preview.html'];

describe('menuLinks', () => {
  it('puts the game first, then one link for each preview page in name order', () => {
    const links = menuLinks(PAGES, '../../', 'ui');
    expect(links.map((link) => link.label)).toEqual(['game', 'cards', 'levels', 'shop', 'ui']);
    expect(links[0]?.href).toBe('../../');
    expect(links[1]?.href).toBe('../../src/cards/preview.html');
  });

  it('marks only the page the player is on', () => {
    const links = menuLinks(PAGES, '../../', 'ui');
    expect(links.filter((link) => link.current).map((link) => link.label)).toEqual(['ui']);
  });

  it('marks the game when the menu is on the game page', () => {
    const links = menuLinks(PAGES, './', 'game');
    expect(links[0]).toEqual({ label: 'game', href: './', current: true });
    expect(links[4]?.href).toBe('./src/ui/preview.html');
  });

  it('reads a page in the folder of the menu as the ui page', () => {
    const links = menuLinks(['./preview.html', '../shop/preview.html'], '../../', 'ui');
    expect(links.map((link) => link.label)).toEqual(['game', 'shop', 'ui']);
    expect(links[2]).toEqual({ label: 'ui', href: '../../src/ui/preview.html', current: true });
  });

  it('shows only the game when there are no preview pages, as in the build', () => {
    expect(menuLinks([], './', 'game')).toHaveLength(1);
  });
});
