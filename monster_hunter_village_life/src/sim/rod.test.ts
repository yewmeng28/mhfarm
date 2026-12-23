import { describe, expect, it } from 'vitest';
import { createGameStore } from '../app/gameStore';
import { FISH_PER_DAY } from '../content/balance';
import { cast, step, type Fishing } from './fishing';
import { rodPose } from './rod';

const hand = { x: 300, y: 140 };
const water = { x: 344, y: 144 };
const half = () => 0.5;

describe('the rod', () => {
  it('is only out while fishing', () => {
    expect(rodPose({ phase: 'idle' }, hand, water, 0)).toBeNull();
  });

  it('winds back, then sends the float out to the water', () => {
    let fishing: Fishing = cast(half);
    expect(fishing.phase).toBe('casting');
    let back = false;
    let last = rodPose(fishing, hand, water, 0)!.lure;
    while (fishing.phase === 'casting') {
      const pose = rodPose(fishing, hand, water, 0)!;
      back ||= pose.tip.x < hand.x;
      // It flies there, without jumping.
      expect(Math.hypot(pose.lure.x - last.x, pose.lure.y - last.y)).toBeLessThan(12);
      last = pose.lure;
      fishing = step(fishing, 0.02);
    }
    expect(back).toBe(true);
    expect(Math.hypot(last.x - water.x, last.y - water.y)).toBeLessThan(6);
    expect(fishing.phase).toBe('waiting');
  });

  it('lifts a landed fish up out of the water to the player', () => {
    const at = (left: number) => rodPose({ phase: 'caught', left, fish: 'Catfish', size: 30 }, hand, water, 0)!;
    expect(at(2).lure.x).toBeCloseTo(water.x);
    expect(at(1).lure.y).toBeLessThan(hand.y);
    expect(at(1).lure.x).toBeLessThan(hand.x);
  });
});

describe('the day’s fish', () => {
  it('runs down with each catch and is back in the morning', () => {
    const game = createGameStore();
    expect(game.get().fishLeft).toBe(FISH_PER_DAY[0]);
    for (let i = 0; i < 20; i++) game.catchFish('Catfish', 30);
    expect(game.get()).toMatchObject({ fishLeft: 0, creel: { Catfish: FISH_PER_DAY[0] } });
    game.sleep();
    expect(game.get().fishLeft).toBe(FISH_PER_DAY[0]);
  });

  it('is bigger off a longer pier, from the day it is built', () => {
    const game = createGameStore();
    game.load({ ...game.get(), areas: ['grove', 'stream'], money: 1000, fishLeft: 1 });
    game.extendPier();
    expect(game.get().fishLeft).toBe(1 + FISH_PER_DAY[1]! - FISH_PER_DAY[0]!);
    game.sleep();
    expect(game.get().fishLeft).toBe(FISH_PER_DAY[1]);
  });
});
