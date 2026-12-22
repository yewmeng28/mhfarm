import { describe, expect, it } from 'vitest';
import { clean, collectEgg, feed, newDay, pet, type CoopState } from './husbandry';
import { deliver, expire, nextOrder, type Business } from './orders';

const coop: CoopState = {
  hens: [{ name: 'A', happiness: 60, petted: false }, { name: 'B', happiness: 20, petted: false }],
  fedToday: false,
  penDirty: true,
  nestEggs: 0,
  eggs: 0,
  fertiliser: 0,
};
const shop: Business = { order: null, orderCount: 0, trust: 0, money: 0, produce: 0, eggs: 0, fish: 0, honey: 0, seeds: 8, fertiliser: 0 };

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
  it('pays for a delivery once there is enough stock', () => {
    const open = nextOrder(shop, 360);
    expect(open.order).toMatchObject({ item: 'herb', quantity: 2, dueAt: 4 * 1440 });
    expect(deliver(open)).toBe(open);
    const done = deliver({ ...open, produce: 3, trust: 2 });
    expect(done).toMatchObject({ order: null, produce: 1, money: 80, trust: 3 });
  });

  it('loses only the order when late, and never drops trust below zero', () => {
    const open = nextOrder({ ...shop, trust: 2, money: 50 }, 360);
    expect(expire(open, open.order!.dueAt)).toBe(open);
    const late = expire(open, open.order!.dueAt + 1);
    expect(late).toMatchObject({ order: null, trust: 1, money: 50 });
    expect(expire({ ...open, trust: 0 }, open.order!.dueAt + 1).trust).toBe(0);
    expect(nextOrder(late, 0).order).not.toBeNull();
  });

  it('offers bigger, better paid orders as trust grows', () => {
    const at = (trust: number) => nextOrder({ ...shop, trust }, 360).order!;
    expect(at(0)).toMatchObject({ quantity: 2, reward: 80 });
    expect(at(2)).toMatchObject({ quantity: 3, reward: 150 });
    expect(at(5)).toMatchObject({ quantity: 4, reward: 240 });
  });

  it('only rushes the player when they can meet it', () => {
    const third = { ...shop, orderCount: 2 };
    expect(nextOrder(third, 360).order?.urgent).toBe(false);
    expect(nextOrder({ ...third, fertiliser: 2 }, 360).order).toMatchObject({ urgent: true, dueAt: 720, reward: 80 });
  });
});
