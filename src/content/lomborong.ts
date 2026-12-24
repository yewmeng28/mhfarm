/** Lomborong, the digger of the old mine: where it roams and its frames. */
import type { Rect } from '../sim/movement';

export const LOMBORONG = {
  area: { x: 268, y: 180, width: 30, height: 50 } as Rect,
  speed: 9,
  helperSpeed: 30,
  notice: 70,
  idle: [0, 1],
  blink: 2,
  walk: [3, 4, 5, 6],
  alert: [7, 8],
  work: [9, 10],
};

/** Ore the player breaks out by hand before it will take the work on. */
export const HELPER_ORE = 60;
/** As a friend it shakes the rock loose, and seams come back this much faster. */
export const FRIENDLY_ORE = 1.5;
