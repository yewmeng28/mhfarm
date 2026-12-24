import { describe, expect, it } from 'vitest';
import { createGameStore, newGame, type GameState } from '../app/gameStore';
import { HONEY, perHoney } from '../content/honey';
import { FINE_PAY, HELPER_JARS } from '../content/tengguli';
import { parseSave, serialize } from '../persistence/saveData';
import { dayOf, headlines, tengguliAbout } from './daily';
import { collectByHand, helperRounds, readyToHelp } from './helper';
import { canDeliver, deliver, expire, fillOrders, takeStock } from './orders';

/** Minutes at an hour of a day. */
const at = (day: number, hour: number) => (day - 1) * 1440 + hour * 60;
const day = (about: boolean) => Array.from({ length: 100 }, (_, i) => i + 2).find((d) => tengguliAbout(d) === about)!;
const visiting = day(true);

const hives = (): GameState['hives'] => newGame().hives.map((hive) => ({ ...hive, honey: 2 }));
const friend = (): GameState => ({ ...newGame(), areas: ['grove'], tengguliCalmed: true, hives: hives(), minutes: at(visiting, 8) });
const helped = (): GameState => ({ ...friend(), tengguliHelps: true });

describe('learning the work', () => {
  it('counts what the player collects, and marks it fine', () => {
    const state = collectByHand(friend(), 0);
    expect([state.honeyByHand, state.honey.wild, state.fine.wild]).toEqual([2, 2, 2]);
  });

  it('takes the work on for a second cake, once it has seen enough', () => {
    const game = createGameStore();
    game.load({ ...friend(), dishes: { ...newGame().dishes, honeycake: 1 }, honeyByHand: HELPER_JARS - 1 });
    game.recruitTengguli();
    expect(game.get().tengguliHelps).toBe(false);
    game.collectHoney(0);
    expect(readyToHelp(game.get())).toBe(true);
    game.recruitTengguli();
    expect([game.get().tengguliHelps, game.get().dishes.honeycake]).toEqual([true, 0]);
  });
});

describe('gathering', () => {
  it('takes one ripe hive every half hour, and the jars are not fine', () => {
    const one = helperRounds(helped(), at(visiting, 9) - 1, at(visiting, 9));
    expect([one.honey.wild, one.fine.wild, one.honeyByHand]).toEqual([2, 0, 0]);
    const both = helperRounds(one, at(visiting, 9), at(visiting, 9) + 30);
    expect(both.haul).toEqual({ day: visiting, jars: 4 });
  });

  it('leaves the hives alone before nine, at night, on other days and until asked', () => {
    const idle = (state: GameState, from: number) => helperRounds(state, from, from + 60).honey.wild;
    expect(idle(helped(), at(visiting, 7))).toBe(0);
    expect(idle(helped(), at(visiting, 21))).toBe(0);
    expect(idle(helped(), at(day(false), 10))).toBe(0);
    expect(idle(friend(), at(visiting, 10))).toBe(0);
  });

  it('works while the player is busy elsewhere, and says so next morning', () => {
    const game = createGameStore();
    game.load({ ...helped(), minutes: at(visiting, 10) });
    game.sleep();
    const state = game.get();
    expect(dayOf(state.minutes)).toBe(visiting + 1);
    expect(state.haul).toEqual({ day: visiting, jars: 4 });
    expect(headlines(state, String)).toContain('Tengguli gathered 4 jars of honey for you yesterday.');
  });

  it('lets the player know when it is ready to help', () => {
    const line = 'Tengguli has been watching you work the hives. Another honey cake might win a helper.';
    expect(headlines({ ...friend(), honeyByHand: HELPER_JARS }, String)).toContain(line);
    expect(headlines(friend(), String)).not.toContain(line);
    expect(headlines({ ...helped(), honeyByHand: HELPER_JARS }, String)).not.toContain(line);
  });
});

describe('fine honey', () => {
  const stock = (fine: number): GameState => ({ ...helped(), honey: perHoney(() => 6), fine: perHoney(() => fine), orders: [] });

  it('is asked for by one special request at a time, at double pay', () => {
    const { orders } = fillOrders(stock(0), at(visiting, 6));
    expect(orders.filter((order) => order.fine)).toHaveLength(1);
    const [special] = orders;
    expect(special).toMatchObject({ item: 'wild', quantity: 2, fine: true, reward: HONEY.wild.orderPrice * 2 * FINE_PAY });
    expect(fillOrders(friend(), at(visiting, 6)).orders.some((order) => order.fine)).toBe(false);
  });

  it('is the only thing that fills one', () => {
    const state = fillOrders(stock(1), at(visiting, 6));
    expect(canDeliver(state, state.orders[0]!)).toBe(false);
    const enough = { ...state, fine: perHoney(() => 3) };
    const after = deliver(enough, 0);
    expect([after.honey.wild, after.fine.wild]).toEqual([4, 1]);
  });

  it('is kept back while ordinary jars are left', () => {
    expect(takeStock(stock(2), 'wild', 3).fine.wild).toBe(2);
    expect(takeStock(stock(2), 'wild', 5).fine.wild).toBe(1);
  });

  it('costs no trust when a special request is missed', () => {
    const state = fillOrders({ ...stock(0), trust: 3 }, at(visiting, 6));
    const special = state.orders.filter((order) => order.fine);
    expect(expire({ ...state, orders: special }, special[0]!.dueAt + 1)).toMatchObject({ trust: 3, orders: [] });
  });
});

describe('saves', () => {
  it('keep the helper and the special request', () => {
    const state = fillOrders({ ...helped(), honeyByHand: 41, honey: perHoney(() => 3), fine: perHoney(() => 1), orders: [] }, at(visiting, 6));
    expect(parseSave(serialize(state, 0))).toMatchObject({ tengguliHelps: true, honeyByHand: 41, fine: state.fine, orders: state.orders });
  });

  it('from before count the honey in stock as fine', () => {
    const old = JSON.parse(serialize({ ...newGame(), honey: perHoney(() => 4) }, 0));
    delete old.tengguliHelps;
    delete old.honeyByHand;
    delete old.fine;
    delete old.haul;
    expect(parseSave(JSON.stringify({ ...old, version: 13 }))).toMatchObject({ fine: perHoney(() => 4), tengguliHelps: false, honeyByHand: 0 });
  });
});
