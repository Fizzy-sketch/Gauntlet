// The saved progress of a run: one sealed entry in the storage of the browser (DESIGN.md, D-77). Owner: Cameron (lead).
import { type DifficultyId, isDifficultyId } from '../economy/difficulty';
// The seal is AES-GCM with a key that ships in the page, so SEAL_KEY is not a secret. It keeps a player from reading
// or editing the entry by hand. A player who reads the code can still forge one; a page with no server cannot stop that.

export interface OwnedCard {
  readonly count: number;
  readonly foil: boolean;
}

// The orb quiz: the tiers already paid, the questions already asked and the tiers tried since the last battle.
// An older save has none of it, or has no tried list.
export interface OrbProgress {
  readonly claimed: readonly string[];
  readonly asked: readonly string[];
  readonly tried?: readonly string[];
}

export interface Progress {
  readonly position: number;
  readonly cookies: number;
  readonly pity: number;
  readonly owned: Readonly<Record<string, OwnedCard>>;
  readonly shelf: readonly (string | null)[];
  readonly paid: readonly string[];
  readonly orb?: OrbProgress;
  // The cards the player chose for the deck. An older save has none, and the run then builds the deck itself.
  readonly deck?: readonly string[];
  // The difficulty picked for the run (D-102). A save made before it has none and plays with the numbers of the data files.
  readonly difficulty?: DifficultyId;
}

export interface ProgressLimits {
  readonly stops: readonly string[];
  isCard(id: string): boolean;
}

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

// "unreadable": an entry is there, but it does not open or does not fit the game. "unavailable": the browser cannot save.
export type Loaded =
  | { readonly state: 'saved'; readonly progress: Progress }
  | { readonly state: 'empty' | 'unreadable' | 'unavailable' };

export interface SaveStore {
  load(): Promise<Loaded>;
  save(progress: Progress): Promise<boolean>;
}

export const SAVE_KEY = 'gauntlet.save';
const VERSION = 1;
const PREFIX = `g${VERSION}.`;
const IV_BYTES = 12;
const MAX_SHELF = 16;
const MAX_ORB = 64;
const MAX_DECK = 64;
// biome-ignore format: 32 random bytes, kept as one block
const SEAL_KEY = new Uint8Array([
  22, 156, 56, 121, 145, 147, 10, 149, 252, 85, 234, 93, 162, 118, 182, 73,
  70, 145, 12, 241, 212, 174, 162, 252, 213, 207, 104, 10, 220, 168, 143, 226,
]);

const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readOwned(value: unknown, limits: ProgressLimits): Record<string, OwnedCard> | null {
  if (!isRecord(value)) return null;
  const owned: Record<string, OwnedCard> = {};
  for (const [id, entry] of Object.entries(value)) {
    if (!limits.isCard(id) || !isRecord(entry)) return null;
    const { count, foil } = entry;
    if (!isCount(count) || count < 1 || typeof foil !== 'boolean') return null;
    owned[id] = { count, foil };
  }
  return owned;
}

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.length <= MAX_ORB &&
  value.every((id) => typeof id === 'string' && id.length > 0 && id.length <= 64) &&
  new Set(value).size === value.length;

const isDeck = (value: unknown, limits: ProgressLimits): value is string[] =>
  Array.isArray(value) && value.length <= MAX_DECK && value.every((id) => typeof id === 'string' && limits.isCard(id));

// undefined: the save has no orb entry. null: it has one that does not fit.
function readOrb(value: unknown): OrbProgress | undefined | null {
  if (value === undefined) return undefined;
  if (!isRecord(value) || !isIdList(value.claimed) || !isIdList(value.asked)) return null;
  const { tried } = value;
  if (tried !== undefined && !isIdList(tried)) return null;
  return { claimed: value.claimed, asked: value.asked, ...(tried ? { tried } : {}) };
}

export function readProgress(value: unknown, limits: ProgressLimits): Progress | null {
  if (!isRecord(value) || value.version !== VERSION) return null;
  const { position, cookies, pity, shelf, paid } = value;
  if (!isCount(position) || position > limits.stops.length || !isCount(cookies) || !isCount(pity)) return null;
  const owned = readOwned(value.owned, limits);
  if (!owned || !Array.isArray(shelf) || shelf.length > MAX_SHELF || !Array.isArray(paid)) return null;
  const onShelf = shelf.every(
    (id): id is string | null => id === null || (typeof id === 'string' && limits.isCard(id)),
  );
  const stopsPaid = paid.every((id): id is string => typeof id === 'string' && limits.stops.includes(id));
  if (!onShelf || !stopsPaid || new Set(paid).size !== paid.length) return null;
  const orb = readOrb(value.orb);
  if (orb === null) return null;
  const { deck } = value;
  if (deck !== undefined && !isDeck(deck, limits)) return null;
  const { difficulty } = value;
  if (difficulty !== undefined && !isDifficultyId(difficulty)) return null;
  return {
    position,
    cookies,
    pity,
    owned,
    shelf,
    paid,
    ...(orb ? { orb } : {}),
    ...(deck ? { deck } : {}),
    ...(difficulty ? { difficulty } : {}),
  };
}

function sealKey(subtle: SubtleCrypto): Promise<CryptoKey> {
  return subtle.importKey('raw', SEAL_KEY, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function toBase64(bytes: Uint8Array): string {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> | null {
  try {
    return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

export async function seal(text: string, subtle: SubtleCrypto): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const data = await subtle.encrypt({ name: 'AES-GCM', iv }, await sealKey(subtle), new TextEncoder().encode(text));
  const bytes = new Uint8Array(IV_BYTES + data.byteLength);
  bytes.set(iv);
  bytes.set(new Uint8Array(data), IV_BYTES);
  return PREFIX + toBase64(bytes);
}

export async function unseal(sealed: string, subtle: SubtleCrypto): Promise<string | null> {
  const bytes = sealed.startsWith(PREFIX) ? fromBase64(sealed.slice(PREFIX.length)) : null;
  if (!bytes || bytes.length <= IV_BYTES) return null;
  try {
    const iv = bytes.subarray(0, IV_BYTES);
    const data = await subtle.decrypt({ name: 'AES-GCM', iv }, await sealKey(subtle), bytes.subarray(IV_BYTES));
    return new TextDecoder().decode(data);
  } catch {
    return null;
  }
}

function parse(text: string | null): unknown {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

// Reading localStorage throws when the browser blocks storage for the page.
function browserStorage(): SaveStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

// crypto.subtle is missing on a page that is not served over HTTPS or from localhost. Then nothing is saved.
export function createSaveStore(
  limits: ProgressLimits,
  storage: SaveStorage | null = browserStorage(),
  subtle: SubtleCrypto | null = globalThis.crypto?.subtle ?? null,
): SaveStore {
  let writes: Promise<boolean> = Promise.resolve(true);

  async function write(progress: Progress): Promise<boolean> {
    if (!storage || !subtle) return false;
    const sealed = await seal(JSON.stringify({ version: VERSION, ...progress }), subtle);
    try {
      storage.setItem(SAVE_KEY, sealed);
      return true;
    } catch {
      return false;
    }
  }

  return {
    async load() {
      if (!storage || !subtle) return { state: 'unavailable' };
      const sealed = storage.getItem(SAVE_KEY);
      if (sealed === null) return { state: 'empty' };
      const progress = readProgress(parse(await unseal(sealed, subtle)), limits);
      if (progress) return { state: 'saved', progress };
      clearProgress(storage);
      return { state: 'unreadable' };
    },
    save(progress) {
      writes = writes.then(() => write(progress));
      return writes;
    },
  };
}

export function clearProgress(storage: SaveStorage | null = browserStorage()): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}
