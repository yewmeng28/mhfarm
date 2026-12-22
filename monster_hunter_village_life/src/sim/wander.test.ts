import { describe, expect, it } from 'vitest';
import { createWanderer, wander } from './wander';

const area = { x: 10, y: 20, width: 50, height: 30 };
let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

describe('wandering', () => {
  it('stays inside its area, even when chased', () => {
    let animal = createWanderer(area, random);
    for (let i = 0; i < 3000; i++) {
      animal = wander(animal, 0.05, area, 20, random, { x: animal.x - 3, y: animal.y - 3 });
      expect(animal.x >= 10 && animal.x <= 60 && animal.y >= 20 && animal.y <= 50).toBe(true);
    }
  });

  it('runs away from a threat', () => {
    const animal = { x: 30, y: 30, target: { x: 30, y: 30 }, rest: 5, fleeing: false };
    const next = wander(animal, 0.1, area, 20, random, { x: 20, y: 30 });
    expect(next.x).toBeGreaterThan(30);
  });
});
