/** Tingulir, the spiral-horned milker of the pasture: where it roams and its frames. */
import type { Rect } from '../sim/movement';

export const TINGULIR = {
  area: { x: 100, y: 194, width: 70, height: 20 } as Rect,
  speed: 9,
  helperSpeed: 24,
  notice: 70,
  idle: [0, 1],
  blink: 2,
  walk: [3, 4, 5, 6],
  alert: [7, 8],
  work: [9, 10],
};

/** Milkings the player does by hand before it will take the work on. */
export const HELPER_MILKINGS = 20;
