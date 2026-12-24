/** Nawabulan's visit to the lake: where it floats and climbs ashore, and what it does as a friend. */
import type { Rect } from '../sim/movement';

export interface Habitat {
  texture: string;
  area: Rect;
  speed: number;
  /** How close the player comes before it stops, and if wild, bristles. */
  notice: number;
  /** Drawn on the ground, so it has a shadow. */
  grounded: boolean;
  /** Frame numbers for each thing it does. */
  idle: number[];
  walk: number[];
  alert: number[];
  blink: number;
}

/** Every one of its pictures is this size, anchored at the middle of its base. */
export const FRAME = { frameWidth: 112, frameHeight: 88 };

export const HABITATS = {
  // Below the pier at every length. Water never stops moving, so floating and swimming share frames.
  lake: {
    texture: 'nawabulan-swim', area: { x: 374, y: 238, width: 20, height: 12 }, speed: 10, notice: 95, grounded: false,
    idle: [0, 1, 2, 1], blink: 3, walk: [0, 1, 2, 1], alert: [4, 5, 6, 5],
  },
  shore: {
    texture: 'nawabulan-land', area: { x: 80, y: 225, width: 110, height: 45 }, speed: 16, notice: 80, grounded: true,
    idle: [0, 1], blink: 2, walk: [0, 1], alert: [3, 4],
  },
} satisfies Record<string, Habitat>;

/** Where the dive frames start in the swim sheet, and how many there are. */
export const DIVE = { first: 7, count: 9 };

/** Seconds it spends in the lake, then on the bank. */
export const IN_WATER = 14;
export const ASHORE = 14;

/** Extra fish it herds in each day, once it is a friend. */
export const FRIENDLY_FISH = 2;
/** Beds the player waters by hand before it will take the work on. */
export const HELPER_BEDS = 120;
/** As a helper, the dry beds it waters at each round. */
export const BEDS_PER_ROUND = 4;

/** Everywhere its picture can reach while in this habitat. */
export function reach({ area }: Habitat): Rect {
  return {
    x: area.x - FRAME.frameWidth / 2,
    y: area.y - FRAME.frameHeight,
    width: area.width + FRAME.frameWidth,
    height: area.height + FRAME.frameHeight,
  };
}
