import { describe, expect, it } from 'vitest';
import { CROPS, HERB, perCrop } from '../content/crops';
import { fertilise, grow, harvest, plant, water, type FarmState } from './farming';

const none = perCrop(() => 0);
const empty: FarmState = { plots: {}, seeds: { ...none, herb: 2, emberleaf: 1 }, produce: none, fertiliser: 0 };
const planted = plant(empty, 'a', 'herb');
const ripen = (state: FarmState) => grow(water(state, 'a'), HERB.minutesPerStage);

describe('farming', () => {
  it('uses a seed to plant, once per plot', () => {
    expect(planted.seeds.herb).toBe(1);
    expect(planted.plots.a).toMatchObject({ kind: 'herb', stage: 1 });
    expect(plant(planted, 'a', 'herb')).toBe(planted);
    expect(plant(empty, 'a', 'clearleaf')).toBe(empty);
  });

  it('does not grow without water', () => {
    expect(grow(planted, 10_000)).toBe(planted);
  });

  it('grows one stage per watering, after enough time', () => {
    const watered = water(planted, 'a');
    const early = grow(watered, HERB.minutesPerStage - 1);
    expect(early.plots.a).toMatchObject({ stage: 1, watered: true });
    expect(grow(early, 1).plots.a).toMatchObject({ stage: 2, watered: false, progress: 0 });
    // A long gap still only spends the one watering.
    expect(grow(watered, 10_000).plots.a?.stage).toBe(2);
  });

  it('takes longer for a slower crop', () => {
    const emberleaf = water(plant(empty, 'a', 'emberleaf'), 'a');
    expect(grow(emberleaf, HERB.minutesPerStage).plots.a?.stage).toBe(1);
    expect(grow(emberleaf, CROPS.emberleaf.minutesPerStage).plots.a?.stage).toBe(2);
  });

  it('advances a stage per fertiliser, only while there is some', () => {
    expect(fertilise(planted, 'a')).toBe(planted);
    const once = fertilise({ ...planted, fertiliser: 1 }, 'a');
    expect(once.plots.a?.stage).toBe(2);
    expect(once.fertiliser).toBe(0);
  });

  it('harvests only a mature crop; only Herb gives a seed back', () => {
    const half = ripen(planted);
    expect(harvest(half, 'a')).toBe(half);

    const mature = ripen(half);
    expect(water(mature, 'a')).toBe(mature);
    const done = harvest(mature, 'a');
    expect(done).toMatchObject({ plots: {}, seeds: { herb: 2 }, produce: { herb: 1 } });

    const emberleaf = fertilise(fertilise({ ...plant(empty, 'b', 'emberleaf'), fertiliser: 2 }, 'b'), 'b');
    expect(harvest(emberleaf, 'b')).toMatchObject({ seeds: { emberleaf: 0 }, produce: { emberleaf: 1 } });
  });
});
