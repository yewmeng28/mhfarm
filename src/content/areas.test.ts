import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { nearby } from '../sim/interaction';
import { blocked, move, type Point } from '../sim/movement';
import { AREAS, AREA_HEIGHT, AREA_WIDTH, exitAt, fishingSpot, HIVE_SPOTS, HOUSE_ENTRY, mineInteractables, mineMapFor, pierCells, ROCK_SPOTS, type Edge } from './areas';
import { TILE } from './farmArt';
import { ROCKS } from './mine';
import { farmBounds, solidsFor } from './farmCollision';

/** Every spot reachable on foot from a starting point. */
function walkable(start: Point, solids: ReturnType<typeof solidsFor>): Point[] {
  const seen = new Set([`${start.x},${start.y}`]);
  const found = [start];
  for (let i = 0; i < found.length; i++) {
    for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) {
      const next = { x: found[i]!.x + dx!, y: found[i]!.y + dy! };
      const id = `${next.x},${next.y}`;
      if (!seen.has(id) && !blocked(next, solids, farmBounds)) {
        seen.add(id);
        found.push(next);
      }
    }
  }
  return found;
}

describe.each(Object.values(AREAS))('$name', (area) => {
  const solids = solidsFor(area.map);

  it('has a ground image covering it and its surroundings', () => {
    const png = readFileSync(new URL(`../assets/tilesets/${area.ground}.png`, import.meta.url));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
      area.map.ground[0]!.length * TILE + area.map.margin * 2,
      area.map.ground.length * TILE + area.map.margin * 2,
    ]);
    expect([area.map.ground[0]!.length * TILE, area.map.ground.length * TILE]).toEqual([AREA_WIDTH, AREA_HEIGHT]);
  });

  it.each(Object.entries(area.entries))('arriving from the %s reaches every exit and activity', (edge, start) => {
    expect(blocked(start, solids, farmBounds)).toBe(false);
    // Arriving must not send the player straight back.
    expect(exitAt(area, start)).toBeNull();

    const spots = walkable(start, solids);
    for (const exit of Object.keys(area.exits) as Edge[]) {
      expect(spots.some((p) => exitAt(area, p)?.to === area.exits[exit]), `${edge} to ${exit}`).toBe(true);
    }
    for (const item of area.interactables) {
      expect(spots.some((p) => nearby(p, [item])), item.id).toBe(true);
    }
  });

  it('can be left by really walking to each edge', () => {
    // Movement stops a little short of the edge, by up to one step.
    const limits = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] } as const;
    for (const edge of Object.keys(area.exits) as Edge[]) {
      const [dx, dy] = limits[edge];
      let position = walkable(Object.values(area.entries)[0]!, solids).find((p) => exitAt(area, p)?.to === area.exits[edge])!;
      for (let i = 0; i < 30; i++) position = move(position, dx, dy, 1 / 60, solids, farmBounds);
      expect(exitAt(area, position)?.to, edge).toBe(area.exits[edge]);
    }
  });

  it('leads back from each area it leads to', () => {
    for (const to of Object.values(area.exits)) {
      expect(Object.values(AREAS[to].exits)).toContain(area.id);
    }
  });
});

describe('the pier', () => {
  it.each([1, 2, 3])('can be fished from at length %i', (level) => {
    const open = new Set(pierCells(level).map(({ x, y }) => `${x},${y}`));
    const solids = solidsFor(AREAS.stream.map, open);
    const spots = walkable(AREAS.stream.entries.west!, solids);
    expect(spots.some((p) => nearby(p, [fishingSpot(level)]))).toBe(true);
    // A longer pier cannot be fished from a shorter one.
    if (level < 3) expect(spots.some((p) => nearby(p, [fishingSpot(level + 1)]))).toBe(false);
  });
});

describe('the mine', () => {
  it.each([1, 2, 3])('has its rocks and way out within reach at depth %i', (depth) => {
    const map = mineMapFor(depth);
    const standing = ROCK_SPOTS.filter((_, i) => ROCKS[i]!.depth <= depth).map(({ x, y }) => ({ x: x - 10, y: y - 10, width: 20, height: 10 }));
    const spots = walkable(AREAS.mine.entries.east!, [...solidsFor(map), ...standing]);
    for (const item of mineInteractables(depth)) expect(spots.some((p) => nearby(p, [item])), item.id).toBe(true);
    expect(spots.some((p) => exitAt(AREAS.mine, p)?.to === 'farm')).toBe(true);
    // Rocks still to be reached are inside the wall, not on the floor.
    for (const [i, { x, y }] of ROCK_SPOTS.entries()) {
      if (ROCKS[i]!.depth > depth) expect(map.ground[Math.floor((y - 1) / TILE)]![Math.floor(x / TILE)], `rock ${i}`).toBe('c');
    }
    // Lanterns are never left standing in the rock.
    for (const o of map.objects) expect(map.ground[Math.floor(o.y)]![Math.floor(o.x)], o.key).not.toBe('c');
  });
});

describe.each([AREAS.house, AREAS.kitchen, AREAS.village])('reached by a door: $name', (area) => {
  it('can walk to everything there, and through each door', () => {
    const solids = solidsFor(area.map);
    const arrivals = Object.values(AREAS).flatMap((from) => from.doors ?? []).filter((door) => door.to === area.id).map((door) => door.at);
    const starts = area.id === 'house' ? [HOUSE_ENTRY, ...arrivals] : arrivals;
    for (const start of starts) {
      expect(blocked(start, solids, farmBounds)).toBe(false);
      const spots = walkable(start, solids);
      for (const item of area.interactables) expect(spots.some((p) => nearby(p, [item])), item.id).toBe(true);
      for (const { rect, to } of area.doors!) {
        const inside = (p: Point) => p.x >= rect.x && p.x <= rect.x + rect.width && p.y >= rect.y && p.y <= rect.y + rect.height;
        expect(spots.some(inside), `door to ${to}`).toBe(true);
        expect(inside(start), 'arrives clear of the doors').toBe(false);
      }
    }
  });
});

describe('hive stands', () => {
  it('can all be reached', () => {
    const spots = walkable(AREAS.grove.entries.north!, solidsFor(AREAS.grove.map));
    for (const { x, y } of HIVE_SPOTS) expect(spots.some((p) => Math.abs(p.x - x) < 8 && Math.abs(p.y - y - 8) < 8)).toBe(true);
  });
});

describe('the village gate', () => {
  it('can be walked to from the farmhouse, and leads there and back', () => {
    const solids = solidsFor(AREAS.farm.map);
    const [out] = AREAS.farm.doors!;
    const [back] = AREAS.village.doors!;
    const inside = (p: Point, rect: typeof out.rect) => p.x >= rect.x && p.x <= rect.x + rect.width && p.y >= rect.y && p.y <= rect.y + rect.height;
    expect(walkable(AREAS.farm.entries.north!, solids).some((p) => inside(p, out!.rect))).toBe(true);
    // Neither side drops the player straight into the other's door.
    expect([inside(out!.at, back!.rect), inside(back!.at, out!.rect)]).toEqual([false, false]);
  });
});
