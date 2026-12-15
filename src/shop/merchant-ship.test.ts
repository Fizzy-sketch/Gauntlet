// Merchant ship checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { MERCHANT_SHIP, overMerchantShip, SHIP_LOOP, shipAt } from './merchant-ship';

describe('merchant ship', () => {
  it('stays on the screen and clear of the bar at the bottom of the map all the way round its loop', () => {
    const { w, h } = MERCHANT_SHIP;
    for (let t = 0; t < 36000; t += 500) {
      const { x, y } = shipAt(t);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(tokens.grid.width);
      expect(y + h).toBeLessThanOrEqual(308);
    }
    expect(MERCHANT_SHIP.y + SHIP_LOOP.ry + h).toBeLessThanOrEqual(308);
  });

  it('faces the way it sails', () => {
    expect(shipAt(9000).left).toBe(true);
    expect(shipAt(27000).left).toBe(false);
    expect(shipAt(9000).x).toBe(MERCHANT_SHIP.x);
  });

  it('is clicked only inside its own box', () => {
    const { x, y, w, h } = MERCHANT_SHIP;
    expect(overMerchantShip(x, y)).toBe(true);
    expect(overMerchantShip(x + w - 1, y + h - 1)).toBe(true);
    expect(overMerchantShip(x - 1, y)).toBe(false);
    expect(overMerchantShip(x + w, y + h)).toBe(false);
  });
});
