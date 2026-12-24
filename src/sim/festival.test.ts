import { describe, expect, it } from 'vitest';
import { createGameStore, newGame, type GameState } from '../app/gameStore';
import { CHAPTERS } from '../content/chapters';
import { perCrop } from '../content/crops';
import { FESTIVALS, KIND_CAP, TIERS } from '../content/festival';
import { perFine } from '../content/fine';
import { parseSave, serialize } from '../persistence/saveData';
import { headlines } from './daily';
import { offer, offers, scoreOf, today, wanted } from './festival';
import { festivalOn, nextNotice } from './festivalDays';

/** Minutes at eight on the morning of a day. */
const morning = (day: number) => (day - 1) * 1440 + 8 * 60;

describe('the festival days', () => {
  it('start after the village is finished, with two days of notice and three of festival', () => {
    expect(festivalOn(0, 20)).toBeNull();
    const phases = [6, 7, 8, 9, 10, 11, 12, 13].map((day) => festivalOn(6, day)?.phase ?? '-');
    expect(phases).toEqual(['-', '-', 'notice', 'notice', 'open', 'open', 'open', '-']);
    expect(festivalOn(6, 8)).toMatchObject({ n: 0, id: 'supper', opens: 10, closes: 12 });
  });

  it('come round every ten days, each in turn', () => {
    expect([10, 20, 30, 40].map((day) => festivalOn(6, day)!.id)).toEqual(['supper', 'honey', 'lantern', 'supper']);
    expect([nextNotice(6, 6), nextNotice(6, 13), nextNotice(6, 18)]).toEqual([8, 18, 28]);
  });

  it('are announced in the morning news', () => {
    const at = (day: number) => headlines({ ...newGame(), festivalsFrom: 6, minutes: morning(day) }, String).join(' ');
    expect(at(8)).toContain('Harvest Supper: it opens in 2 days.');
    expect(at(9)).toContain('it opens tomorrow.');
    expect(at(10)).toContain('The Harvest Supper is on!');
    expect(at(12)).toContain('Last day of the Harvest Supper.');
    expect(at(13)).not.toContain('Supper');
  });
});

/** The first day of the first festival, with plenty in store. */
const open = (): GameState => ({
  ...newGame(),
  areas: ['grove', 'stream'],
  chapter: 2,
  festivalsFrom: 1,
  minutes: morning(5),
  produce: perCrop((id) => (id === 'herb' ? 100 : id === 'clearleaf' ? 50 : 0)),
  discovered: ['herb', 'clearleaf'],
  eggs: 200,
  orders: [],
});
const give = (state: GameState, item: Parameters<typeof offer>[1], fine = false) => offer(state, item, fine);

describe('giving to a festival', () => {
  it('asks only for what the player can make', () => {
    expect(wanted(open(), 'supper')).toEqual(['herb', 'clearleaf', 'egg', 'custard']);
  });

  it('scores what an order would pay, and no more than the cap for any one kind', () => {
    const state = give(open(), 'herb');
    // 68 pandan reach the cap; the rest stay in store.
    expect([scoreOf(state, 0), state.produce.herb]).toEqual([KIND_CAP, 100 - Math.ceil(KIND_CAP / 40)]);
    expect(give(state, 'herb')).toBe(state);
  });

  it('counts fine goods double, and gives them only when asked', () => {
    const stocked = { ...open(), produce: perCrop(() => 10), fine: perFine((id) => (id === 'herb' ? 4 : 0)) };
    const ordinary = give(stocked, 'herb');
    expect([scoreOf(ordinary, 0), ordinary.produce.herb, ordinary.fine.herb]).toEqual([6 * 40, 4, 4]);
    const fine = give(ordinary, 'herb', true);
    expect([scoreOf(fine, 0), fine.produce.herb, fine.fine.herb]).toEqual([6 * 40 + 4 * 80, 0, 0]);
    const some = give(stocked, 'herb', true);
    expect([some.produce.herb, some.fine.herb]).toEqual([6, 0]);
  });

  it('pays half the score from bronze, including what was given before it', () => {
    const start = { ...open(), produce: perCrop((id) => (id === 'herb' ? 20 : 0)), money: 0 };
    const small = give(start, 'herb');
    expect([scoreOf(small, 0), small.money]).toEqual([800, 0]);
    const bronze = give(small, 'egg');
    const score = scoreOf(bronze, 0);
    expect(score).toBeGreaterThanOrEqual(TIERS.bronze);
    expect(bronze.money).toBe(Math.floor(score / 2));
  });

  it('wins the keepsake at silver and gilds it at gold, which takes three kinds', () => {
    const two = give(give(open(), 'herb'), 'egg');
    expect([scoreOf(two, 0), two.keepsakes]).toEqual([2 * KIND_CAP, { supper: 1 }]);
    const three = give(two, 'clearleaf');
    expect(scoreOf(three, 0)).toBeGreaterThanOrEqual(TIERS.gold);
    expect(three.keepsakes).toEqual({ supper: 2 });
  });

  it('is only possible while it is on, and each starts afresh', () => {
    const early = { ...open(), minutes: morning(3) };
    expect(give(early, 'herb')).toBe(early);
    const state = give(open(), 'herb');
    const later: GameState = { ...state, minutes: morning(15), honey: { ...state.honey, wild: 5 } };
    expect(today(later)).toMatchObject({ n: 1, id: 'honey', phase: 'open' });
    expect(scoreOf(later, 1)).toBe(0);
    expect(offers(later, today(later)!).find((o) => o.item === 'egg')!.points).toBe(0);
    expect(scoreOf(give(later, 'wild'), 1)).toBe(5 * 45);
  });

  it('counts its days from the last village project', () => {
    const game = createGameStore();
    const last = CHAPTERS[1]!.needs;
    game.load({ ...newGame(), chapter: 1, areas: ['grove'], minutes: morning(7), money: last.coins!, eggs: last.egg!, honey: { ...newGame().honey, wild: last.wild! }, produce: perCrop(() => last.herb!) });
    for (const gift of ['coins', 'egg', 'wild', 'herb'] as const) game.give(gift);
    expect([game.get().chapter, game.get().festivalsFrom]).toEqual([2, 7]);
  });

  it('is kept by saves, and a finished village in an older one starts counting then', () => {
    const state = give(give(open(), 'herb'), 'egg');
    expect(parseSave(serialize(state, 0))).toMatchObject({ festivalsFrom: 1, offering: state.offering, keepsakes: { supper: 1 } });
    const old = JSON.parse(serialize(state, 0));
    delete old.festivalsFrom;
    delete old.offering;
    delete old.keepsakes;
    expect(parseSave(JSON.stringify({ ...old, version: 16 }))).toMatchObject({ festivalsFrom: 5, offering: { n: 0, points: {} }, keepsakes: {} });
    expect(parseSave(JSON.stringify({ ...old, chapter: 1, version: 16 })).festivalsFrom).toBe(0);
  });

  it('names a keepsake for every festival', () => {
    expect(Object.values(FESTIVALS).map((f) => f.keepsake)).toHaveLength(3);
  });
});
