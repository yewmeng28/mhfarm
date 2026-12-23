/** Where each preview monster roams and which frames it uses. No Phaser imports. */
import type { Rect } from '../sim/movement';

export interface Habitat {
  texture: string;
  area: Rect;
  speed: number;
  /** How close the player comes before it is wary. */
  notice: number;
  /** Drawn on the ground, so it has a shadow. */
  grounded: boolean;
  /** Frame numbers for each thing the monster does. */
  idle: number[];
  walk: number[];
  alert: number[];
  blink: number;
}

/** Every monster picture is this size, anchored at the middle of its base. */
export const FRAME = { frameWidth: 112, frameHeight: 88 };

export const HABITATS = {
  pangolin: {
    texture: 'tengguli', area: { x: 90, y: 235, width: 260, height: 35 }, speed: 14, notice: 80, grounded: true,
    idle: [0, 1], blink: 2, walk: [3, 4, 5, 6], alert: [7, 8],
  },
  // Water never stops moving, so floating and swimming share their frames.
  lake: {
    texture: 'nawabulan-swim', area: { x: 374, y: 150, width: 20, height: 40 }, speed: 10, notice: 120, grounded: false,
    idle: [0, 1, 2, 1], blink: 3, walk: [0, 1, 2, 1], alert: [4, 5, 6, 5],
  },
  shore: {
    texture: 'nawabulan-land', area: { x: 80, y: 225, width: 110, height: 45 }, speed: 16, notice: 80, grounded: true,
    idle: [0, 1], blink: 2, walk: [0, 1], alert: [3, 4],
  },
} satisfies Record<string, Habitat>;

/** Where the dive frames start in the swim sheet, and how many there are. */
export const DIVE = { first: 7, count: 9 };

/** Everywhere a monster's picture can reach while in this habitat. */
export function reach({ area }: Habitat): Rect {
  return {
    x: area.x - FRAME.frameWidth / 2,
    y: area.y - FRAME.frameHeight,
    width: area.width + FRAME.frameWidth,
    height: area.height + FRAME.frameHeight,
  };
}
