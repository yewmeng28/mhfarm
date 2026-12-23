/** Ambient animals. They are scenery: the creature care system comes in Phase 5. */
import type { Rect } from '../sim/movement';
import { farmMap, TILE } from './farmArt';

export interface Animal {
  texture: 'hen' | 'mossoa' | 'duck' | 'butterfly' | 'bee';
  /** Where it may roam, in map pixels. */
  area: Rect;
  speed: number;
  /** Row of its sprite sheet, for colour variants. */
  variant: number;
  /** Stands still for the player. */
  tame: boolean;
  /** How close the player may come before a tame one stops; larger animals need more. */
  calm?: number;
  /** Fixed drawing layer, for swimmers that must sit above a sprite. */
  depth?: number;
}

// Below the feeder and compost bin, above the eggs.
const pen: Rect = { x: 18 * TILE + 4, y: 13 * TILE + 10, width: 7 * TILE - 8, height: 2 * TILE };

/** Where laid eggs appear, in map pixels: two staggered rows. */
export const EGG_SPOTS = Array.from({ length: 16 }, (_, i) => ({
  x: 18 * TILE + 8 + (i % 8) * 14,
  y: 16 * TILE - 3 - (i % 2) * 3 - Math.floor(i / 8) * 11,
}));
const pondWater: Rect = { x: 234, y: 58, width: 44, height: 20 };
const meadow = (x: number, y: number): Rect => ({ x: x * TILE, y: y * TILE, width: 5 * TILE, height: 3 * TILE });

/** The Kukuria in the pen, two of each plumage in turn. */
export const henAnimal = (index: number): Animal => ({ texture: 'hen', area: pen, speed: 14, variant: Math.floor(index / 2) % 2, tame: true });
const POND_DEPTH = farmMap.objects.find((o) => o.key === 'pond')!.y * TILE;
const duck: Animal = { texture: 'duck', area: pondWater, speed: 7, variant: 0, tame: false, depth: POND_DEPTH };
const butterfly = (variant: number, x: number, y: number): Animal => ({
  texture: 'butterfly', area: meadow(x, y), speed: 18, variant, tame: false,
});

export const farmAnimals: Animal[] = [
  duck, duck,
  butterfly(0, 2, 8), butterfly(1, 9, 2), butterfly(0, 20, 6), butterfly(1, 15, 12),
];
