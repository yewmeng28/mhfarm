import type { Point, Rect } from '../sim/movement';
import type { AreaMap } from './areas';
import { farmMap, TILE } from './farmArt';

/** Ground footprint of each sprite, centred on its anchor: [width, height above the base]. */
const FOOTPRINTS: Record<string, [width: number, height: number][]> = {
  farmhouse: [[100, 38]],
  shed: [[44, 22]],
  well: [[28, 14]],
  // Two boxes, to round off the corners of the pond.
  pond: [[92, 36], [68, 58]],
  tree: [[12, 7]],
  blossom: [[12, 8]],
  lantern: [[12, 7]],
  feeder: [[20, 7]],
  compost: [[16, 8]],
  crate: [[16, 10]],
  board: [[26, 6]],
  // the village
  inn: [[100, 38]],
  hall: [[100, 38]],
  'stall-red': [[52, 16]],
  'stall-blue': [[52, 16]],
  'stall-gold': [[52, 16]],
  'supper-table': [[100, 18]],
  // indoors
  bed: [[42, 50]],
  nightstand: [[18, 10]],
  tansu: [[52, 14]],
  chest: [[36, 14]],
  irori: [[58, 34]],
  teatable: [[46, 18]],
  plant: [[18, 8]],
  kamado: [[74, 18]],
  counter: [[86, 14]],
  barrel: [[26, 12]],
  sacks: [[40, 12]],
  firewood: [[42, 10]],
  dining: [[60, 22]],
  basket: [[28, 10]],
  crates: [[32, 14]],
  signpost: [[6, 5]],
  rock: [[18, 8]],
  shelter: [[58, 16]],
  haystack: [[22, 9]],
};

/**
 * Furniture and other low things that take up the floor. Sorted by their near edge like a tree, they
 * would be drawn over a player standing beside them.
 */
const ON_THE_FLOOR = new Set([
  'bed', 'nightstand', 'tansu', 'chest', 'irori', 'teatable', 'plant', 'kamado', 'counter', 'barrel', 'sacks',
  'firewood', 'dining', 'basket', 'crates', 'pond', 'feeder', 'compost', 'crate', 'haystack',
  'stall-red', 'stall-blue', 'stall-gold', 'supper-table',
]);

/** The drawing layer of a map object whose base is at pixel row `base`. */
export function depthFor(key: string, base: number): number {
  if (!ON_THE_FLOOR.has(key)) return base;
  // Only someone beyond its far side is behind it.
  return base - Math.max(...FOOTPRINTS[key]!.map(([, height]) => height)) + 0.5;
}

/** A fence blocks its post and the rails it draws, not its whole tile. */
const FENCE_SIDES: Record<string, string> = {
  across: 'lr', down: 'ud', topLeft: 'rd', topRight: 'ld', bottomLeft: 'ru', bottomRight: 'lu',
};

const RAILS: Record<string, Rect> = {
  l: { x: 0, y: 8, width: 6, height: 4 },
  r: { x: 10, y: 8, width: 6, height: 4 },
  u: { x: 6, y: 0, width: 4, height: 8 },
  d: { x: 6, y: 12, width: 4, height: 4 },
};
const POST: Rect = { x: 6, y: 8, width: 4, height: 6 };

export const farmBounds: Rect = {
  x: 0,
  y: 0,
  width: farmMap.ground[0]!.length * TILE,
  height: farmMap.ground.length * TILE,
};

/** Just below the farmhouse door. */
export const farmSpawn: Point = { x: 6 * TILE, y: 7.25 * TILE };

export const farmSolids = (): Rect[] => solidsFor(farmMap);

/** `open` lists cells, as "x,y", that have been built over and can be walked on. */
export function solidsFor(map: AreaMap, open: ReadonlySet<string> = new Set()): Rect[] {
  const solids: Rect[] = [];

  // Water and cliff face, except where the pier crosses.
  map.ground.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if ((cell === 'w' || cell === 'c') && !open.has(`${x},${y}`)) solids.push({ x: x * TILE, y: y * TILE, width: TILE, height: TILE });
    });
  });

  for (const { key, x, y } of map.objects) {
    const boxes = FOOTPRINTS[key] ?? [];
    const tallest = Math.max(0, ...boxes.map(([, height]) => height));
    for (const [width, height] of boxes) {
      // Shorter boxes are centred within the tallest one.
      const bottom = y * TILE - (tallest - height) / 2;
      solids.push({ x: x * TILE - width / 2, y: bottom - height, width, height });
    }
  }

  for (const { x, y, kind } of map.fences) {
    for (const part of [POST, ...[...FENCE_SIDES[kind]!].map((side) => RAILS[side]!)]) {
      solids.push({ ...part, x: x * TILE + part.x, y: y * TILE + part.y });
    }
  }

  for (const { x, y } of map.bushes) {
    solids.push({ x: x * TILE + 2, y: y * TILE + 7, width: 12, height: 8 });
  }
  return solids;
}
