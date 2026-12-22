import map from './farmMap.json';

export const TILE = 16;

/** Frame numbers in farm-tiles.png, in the order tools/art/generate.mjs writes them. */
export const FRAME = {
  grass: [0, 1, 2],
  flowers: [3, 4],
  path: 5,
  soil: 6,
  fringe: [7, 8, 9, 10], // top, right, bottom, left
  herb: [11, 12, 13],
  fence: { across: 14, down: 15, topLeft: 16, topRight: 17, bottomLeft: 18, bottomRight: 19 },
  bush: 20,
  wetSoil: 21,
} as const;

/** farmer.png has one row per facing: stand, step, step. */
export const PLAYER_FRAME = { width: 16, height: 24, row: { down: 0, left: 1, right: 2, up: 3 } } as const;

export const farmMap = map;

export const plotId = (x: number, y: number) => `${x},${y}`;

/** Every soil tile on the map is a plot. */
export const farmPlots = map.ground.flatMap((row, y) =>
  [...row].flatMap((cell, x) => (cell === 's' ? [{ id: plotId(x, y), x, y }] : [])),
);

export interface Placement {
  frame: number;
  x: number;
  y: number;
  /** Set on tiles the player can walk behind: the pixel row of their base. */
  depth?: number;
}

/** Every 16px tile of the farm, in drawing order. Coordinates are in tiles. */
export function farmTiles(): Placement[] {
  const rows = farmMap.ground;
  const tiles: Placement[] = [];
  const isGrass = (x: number, y: number) => rows[y]?.[x] === 'g';

  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      // A fixed scatter, so the meadow looks the same every visit.
      const noise = (x * 37 + y * 91 + x * y * 13) % 29;
      const frame =
        cell === 'p' ? FRAME.path
        : cell === 's' ? FRAME.soil
        : noise < 2 ? FRAME.flowers[noise]!
        : FRAME.grass[noise % 3]!;
      tiles.push({ frame, x, y });

      if (cell === 'p') {
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], side) => {
          if (isGrass(x + dx!, y + dy!)) tiles.push({ frame: FRAME.fringe[side]!, x, y });
        });
      }
    });
  });

  for (const { x, y, kind } of farmMap.fences) {
    tiles.push({ frame: FRAME.fence[kind as keyof typeof FRAME.fence], x, y, depth: y * TILE + 14 });
  }
  for (const { x, y } of farmMap.bushes) tiles.push({ frame: FRAME.bush, x, y, depth: y * TILE + 15 });
  return tiles;
}
