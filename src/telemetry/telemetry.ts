// Anonymous gameplay telemetry for the funnel: fire-and-forget events to the collector Worker
// (gauntlet-collect). No PII, no IP, one random id per browser and one per run. A player can turn
// it off, a failed send never touches play, and it stays quiet off the published site.

const ENDPOINT = 'https://gauntlet-collect.fizzy-sketch.workers.dev/collect';
const PROD_HOST = 'fizzy-sketch.github.io';
const ANON_KEY = 'gauntlet.anon';
const OFF_KEY = 'gauntlet.telemetry.off';
const MAX_BATCH = 20;
const FLUSH_MS = 4000;

export interface GameEvent {
  readonly ev: 'run_start' | 'battle_end' | 'shop_visit' | 'run_end';
  readonly run_id: string;
  readonly [key: string]: unknown;
}

function local(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return local()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    local()?.setItem(key, value);
  } catch {
    // A browser that cannot store simply sends no stable id.
  }
}

function randomId(): string {
  try {
    return globalThis.crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function newRunId(): string {
  return randomId();
}

function anonId(): string {
  let id = read(ANON_KEY);
  if (!id) {
    id = randomId();
    write(ANON_KEY, id);
  }
  return id;
}

export function telemetryOff(): boolean {
  if (read(OFF_KEY) === '1') return true;
  try {
    return globalThis.navigator?.doNotTrack === '1';
  } catch {
    return false;
  }
}

export function setTelemetryOff(off: boolean): void {
  write(OFF_KEY, off ? '1' : '0');
}

function onProd(): boolean {
  try {
    return globalThis.location?.hostname === PROD_HOST;
  } catch {
    return false;
  }
}

let queue: GameEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function send(events: readonly GameEvent[]): void {
  const body = JSON.stringify(events);
  try {
    const beacon = globalThis.navigator?.sendBeacon;
    if (beacon) {
      beacon.call(globalThis.navigator, ENDPOINT, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
      return;
    }
  } catch {
    // Fall through to fetch.
  }
  try {
    void globalThis
      .fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true })
      .catch(() => undefined);
  } catch {
    // No fetch, no telemetry: the game does not care.
  }
}

export function flush(): void {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  if (queue.length === 0) return;
  const batch = queue;
  queue = [];
  send(batch);
}

export function track(event: GameEvent): void {
  if (!onProd() || telemetryOff()) return;
  queue.push({ ts: Date.now(), anon_id: anonId(), ...event });
  if (queue.length >= MAX_BATCH) {
    flush();
    return;
  }
  if (timer === null) timer = setTimeout(flush, FLUSH_MS);
}

try {
  globalThis.addEventListener?.('pagehide', flush);
  globalThis.addEventListener?.('visibilitychange', () => {
    try {
      if (globalThis.document?.visibilityState === 'hidden') flush();
    } catch {
      // No document to watch: the timer flushes instead.
    }
  });
} catch {
  // No event target (tests, workers): the timer flushes instead.
}
