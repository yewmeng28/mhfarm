import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../app/gameStore';
import { CHAPTERS } from '../content/chapters';
import { VILLAGERS } from '../content/villagers';
import { canGive, give, requirements } from './village';
import { hasArrived, orderFrom, ROAD_END, VISIT_SPOT, walk, wantedVisitor, type Visitor } from './visitor';

const stocked = (): GameState => ({ ...newGame(), money: 300, eggs: 10, produce: { herb: 3, clearleaf: 0, emberleaf: 0 } });

describe('the village project', () => {
  it('takes only what it needs, a little at a time', () => {
    const eggs = give(stocked(), 'egg', 0);
    expect(eggs).toMatchObject({ eggs: 4, given: { egg: 6 }, chapter: 0 });
    expect(give(eggs, 'egg', 0)).toBe(eggs);

    const herbs = give(eggs, 'herb', 0);
    expect(herbs.produce.herb).toBe(0);
    expect(requirements(herbs).find((r) => r.gift === 'herb')).toMatchObject({ given: 3, need: 5, have: 0 });
    expect(give(herbs, 'herb', 0)).toBe(herbs);
  });

  it('opens the honey grove when the last of it arrives', () => {
    let state = give(give({ ...stocked(), produce: { herb: 8, clearleaf: 0, emberleaf: 0 } }, 'egg', 0), 'herb', 0);
    expect(state.areas).toEqual([]);
    state = give(state, 'coins', 0);
    expect(state).toMatchObject({ money: 200, chapter: 1, given: {}, areas: ['grove'] });
    expect(state.produce.herb).toBe(3);
    expect(canGive(state)).toBe(false);
    expect(requirements(state)).toEqual([]);
  });

  it('has a chapter to start with', () => {
    expect(CHAPTERS[0]!.opens).toBe('grove');
    expect(canGive(newGame())).toBe(true);
  });
});

describe('villagers', () => {
  const run = (visitor: Visitor, seconds: number, wanted: string | null) => {
    for (let t = 0; t < seconds; t += 0.1) visitor = walk(visitor, 0.1, wanted);
    return visitor;
  };

  it('cover everyone who sends an order', () => {
    let state = { ...newGame(), areas: ['grove', 'pasture', 'stream', 'mine'] as GameState['areas'], mineDepth: 3, discovered: ['herb', 'clearleaf', 'emberleaf'] as GameState['discovered'], flowersTried: ['jasmine', 'hibiscus', 'torch'] as GameState['flowersTried'] };
    for (let i = 0; i < 40; i++) {
      for (const order of state.orders) expect(VILLAGERS[order.client], order.client).toBeDefined();
      state = { ...state, orders: [], orderCount: state.orderCount + 1 };
      state.orders = give({ ...state, eggs: 99, money: 9999, produce: { herb: 99, clearleaf: 0, emberleaf: 0 } }, 'egg', 0).orders;
    }
  });

  it('come by day while they have an order, and leave at night', () => {
    const state = newGame();
    const who = wantedVisitor(state, null)!;
    expect(state.orders.map((o) => o.client)).toContain(who);
    expect(orderFrom(state, who)).not.toBeNull();
    expect(wantedVisitor(state, who)).toBe(who);
    expect(wantedVisitor({ ...state, minutes: 22 * 60 }, who)).toBeNull();
    expect(wantedVisitor({ ...state, orders: [] }, who)).toBeNull();
  });

  it('walk up the road, wait, and walk away again', () => {
    const arriving = walk({ who: null, x: ROAD_END }, 0.1, 'the healer');
    expect(hasArrived(arriving)).toBe(false);
    const there = run(arriving, 6, 'the healer');
    expect(there).toEqual({ who: 'the healer', x: VISIT_SPOT.x });
    expect(hasArrived(there)).toBe(true);
    // Someone else waits until the road is clear.
    expect(walk(there, 0.1, 'the smith')).toMatchObject({ who: 'the healer' });
    expect(run(there, 12, 'the smith')).toEqual({ who: 'the smith', x: VISIT_SPOT.x });
    expect(run(there, 6, null).who).toBeNull();
  });
});
