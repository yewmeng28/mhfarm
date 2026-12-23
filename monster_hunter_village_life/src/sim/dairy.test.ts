import { describe, expect, it } from 'vitest';
import { brush, fillTrough, milk, newDay, newMossoa, type Dairy } from './dairy';

const herd: Dairy = { mossoas: [newMossoa()], milk: 0 };

describe('Mossoa', () => {
  it('gives one milking the morning after it was fed', () => {
    const morning = newDay(fillTrough(herd), false);
    expect(morning.mossoas[0]).toEqual({ happiness: 70, fed: false, brushed: false, milkReady: true });
    const milked = milk(morning, 0);
    expect(milked.milk).toBe(1);
    expect(milk(milked, 0)).toBe(milked);
    // Unmilked, it waits rather than piling up.
    expect(milk(milk(newDay(fillTrough(morning), false), 0), 0).milk).toBe(1);
  });

  it('gives nothing when neglected, and recovers with care', () => {
    let state = herd;
    for (let day = 0; day < 6; day++) state = newDay(state, false);
    expect(state.mossoas[0]).toMatchObject({ happiness: 0, milkReady: false });
    expect(newDay(fillTrough(state), false).mossoas[0]!.milkReady).toBe(false);
  });

  it('does not suffer while the game is closed', () => {
    expect(newDay(herd, true).mossoas[0]!.happiness).toBe(60);
  });

  it('can be brushed once a day', () => {
    const brushed = brush(herd, 0);
    expect(brushed.mossoas[0]!.happiness).toBe(65);
    expect(brush(brushed, 0)).toBe(brushed);
  });

  it('feeds the herd together and tends each in turn', () => {
    const two: Dairy = { mossoas: [newMossoa(), newMossoa()], milk: 0 };
    const morning = newDay(fillTrough(two), false);
    expect(milk(milk(morning, 0), 1).milk).toBe(2);
    expect(brush(two, 1).mossoas.map((m) => m.brushed)).toEqual([false, true]);
    expect(brush(two, 2)).toBe(two);
  });
});
