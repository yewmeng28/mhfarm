import { describe, expect, it } from 'vitest';
import { brush, fillTrough, milk, newDay, type Dairy } from './dairy';

const herd: Dairy = { mossoa: { happiness: 60, fed: false, brushed: false, milkReady: false }, milk: 0 };

describe('Mossoa', () => {
  it('gives one milking the morning after it was fed', () => {
    const morning = newDay(fillTrough(herd), false);
    expect(morning.mossoa).toEqual({ happiness: 70, fed: false, brushed: false, milkReady: true });
    const milked = milk(morning);
    expect(milked.milk).toBe(1);
    expect(milk(milked)).toBe(milked);
    // Unmilked, it waits rather than piling up.
    expect(milk(milk(newDay(fillTrough(morning), false))).milk).toBe(1);
  });

  it('gives nothing when neglected, and recovers with care', () => {
    let state = herd;
    for (let day = 0; day < 6; day++) state = newDay(state, false);
    expect(state.mossoa).toMatchObject({ happiness: 0, milkReady: false });
    expect(newDay(fillTrough(state), false).mossoa.milkReady).toBe(false);
  });

  it('does not suffer while the game is closed', () => {
    expect(newDay(herd, true).mossoa.happiness).toBe(60);
  });

  it('can be brushed once a day', () => {
    const brushed = brush(herd);
    expect(brushed.mossoa.happiness).toBe(65);
    expect(brush(brushed)).toBe(brushed);
  });
});
