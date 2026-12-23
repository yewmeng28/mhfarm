import { describe, expect, it } from 'vitest';
import { move } from '../sim/movement';
import { BARRIERS } from './barriers';
import { farmBounds, farmSolids } from './farmCollision';

/** Walking straight up the path at each gate, from a little inside the farm. */
const APPROACH = {
  pasture: { from: { x: 320, y: 60 }, towards: [0, -1] },
  grove: { from: { x: 224, y: 240 }, towards: [0, 1] },
  stream: { from: { x: 400, y: 150 }, towards: [1, 0] },
  mine: { from: { x: 48, y: 150 }, towards: [-1, 0] },
} as const;

describe('barriers', () => {
  it.each(BARRIERS)('$area cannot be walked through', ({ area, solid }) => {
    const { from, towards } = APPROACH[area];
    const [dx, dy] = towards;
    const open = move(from, dx, dy, 2, farmSolids(), farmBounds);
    const shut = move(from, dx, dy, 2, [...farmSolids(), solid], farmBounds);
    // Without the gate the player gets to the edge; with it they stop short.
    expect(Math.hypot(open.x - from.x, open.y - from.y)).toBeGreaterThan(Math.hypot(shut.x - from.x, shut.y - from.y) + 8);
    if (dx) expect(dx > 0 ? shut.x < solid.x : shut.x > solid.x + solid.width).toBe(true);
    else expect(dy > 0 ? shut.y <= solid.y : shut.y > solid.y + solid.height).toBe(true);
  });
});
