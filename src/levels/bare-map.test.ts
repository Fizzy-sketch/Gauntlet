import { afterEach, expect, it, vi } from 'vitest';

const openMap = async () => {
  vi.resetModules();
  return (await import('./bare-map')).bareMap;
};

afterEach(() => vi.unstubAllGlobals());

it('restores both bare and normal map choices after a reload', async () => {
  const values = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  const map = await openMap();
  expect(map.on).toBe(false);
  expect(map.toggle()).toBe(true);
  const reloaded = await openMap();
  expect(reloaded.on).toBe(true);
  expect(reloaded.toggle()).toBe(false);
  expect((await openMap()).on).toBe(false);
});

it('can toggle the map even when storage is blocked', async () => {
  const blocked = () => {
    throw new Error('Storage blocked');
  };
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
  const map = await openMap();
  expect(map.on).toBe(false);
  expect(map.toggle()).toBe(true);
  expect(map.on).toBe(true);
});
