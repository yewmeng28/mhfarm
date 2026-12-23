import { describe, expect, it } from 'vitest';
import { nearby } from '../sim/interaction';
import { blocked, move } from '../sim/movement';
import { farmBounds, farmSolids, farmSpawn } from './farmCollision';
import { farmInteractables } from './farmInteractables';

const solids = farmSolids();

describe('farm interactables', () => {
  it('has nothing in reach at the spawn point', () => {
    expect(nearby(farmSpawn, farmInteractables)).toBeNull();
  });

  it('offers the door after walking up to it', () => {
    const atDoor = move(farmSpawn, 0, -1, 1, solids, farmBounds);
    expect(nearby(atDoor, farmInteractables)?.id).toBe('farmhouse');
  });

  it('can reach every item from open ground', () => {
    for (const item of farmInteractables) {
      const spots = item.zones.flatMap((zone) => {
        const found = [];
        for (let x = zone.x; x <= zone.x + zone.width; x += 2) {
          for (let y = zone.y; y <= zone.y + zone.height + 4; y += 2) found.push({ x, y });
        }
        return found;
      });
      const usable = spots.some((p) => !blocked(p, solids, farmBounds) && nearby(p, [item]));
      expect(usable, item.id).toBe(true);
    }
  });
});
