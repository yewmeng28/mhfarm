import { describe, expect, it } from 'vitest';
import { collectHoney, emptyHive, growHives, plantFlowers, type Apiary } from './apiary';
import { BITE_SECONDS, cast, IDLE, reel, step } from './fishing';

const yard: Apiary = { hives: [emptyHive], honey: 0, money: 10 };

describe('beekeeping', () => {
  it('fills once, and waits to be collected', () => {
    const full = growHives(yard, 5000);
    expect(full.hives[0]?.honey).toBe(1);
    expect(growHives(full, 5000).hives[0]?.honey).toBe(1);
    expect(collectHoney(full, 0).honey).toBe(1);
    expect(collectHoney(yard, 0)).toBe(yard);
  });

  it('gives double with flowers, which cost money', () => {
    const planted = plantFlowers(yard, 0);
    expect(planted.money).toBe(0);
    expect(plantFlowers(planted, 0)).toBe(planted);
    expect(growHives(planted, 720).hives[0]?.honey).toBe(2);
  });
});

describe('fishing', () => {
  const half = () => 0.5;

  it('catches only during the bite', () => {
    const waiting = cast(half);
    expect(reel(waiting, half)).toBe(waiting);
    const bite = step(waiting, 10);
    expect(bite.phase).toBe('bite');
    expect(reel(bite, half)).toMatchObject({ phase: 'caught', fish: 'Sushifish' });
  });

  it('loses the fish when too slow, then is ready again', () => {
    const missed = step(step(cast(half), 10), BITE_SECONDS);
    expect(missed.phase).toBe('missed');
    expect(step(missed, 10)).toBe(IDLE);
  });
});
