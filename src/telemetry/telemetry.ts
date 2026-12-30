// Anonymous gameplay telemetry for the funnel: fire-and-forget events to the collector Worker
// (gauntlet-collect). No PII, no IP, one random id per browser and one per run. A player can turn
// it off, a failed send never touches play, and it stays quiet off the published site.

const ENDPOINT = 'https://gauntlet-collect.fizzy-sketch.workers.dev/collect';
const PROD_HOST = 'fizzy-sketch.github.io';
const ANON_KEY = 'gauntlet.anon';
const RUN_KEY = 'gauntlet.run';
const OFF_KEY = 'gauntlet.telemetry.off';
const MAX_BATCH = 20;
const FLUSH_MS = 4000;
const ERRORS_KEPT = 3;
const ERROR_CHARS = 160;

export interface GameEvent {
  readonly ev:
    | 'game_open'
    | 'run_start'
    | 'battle_start'
    | 'battle_leave'
    | 'battle_end'
    | 'shop_visit'
    | 'shop_leave'
    | 'run_end'
    | 'feedback'
    | 'bug_report';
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

// The id of the saved run, so a run that goes on after a reload keeps its id.
export function keepRunId(id: string): void {
  write(RUN_KEY, id);
}

export function keptRunId(): string | null {
  return read(RUN_KEY);
}

// What the page is played on. A small or a touch screen is a likely reason to stop early.
export function device(): { readonly touch: boolean; readonly w: number; readonly h: number } {
  const { matchMedia, innerWidth, innerHeight } = globalThis;
  return {
    touch: matchMedia?.('(pointer: coarse)').matches ?? false,
    w: innerWidth ?? 0,
    h: innerHeight ?? 0,
  };
}

// The hash in the name of the built script: it tells which release a report comes from.
export function buildId(): string {
  return /index-([\w-]+)\.js/.exec(import.meta.url)?.[1] ?? 'dev';
}

let errors: readonly string[] = [];

function keepError(message: unknown): void {
  errors = [...errors, String(message).slice(0, ERROR_CHARS)].slice(-ERRORS_KEPT);
}

// What a bug report adds about the page: the release, the browser, the screen and the last script errors.
export function pageState(): Record<string, unknown> {
  return { build: buildId(), ...device(), browser: globalThis.navigator?.userAgent?.slice(0, 200) ?? '', errors };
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

// Sends what a player wrote, and tells if it arrived. The player asked for this send, so it goes out with the
// telemetry off too, but then without the id of the browser.
export async function submit(event: GameEvent): Promise<boolean> {
  if (import.meta.env.DEV && !onProd()) {
    console.info('Not sent from the dev server:', event);
    return true;
  }
  if (!onProd()) return false;
  flush();
  const id = telemetryOff() ? {} : { anon_id: anonId() };
  try {
    const answer = await globalThis.fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ts: Date.now(), ...id, ...event }),
    });
    return answer.ok;
  } catch {
    return false;
  }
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
  globalThis.addEventListener?.('error', (event) => keepError(event.message));
  globalThis.addEventListener?.('unhandledrejection', (event) => keepError(event.reason));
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
