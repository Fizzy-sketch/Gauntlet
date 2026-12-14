// For the developers: the world map shown bare, with no names, path or stops. The B key on the map and the Menu both switch it. Owner: Tony.
const watchers = new Set<(bare: boolean) => void>();
let bare = false;

export const bareMap = {
  get on(): boolean {
    return bare;
  },
  toggle(): boolean {
    bare = !bare;
    for (const watcher of watchers) watcher(bare);
    return bare;
  },
  watch(watcher: (bare: boolean) => void): void {
    watchers.add(watcher);
  },
};
