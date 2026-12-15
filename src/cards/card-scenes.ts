// The scene behind each card's character, shown on the card's screen. Owner: Cameron (aqua).

export const SCENE_W = 88;
export const SCENE_H = 48;

const URLS = import.meta.glob<string>('./scenes/*.png', { eager: true, import: 'default', query: '?url' });
const images = new Map<string, HTMLImageElement>();

function load(id: string): HTMLImageElement | undefined {
  const url = URLS[`./scenes/${id}.png`];
  if (!url || typeof Image === 'undefined') return undefined;
  let image = images.get(id);
  if (!image) {
    image = new Image();
    image.src = url;
    images.set(id, image);
  }
  return image;
}

export const sceneIds = (): string[] => Object.keys(URLS).map((path) => path.slice('./scenes/'.length, -'.png'.length));

/** Starts loading every scene, so the cards have them by the time they are drawn. */
export function preloadScenes(): void {
  for (const id of sceneIds()) load(id);
}

/** The scene of a card once its picture has loaded, else null. */
export function sceneFor(id: string): HTMLImageElement | null {
  const image = load(id);
  return image?.complete && image.naturalWidth > 0 ? image : null;
}
