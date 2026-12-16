// The scene behind each card's character, shown on the card's screen. Owner: Cameron (aqua).

export const SCENE_W = 88;
export const SCENE_H = 48;

const URLS = import.meta.glob<string>(
  ['./scenes/*.png', './portraits/*.png', './portraits/small/*.png', './portraits/mini/*.png'],
  {
    eager: true,
    import: 'default',
    query: '?url',
  },
);
const images = new Map<string, HTMLImageElement>();

function loadPath(path: string): HTMLImageElement | undefined {
  const url = URLS[path];
  if (!url || typeof Image === 'undefined') return undefined;
  let image = images.get(path);
  if (!image) {
    image = new Image();
    image.src = url;
    images.set(path, image);
  }
  return image;
}

const load = (id: string) => loadPath(`./scenes/${id}.png`);
const ready = (image: HTMLImageElement | undefined) => (image?.complete && image.naturalWidth > 0 ? image : null);

const idsIn = (folder: string): string[] =>
  Object.keys(URLS)
    .filter((path) => path.startsWith(folder) && !path.slice(folder.length).includes('/'))
    .map((path) => path.slice(folder.length, -'.png'.length));

export const sceneIds = (): string[] => idsIn('./scenes/');
export const portraitIds = (): string[] => idsIn('./portraits/');

export function preloadScenes(): void {
  for (const path of Object.keys(URLS)) loadPath(path);
}

export type CardPicture = 'scene' | 'big' | 'small' | 'mini';

const pathOf = (id: string, picture: CardPicture): string =>
  picture === 'scene'
    ? `./scenes/${id}.png`
    : picture === 'big'
      ? `./portraits/${id}.png`
      : `./portraits/${picture}/${id}.png`;

/** Loads these pictures of these cards only. The check it returns is true once each is decoded or has failed (D-89). */
export function preloadCards(ids: Iterable<string>, pictures: readonly CardPicture[]): () => boolean {
  let waiting = 0;
  for (const id of new Set(ids)) {
    for (const picture of pictures) {
      const image = loadPath(pathOf(id, picture));
      if (!image) continue;
      waiting += 1;
      const done = () => {
        waiting -= 1;
      };
      image.decode().then(done, done);
    }
  }
  return () => waiting === 0;
}

/** The cut-out Higgsfield picture of a card's character at 2x detail once loaded, else null: big, fight or reel size. */
export function portraitFor(id: string, size: 'big' | 'small' | 'mini' = 'big'): HTMLImageElement | null {
  return ready(loadPath(size === 'big' ? `./portraits/${id}.png` : `./portraits/${size}/${id}.png`));
}

/** The scene of a card once its picture has loaded, else null. */
export function sceneFor(id: string): HTMLImageElement | null {
  return ready(load(id));
}
