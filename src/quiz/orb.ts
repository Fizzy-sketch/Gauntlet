// Where the orb of the Null Route pit is on the world map, in design pixels. It has no hover mark and no label on purpose: the player has to find it.
export const ORB = { x: 84, y: 220, r: 14 } as const;

export function overOrb(x: number, y: number): boolean {
  return Math.hypot(x - ORB.x, y - ORB.y) <= ORB.r;
}
