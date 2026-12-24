import { describe, expect, it } from 'vitest';
import { createGameStore, newGame, type GameState } from '../app/gameStore';
import { FISH_PER_DAY, RAIN_FISH } from '../content/balance';
import { dayOf, fishFor, headlines, marketOn, newsOn, rainOn, tengguliAbout, weatherOn } from './daily';
import { canProduce, payFor, deliver } from './orders';

const days = Array.from({ length: 200 }, (_, i) => i + 1);
const first = (test: (day: number) => boolean) => days.find(test)!;
/** The clock at seven on the morning of a day. */
const morningOf = (day: number) => (day - 1) * 1440 + 7 * 60;

describe('the weather', () => {
  it('turns over at six in the morning', () => {
    expect(dayOf(6 * 60)).toBe(1);
    expect(dayOf(1440 + 5 * 60)).toBe(1);
    expect(dayOf(1440 + 6 * 60)).toBe(2);
  });

  it('is fine to begin with, and rains now and then after', () => {
    expect([weatherOn(1), weatherOn(2)]).toEqual(['sunny', 'sunny']);
    const wet = days.filter((day) => weatherOn(day) === 'rain').length;
    expect(wet).toBeGreaterThan(20);
    expect(wet).toBeLessThan(90);
  });

  it('waters the crops and stirs the fish', () => {
    const rainy = first((day) => weatherOn(day) === 'rain');
    const planted: GameState = { ...newGame(), plots: { '3,11': { kind: 'herb', stage: 1, watered: false, progress: 0 } } };
    expect(rainOn(planted, morningOf(rainy)).plots['3,11']!.watered).toBe(true);
    expect(rainOn(planted, morningOf(1))).toBe(planted);
    expect(fishFor(1, rainy)).toBe(FISH_PER_DAY[0]! + RAIN_FISH);
    expect(fishFor(1, 1)).toBe(FISH_PER_DAY[0]);
  });

  it('waters what is planted while it rains', () => {
    const rainy = first((day) => weatherOn(day) === 'rain');
    const game = createGameStore();
    game.load({ ...game.get(), minutes: morningOf(rainy) });
    game.plant('3,11');
    game.tick(1);
    expect(game.get().plots['3,11']!.watered).toBe(true);
  });
});

describe('the news', () => {
  it('has market days that ask only for what can be made', () => {
    for (const day of days) {
      const item = marketOn(newGame(), day);
      if (item) expect(canProduce(newGame(), item)).toBe(true);
      expect(item !== null).toBe(newsOn(day) === 'market');
    }
  });

  it('pays double for the day’s item', () => {
    const order = { client: 'the innkeeper', item: 'egg' as const, quantity: 2, dueAt: 9e5, reward: 40, urgent: false };
    const state = { ...newGame(), eggs: 2, orders: [order] };
    expect(payFor(state, order)).toBe(40);
    expect(payFor({ ...state, market: 'egg' }, order)).toBe(80);
    expect(deliver({ ...state, market: 'egg' }, 0).money).toBe(state.money + 80);
  });

  it('is told in two lines', () => {
    const day = first((d) => newsOn(d) === 'market');
    const state = { ...newGame(), minutes: morningOf(day) };
    const lines = headlines(state, (item) => item);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('pay double');
  });
});

describe('Tengguli', () => {
  it('visits some days and not others, and is about whenever the news says so', () => {
    const visits = days.filter(tengguliAbout).length;
    expect(visits).toBeGreaterThan(80);
    expect(visits).toBeLessThan(140);
    expect(days.filter((day) => newsOn(day) === 'sighting').every(tengguliAbout)).toBe(true);
  });
});
