import { describe, expect, it } from 'vitest';
import { clampToRadius, padDirection } from './interaction';

describe('touch pad', () => {
  it('ignores small movements', () => {
    expect(padDirection(3, 3, 12)).toEqual({ x: 0, y: 0 });
  });

  it('keeps the knob inside the ring', () => {
    expect(clampToRadius(3, 4, 10)).toEqual({ x: 3, y: 4 });
    expect(clampToRadius(30, 40, 10)).toEqual({ x: 6, y: 8 });
  });

  it('snaps to eight directions', () => {
    expect(padDirection(40, 5, 12)).toEqual({ x: 1, y: 0 });
    expect(padDirection(-30, -28, 12)).toEqual({ x: -1, y: -1 });
    expect(padDirection(2, 40, 12)).toEqual({ x: 0, y: 1 });
  });
});
