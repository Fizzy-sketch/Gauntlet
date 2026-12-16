// For the developers: the world map shown bare, with no names, path or stops. The B key on the map and the Menu both switch it. Owner: Tony.
const KEY = 'gauntlet.dev.bare-map';
const watchers = new Set<(bare: boolean) => void>();

function load(): boolean {
  try {
    return import.meta.env.DEV && globalThis.localStorage?.getItem(KEY) === '1';
  } catch (error) {
    console.warn('The bare map setting could not be read.', error);
    return false;
  }
}

let bare = load();

export const bareMap = {
  get on(): boolean {
    return bare;
  },
  toggle(): boolean {
    bare = !bare;
    try {
      if (import.meta.env.DEV) globalThis.localStorage?.setItem(KEY, bare ? '1' : '0');
    } catch (error) {
      console.warn('The bare map setting could not be saved.', error);
    }
    for (const watcher of watchers) watcher(bare);
    return bare;
  },
  watch(watcher: (bare: boolean) => void): void {
    watchers.add(watcher);
  },
};
