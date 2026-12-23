import { describe, expect, it } from 'vitest';
import { newGame, type GameState } from '../app/gameStore';
import { DISH_IDS, DISHES } from '../content/recipes';
import { canCook, cook } from './cooking';
import { canProduce, deliver, stockOf, type Item } from './orders';

const larder = (): GameState => ({ ...newGame(), eggs: 5, produce: { herb: 4, clearleaf: 0, emberleaf: 1 }, creel: { Snakehead: 0, Catfish: 1 } });

describe('cooking', () => {
  it('uses up the ingredients and makes one dish', () => {
    const done = cook(larder(), 'custard');
    expect(done).toMatchObject({ eggs: 3, produce: { herb: 2 }, dishes: { custard: 1 } });
    expect(cook(done, 'sambal')).toMatchObject({ creel: { Catfish: 0 }, produce: { emberleaf: 0 }, dishes: { sambal: 1 } });
  });

  it('does nothing when something is missing', () => {
    const state = larder();
    expect(canCook(state, 'honeycake')).toBe(false);
    expect(cook(state, 'honeycake')).toBe(state);
  });

  it('pays more for a dish than for what went into it', () => {
    const goods: Partial<Record<Item, number>> = { herb: 40, egg: 20, wild: 45, clearleaf: 60, milk: 70, emberleaf: 110, fish: 30 };
    for (const id of DISH_IDS) {
      const raw = Object.entries(DISHES[id].needs).reduce((sum, [item, need]) => sum + goods[item as Item]! * need, 0);
      expect(DISHES[id].price, id).toBeGreaterThan(raw);
    }
  });

  it('can be ordered once every ingredient can be had, and delivered', () => {
    const state = larder();
    // Not until the village has its first project behind it.
    expect(canProduce(state, 'custard')).toBe(false);
    expect(canProduce({ ...state, areas: ['grove'] }, 'custard')).toBe(true);
    expect(canProduce(state, 'honeycake')).toBe(false);
    expect(canProduce({ ...state, areas: ['grove'] }, 'honeycake')).toBe(true);

    const cooked = cook(state, 'custard');
    const ordered = { ...cooked, orders: [{ client: 'the village cook', item: 'custard' as const, quantity: 1, dueAt: 9999, reward: 170, urgent: false }] };
    const paid = deliver(ordered, 0);
    expect(stockOf(paid, 'custard')).toBe(0);
    expect(paid.money).toBe(state.money + 170);
  });
});
