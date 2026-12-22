import { describe, expect, it } from 'vitest';
import { stageFor, toStage } from './stage';

describe('stage', () => {
  it('is turned to landscape on an upright phone only', () => {
    expect(stageFor(390, 750, true)).toEqual({ turned: true, width: 750, height: 390, compact: true });
    expect(stageFor(750, 390, false)).toMatchObject({ turned: false, width: 750, height: 390 });
    expect(stageFor(800, 1200, false)).toEqual({ turned: false, width: 800, height: 1200, compact: false });
  });

  it('turns thumb movements to match', () => {
    // Turned clockwise, the stage's "right" points down the screen and its "up" points right.
    expect(toStage(0, 10, true)).toEqual({ x: 10, y: 0 });
    expect(toStage(10, 0, true)).toEqual({ x: 0, y: -10 });
    expect(toStage(3, 4, false)).toEqual({ x: 3, y: 4 });
  });
});
