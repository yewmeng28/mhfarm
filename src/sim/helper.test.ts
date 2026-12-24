import { describe, expect, it } from 'vitest';
import { createGameStore, newGame, type GameState } from '../app/gameStore';
import type { Crop } from './farming';
import { CROPS, perCrop } from '../content/crops';
import { farmPlots } from '../content/farmArt';
import { HONEY, perHoney } from '../content/honey';
import { perFine } from '../content/fine';
import { HELPER_ORE } from '../content/lomborong';
import { perOre } from '../content/mine';
import { HELPER_MILKINGS } from '../content/tingulir';
import { BEDS_PER_ROUND, FRIENDLY_FISH, HELPER_BEDS } from '../content/nawabulan';
import { FINE_PAY, HELPER_JARS } from '../content/tengguli';
import { parseSave, serialize } from '../persistence/saveData';
import { dayOf, fishFor, headlines, lomborongAbout, nawabulanAbout, tengguliAbout, tingulirAbout, weatherOn } from './daily';
import { collectByHand, diggingRounds, helperRounds, milkingRounds, readyToHelp, wateringRounds } from './helper';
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
  const stock = (fine: number): GameState => ({ ...helped(), honey: perHoney(() => 6), fine: perFine(() => fine), orders: [] });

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
    const enough = { ...state, fine: perFine(() => 3) };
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
    const state = fillOrders({ ...helped(), honeyByHand: 41, honey: perHoney(() => 3), produce: perCrop(() => 3), milk: 3, ore: perOre(() => 3), fine: perFine(() => 1), orders: [] }, at(visiting, 6));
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

describe('the serpent at the beds', () => {
  const about = (yes: boolean) => Array.from({ length: 100 }, (_, i) => i + 2).find((d) => nawabulanAbout(d) === yes && weatherOn(d) === 'sunny')!;
  const day = about(true);
  const crop = (watered: boolean): Crop => ({ kind: 'herb', stage: 1, watered, progress: 0 });
  const beds = (count: number) => Object.fromEntries(farmPlots.slice(0, count).map(({ id }) => [id, crop(false)]));
  const friend = (): GameState => ({ ...newGame(), areas: ['stream'], nawabulanCalmed: true, plots: beds(10), minutes: at(day, 8) });
  const helped = (): GameState => ({ ...friend(), nawabulanHelps: true });
  const wet = (state: GameState) => Object.values(state.plots).filter((c) => c.watered).length;

  it('learns from the beds the player waters, and takes them on for more chilli fish', () => {
    const game = createGameStore();
    game.load({ ...friend(), dishes: { ...newGame().dishes, sambal: 1 }, bedsByHand: HELPER_BEDS - 1 });
    game.recruitNawabulan();
    expect(game.get().nawabulanHelps).toBe(false);
    game.water(farmPlots[0]!.id);
    game.water(farmPlots[0]!.id);
    expect(game.get().bedsByHand).toBe(HELPER_BEDS);
    game.recruitNawabulan();
    expect([game.get().nawabulanHelps, game.get().dishes.sambal]).toEqual([true, 0]);
  });

  it('waters a few dry beds each half hour, on its days and after nine', () => {
    const first = wateringRounds(helped(), at(day, 9) - 1, at(day, 9));
    expect([wet(first), first.bedsByHand]).toEqual([BEDS_PER_ROUND, 0]);
    expect(wateringRounds(first, at(day, 9), at(day, 12)).watering).toEqual({ day, beds: 10 });
    expect(wet(wateringRounds(helped(), at(day, 7), at(day, 8)))).toBe(0);
    expect(wet(wateringRounds(helped(), at(about(false), 10), at(about(false), 12)))).toBe(0);
    expect(wet(wateringRounds(friend(), at(day, 10), at(day, 12)))).toBe(0);
  });

  it('keeps the crops growing while the player is away, and says so next morning', () => {
    const game = createGameStore();
    game.load({ ...helped(), minutes: at(day, 10) });
    game.sleep();
    expect(Object.values(game.get().plots).every((c) => c.stage === 2)).toBe(true);
    expect(headlines(game.get(), String)).toContain('Nawabulan watered 10 beds for you yesterday.');
  });
});

describe('the serpent’s friendship', () => {
  it('costs one chilli fish and brings more fish from today', () => {
    const game = createGameStore();
    game.load({ ...newGame(), areas: ['stream'], dishes: { ...newGame().dishes, sambal: 1 } });
    const { fishLeft } = game.get();
    game.calmNawabulan();
    game.calmNawabulan();
    expect(game.get()).toMatchObject({ nawabulanCalmed: true, fishLeft: fishLeft + FRIENDLY_FISH, dishes: { sambal: 0 } });
    expect(fishFor(1, 1, true)).toBe(fishFor(1, 1) + FRIENDLY_FISH);
    game.sleep();
    expect(game.get().fishLeft).toBe(fishFor(1, 2, true));
  });

  it('is kept by saves, and starts from nothing in older ones', () => {
    const state: GameState = { ...newGame(), nawabulanCalmed: true, nawabulanHelps: true, bedsByHand: 130, watering: { day: 3, beds: 8 } };
    expect(parseSave(serialize(state, 0))).toMatchObject({ nawabulanCalmed: true, nawabulanHelps: true, bedsByHand: 130, watering: { day: 3, beds: 8 } });
    const old = JSON.parse(serialize(state, 0));
    delete old.nawabulanCalmed;
    delete old.nawabulanHelps;
    delete old.bedsByHand;
    delete old.watering;
    expect(parseSave(JSON.stringify({ ...old, version: 14 }))).toMatchObject({ nawabulanCalmed: false, bedsByHand: 0, watering: { day: 0, beds: 0 } });
  });
});

describe('fine crops', () => {
  const day = Array.from({ length: 100 }, (_, i) => i + 2).find((d) => nawabulanAbout(d) && weatherOn(d) === 'sunny')!;
  const [mine, theirs] = [farmPlots[0]!.id, farmPlots[1]!.id];
  const sprout: Crop = { kind: 'herb', stage: 1, watered: false, progress: 0 };
  const helped = (): GameState => ({ ...newGame(), areas: ['stream'], nawabulanCalmed: true, nawabulanHelps: true, plots: { [mine]: sprout, [theirs]: sprout }, minutes: at(day, 8) });
  const round = (state: GameState) => wateringRounds(state, at(day, 9) - 1, at(day, 9));
  const ripe = (by?: Crop['by']): Crop => ({ ...sprout, stage: 3, ...(by ? { by } : {}) });

  it('go to whoever watered the bed first', () => {
    const game = createGameStore();
    game.load(helped());
    game.water(mine);
    const after = round(game.get());
    expect([after.plots[mine]!.by, after.plots[theirs]!.by]).toEqual(['hand', 'helper']);
  });

  it('are left alone by the serpent when the bed dries again', () => {
    const state = helped();
    const after = round({ ...state, plots: { [mine]: { ...sprout, by: 'hand' }, [theirs]: { ...sprout, by: 'helper' } } });
    expect([after.plots[mine]!.watered, after.plots[theirs]!.watered]).toEqual([false, true]);
  });

  it('come from every bed the serpent has not tended', () => {
    const game = createGameStore();
    for (const [by, fine] of [['hand', 1], [undefined, 1], ['helper', 0]] as const) {
      game.load({ ...helped(), plots: { [mine]: ripe(by) }, produce: { herb: 0, clearleaf: 0, emberleaf: 0 }, fine: perFine(() => 0) });
      game.harvest(mine);
      expect([game.get().produce.herb, game.get().fine.herb]).toEqual([1, fine]);
    }
  });

  it('are asked for once the serpent is helping, by someone who pays double', () => {
    const state = fillOrders<GameState>({ ...helped(), orders: [] }, at(day, 6));
    const [special] = state.orders;
    expect(state.orders.filter((order) => order.fine)).toHaveLength(1);
    expect(special).toMatchObject({ client: 'the village cook', item: 'herb', reward: CROPS.herb.orderPrice * 2 * FINE_PAY });
    expect(canDeliver({ ...state, produce: perCrop(() => 5) }, special!)).toBe(false);
    const paid = deliver({ ...state, produce: perCrop(() => 5), fine: perFine(() => 2) }, 0);
    expect([paid.produce.herb, paid.fine.herb]).toEqual([3, 0]);
  });

  it('are kept by saves, and crops already in stock count as fine', () => {
    const state: GameState = { ...helped(), plots: { [mine]: { ...sprout, by: 'hand' } }, produce: perCrop(() => 4), fine: perFine((id) => (id === 'herb' ? 3 : 0)) };
    expect(parseSave(serialize(state, 0))).toMatchObject({ plots: state.plots, fine: state.fine });
    const old = JSON.parse(serialize(state, 0));
    old.fine = perHoney(() => 0);
    expect(parseSave(JSON.stringify({ ...old, version: 15 }))).toMatchObject({ fine: { herb: 4, emberleaf: 4, wild: 0 } });
  });
});

/** A sunny day after the first that both newcomers visit, or one that neither does. */
const bothAbout = (yes: boolean) => Array.from({ length: 200 }, (_, i) => i + 2).find((d) => tingulirAbout(d) === yes && lomborongAbout(d) === yes)!;

describe('Tingulir at the milking', () => {
  const day = bothAbout(true);
  const full = () => ({ happiness: 80, fed: false, brushed: false, milkReady: true });
  const friend = (): GameState => ({ ...newGame(), areas: ['pasture'], tingulirCalmed: true, mossoas: [full(), full()], minutes: at(day, 8) });
  const helped = (): GameState => ({ ...friend(), tingulirHelps: true });

  it('learns from the milking the player does, which is fine milk', () => {
    const game = createGameStore();
    game.load({ ...friend(), dishes: { ...newGame().dishes, bluemilk: 1 }, milkByHand: HELPER_MILKINGS - 1 });
    game.recruitTingulir();
    expect(game.get().tingulirHelps).toBe(false);
    game.milk(0);
    expect([game.get().milk, game.get().fine.milk, game.get().milkByHand]).toEqual([1, 1, HELPER_MILKINGS]);
    game.recruitTingulir();
    expect([game.get().tingulirHelps, game.get().dishes.bluemilk]).toEqual([true, 0]);
  });

  it('milks one Mossoa each half hour, and the milk is not fine', () => {
    const one = milkingRounds(helped(), at(day, 9) - 1, at(day, 9));
    expect([one.milk, one.fine.milk, one.milkByHand]).toEqual([1, 0, 0]);
    expect(milkingRounds(one, at(day, 9), at(day, 12)).milked).toEqual({ day, milk: 2 });
    expect(milkingRounds(friend(), at(day, 9), at(day, 12)).milk).toBe(0);
    expect(milkingRounds(helped(), at(bothAbout(false), 9), at(bothAbout(false), 12)).milk).toBe(0);
  });

  it('keeps a friend’s herd content through a missed meal', () => {
    const mood = (tingulirCalmed: boolean) => {
      const game = createGameStore();
      game.load({ ...friend(), tingulirCalmed });
      game.sleep();
      return game.get().mossoas[0]!.happiness;
    };
    expect([mood(true), mood(false)]).toEqual([80, 65]);
  });
});

describe('Lomborong at the rock', () => {
  const day = bothAbout(true);
  const friend = (): GameState => ({ ...newGame(), areas: ['mine'], lomborongCalmed: true, minutes: at(day, 8) });
  const helped = (): GameState => ({ ...friend(), lomborongHelps: true });

  it('learns from the ore the player breaks out, which is fine', () => {
    const game = createGameStore();
    game.load({ ...friend(), dishes: { ...newGame().dishes, custard: 1 }, oreByHand: HELPER_ORE - 1 });
    game.recruitLomborong();
    expect(game.get().lomborongHelps).toBe(false);
    for (let blow = 0; blow < 3; blow++) game.strike(0);
    expect([game.get().ore.tin, game.get().fine.tin, game.get().oreByHand]).toEqual([1, 1, HELPER_ORE]);
    game.recruitLomborong();
    expect([game.get().lomborongHelps, game.get().dishes.custard]).toEqual([true, 0]);
  });

  it('breaks a whole rock each half hour, only as deep as the mine goes', () => {
    const one = diggingRounds(helped(), at(day, 9) - 1, at(day, 9));
    expect([one.ore.tin, one.fine.tin, one.rocks[0]!.wait > 0]).toEqual([1, 0, true]);
    const all = diggingRounds(one, at(day, 9), at(day, 18));
    expect([all.dug.ore, all.ore.tin, all.ore.silver]).toEqual([4, 4, 0]);
    expect(diggingRounds(friend(), at(day, 9), at(day, 12)).ore.tin).toBe(0);
  });

  it('brings a friend’s seams back sooner', () => {
    const left = (lomborongCalmed: boolean) => {
      const game = createGameStore();
      game.load({ ...friend(), lomborongCalmed, rocks: newGame().rocks.map(() => ({ hits: 0, wait: 600 })) });
      game.advance(400);
      return game.get().rocks[0]!.wait;
    };
    expect([left(false), left(true)]).toEqual([200, 0]);
  });
});

describe('the newcomers’ saves', () => {
  it('keep them, and count milk and ore already in stock as fine', () => {
    const state: GameState = { ...newGame(), tingulirCalmed: true, lomborongHelps: true, oreByHand: 70, milk: 5, ore: perOre(() => 3), fine: perFine((id) => (id === 'milk' || id === 'tin' ? 2 : 0)) };
    expect(parseSave(serialize(state, 0))).toMatchObject({ tingulirCalmed: true, lomborongHelps: true, oreByHand: 70, fine: state.fine });
    const old = JSON.parse(serialize(state, 0));
    for (const key of ['tingulirCalmed', 'tingulirHelps', 'milkByHand', 'milked', 'lomborongCalmed', 'lomborongHelps', 'oreByHand', 'dug']) delete old[key];
    old.fine = { herb: 0, clearleaf: 0, emberleaf: 0, wild: 0, jasmine: 0, hibiscus: 0, torch: 0 };
    expect(parseSave(JSON.stringify({ ...old, version: 17 }))).toMatchObject({ fine: { milk: 5, tin: 3, sapphire: 3 }, tingulirCalmed: false, oreByHand: 0 });
  });
});
