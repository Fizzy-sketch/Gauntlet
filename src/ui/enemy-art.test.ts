import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../combat';
import { runPath } from '../levels';
import { artFor, artUrl, ENEMY_ART, shadowColor } from './enemy-art';
import { combatRegions, ENEMY_LARGEST, ENEMY_SLOT, enemySpot } from './layout';

describe('the enemy pictures', () => {
  it('have a picture for every battle and mini boss of the run', () => {
    const bare = runPath().filter((stop) => stop.kind !== 'boss' && !ENEMY_ART.some((art) => art.stop === stop.id));
    expect(bare.map((stop) => stop.id)).toEqual([]);
  });

  it('are the enemies of combat.json, each at the same stop', () => {
    const fought = ENEMIES.filter((enemy) => enemy.stop !== undefined).map((enemy) => `${enemy.id} at ${enemy.stop}`);
    expect(ENEMY_ART.map((art) => `${art.id} at ${art.stop}`).sort()).toEqual(fought.sort());
  });

  it('belong to a stop of the run, and have one id each', () => {
    const stops = runPath().map((stop) => stop.id);
    for (const art of ENEMY_ART) expect(stops, art.id).toContain(art.stop);
    expect(new Set(ENEMY_ART.map((art) => art.id)).size).toBe(ENEMY_ART.length);
  });

  it('have a file each, named with a size that fits the fight screen', () => {
    for (const art of ENEMY_ART) {
      expect(artUrl(art), art.id).toBeTruthy();
      expect(art.file).toBe(`${art.id}-${art.size}x${art.size}.png`);
      expect(art.size, art.id).toBeLessThanOrEqual(ENEMY_LARGEST);
    }
  });

  it('draw one enemy from the pool of a stop, and find an enemy by its own id', () => {
    const pool = ENEMY_ART.filter((art) => art.stop === 'level-1-battle-1');
    expect(pool.length).toBeGreaterThan(1);
    expect(artFor('level-1-battle-1', () => 0)).toEqual(pool[0]);
    expect(artFor('level-1-battle-1', () => 0.999)).toEqual(pool[pool.length - 1]);
    expect(artFor('threat-labs')?.stop).toBe('level-1-mini-boss');
    expect(artFor('stand-in-packet-filter')).toBeUndefined();
  });
});

describe('enemySpot', () => {
  const enemies = combatRegions().enemies;
  const slot = enemySpot(enemies, ENEMY_SLOT);

  it('puts a picture in the middle of the slot, above the stage', () => {
    for (const size of new Set(ENEMY_ART.map((art) => art.size))) {
      const spot = enemySpot(enemies, size);
      expect(spot.x + spot.w / 2).toBe(slot.x + slot.w / 2);
      if (size <= ENEMY_SLOT) expect(spot.y + spot.h / 2).toBe(slot.y + slot.h / 2);
    }
    expect(slot.y).toBeGreaterThanOrEqual(enemies.y);
    expect(slot.y + slot.h).toBeLessThan(enemies.y + enemies.h);
  });

  it('starts a picture that is taller than the slot at the top of the slot, inside the play area', () => {
    const spot = enemySpot(enemies, ENEMY_LARGEST);
    expect(spot.y).toBe(slot.y);
    expect(spot.x).toBeGreaterThan(enemies.x);
    expect(spot.x + spot.w).toBeLessThan(enemies.x + enemies.w);
  });
});

describe('shadowColor', () => {
  it('is the mean color of the solid pixels, made much darker', () => {
    const blueGrey = [80, 100, 120, 255];
    expect(shadowColor([...blueGrey, ...blueGrey])).toBe('#1c232a');
    expect(shadowColor([200, 0, 0, 255, 0, 200, 0, 255])).toBe('#232300');
  });

  it('leaves out the clear pixels, and has no color for a clear picture', () => {
    expect(shadowColor([80, 100, 120, 255, 255, 255, 255, 0])).toBe('#1c232a');
    expect(shadowColor([255, 255, 255, 0])).toBeNull();
    expect(shadowColor([])).toBeNull();
  });
});

describe('enemy animations', () => {
  const sheet = { naturalWidth: 144 * 8 } as HTMLImageElement;

  it('pick the frame by time, and end an attack or a hit', async () => {
    const { animFrame } = await import('./enemy-art');
    expect(animFrame({ hit: sheet }, 'hit', 144, -1)).toBeNull();
    expect(animFrame({ hit: sheet }, 'hit', 144, 130)?.sx).toBe(2 * 144);
    expect(animFrame({ hit: sheet }, 'hit', 144, 8 * 60)).toBeNull();
    expect(animFrame({}, 'hit', 144, 0)).toBeNull();
  });

  it('hold the last frame of a defeat', async () => {
    const { animFrame } = await import('./enemy-art');
    expect(animFrame({ defeat: sheet }, 'defeat', 144, 99999)?.sx).toBe(7 * 144);
  });
});
