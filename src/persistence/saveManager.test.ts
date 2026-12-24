import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createGameStore } from '../app/gameStore';
import { parseSave, serialize } from './saveData';
import { awayMinutes, createSaveManager, MAX_AWAY_MINUTES } from './saveManager';
import { openIndexedDb, type Storage } from './storage';

const memory = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  const storage: Storage = {
    read: async (key) => data.get(key),
    write: async (key, value) => void data.set(key, value),
  };
  return { data, storage };
};
const now = () => 1_000_000;

describe('saving', () => {
  it('survives a reload through IndexedDB', async () => {
    const storage = await openIndexedDb('test');
    const first = createGameStore();
    const saves = await createSaveManager(first, storage, now);
    first.plant('3,11');
    first.water('3,11');
    await saves.save();

    const second = createGameStore();
    await createSaveManager(second, await openIndexedDb('test'), now);
    expect(second.get()).toEqual(first.get());
  });

  it('counts time away, within limits', async () => {
    const before = createGameStore();
    before.plant('3,11');
    before.water('3,11');
    const { storage } = memory({ main: serialize(before.get(), 0) });

    const after = createGameStore();
    await createSaveManager(after, storage, () => 700_000);
    expect(after.get().plots['3,11']?.stage).toBe(2);
    expect(after.get().minutes).toBe(before.get().minutes + 700);
    // Deadlines wait while the game is closed.
    expect(after.get().orders[0]?.dueAt).toBe(before.get().orders[0]!.dueAt + 700);
    expect(after.get().orders).toHaveLength(3);

    expect(awayMinutes(0, 1e12)).toBe(MAX_AWAY_MINUTES);
    expect(awayMinutes(5000, 0)).toBe(0);
    expect(awayMinutes(Number.NaN, 0)).toBe(0);
  });

  it.each(['not json', '[]', '{"version":1}', '{"version":1,"savedAt":0,"minutes":-1,"seeds":1,"produce":0,"plots":{}}'])(
    'keeps a copy of a damaged save and starts again: %s',
    async (bad) => {
      const { data, storage } = memory({ main: bad });
      const game = createGameStore();
      const saves = await createSaveManager(game, storage, now);
      expect(saves.notice()).toContain('damaged');
      expect(data.get('backup')).toBe(bad);
      expect(game.get().seeds.herb).toBe(8);
    },
  );

  it('does not overwrite a save from a newer version', async () => {
    const newer = '{"version":99}';
    const { data, storage } = memory({ main: newer });
    const game = createGameStore();
    await createSaveManager(game, storage, now);
    game.plant('3,11');
    expect(data.get('main')).toBe(newer);
  });

  it('exports and imports, and rejects a bad file without changing anything', async () => {
    const source = createGameStore();
    source.plant('3,11');
    const exported = (await createSaveManager(source, null, now)).exportText();

    const target = createGameStore();
    const saves = await createSaveManager(target, memory().storage, now);
    await saves.importText(exported);
    expect(target.get()).toEqual(source.get());

    await expect(saves.importText('{}')).rejects.toThrow('not a save file');
    expect(target.get()).toEqual(source.get());
  });

  it('brings a version 1 save up to date, keeping its crops', () => {
    const old = '{"version":1,"savedAt":0,"minutes":3000,"seeds":5,"produce":2,"plots":{"3,11":{"stage":2,"watered":false,"progress":0}}}';
    const save = parseSave(old);
    expect(save).toMatchObject({ version: 16, seeds: { herb: 5 }, produce: { herb: 2 }, fertiliser: 2, trust: 0 });
    expect(save.plots['3,11']?.stage).toBe(2);
    expect(save.hens).toHaveLength(4);
    expect(save.orders[0]!.dueAt).toBeGreaterThan(3000);
  });

  it('reloads a save stamped with the real clock', async () => {
    const { data, storage } = memory();
    const first = createGameStore();
    const saves = await createSaveManager(first, storage);
    first.plant('3,11');
    await saves.save();

    const second = createGameStore();
    const reloaded = await createSaveManager(second, storage);
    expect(reloaded.notice()).toBe('');
    expect(second.get().plots['3,11']).toBeDefined();
    expect(data.has('backup')).toBe(false);
  });

  /** A save as versions before the shop wrote it: single counts, and crops with no kind. */
  const beforeShop = () => {
    const { areas: _a, discovered: _d, seedChoice: _s, baitChoice: _c, bait: _b, flowersTried: _f, pier: _p, mineDepth: _m, rocks: _r, ore: _o, mossoas: _mo, milk: _mi, dishes: _di, tengguliCalmed: _tc, fishLeft: _fsh, market: _mkt, chapter: _ch, given: _g, creel: _cr, fishLog: _fl, ...state } = createGameStore().get();
    const hives = [...state.hives, ...state.hives].map(({ progress, honey, flowers }) => ({ progress, honey, flowers }));
    return { ...state, honey: 0, hives, seeds: 3, produce: 1, plots: { '3,11': { stage: 2, watered: false, progress: 0 } } };
  };

  it('brings a version 2 save up to date, keeping its progress', () => {
    const { honey: _honey, hives: _hives, orders: _orders, ...old } = beforeShop();
    const save = parseSave(JSON.stringify({ ...old, version: 2, savedAt: 0, money: 777 }));
    expect(save).toMatchObject({ version: 16, money: 777, creel: { Snakehead: 0 }, honey: { wild: 0 }, areas: [] });
    expect(save.hives).toHaveLength(2);
  });

  it('gives a version 7 save an untouched pasture', () => {
    const { mossoas: _mossoas, milk: _milk, ...old } = createGameStore().get();
    const save = parseSave(JSON.stringify({ ...old, money: 500, areas: ['grove'], version: 7, savedAt: 0 }));
    expect(save).toMatchObject({ money: 500, areas: ['grove'], milk: 0, mossoas: [{ fed: false, milkReady: false }] });
  });

  it('counts a grove already bought as the first chapter done', () => {
    const { chapter: _chapter, given: _given, ...old } = createGameStore().get();
    const bought = parseSave(JSON.stringify({ ...old, areas: ['grove'], version: 8, savedAt: 0 }));
    expect(bought).toMatchObject({ chapter: 1, given: {}, areas: ['grove'] });
    expect(parseSave(JSON.stringify({ ...old, version: 8, savedAt: 0 }))).toMatchObject({ chapter: 0, areas: [] });
  });

  it('counts a lake already owned as the second chapter done', () => {
    const state = createGameStore().get();
    const save = parseSave(JSON.stringify({ ...state, areas: ['grove', 'stream'], chapter: 1, given: { egg: 3 }, version: 9, savedAt: 0 }));
    expect(save).toMatchObject({ chapter: 2, given: {} });
  });

  it('keeps a version 10 Mossoa as the first of the herd', () => {
    const { mossoas, ...old } = createGameStore().get();
    const save = parseSave(JSON.stringify({ ...old, mossoa: { ...mossoas[0]!, happiness: 90 }, version: 10, savedAt: 0 }));
    expect(save.mossoas).toEqual([{ happiness: 90, fed: false, brushed: false, milkReady: false }]);
  });

  it('keeps the single order from a version 3 save and fills the rest', () => {
    const { orders, ...old } = beforeShop();
    const save = parseSave(JSON.stringify({ ...old, order: { ...orders[0]!, reward: 999 }, version: 3, savedAt: 0 }));
    expect(save.orders).toHaveLength(1);
    const game = createGameStore();
    game.load(save);
    expect(game.get().orders[0]?.reward).toBe(999);
    game.sleep();
    expect(game.get().orders).toHaveLength(3);
  });

  it('lets players who already had the grove and lake keep them', () => {
    const save = parseSave(JSON.stringify({ ...beforeShop(), version: 4, savedAt: 0 }));
    expect(save).toMatchObject({ areas: ['grove', 'stream'], pier: 2, seeds: { herb: 3, emberleaf: 0 }, produce: { herb: 1 } });
    expect(save.plots['3,11']).toMatchObject({ kind: 'herb', stage: 2 });
  });

  it('turns honey from before flower types into wild honey', () => {
    const hives = beforeShop().hives.map((hive, i) => ({ ...hive, honey: i ? 0 : 2, flowers: i ? 0 : 500 }));
    const save = parseSave(JSON.stringify({ ...beforeShop(), hives, honey: 4, version: 4, savedAt: 0 }));
    expect(save.honey).toMatchObject({ wild: 4, jasmine: 0 });
    expect(save.hives[0]).toMatchObject({ honey: 2, comb: 'wild', flower: 'jasmine' });
    expect(save.flowersTried).toEqual(['jasmine']);
  });

  it('drops plots that are not on the map', () => {
    const text = '{"version":1,"savedAt":0,"minutes":0,"seeds":1,"produce":0,"plots":{"99,99":{},"__proto__":{}}}';
    expect(parseSave(text).plots).toEqual({});
  });
});
