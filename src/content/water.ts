/** Where ripples play on open water. No Phaser imports. */
import type { Point } from '../sim/movement';
import type { AreaMap } from './areas';
import { TILE } from './farmArt';

/** Scattered about the farm pond, clear of its stones and reeds. */
export const POND_RIPPLES: Point[] = [
  { x: 236, y: 52 },
  { x: 268, y: 50 },
  { x: 250, y: 66 },
  { x: 280, y: 68 },
  { x: 232, y: 74 },
  { x: 262, y: 80 },
];

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** A spread of points on a map's water, away from the bank and anything built over it. */
export function waterSpots(map: AreaMap, built: ReadonlySet<string> = new Set()): Point[] {
  const open = (x: number, y: number) => map.ground[y]?.[x] === 'w' && !built.has(`${x},${y}`);
  return map.ground.flatMap((row, y) =>
    [...row].flatMap((_, x) => {
      const clear = [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => open(x + dx, y + dy) || (y + dy < 0 || y + dy >= map.ground.length || x + dx >= row.length)));
      if (!open(x, y) || !clear || hash(x, y) < 0.78) return [];
      return [{ x: x * TILE + Math.round(hash(y, x) * 12), y: y * TILE + Math.round(hash(x + 7, y) * 12) }];
    }),
  );
}

/** Streaks of rain in each 64-pixel tile. */
export const RAIN_STREAKS = 18;
