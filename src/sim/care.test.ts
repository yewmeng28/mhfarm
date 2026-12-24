import { describe, expect, it } from 'vitest';
import { perCrop } from '../content/crops';
import { perHoney } from '../content/honey';
import { perFine } from '../content/fine';
import { perOre } from '../content/mine';
import { clean, collectEgg, feed, newDay, pet, type CoopState } from './husbandry';
import { deliver, expire, fillOrders, readyOrders, type Business } from './orders';

const coop: CoopState = {
  hens: [{ name: 'A', happiness: 60, petted: false }, { name: 'B', happiness: 20, petted: false }],
  fedToday: false,
  penDirty: true,
  nestEggs: 0,
  eggs: 0,
  fertiliser: 0,
};
const none = perCrop(() => 0);
const shop: Business = {
  milk: 0, orders: [], orderCount: 0, trust: 0, money: 0, market: null, produce: none, seeds: { ...none, herb: 8 },
  eggs: 0, dishes: { custard: 0, honeycake: 0, bluemilk: 0, sambal: 0 }, creel: { Snakehead: 0, Catfish: 0 }, honey: perHoney(() => 0), fine: perFine(() => 0), tengguliHelps: false, nawabulanHelps: false, tingulirHelps: false, lomborongHelps: false, flowersTried: [], ore: perOre(() => 0), mineDepth: 1, fertiliser: 0, areas: [], discovered: ['herb'],
};

describe('hen care', () => {
  it('lays eggs only when fed, and only from hens that are happy enough', () => {
    expect(newDay(coop, false).nestEggs).toBe(0);
    const morning = newDay(feed(coop), false);
    expect(morning.nestEggs).toBe(1);
    expect(collectEgg(morning).eggs).toBe(1);
  });

  it('counts petting once a day and yields fertiliser from cleaning', () => {
    const petted = pet(coop, 0);
    expect(petted.hens[0]?.happiness).toBe(65);
    expect(pet(petted, 0)).toBe(petted);
    expect(clean(coop).fertiliser).toBe(1);
    expect(clean(clean(coop)).fertiliser).toBe(1);
  });

  it('lowers happiness with neglect, but not for time away, and keeps every hen', () => {
    let neglected = coop;
    for (let i = 0; i < 20; i++) neglected = newDay(neglected, false);
    expect(neglected.hens.map((h) => h.happiness)).toEqual([0, 0]);
    expect(newDay(coop, true).hens[0]?.happiness).toBe(60);
  });
});

describe('orders', () => {
  const open = fillOrders(shop, 360);

  it('keeps three open at once', () => {
    // Only what a new farm can make.
    expect(open.orders.map((o) => o.item)).toEqual(['herb', 'egg', 'herb']);
    expect(open.orders[0]).toMatchObject({ quantity: 2, dueAt: 4 * 1440, urgent: false });
    expect(fillOrders(open, 360)).toBe(open);
  });

  it('pays for a delivery, leaving its place empty until more are posted', () => {
    expect(deliver(open, 0)).toBe(open);
    const done = deliver({ ...open, produce: { ...none, herb: 3 }, trust: 2 }, 0);
    expect(done).toMatchObject({ produce: { herb: 1 }, money: 80, trust: 3 });
    expect(done.orders.map((o) => o.item)).toEqual(['egg', 'herb']);
    expect(fillOrders(done, 1800).orders).toHaveLength(3);
  });

  it('lists what is ready, soonest due first', () => {
    expect(readyOrders(open)).toEqual([]);
    // Eggs are due a day before herbs.
    expect(readyOrders({ ...open, produce: { ...none, herb: 5 }, eggs: 5 })).toEqual([1, 0, 2]);
  });

  it('loses only late orders, and never drops trust below zero', () => {
    expect(expire(open, 360)).toBe(open);
    // By then the eggs are late; the herbs have another day or two.
    const late = expire({ ...open, trust: 4, money: 50 }, 3 * 1440 + 1);
    expect(late).toMatchObject({ trust: 3, money: 50 });
    expect(late.orders).toHaveLength(2);
    expect(expire(open, 30 * 1440).trust).toBe(0);
  });

  it('offers bigger, better paid orders as trust grows', () => {
    const at = (trust: number) => fillOrders({ ...shop, trust }, 360).orders[0]!;
    expect(at(0)).toMatchObject({ quantity: 2, reward: 80 });
    expect(at(2)).toMatchObject({ quantity: 3, reward: 150 });
    expect(at(5)).toMatchObject({ quantity: 4, reward: 240 });
  });

  it('rushes only when it can be met, and one at a time', () => {
    const fourth = { ...shop, orderCount: 3 };
    expect(fillOrders(fourth, 360).orders[0]?.urgent).toBe(false);
    const rushed = fillOrders({ ...fourth, fertiliser: 2 }, 360).orders;
    expect(rushed[0]).toMatchObject({ urgent: true, dueAt: 720, reward: 80 });
    expect(rushed.filter((o) => o.urgent)).toHaveLength(1);
  });

  it('asks for ore only as deep as the mine goes', () => {
    const ores = (mineDepth: number) => {
      let next: Business = { ...shop, areas: ['mine'], mineDepth };
      const seen = new Set<string>();
      for (let i = 0; i < 30; i++) {
        next = fillOrders({ ...next, orders: [] }, 360);
        next.orders.forEach((order) => seen.add(order.item));
      }
      return ['tin', 'silver', 'sapphire'].filter((ore) => seen.has(ore));
    };
    expect(ores(1)).toEqual(['tin']);
    expect(ores(3)).toEqual(['tin', 'silver', 'sapphire']);
  });

  it('asks for new goods only once they can be made', () => {
    const items = (state: Business) => {
      let next = state;
      const seen = new Set<string>();
      for (let i = 0; i < 20; i++) {
        next = fillOrders({ ...next, orders: [] }, 360);
        next.orders.forEach((order) => seen.add(order.item));
      }
      return [...seen].sort();
    };
    expect(items(shop)).toEqual(['egg', 'herb']);
    expect(items({ ...shop, areas: ['grove'] })).toEqual(['custard', 'egg', 'herb', 'honeycake', 'wild']);
    expect(items({ ...shop, areas: ['grove'], flowersTried: ['hibiscus'] })).toEqual(['custard', 'egg', 'herb', 'hibiscus', 'honeycake', 'wild']);
    expect(items({ ...shop, areas: ['grove', 'stream'], discovered: ['herb', 'clearleaf', 'emberleaf'] })).toEqual(
      ['clearleaf', 'custard', 'egg', 'emberleaf', 'fish', 'herb', 'honeycake', 'sambal', 'wild'],
    );
  });
});
