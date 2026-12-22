/** Ambient animals. They are scenery: the creature care system comes in Phase 5. */
import type { Rect } from '../sim/movement';
import { TILE } from './farmArt';

export interface Animal {
  texture: 'hen' | 'duck' | 'butterfly';
  /** Where it may roam, in map pixels. */
  area: Rect;
  speed: number;
  /** Row of its sprite sheet, for colour variants. */
  variant: number;
  /** Runs from the player. */
  shy: boolean;
}

const pen: Rect = { x: 18 * TILE + 2, y: 12 * TILE + 8, width: 7 * TILE - 4, height: 4 * TILE - 8 };
const pondWater: Rect = { x: 234, y: 58, width: 44, height: 20 };
const meadow = (x: number, y: number): Rect => ({ x: x * TILE, y: y * TILE, width: 5 * TILE, height: 3 * TILE });

const hen = (variant: number): Animal => ({ texture: 'hen', area: pen, speed: 14, variant, shy: true });
const duck: Animal = { texture: 'duck', area: pondWater, speed: 7, variant: 0, shy: false };
const butterfly = (variant: number, x: number, y: number): Animal => ({
  texture: 'butterfly', area: meadow(x, y), speed: 18, variant, shy: false,
});

export const farmAnimals: Animal[] = [
  hen(0), hen(0), hen(1), hen(1),
  duck, duck,
  butterfly(0, 2, 8), butterfly(1, 9, 2), butterfly(0, 20, 6), butterfly(1, 15, 12),
];
