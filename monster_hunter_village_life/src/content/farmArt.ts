import map from './farmMap.json';

export const TILE = 16;

/** Frame numbers in farm-tiles.png, in the order tools/art/generate.mjs writes them. */
export const FRAME = {
  crop: { herb: [0, 1, 2], clearleaf: [11, 12, 13], emberleaf: [14, 15, 16] },
  wetSoil: 3,
  fence: { across: 4, down: 5, topLeft: 6, topRight: 7, bottomLeft: 8, bottomRight: 9 },
  bush: 10,
} as const;

/** farmer.png has one row per facing: standing, then four frames of walking. */
export const PLAYER_FRAME = { width: 20, height: 30, columns: 5, row: { down: 0, left: 1, right: 2, up: 3 } } as const;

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
  /** The pixel row of the tile's base, so the player can walk behind it. */
  depth: number;
}

/** The fences and bushes drawn over the ground image. Coordinates are in tiles. */
export function farmTiles(map: Pick<typeof farmMap, 'fences' | 'bushes'> = farmMap): Placement[] {
  const fences = map.fences.map(({ x, y, kind }) => ({
    frame: FRAME.fence[kind as keyof typeof FRAME.fence],
    x,
    y,
    depth: y * TILE + 14,
  }));
  const bushes = map.bushes.map(({ x, y }) => ({ frame: FRAME.bush, x, y, depth: y * TILE + 15 }));
  return [...fences, ...bushes];
}
