import { describe, expect, it } from 'vitest';
import { perHoney } from '../content/honey';
import { collectHoney, emptyHive, growHives, plantFlowers, type Apiary } from './apiary';
import { BITE_SECONDS, cast, IDLE, reel, step } from './fishing';

const yard: Apiary = { hives: [emptyHive], honey: perHoney(() => 0), flowersTried: [], money: 10 };

describe('beekeeping', () => {
  it('fills once, and waits to be collected', () => {
    const full = growHives(yard, 5000);
    expect(full.hives[0]).toMatchObject({ honey: 1, comb: 'wild' });
    expect(growHives(full, 5000).hives[0]?.honey).toBe(1);
    expect(collectHoney(full, 0).honey.wild).toBe(1);
    expect(collectHoney(yard, 0)).toBe(yard);
  });

  it('gives twice as much of the flower’s own honey', () => {
    const planted = plantFlowers(yard, 0, 'jasmine');
    expect(planted).toMatchObject({ money: 0, flowersTried: ['jasmine'] });
    expect(plantFlowers(planted, 0, 'jasmine')).toBe(planted);
    expect(plantFlowers(yard, 0, 'torch')).toBe(yard);

    const full = growHives(planted, 720);
    expect(full.hives[0]).toMatchObject({ honey: 2, comb: 'jasmine' });
    expect(collectHoney(full, 0).honey).toMatchObject({ jasmine: 2, wild: 0 });
  });
});

describe('fishing', () => {
  const half = () => 0.5;

  it('catches only during the bite', () => {
    // The line is thrown before there is any waiting to do.
    const waiting = step(cast(half), 1);
    expect(waiting.phase).toBe('waiting');
    expect(reel(waiting, half)).toBe(waiting);
    const bite = step(waiting, 10);
    expect(bite.phase).toBe('bite');
    expect(reel(bite, half)).toMatchObject({ phase: 'caught', fish: 'Snakehead' });
  });

  it('loses the fish when too slow, then is ready again', () => {
    const missed = step(step(step(cast(half), 1), 10), BITE_SECONDS);
    expect(missed.phase).toBe('missed');
    expect(step(missed, 10)).toBe(IDLE);
  });
});
