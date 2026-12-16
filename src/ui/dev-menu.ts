// The stand-in Menu: a rough list of the game and the preview pages, for moving through the dev demo. Owner: Cameron (lead).
import tokens from '../../design/tokens.json';

export interface MenuLink {
  readonly label: string;
  readonly href: string;
  readonly current: boolean;
}

export interface MenuScreen {
  readonly id: string;
  readonly label: string;
}

export interface DevMenuOptions {
  readonly root: string;
  readonly here: string;
  readonly screens?: readonly MenuScreen[];
  readonly onScreen?: (id: string) => void;
}

export interface DevMenu {
  setScreen(id: string): void;
  addRow(title: string): HTMLElement;
  remove(): void;
}

const C = tokens.colors;
const S = tokens.spacing;
const GAME = 'game';
const OWN_AREA = 'ui';
const PART_PAGES = import.meta.env.DEV ? Object.keys(import.meta.glob('../*/preview.html')) : [];
const CSS = `
.g-menu { position: fixed; top: ${S.md}px; left: ${S.md}px; z-index: 1; max-width: calc(100vw - ${S.lg}px);
  font: 1rem/1.4 system-ui, sans-serif; color: ${C.text}; }
.g-menu summary, .g-menu button, .g-menu a { display: inline-block; font: inherit; color: ${C['text-strong']};
  background: ${C['surface-raised']}; border: 1px solid ${C.ink}; border-bottom-width: 3px;
  padding: ${S.sm}px ${S.md}px; text-decoration: none; cursor: pointer; }
.g-menu summary { list-style: none; width: max-content; }
.g-menu nav { margin-top: ${S.sm}px; padding: ${S.md}px; background: ${C.surface}; border: 1px solid ${C.ink}; }
.g-menu h2 { margin: ${S.md}px 0 ${S.sm}px; font-size: 0.85rem; font-weight: normal; color: ${C['text-muted']}; }
.g-menu p { margin: 0; color: ${C['text-muted']}; }
.g-menu .g-row { display: flex; flex-wrap: wrap; gap: ${S.sm}px; }
.g-menu [aria-current="page"], .g-menu [aria-pressed="true"] { background: ${C.primary}; color: ${C.ink}; }
.g-menu :focus-visible { outline: 2px solid ${C['text-strong']}; outline-offset: 2px; }
`;

export function menuLinks(partPaths: readonly string[], root: string, here: string): MenuLink[] {
  const areas = partPaths.map((path) => path.split('/').at(-2) ?? '').map((area) => (area === '.' ? OWN_AREA : area));
  const parts = [...new Set(areas)].sort().map((area) => ({
    label: area,
    href: `${root}src/${area}/preview.html`,
    current: area === here,
  }));
  return [{ label: GAME, href: root, current: here === GAME }, ...parts];
}

function row(nav: HTMLElement, title: string): HTMLElement {
  const heading = document.createElement('h2');
  heading.textContent = title;
  const items = document.createElement('div');
  items.className = 'g-row';
  nav.append(heading, items);
  return items;
}

export function mountDevMenu(options: DevMenuOptions): DevMenu {
  const style = document.createElement('style');
  style.textContent = CSS;
  const menu = document.createElement('details');
  menu.className = 'g-menu';
  const summary = document.createElement('summary');
  summary.textContent = 'Menu';
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Screens and pages');
  const note = document.createElement('p');
  note.textContent = 'Stand-in menu, until the game has a start screen.';
  nav.append(note);

  const buttons = new Map<string, HTMLButtonElement>();
  const setScreen = (id: string) => {
    for (const [buttonId, button] of buttons) {
      if (buttonId === id) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  };
  if (options.screens?.length) {
    const items = row(nav, 'Screens of this page');
    for (const screen of options.screens) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = screen.label;
      button.addEventListener('click', () => {
        setScreen(screen.id);
        menu.open = false;
        options.onScreen?.(screen.id);
      });
      buttons.set(screen.id, button);
      items.append(button);
    }
  }

  const pages = row(nav, 'Pages');
  for (const link of menuLinks(PART_PAGES, options.root, options.here)) {
    const anchor = document.createElement('a');
    anchor.href = link.href;
    anchor.textContent = link.label;
    if (link.current) anchor.setAttribute('aria-current', 'page');
    pages.append(anchor);
  }

  menu.append(summary, nav);
  document.head.append(style);
  document.body.append(menu);
  return {
    setScreen,
    addRow: (title) => row(nav, title),
    remove() {
      style.remove();
      menu.remove();
    },
  };
}
