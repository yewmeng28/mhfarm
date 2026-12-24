/** The places the player can walk between. */
import type { Interactable } from '../sim/interaction';
import type { Point, Rect } from '../sim/movement';
import { farmMap, TILE } from './farmArt';
import { farmInteractables } from './farmInteractables';
import { farmAnimals, type Animal } from './farmLife';
import groveMap from './groveMap.json';
import houseMap from './houseMap.json';
import kitchenMap from './kitchenMap.json';
import mineMap from './mineMap.json';
import pastureMap from './pastureMap.json';
import { ROCKS } from './mine';
import { MAX_LEVEL } from './balance';
import streamMap from './streamMap.json';
import villageMap from './villageMap.json';

export type AreaId = 'farm' | 'pasture' | 'stream' | 'grove' | 'mine' | 'house' | 'kitchen' | 'village';
export type Edge = 'north' | 'south' | 'east' | 'west';

export interface AreaMap {
  margin: number;
  ground: string[];
  fences: { x: number; y: number; kind: string }[];
  bushes: { x: number; y: number }[];
  objects: { key: string; x: number; y: number }[];
}

/** Stepping into `rect` takes the player to another area, to stand at `at`. */
export interface Door {
  rect: Rect;
  to: AreaId;
  at: Point;
}

export interface Area {
  id: AreaId;
  name: string;
  map: AreaMap;
  /** Texture of the painted ground. */
  ground: string;
  /** Walking off this edge goes to that area. */
  exits: Partial<Record<Edge, AreaId>>;
  /** Where the player appears when arriving from each edge. */
  entries: Partial<Record<Edge, Point>>;
  doors?: Door[];
  interactables: Interactable[];
  animals: Animal[];
}

/** All areas are the same size. */
export const AREA_WIDTH = farmMap.ground[0]!.length * TILE;
export const AREA_HEIGHT = farmMap.ground.length * TILE;

/** Hive stands in the order hives are bought: pairs either side of the path, from the entrance down. */
export const HIVE_SPOTS: Point[] = [8, 11.5, 15].flatMap((y) => [10.5, 17.5].map((x) => ({ x: x * TILE, y: y * TILE })));
export const ROCK_SPOTS: Point[] = ROCKS.map(({ x, y }) => ({ x: x * TILE, y: y * TILE }));

/** The pier starts here and reaches to the column before its end, by level. */
const PIER_START = 15;
const PIER_END: Record<number, number> = { 1: 18, 2: 21, 3: 25 };

export const pierCells = (level: number) =>
  Array.from({ length: PIER_END[level]! - PIER_START }, (_, i) => PIER_START + i).flatMap((x) => [{ x, y: 8 }, { x, y: 9 }]);
export const fishingSpot = (level: number): Interactable => ({
  id: 'fishing',
  label: 'Fishing spot',
  message: '',
  zones: [{ x: (PIER_END[level]! - 2) * TILE, y: 8 * TILE, width: 2 * TILE, height: 2 * TILE }],
});
/** Where the float lands, off the end of the pier. */
export const bobberAt = (level: number): Point => ({ x: (PIER_END[level]! + 0.5) * TILE, y: 9 * TILE });

const TROUGH: Point = (({ x, y }) => ({ x: x * TILE, y: y * TILE }))(pastureMap.objects.find((o) => o.key === 'feeder')!);

/** Where the player stands on first coming indoors, and on coming back out. */
export const HOUSE_ENTRY: Point = { x: 14 * TILE, y: 15.5 * TILE };
const HOUSE_STEP: Point = { x: 6 * TILE, y: 7.25 * TILE };

/** Coming through the village gate, from either side. */
export const VILLAGE_ENTRY: Point = { x: 14 * TILE, y: 16.5 * TILE };
const GATE_STEP: Point = { x: 16 * TILE, y: 11 * TILE };

/** Anywhere around a piece of furniture of this footprint. */
const beside = (map: AreaMap, key: string, width: number, height: number): Rect => {
  const { x, y } = map.objects.find((o) => o.key === key)!;
  return { x: x * TILE - width / 2 - 8, y: y * TILE - height - 8, width: width + 16, height: height + 16 };
};
const furniture = (id: string, label: string, zone: Rect): Interactable => ({ id, label, message: '', zones: [zone] });

const around = ({ x, y }: Point): Rect => ({ x: x - 16, y: y - 16, width: 32, height: 28 });
const roam = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });
const duck = (area: Rect): Animal => ({ texture: 'duck', area, speed: 7, variant: 0, tame: false });
const flier = (texture: 'bee' | 'butterfly', area: Rect, variant = 0): Animal => ({
  texture, area, speed: texture === 'bee' ? 30 : 18, variant, tame: false,
});

export const AREAS: Record<AreaId, Area> = {
  farm: {
    id: 'farm',
    name: 'Farm',
    map: farmMap,
    ground: 'farm-ground',
    exits: { north: 'pasture', east: 'stream', south: 'grove', west: 'mine' },
    entries: {
      north: { x: 20 * TILE, y: 18 },
      east: { x: AREA_WIDTH - 14, y: 10 * TILE - 6 },
      south: { x: 14 * TILE, y: AREA_HEIGHT - 12 },
      west: { x: 14, y: 10 * TILE - 6 },
    },
    // Under the arch of the village gate.
    doors: [{ rect: { x: 16 * TILE - 10, y: 13 * TILE - 12, width: 20, height: 8 }, to: 'village', at: VILLAGE_ENTRY }],
    interactables: farmInteractables,
    animals: farmAnimals,
  },
  village: {
    id: 'village',
    name: 'Village',
    map: villageMap,
    ground: 'village-ground',
    exits: {},
    entries: {},
    doors: [{ rect: { x: 13 * TILE, y: 18 * TILE - 6, width: 2 * TILE, height: 6 }, to: 'farm', at: GATE_STEP }],
    interactables: [{ id: 'square-board', label: 'Village square board', message: '', zones: [around({ x: 14 * TILE, y: 10.25 * TILE })] }],
    animals: [
      flier('butterfly', roam(3 * TILE, 11 * TILE, 3 * TILE, 4 * TILE), 1),
      flier('butterfly', roam(22 * TILE, 12 * TILE, 3 * TILE, 4 * TILE)),
    ],
  },
  pasture: {
    id: 'pasture',
    name: 'Pasture',
    map: pastureMap,
    ground: 'pasture-ground',
    exits: { south: 'farm' },
    entries: { south: { x: 20 * TILE, y: AREA_HEIGHT - 12 } },
    interactables: [{ id: 'trough', label: 'Feed trough', message: '', zones: [around(TROUGH)] }],
    animals: [
      flier('butterfly', roam(3 * TILE, 14 * TILE, 8 * TILE, 3 * TILE), 1),
      flier('butterfly', roam(23 * TILE, 5 * TILE, 3 * TILE, 6 * TILE)),
    ],
  },
  house: {
    id: 'house',
    name: 'Home',
    map: houseMap,
    ground: 'house-ground',
    exits: {},
    entries: {},
    doors: [
      { rect: { x: 13 * TILE, y: 16 * TILE + 8, width: 2 * TILE, height: 8 }, to: 'farm', at: HOUSE_STEP },
      { rect: { x: 24 * TILE + 6, y: 10 * TILE, width: 10, height: 2 * TILE }, to: 'kitchen', at: { x: 5 * TILE + 2, y: 11.5 * TILE } },
    ],
    interactables: [
      furniture('bed', 'Sleep until morning', beside(houseMap, 'bed', 42, 50)),
      furniture('chest', 'Storage chest', beside(houseMap, 'chest', 36, 14)),
    ],
    animals: [],
  },
  kitchen: {
    id: 'kitchen',
    name: 'Kitchen',
    map: kitchenMap,
    ground: 'kitchen-ground',
    exits: {},
    entries: {},
    doors: [{ rect: { x: 3 * TILE, y: 10 * TILE, width: 10, height: 2 * TILE }, to: 'house', at: { x: 23 * TILE - 2, y: 11.5 * TILE } }],
    interactables: [furniture('stove', 'Stove', beside(kitchenMap, 'kamado', 74, 18))],
    animals: [],
  },
  stream: {
    id: 'stream',
    name: 'Lake',
    map: streamMap,
    ground: 'stream-ground',
    exits: { west: 'farm' },
    entries: { west: { x: 14, y: 10 * TILE - 6 } },
    // The fishing spot moves with the pier: see fishingSpot().
    interactables: [],
    animals: [
      // Both at the north end: the south of the lake is where the serpent floats and climbs out.
      duck(roam(18 * TILE, 1.5 * TILE, 8 * TILE, 2 * TILE)),
      duck(roam(15 * TILE, 4 * TILE, 3 * TILE, 2.5 * TILE)),
      flier('butterfly', roam(4 * TILE, 10 * TILE, 6 * TILE, 3 * TILE), 1),
      flier('butterfly', roam(9 * TILE, 4 * TILE, 5 * TILE, 3 * TILE)),
    ],
  },
  grove: {
    id: 'grove',
    name: 'Honey grove',
    map: groveMap,
    ground: 'grove-ground',
    exits: { north: 'farm' },
    entries: { north: { x: 14 * TILE, y: 20 } },
    interactables: HIVE_SPOTS.map((spot, i) => ({
      id: `hive-${i}`, label: 'Hive', message: '', zones: [around(spot)],
    })),
    // Bees join their hives as they are bought: see AreaScene.
    animals: [flier('butterfly', roam(5 * TILE, 13 * TILE, 6 * TILE, 3 * TILE))],
  },
  mine: {
    id: 'mine',
    name: 'Old mine',
    map: mineMap,
    // The full-depth mine; AreaScene swaps in the one for the depth reached.
    ground: 'mine-ground-3',
    exits: { east: 'farm' },
    // Low on the path, so a cart resting at the buffer is not in the way in.
    entries: { east: { x: AREA_WIDTH - 14, y: 10 * TILE - 1 } },
    interactables: ROCK_SPOTS.map((spot, i) => ({ id: `rock-${i}`, label: 'Rock', message: '', zones: [around(spot)] })),
    animals: [],
  },
};

/** The mine as it stands at a depth: the chamber reaches further west the deeper it is dug. */
export function mineMapFor(depth: number): AreaMap {
  const west = mineMap.west[depth - 1]!;
  return {
    ...mineMap,
    ground: mineMap.ground.map((row, y) => (y >= 3 && y < 16 ? 'c'.repeat(west) + row.slice(west) : row)),
    objects: mineMap.objects.filter((o) => o.key !== 'lantern' || o.x >= west + 1),
  };
}
/** The fallen rock against the far wall, until there is nothing left to dig. */
export const rockfallAt = (depth: number): Point | null =>
  depth < MAX_LEVEL ? { x: mineMap.west[depth - 1]! * TILE + 13, y: 10 * TILE } : null;
/** The rocks reached at this depth, and the rockfall beyond them. */
export function mineInteractables(depth: number): Interactable[] {
  const rocks = ROCK_SPOTS.flatMap((spot, i) =>
    ROCKS[i]!.depth <= depth ? [{ id: `rock-${i}`, label: 'Rock', message: '', zones: [around(spot)] }] : [],
  );
  const fall = rockfallAt(depth);
  return fall ? [...rocks, { id: 'rockfall', label: 'Rockfall', message: '', zones: [around(fall)] }] : rocks;
}

/** Each Mossoa in the pasture. */
export const mossoaAnimal: Animal = { texture: 'mossoa', area: roam(5 * TILE, 8.5 * TILE, 13 * TILE, 3.5 * TILE), speed: 9, variant: 0, tame: true, calm: 44 };

export const beesFor = ({ x, y }: Point): Animal[] => [
  flier('bee', roam(x - 22, y - 8, 44, 24)),
  flier('bee', roam(x - 16, y + 10, 32, 30)),
];

const OPPOSITE: Record<Edge, Edge> = { north: 'south', south: 'north', east: 'west', west: 'east' };

/** The area and arrival edge the player reaches by walking off the map here, if any. */
export function exitAt(area: Area, { x, y }: Point): { to: AreaId; entry: Edge } | null {
  const edge: Edge | null =
    x >= AREA_WIDTH - 8 ? 'east' : x <= 8 ? 'west' : y >= AREA_HEIGHT - 3 ? 'south' : y <= 10 ? 'north' : null;
  const to = edge && area.exits[edge];
  return edge && to ? { to, entry: OPPOSITE[edge] } : null;
}
