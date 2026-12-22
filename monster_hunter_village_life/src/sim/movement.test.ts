import { describe, expect, it } from 'vitest';
import { facingFor, move, SPEED } from './movement';

const bounds = { x: 0, y: 0, width: 200, height: 200 };
const wall = { x: 100, y: 0, width: 4, height: 200 };
const start = { x: 50, y: 50 };

describe('movement', () => {
  it('moves at the same speed diagonally', () => {
    const end = move(start, 1, 1, 1, [], bounds);
    expect(Math.hypot(end.x - start.x, end.y - start.y)).toBeCloseTo(SPEED);
  });

  it('does not pass through a thin wall on a very slow frame', () => {
    const end = move(start, 1, 0, 5, [wall], bounds);
    expect(end.x).toBeLessThanOrEqual(95);
    expect(end.x).toBeGreaterThan(92);
  });

  it('slides along a wall', () => {
    const end = move({ x: 94, y: 50 }, 1, 1, 0.5, [wall], bounds);
    expect(end.x).toBeLessThanOrEqual(95);
    expect(end.y).toBeGreaterThan(70);
  });

  it('stays inside the map', () => {
    const end = move(start, -1, -1, 10, [], bounds);
    expect(end.x).toBeGreaterThanOrEqual(5);
    expect(end.y).toBeGreaterThanOrEqual(6);
  });

  it('keeps the last facing when standing still', () => {
    expect(facingFor(0, 0, 'left')).toBe('left');
    expect(facingFor(0, -1, 'left')).toBe('up');
  });
});
