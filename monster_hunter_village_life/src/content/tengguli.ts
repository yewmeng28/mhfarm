/** Tengguli's visit to the honey grove: where it roams and which frames of its sheet it uses. */
import type { Rect } from '../sim/movement';

export const TENGGULI = {
  area: { x: 62, y: 205, width: 30, height: 62 } as Rect,
  speed: 10,
  /** How close the player comes before it stops what it is doing. */
  notice: 80,
  frame: { frameWidth: 112, frameHeight: 88 },
  idle: [0, 1],
  blink: 2,
  walk: [3, 4, 5, 6],
  alert: [7, 8],
};

/** Once it is a friend, the bees fill their combs this much faster. */
export const FRIENDLY_BEES = 1.5;
