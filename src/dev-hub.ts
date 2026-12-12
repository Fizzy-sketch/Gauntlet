// The dev hub: buttons to every screen of the game and every preview page, with the page shown below. Dev server only. Shared file.
// A screen comes from src/screens.ts. A preview page is found by its name: src/<area>/preview.html.
import { SCREENS } from './screens';

interface Page {
  readonly id: string;
  readonly label: string;
  readonly owner: string;
  readonly game: boolean;
  address(): string;
}

const SHORT = 2;
const previews = Object.keys(import.meta.glob('./*/preview.html'));

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`${selector} is missing from the page`);
  return found;
}

const frame = need<HTMLIFrameElement>('#page');
const won = need<HTMLInputElement>('#won');
const crt = need<HTMLInputElement>('#crt');
const alone = need<HTMLAnchorElement>('#alone');
const owner = need<HTMLElement>('#owner');

const titled = (word: string): string =>
  word.length <= SHORT ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1);

const pages: readonly Page[] = [
  ...Object.entries(SCREENS).map(([id, entry]) => ({
    id: `game/${id}`,
    label: entry.label,
    owner: entry.owner,
    game: true,
    address() {
      const query = new URLSearchParams({ screen: id, crt: crt.checked ? '1' : '0' });
      if (id === 'run') query.set('at', String(Math.max(0, Number(won.value) || 0)));
      return `./?${query}`;
    },
  })),
  ...previews.map((path) => {
    const area = path.split('/')[1] ?? '';
    return {
      id: `part/${area}`,
      label: titled(area),
      owner: `src/${area}`,
      game: false,
      address: () => `./src/${area}/preview.html`,
    };
  }),
];

const buttons = new Map<string, HTMLButtonElement>();
let shown: Page | undefined;

function show(page: Page): void {
  shown = page;
  for (const [id, button] of buttons) {
    if (id === page.id) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  for (const el of document.querySelectorAll<HTMLElement>('.only-game')) el.hidden = !page.game;
  for (const el of document.querySelectorAll<HTMLElement>('.only-run')) el.hidden = page.id !== 'game/run';
  owner.textContent = page.game ? `Screen of ${page.owner}` : `Preview page of ${page.owner}`;
  frame.src = page.address();
  frame.title = page.label;
  alone.href = page.address();
  history.replaceState(null, '', `#${page.id}`);
}

for (const page of pages) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = page.label;
  button.addEventListener('click', () => show(page));
  buttons.set(page.id, button);
  need<HTMLElement>(page.game ? '#game-buttons' : '#part-buttons').append(button);
}

const again = (): void => {
  if (shown) show(shown);
};
won.addEventListener('change', again);
crt.addEventListener('change', again);
need<HTMLButtonElement>('#reload').addEventListener('click', again);
frame.addEventListener('load', () => frame.contentWindow?.focus());

const first = pages.find((page) => page.id === location.hash.slice(1)) ?? pages[0];
if (first) show(first);
