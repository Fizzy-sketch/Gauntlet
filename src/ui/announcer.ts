// The hidden live text region that repeats game events for screen readers (DESIGN.md, D-33). Owner: Cameron (lead).
const MAX_LINES = 20;

export interface Announcer {
  say(sentence: string): void;
  remove(): void;
}

export function createAnnouncer(beside: HTMLElement): Announcer {
  const region = document.createElement('div');
  region.setAttribute('role', 'log');
  region.setAttribute('aria-live', 'polite');
  Object.assign(region.style, {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  });
  beside.insertAdjacentElement('afterend', region);
  return {
    say(sentence) {
      const line = document.createElement('p');
      line.textContent = sentence;
      region.append(line);
      while (region.childElementCount > MAX_LINES) region.firstElementChild?.remove();
    },
    remove() {
      region.remove();
    },
  };
}
