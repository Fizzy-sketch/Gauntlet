// Telemetry client checks. Owner: Tony.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  errorLine,
  firstTelling,
  flush,
  keepRunId,
  keptRunId,
  newRunId,
  setTelemetryOff,
  submit,
  telemetryOff,
  track,
} from './telemetry';

function memory(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => void entries.set(key, String(value)),
    removeItem: (key) => void entries.delete(key),
    key: (index) => [...entries.keys()][index] ?? null,
  };
}

const PROD = { hostname: 'fizzy-sketch.github.io' } as Location;
const OFFSITE = { hostname: 'localhost' } as Location;

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubGlobal('localStorage', memory());
  vi.stubGlobal('location', PROD);
  fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('navigator', {} as Navigator);
});

afterEach(() => {
  flush();
  vi.unstubAllGlobals();
});

function body(call: number): Array<Record<string, unknown>> {
  return JSON.parse(fetchMock.mock.calls[call]?.[1]?.body as string);
}

describe('telemetry', () => {
  it('batches queued events into one request on flush', () => {
    track({ ev: 'run_start', run_id: 'r1', difficulty: 'normal' });
    track({ ev: 'battle_end', run_id: 'r1', battle: 'b1', result: 'win' });
    expect(fetchMock).not.toHaveBeenCalled();
    flush();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const sent = body(0);
    expect(sent).toHaveLength(2);
    expect(sent[0]?.ev).toBe('run_start');
    expect(sent[0]?.anon_id).toBeTruthy();
    expect(typeof sent[0]?.ts).toBe('number');
  });

  it('sends nothing when turned off', () => {
    setTelemetryOff(true);
    expect(telemetryOff()).toBe(true);
    track({ ev: 'run_start', run_id: 'r1' });
    flush();
    expect(fetchMock).not.toHaveBeenCalled();
    setTelemetryOff(false);
  });

  it('stays on until the player turns it off, and says so once', () => {
    vi.stubGlobal('navigator', { doNotTrack: '1' } as Navigator);
    expect(telemetryOff()).toBe(false);
    expect([firstTelling(), firstTelling()]).toEqual([true, false]);
  });

  it('gives an error with its places in the script and without the address of the site', () => {
    const error = new Error('no card');
    error.stack =
      'Error: no card\n at play (https://x.io/G/assets/index-Ab_1.js:12:345)\n at https://x.io/a/index-Ab_1.js:9:8';
    expect(errorLine(error)).toBe('no card at index-Ab_1.js:12:345 at index-Ab_1.js:9:8');
    expect(errorLine('plain')).toBe('plain');
  });

  it('sends nothing off the published site', () => {
    vi.stubGlobal('location', OFFSITE);
    track({ ev: 'run_start', run_id: 'r1' });
    flush();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps one stable anonymous id across events', () => {
    track({ ev: 'run_start', run_id: 'r1' });
    track({ ev: 'run_start', run_id: 'r2' });
    flush();
    const sent = body(0);
    expect(sent[0]?.anon_id).toBe(sent[1]?.anon_id);
  });

  it('tells if a report arrived', async () => {
    expect(await submit({ ev: 'bug_report', run_id: 'r1', note: 'stuck' })).toBe(true);
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toMatchObject({ ev: 'bug_report', note: 'stuck' });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect(await submit({ ev: 'feedback', run_id: 'r1', answer: 'yes' })).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    expect(await submit({ ev: 'feedback', run_id: 'r1', answer: 'yes' })).toBe(false);
  });

  it('sends a report with the telemetry off, without the id of the browser', async () => {
    setTelemetryOff(true);
    expect(await submit({ ev: 'feedback', run_id: 'r1', answer: 'no' })).toBe(true);
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).not.toHaveProperty('anon_id');
  });

  it('keeps the id of the saved run', () => {
    expect(keptRunId()).toBeNull();
    keepRunId('r1');
    expect(keptRunId()).toBe('r1');
  });

  it('gives a fresh run id each call', () => {
    expect(newRunId()).not.toBe(newRunId());
  });
});
