import { describe, expect, it } from 'vitest';
import { blocked, move, type Point } from '../sim/movement';
import { farmMap, TILE } from './farmArt';
import { depthFor, farmBounds, farmSolids, farmSpawn } from './farmCollision';
import houseMap from './houseMap.json';
import kitchenMap from './kitchenMap.json';

const solids = farmSolids();
const free = (p: Point) => !blocked(p, solids, farmBounds);

/** Every spot reachable from the spawn point, on a 4px grid. */
function reachable(): Set<string> {
  const seen = new Set([`${farmSpawn.x},${farmSpawn.y}`]);
  const queue = [farmSpawn];
  for (let p = queue.pop(); p; p = queue.pop()) {
    for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
      const next = { x: p.x + dx!, y: p.y + dy! };
      const id = `${next.x},${next.y}`;
      if (!seen.has(id) && free(next)) {
        seen.add(id);
        queue.push(next);
      }
    }
  }
  return seen;
}

describe('farm collision', () => {
  it('spawns the player on open ground', () => {
    expect(free(farmSpawn)).toBe(true);
  });

  it('stops the player at the farmhouse wall', () => {
    const end = move(farmSpawn, 0, -1, 3, solids, farmBounds);
    expect(end.y).toBeGreaterThanOrEqual(6.2 * TILE);
    expect(end.y).toBeLessThan(farmSpawn.y);
  });

  it('lets the player into the pen only through its gate', () => {
    const inside = `${20 * TILE},${14 * TILE}`;
    expect(reachable().has(inside)).toBe(true);

    const gate = { x: 21 * TILE, y: 11 * TILE, width: TILE, height: TILE };
    const shut = [...solids, gate];
    const fromOutside = move({ x: 20 * TILE, y: 18 * TILE - 2 }, 0, -1, 5, shut, farmBounds);
    expect(fromOutside.y).toBeGreaterThan(16 * TILE);
  });
});

describe('drawing order beside furniture', () => {
  const maps = [farmMap, houseMap, kitchenMap];

  it.each(['bed', 'irori', 'teatable', 'dining', 'kamado', 'pond'])('puts the player beside the %s in front of it', (key) => {
    const object = maps.flatMap((map) => map.objects).find((o) => o.key === key)!;
    const base = object.y * TILE;
    const depth = depthFor(key, base);
    // Level with its near half, standing to one side.
    expect(base - 4).toBeGreaterThan(depth);
    // Halfway up its footprint, which is still beside it.
    expect(base - 12).toBeGreaterThan(depth);
  });

  it('keeps the player behind a bed they stand beyond, and behind a tree trunk level with its roots', () => {
    const bed = houseMap.objects.find((o) => o.key === 'bed')!;
    expect(bed.y * TILE - 50).toBeLessThan(depthFor('bed', bed.y * TILE));
    expect(depthFor('tree', 200)).toBe(200);
  });
});
