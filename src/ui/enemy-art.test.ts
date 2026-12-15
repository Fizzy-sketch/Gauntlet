import { describe, expect, it } from 'vitest';
import { runPath } from '../levels';
import { artFor, artUrl, ENEMY_ART } from './enemy-art';
import { combatRegions, ENEMY_SLOT, enemySpot } from './layout';

describe('the enemy pictures', () => {
  it('have a picture for every battle and mini boss of the run', () => {
    const bare = runPath().filter((stop) => stop.kind !== 'boss' && !ENEMY_ART.some((art) => art.stop === stop.id));
    expect(bare.map((stop) => stop.id)).toEqual([]);
  });

  it('belong to a stop of the run, and have one id each', () => {
    const stops = runPath().map((stop) => stop.id);
    for (const art of ENEMY_ART) expect(stops, art.id).toContain(art.stop);
    expect(new Set(ENEMY_ART.map((art) => art.id)).size).toBe(ENEMY_ART.length);
  });

  it('have a file each, named with a size that fits the slot of the fight screen', () => {
    for (const art of ENEMY_ART) {
      expect(artUrl(art), art.id).toBeTruthy();
      expect(art.file).toBe(`${art.id}-${art.size}x${art.size}.png`);
      expect(art.size, art.id).toBeLessThanOrEqual(ENEMY_SLOT);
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

  it('puts a picture of any size in the middle of the slot, above the stage', () => {
    for (const size of new Set(ENEMY_ART.map((art) => art.size))) {
      const spot = enemySpot(enemies, size);
      expect(spot.x + spot.w / 2).toBe(slot.x + slot.w / 2);
      expect(spot.y + spot.h / 2).toBe(slot.y + slot.h / 2);
    }
    expect(slot.y).toBeGreaterThanOrEqual(enemies.y);
    expect(slot.y + slot.h).toBeLessThan(enemies.y + enemies.h);
  });
});
