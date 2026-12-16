// Song data checks. Owner: unassigned (DESIGN.md O-8).
import { describe, expect, it } from 'vitest';
import levelsFile from '../levels/levels.json';
import { parseDrums, parseNotes, STEPS_PER_BAR, tokens } from './notation';
import { type Section, SONGS } from './songs';

const sections = SONGS.flatMap((song) => [
  ...[song.intro, song.loop].flatMap((section, i) =>
    section ? [{ name: `${song.id} ${i === 0 ? 'intro' : 'loop'}`, section }] : [],
  ),
  ...Object.entries(song.battleIntros ?? {}).map(([battle, section]) => ({ name: `${song.id} ${battle}`, section })),
]);
const channels = (section: Section) => Object.entries(section);

describe('songs', () => {
  it('has unique kebab-case ids', () => {
    const ids = SONGS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
  });

  it('fills every bar with exactly one bar of steps', () => {
    for (const { name, section } of sections) {
      for (const [channel, bars] of channels(section)) {
        bars.forEach((bar, i) => {
          expect(tokens(bar).length, `${name} ${channel} bar ${i + 1}`).toBe(STEPS_PER_BAR);
        });
      }
    }
  });

  it('gives every channel of a section the same number of bars', () => {
    for (const { name, section } of sections) {
      const counts = channels(section).map(([, bars]) => bars.length);
      expect(new Set(counts).size, name).toBe(1);
    }
  });

  it('parses every channel and keeps notes inside a playable range', () => {
    for (const { section } of sections) {
      parseDrums(section.drums);
      for (const bars of [section.lead, section.harmony, section.bass]) {
        for (const event of parseNotes(bars)) {
          for (const midi of event.midi) {
            expect(midi).toBeGreaterThanOrEqual(23);
            expect(midi).toBeLessThanOrEqual(96);
          }
        }
      }
    }
  });

  it('gives every level of the run its own mini boss song', () => {
    for (const level of levelsFile.levels) {
      expect(SONGS.filter((s) => s.level === level.id && s.kind === 'mini-boss').length, level.id).toBe(1);
    }
  });

  it('has one final boss song, faster than every other song', () => {
    const bosses = SONGS.filter((s) => s.kind === 'boss');
    expect(bosses.length).toBe(1);
    const others = Math.max(...SONGS.filter((s) => s.kind !== 'boss').map((s) => s.bpm));
    expect(bosses[0]?.bpm ?? 0).toBeGreaterThan(others);
  });

  it('plays every mini boss faster than every map, battle, shop and crate song', () => {
    const calm = Math.max(...SONGS.filter((s) => s.kind !== 'mini-boss' && s.kind !== 'boss').map((s) => s.bpm));
    for (const song of SONGS.filter((s) => s.kind === 'mini-boss')) expect(song.bpm, song.id).toBeGreaterThan(calm);
  });

  it('keeps every echo below a runaway feedback', () => {
    for (const song of SONGS) if (song.echo !== undefined) expect(song.echo, song.id).toBeLessThan(0.9);
  });

  it('gives a level at most one map song and one battle song', () => {
    for (const level of levelsFile.levels) {
      for (const kind of ['map', 'battle'] as const) {
        expect(SONGS.filter((s) => s.level === level.id && s.kind === kind).length, `${level.id} ${kind}`).toBeLessThan(
          2,
        );
      }
    }
  });

  it('gives a battle song an intro for each battle of its level, and no other', () => {
    const battleSongs = SONGS.filter((s) => s.kind === 'battle');
    expect(battleSongs.length).toBeGreaterThan(0);
    for (const song of battleSongs) {
      const level = levelsFile.levels.find((l) => l.id === song.level);
      const battles = (level?.battles ?? []).filter((stop) => stop.kind === 'battle').map((stop) => stop.id);
      expect(Object.keys(song.battleIntros ?? {}).sort(), song.id).toEqual(battles.sort());
    }
  });

  it('plays every battle of a level faster than the map of that level', () => {
    for (const battle of SONGS.filter((s) => s.kind === 'battle')) {
      const map = SONGS.find((s) => s.kind === 'map' && s.level === battle.level);
      expect(battle.bpm, battle.id).toBeGreaterThan(map?.bpm ?? Infinity);
    }
  });

  it('plays the shop and the crates calmer than any battle', () => {
    const slowestBattle = Math.min(...SONGS.filter((s) => s.kind === 'battle').map((s) => s.bpm));
    for (const song of SONGS.filter((s) => s.kind === 'shop' || s.kind === 'crate')) {
      expect(song.bpm, song.id).toBeLessThan(slowestBattle);
    }
  });

  it('has one shop song and one crate song, the crate song the livelier', () => {
    const shops = SONGS.filter((s) => s.kind === 'shop');
    const crates = SONGS.filter((s) => s.kind === 'crate');
    expect(shops.length).toBe(1);
    expect(crates.length).toBe(1);
    expect(crates[0]?.bpm ?? 0).toBeGreaterThan(shops[0]?.bpm ?? Infinity);
  });

  it('has exactly one win song, slower than every battle, that opens with an intro', () => {
    const wins = SONGS.filter((s) => s.kind === 'win');
    expect(wins.length).toBe(1);
    const slowestBattle = Math.min(...SONGS.filter((s) => s.kind === 'battle').map((s) => s.bpm));
    expect(wins[0]?.bpm ?? Infinity).toBeLessThan(slowestBattle);
    expect(wins[0]?.intro).toBeDefined();
  });
});
