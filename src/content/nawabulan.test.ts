import { describe, expect, it } from 'vitest';
import { AREAS, pierCells } from './areas';
import { TILE } from './farmArt';
import { HABITATS, reach } from './nawabulan';

describe('the serpent’s water', () => {
  const serpent = reach(HABITATS.lake);

  it('has no ducks in it', () => {
    const ducks = AREAS.stream.animals.filter((animal) => animal.texture === 'duck');
    expect(ducks.length).toBeGreaterThan(0);
    for (const { area } of ducks) {
      // A duck stands on its position and is 16 wide and 14 tall.
      const apart =
        area.x + area.width + 8 < serpent.x ||
        area.x - 8 > serpent.x + serpent.width ||
        area.y + area.height < serpent.y ||
        area.y - 14 > serpent.y + serpent.height;
      expect(apart).toBe(true);
    }
  });

  it('lies below the pier however long it is', () => {
    // Calm, its drawing reaches 72 pixels above where it floats.
    const top = HABITATS.lake.area.y - 72;
    for (const { y } of pierCells(3)) expect((y + 1) * TILE).toBeLessThanOrEqual(top);
  });
});
