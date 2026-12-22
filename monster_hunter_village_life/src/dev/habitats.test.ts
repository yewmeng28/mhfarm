import { describe, expect, it } from 'vitest';
import { AREAS } from '../content/areas';
import { HABITATS, reach } from './habitats';

describe('monster habitats', () => {
  it('keeps the ducks out of the serpent’s water', () => {
    const serpent = reach(HABITATS.lake);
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
});
