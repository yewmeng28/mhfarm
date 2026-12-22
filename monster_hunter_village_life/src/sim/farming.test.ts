import { describe, expect, it } from 'vitest';
import { HERB } from '../content/crops';
import { fertilise, grow, harvest, plant, water, type FarmState } from './farming';

const empty: FarmState = { plots: {}, seeds: 2, produce: 0, fertiliser: 0 };
const planted = plant(empty, 'a');
const ripen = (state: FarmState) => grow(water(state, 'a', HERB), HERB.minutesPerStage, HERB);

describe('farming', () => {
  it('uses a seed to plant, once per plot', () => {
    expect(planted.seeds).toBe(1);
    expect(planted.plots.a?.stage).toBe(1);
    expect(plant(planted, 'a')).toBe(planted);
    expect(plant({ ...empty, seeds: 0 }, 'a').plots).toEqual({});
  });

  it('does not grow without water', () => {
    expect(grow(planted, 10_000, HERB)).toBe(planted);
  });

  it('grows one stage per watering, after enough time', () => {
    const watered = water(planted, 'a', HERB);
    const early = grow(watered, HERB.minutesPerStage - 1, HERB);
    expect(early.plots.a).toMatchObject({ stage: 1, watered: true });
    expect(grow(early, 1, HERB).plots.a).toEqual({ stage: 2, watered: false, progress: 0 });
    // A long gap still only spends the one watering.
    expect(grow(watered, 10_000, HERB).plots.a?.stage).toBe(2);
  });

  it('advances a stage per fertiliser, only while there is some', () => {
    expect(fertilise(planted, 'a', HERB)).toBe(planted);
    const once = fertilise({ ...planted, fertiliser: 1 }, 'a', HERB);
    expect(once.plots.a?.stage).toBe(2);
    expect(once.fertiliser).toBe(0);
  });

  it('harvests only a mature crop, returning produce and a seed', () => {
    const half = ripen(planted);
    expect(harvest(half, 'a', HERB)).toBe(half);

    const mature = ripen(half);
    expect(water(mature, 'a', HERB)).toBe(mature);
    expect(harvest(mature, 'a', HERB)).toEqual({ plots: {}, seeds: 2, produce: 1, fertiliser: 0 });
  });
});
