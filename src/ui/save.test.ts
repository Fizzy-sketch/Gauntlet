// Saved progress checks. Owner: Cameron (lead).
import { describe, expect, it } from 'vitest';
import {
  clearProgress,
  createSaveStore,
  type Progress,
  type ProgressLimits,
  readProgress,
  SAVE_KEY,
  type SaveStorage,
  seal,
  unseal,
} from './save';

const subtle = globalThis.crypto.subtle;
const LIMITS: ProgressLimits = {
  stops: ['stop-1', 'stop-2', 'stop-3'],
  isCard: (id) => id === 'card-a' || id === 'card-b',
};
const PROGRESS: Progress = {
  position: 2,
  cookies: 135,
  pity: 3,
  owned: { 'card-a': { count: 2, foil: true } },
  shelf: ['card-b', null, 'card-a'],
  paid: ['stop-1', 'stop-2'],
};

function memory(): SaveStorage & { entries: Map<string, string> } {
  const entries = new Map<string, string>();
  return {
    entries,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => void entries.set(key, value),
    removeItem: (key) => void entries.delete(key),
  };
}

function saved(storage: { entries: Map<string, string> }): string {
  const entry = storage.entries.get(SAVE_KEY);
  if (entry === undefined) throw new Error('Nothing was saved');
  return entry;
}

describe('the seal', () => {
  it('gives the text back', async () => {
    expect(await unseal(await seal('fights won: 2', subtle), subtle)).toBe('fights won: 2');
  });

  it('does not show the text', async () => {
    const sealed = await seal(JSON.stringify(PROGRESS), subtle);
    expect(sealed).not.toContain('cookies');
    expect(atob(sealed.slice(sealed.indexOf('.') + 1))).not.toContain('cookies');
  });

  it('is different each time, so two saves cannot be compared', async () => {
    expect(await seal('same', subtle)).not.toBe(await seal('same', subtle));
  });

  it('rejects an entry with any character changed', async () => {
    const sealed = await seal(JSON.stringify(PROGRESS), subtle);
    for (const at of [3, Math.floor(sealed.length / 2), sealed.length - 3]) {
      const swapped = sealed[at] === 'A' ? 'B' : 'A';
      expect(await unseal(sealed.slice(0, at) + swapped + sealed.slice(at + 1), subtle), `character ${at}`).toBeNull();
    }
  });

  it('rejects text that is not a sealed entry', async () => {
    for (const text of ['', 'g1.', 'g1.!!!', 'g1.AAAA', JSON.stringify(PROGRESS), btoa(JSON.stringify(PROGRESS))]) {
      expect(await unseal(text, subtle), text).toBeNull();
    }
  });
});

describe('readProgress', () => {
  const read = (change: Record<string, unknown>) => readProgress({ version: 1, ...PROGRESS, ...change }, LIMITS);

  it('reads progress that fits the game', () => {
    expect(read({})).toEqual(PROGRESS);
  });

  it('reads the deck the player chose, and a save from before there was one', () => {
    expect(read({ deck: ['card-a', 'card-a', 'card-b'] })?.deck).toEqual(['card-a', 'card-a', 'card-b']);
    expect(read({})?.deck).toBeUndefined();
  });

  it('rejects values the game cannot reach', () => {
    const bad: Record<string, unknown>[] = [
      { version: 2 },
      { position: 4 },
      { position: -1 },
      { position: 1.5 },
      { cookies: -5 },
      { cookies: '999' },
      { cookies: Number.POSITIVE_INFINITY },
      { pity: null },
      { owned: { 'card-x': { count: 1, foil: false } } },
      { owned: { 'card-a': { count: 0, foil: false } } },
      { owned: { 'card-a': { count: 1 } } },
      { owned: [] },
      { shelf: ['card-x'] },
      { shelf: Array(17).fill(null) },
      { paid: ['stop-9'] },
      { paid: ['stop-1', 'stop-1'] },
      { orb: null },
      { orb: { claimed: 'easy', asked: [] } },
      { orb: { claimed: ['easy', 'easy'], asked: [] } },
      { orb: { claimed: [], asked: [7] } },
      { orb: { claimed: [] } },
      { orb: { claimed: [], asked: [], tried: 'hard' } },
      { orb: { claimed: [], asked: [], tried: ['hard', 'hard'] } },
      { deck: ['card-x'] },
      { deck: 'card-a' },
      { deck: Array(65).fill('card-a') },
    ];
    for (const change of bad) expect(read(change), JSON.stringify(change)).toBeNull();
    expect(readProgress(null, LIMITS)).toBeNull();
    expect(readProgress('progress', LIMITS)).toBeNull();
  });

  it('reads the orb entry, and a save without one', () => {
    const orb = { claimed: ['easy'], asked: ['easy-phish', 'medium-ssh'] };
    expect(read({ orb })).toEqual({ ...PROGRESS, orb });
    expect(read({ orb: { claimed: [], asked: [] } })?.orb).toEqual({ claimed: [], asked: [] });
    const tried = { claimed: [], asked: ['hard-pfs'], tried: ['hard'] };
    expect(read({ orb: tried })?.orb).toEqual(tried);
    expect(read({})?.orb).toBeUndefined();
  });
});

describe('the save store', () => {
  it('loads what it saved', async () => {
    const storage = memory();
    expect(await createSaveStore(LIMITS, storage, subtle).save(PROGRESS)).toBe(true);
    expect(await createSaveStore(LIMITS, storage, subtle).load()).toEqual({ state: 'saved', progress: PROGRESS });
  });

  it('has nothing to load before the first save', async () => {
    expect(await createSaveStore(LIMITS, memory(), subtle).load()).toEqual({ state: 'empty' });
  });

  it('keeps the last of several saves', async () => {
    const storage = memory();
    const store = createSaveStore(LIMITS, storage, subtle);
    store.save(PROGRESS);
    store.save({ ...PROGRESS, cookies: 200 });
    await store.save({ ...PROGRESS, cookies: 300 });
    expect(await store.load()).toEqual({ state: 'saved', progress: { ...PROGRESS, cookies: 300 } });
  });

  it('starts fresh from an entry that was edited by hand', async () => {
    const storage = memory();
    const store = createSaveStore(LIMITS, storage, subtle);
    await store.save(PROGRESS);
    storage.entries.set(SAVE_KEY, `${saved(storage).slice(0, -6)}AAAAA=`);
    expect(await store.load()).toEqual({ state: 'unreadable' });
    storage.entries.set(SAVE_KEY, JSON.stringify({ version: 1, ...PROGRESS, cookies: 99999 }));
    expect(await store.load()).toEqual({ state: 'unreadable' });
  });

  it('starts fresh from a sealed entry that does not fit the game', async () => {
    const storage = memory();
    storage.entries.set(SAVE_KEY, await seal(JSON.stringify({ version: 1, ...PROGRESS, position: 99 }), subtle));
    expect(await createSaveStore(LIMITS, storage, subtle).load()).toEqual({ state: 'unreadable' });
  });

  it('drops an entry it could not read, so the player is told once', async () => {
    const storage = memory();
    storage.entries.set(SAVE_KEY, 'g1.not-a-save');
    const store = createSaveStore(LIMITS, storage, subtle);
    expect(await store.load()).toEqual({ state: 'unreadable' });
    expect(await store.load()).toEqual({ state: 'empty' });
  });

  it('forgets the progress when it is cleared', async () => {
    const storage = memory();
    const store = createSaveStore(LIMITS, storage, subtle);
    await store.save(PROGRESS);
    expect(clearProgress(storage)).toBe(true);
    expect(await store.load()).toEqual({ state: 'empty' });
  });

  it('plays on without saving when the browser has no storage or no crypto', async () => {
    const blocked: SaveStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('The storage is full');
      },
      removeItem: () => {
        throw new Error('The storage is blocked');
      },
    };
    expect(await createSaveStore(LIMITS, blocked, subtle).save(PROGRESS)).toBe(false);
    expect(await createSaveStore(LIMITS, null, subtle).save(PROGRESS)).toBe(false);
    expect(await createSaveStore(LIMITS, memory(), null).save(PROGRESS)).toBe(false);
    expect(await createSaveStore(LIMITS, null, subtle).load()).toEqual({ state: 'unavailable' });
    expect(await createSaveStore(LIMITS, memory(), null).load()).toEqual({ state: 'unavailable' });
    expect(clearProgress(blocked)).toBe(false);
    expect(clearProgress(null)).toBe(false);
  });
});
