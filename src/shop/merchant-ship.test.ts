// Merchant ship checks. Owner: Cameron (aqua).
import { describe, expect, it } from 'vitest';
import tokens from '../../design/tokens.json';
import { MERCHANT_SHIP, overMerchantShip } from './merchant-ship';

describe('merchant ship', () => {
  it('sits on the screen, clear of the bar at the bottom of the map', () => {
    const { x, y, w, h } = MERCHANT_SHIP;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + w).toBeLessThanOrEqual(tokens.grid.width);
    expect(y + h).toBeLessThanOrEqual(308);
  });

  it('is clicked only inside its own box', () => {
    const { x, y, w, h } = MERCHANT_SHIP;
    expect(overMerchantShip(x, y)).toBe(true);
    expect(overMerchantShip(x + w - 1, y + h - 1)).toBe(true);
    expect(overMerchantShip(x - 1, y)).toBe(false);
    expect(overMerchantShip(x + w, y + h)).toBe(false);
  });
});
