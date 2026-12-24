/** The save file format, and the only place that reads untrusted save data. */
import { newGame, type GameState } from '../app/gameStore';
import { FISH_PER_DAY, HEN_NAMES, MAX_HENS, MAX_HIVES, MAX_MOSSOAS, START_HENS, MAX_LEVEL, MAX_NEST_EGGS, MAX_ORDERS, MAX_TRUST, ORE_HITS, START_HIVES } from '../content/balance';
import { CROP_IDS, CROPS, perCrop, type CropId } from '../content/crops';
import { FLOWER_IDS, HONEY_IDS, perHoney } from '../content/honey';
import { FINE_IDS, perFine, type FineId } from '../content/fine';
import { ORE_IDS, perOre, ROCKS } from '../content/mine';
import { COMMON_FISH, emptyCreel, FISH_IDS, type FishLog } from '../content/fish';
import { BAIT_IDS, EXPANSION_IDS } from '../content/shop';
import { DISH_IDS, perDish } from '../content/recipes';
import { farmPlots } from '../content/farmArt';
import type { Hive } from '../sim/apiary';
import type { Mossoa } from '../sim/dairy';
import type { Crop } from '../sim/farming';
import type { Hen } from '../sim/husbandry';
import type { Rock } from '../sim/mining';
import type { Item, Order } from '../sim/orders';
import type { Gift } from '../sim/village';
import { CHAPTERS } from '../content/chapters';
import { FESTIVAL_IDS, type FestivalId } from '../content/festival';
import { dayOf } from '../sim/daily';

export const SAVE_VERSION = 18;

export interface SaveData extends GameState {
  version: typeof SAVE_VERSION;
  /** Wall-clock milliseconds, used to work out time spent away. */
  savedAt: number;
}

export class SaveError extends Error {
  constructor(
    message: string,
    /** True when the file is from a newer version of the game and must not be overwritten. */
    readonly newer = false,
  ) {
    super(message);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1e12;
// Milliseconds since 1970 are far larger than any amount in the game.
const isTimestamp = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isCount = (value: unknown): value is number => isAmount(value) && Number.isInteger(value);

const oneOf = <T extends string>(options: readonly T[], value: unknown): value is T =>
  (options as readonly unknown[]).includes(value);

function readCounts<K extends string>(keys: readonly K[], value: unknown): Record<K, number> {
  if (!isRecord(value)) throw new SaveError('The save has a damaged inventory.');
  return Object.fromEntries(
    keys.map((key) => {
      const count = value[key];
      if (!isCount(count)) throw new SaveError('The save has a damaged inventory.');
      return [key, count];
    }),
  ) as Record<K, number>;
}

function readList<T extends string>(options: readonly T[], value: unknown): T[] {
  if (!Array.isArray(value) || !value.every((entry) => oneOf(options, entry))) throw new SaveError('The save is damaged.');
  return options.filter((option) => value.includes(option));
}

function readCrop(value: unknown): Crop {
  if (
    !isRecord(value) ||
    !oneOf(CROP_IDS, value.kind) ||
    !isCount(value.stage) || value.stage < 1 || value.stage > CROPS[value.kind].stages ||
    typeof value.watered !== 'boolean' ||
    !isAmount(value.progress) ||
    !(value.by === undefined || value.by === 'hand' || value.by === 'helper')
  ) {
    throw new SaveError('The save contains a damaged crop.');
  }
  return { kind: value.kind, stage: value.stage, watered: value.watered, progress: value.progress, ...(value.by ? { by: value.by } : {}) };
}

function readHens(value: unknown): Hen[] {
  if (!Array.isArray(value) || value.length < START_HENS || value.length > MAX_HENS) throw new SaveError('The save has damaged hens.');
  return value.map((hen: unknown, i) => {
    if (!isRecord(hen) || !isAmount(hen.happiness) || hen.happiness > 100 || typeof hen.petted !== 'boolean') {
      throw new SaveError('The save has damaged hens.');
    }
    return { name: HEN_NAMES[i]!, happiness: hen.happiness, petted: hen.petted };
  });
}

function readHerd(value: unknown): Mossoa[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_MOSSOAS) throw new SaveError('The save has a damaged pasture.');
  return value.map(readMossoa);
}

function readMossoa(value: unknown): Mossoa {
  if (
    !isRecord(value) || !isAmount(value.happiness) || value.happiness > 100 ||
    typeof value.fed !== 'boolean' || typeof value.brushed !== 'boolean' || typeof value.milkReady !== 'boolean'
  ) {
    throw new SaveError('The save has a damaged pasture.');
  }
  return { happiness: value.happiness, fed: value.fed, brushed: value.brushed, milkReady: value.milkReady };
}

const ITEMS: readonly Item[] = [...CROP_IDS, ...HONEY_IDS, ...ORE_IDS, ...DISH_IDS, 'egg', 'milk', 'fish'];
const GIFTS: readonly Gift[] = [...CROP_IDS, ...HONEY_IDS, ...ORE_IDS, ...DISH_IDS, 'egg', 'milk', 'fish', 'coins'];

function readGiven(value: unknown): Partial<Record<Gift, number>> {
  if (!isRecord(value) || !Object.entries(value).every(([key, count]) => oneOf(GIFTS, key) && isCount(count))) {
    throw new SaveError('The save has a damaged village project.');
  }
  return { ...(value as Partial<Record<Gift, number>>) };
}

function readFishLog(value: unknown): FishLog {
  const damaged = () => new SaveError('The save has a damaged fish book.');
  if (!isRecord(value)) throw damaged();
  return Object.fromEntries(
    Object.entries(value).map(([fish, record]) => {
      if (!oneOf(FISH_IDS, fish) || !isRecord(record) || !isCount(record.caught) || !isCount(record.best) || !isCount(record.day)) throw damaged();
      return [fish, { caught: record.caught, best: record.best, day: record.day }];
    }),
  );
}

function readHives(value: unknown): Hive[] {
  if (!Array.isArray(value) || value.length < START_HIVES || value.length > MAX_HIVES) throw new SaveError('The save has damaged hives.');
  return value.map((hive: unknown) => {
    if (!isRecord(hive) || !isAmount(hive.progress) || !isCount(hive.honey) || hive.honey > 2 || !isAmount(hive.flowers)) {
      throw new SaveError('The save has damaged hives.');
    }
    if (!oneOf(HONEY_IDS, hive.comb) || !(hive.flower === null || oneOf(FLOWER_IDS, hive.flower))) {
      throw new SaveError('The save has damaged hives.');
    }
    return { progress: hive.progress, honey: hive.honey, comb: hive.comb, flower: hive.flower, flowers: hive.flowers };
  });
}

function readRocks(value: unknown): Rock[] {
  if (!Array.isArray(value) || value.length !== ROCKS.length) throw new SaveError('The save has a damaged mine.');
  return value.map((rock: unknown) => {
    if (!isRecord(rock) || !isCount(rock.hits) || rock.hits >= ORE_HITS || !isAmount(rock.wait)) {
      throw new SaveError('The save has a damaged mine.');
    }
    return { hits: rock.hits, wait: rock.wait };
  });
}

const isLevel = (value: unknown): value is number => isCount(value) && value >= 1 && value <= MAX_LEVEL;

function readOrders(value: unknown): Order[] {
  if (!Array.isArray(value) || value.length > MAX_ORDERS) throw new SaveError('The save has damaged orders.');
  return value.map(readOrder);
}

function readOrder(value: unknown): Order {
  if (
    !isRecord(value) ||
    typeof value.client !== 'string' ||
    !oneOf(ITEMS, value.item) ||
    !isCount(value.quantity) || value.quantity < 1 ||
    !isAmount(value.dueAt) ||
    !isCount(value.reward) ||
    typeof value.urgent !== 'boolean' ||
    !(value.fine === undefined || (value.fine === true && oneOf(FINE_IDS, value.item)))
  ) {
    throw new SaveError('The save has a damaged order.');
  }
  const { client, item, quantity, dueAt, reward, urgent } = value;
  return { client, item, quantity, dueAt, reward, urgent, ...(value.fine ? { fine: true as const } : {}) };
}

function readOffering(value: unknown): { n: number; points: Partial<Record<Item, number>> } {
  if (!isRecord(value) || !isCount(value.n) || !isRecord(value.points) || !Object.entries(value.points).every(([key, points]) => oneOf(ITEMS, key) && isCount(points))) {
    throw new SaveError('The save has a damaged festival.');
  }
  return { n: value.n, points: { ...(value.points as Partial<Record<Item, number>>) } };
}

function readKeepsakes(value: unknown): Partial<Record<FestivalId, 1 | 2>> {
  if (!isRecord(value) || !Object.entries(value).every(([key, level]) => oneOf(FESTIVAL_IDS, key) && (level === 1 || level === 2))) {
    throw new SaveError('The save has damaged keepsakes.');
  }
  return { ...(value as Partial<Record<FestivalId, 1 | 2>>) };
}

/** Brings an older save up to date, keeping everything it already had. */
function toVersion4(raw: Record<string, unknown>): Record<string, unknown> {
  const { version, minutes } = raw;
  if (version !== 1 && version !== 2 && version !== 3) return raw;
  const fresh = newGame();

  // Version 3 held a single order, or none.
  let next = raw;
  if (version === 1) {
    // No hens, orders, fishing or bees yet. Orders count from the saved day, not day 1.
    const orders = isAmount(minutes) ? fresh.orders.map((o) => ({ ...o, dueAt: o.dueAt + minutes })) : fresh.orders;
    return { ...fresh, ...raw, orders, version: 4 };
  }
  if (version === 2) next = { ...raw, fish: 0, honey: 0, hives: fresh.hives };
  const { order, ...rest } = next;
  // Any free places are filled once the game is running.
  return { ...rest, orders: order ? [order] : [], version: 4 };
}

/** Version 5 added other crops, bait and areas that have to be bought. */
function toVersion5(raw: Record<string, unknown>): Record<string, unknown> {
  const old = raw.version;
  if (old !== 1 && old !== 2 && old !== 3 && old !== 4) return raw;
  const next = toVersion4(raw);
  const { seeds, produce, plots } = next;
  const herbOnly = (count: unknown): Record<CropId, unknown> => ({ ...perCrop(() => 0), herb: count });
  return {
    ...next,
    seeds: herbOnly(seeds),
    produce: herbOnly(produce),
    plots: isRecord(plots)
      ? Object.fromEntries(Object.entries(plots).map(([id, crop]) => [id, isRecord(crop) ? { ...crop, kind: 'herb' } : crop]))
      : plots,
    // Players who already had the grove and lake keep them.
    areas: old === 3 || old === 4 ? ['grove', 'stream'] : [],
    discovered: ['herb'],
    seedChoice: 'herb',
    bait: { worm: 0, glow: 0 },
    baitChoice: 'none',
    version: 5,
  };
}

/** Version 6 gave each flower its own honey. Anything older is wild honey, its flowers jasmine. */
function toVersion6(raw: Record<string, unknown>): Record<string, unknown> {
  if (![1, 2, 3, 4, 5].includes(raw.version as number)) return raw;
  const next = toVersion5(raw);
  const { honey, hives, orders } = next;
  const flowering = (hive: unknown) => isRecord(hive) && typeof hive.flowers === 'number' && hive.flowers > 0;
  return {
    ...next,
    honey: typeof honey === 'number' ? { ...perHoney(() => 0), wild: honey } : honey,
    hives: Array.isArray(hives)
      ? hives.map((hive: unknown) => (isRecord(hive) ? { comb: 'wild', flower: flowering(hive) ? 'jasmine' : null, ...hive } : hive))
      : hives,
    orders: Array.isArray(orders)
      ? orders.map((order: unknown) => (isRecord(order) && order.item === 'honey' ? { ...order, item: 'wild' } : order))
      : orders,
    flowersTried: Array.isArray(hives) && hives.some(flowering) ? ['jasmine'] : [],
    version: 6,
  };
}

/** Version 7 added the pier lengths and the mine. An old pier was already the middle length. */
function toVersion7(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion6(raw);
  if (next.version !== 6) return next;
  return {
    ...next,
    pier: Array.isArray(next.areas) && next.areas.includes('stream') ? 2 : 1,
    mineDepth: 1,
    rocks: ROCKS.map(() => ({ hits: 0, wait: 0 })),
    ore: perOre(() => 0),
    version: 7,
  };
}

/** Version 8 added the pasture and its Mossoa. */
function toVersion8(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion7(raw);
  if (next.version !== 7) return next;
  return { ...next, mossoa: newGame().mossoas[0], milk: 0, version: 8 };
}

/** Version 9 added the village's chapters. A grove already bought counts as the first one done. */
function toVersion9(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion8(raw);
  if (next.version !== 8) return next;
  const chapter = Array.isArray(next.areas) && next.areas.includes('grove') ? 1 : 0;
  return { ...next, chapter, given: {}, version: 9 };
}

/** Version 10 made the lake the second chapter, and sorted the fish by kind. */
function toVersion10(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion9(raw);
  if (next.version !== 9) return next;
  const ownsLake = Array.isArray(next.areas) && next.areas.includes('stream');
  const { fish, ...rest } = next;
  // Fish already caught go into the basket as snakehead.
  return { ...rest, ...(ownsLake ? { chapter: 2, given: {} } : {}), creel: { ...emptyCreel(), Snakehead: fish ?? 0 }, fishLog: {}, version: 10 };
}

/** Version 11 let the herd grow, and added the kitchen and Tengguli. */
function toVersion11(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion10(raw);
  if (next.version !== 10) return next;
  const { mossoa, ...rest } = next;
  return { ...rest, mossoas: [mossoa ?? newGame().mossoas[0]], dishes: perDish(() => 0), tengguliCalmed: false, version: 11 };
}

/** Version 12 limited the day's fish. */
function toVersion12(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion11(raw);
  if (next.version !== 11) return next;
  const pier = typeof next.pier === 'number' ? next.pier : 1;
  return { ...next, fishLeft: FISH_PER_DAY[pier - 1] ?? FISH_PER_DAY[0], version: 12 };
}

/** Version 13 added market days. */
function toVersion13(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion12(raw);
  if (next.version !== 12) return next;
  return { ...next, market: null, version: 13 };
}

/** Version 14 let Tengguli help. Honey already in stock was all gathered by hand. */
function toVersion14(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion13(raw);
  if (next.version !== 13) return next;
  return { ...next, tengguliHelps: false, honeyByHand: 0, fine: next.honey, haul: { day: 0, jars: 0 }, version: 14 };
}

/** Version 15 brought Nawabulan to the lake. */
function toVersion15(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion14(raw);
  if (next.version !== 14) return next;
  return { ...next, nawabulanCalmed: false, nawabulanHelps: false, bedsByHand: 0, watering: { day: 0, beds: 0 }, version: 15 };
}

/** Version 16 graded crops too. Those already in stock count as fine. */
function toVersion16(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion15(raw);
  if (next.version !== 15) return next;
  const fine = isRecord(next.fine) && isRecord(next.produce) ? { ...next.fine, ...next.produce } : next.fine;
  return { ...next, fine, version: 16 };
}

/** Version 17 brought the festivals. A village already finished starts counting from today. */
function toVersion17(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion16(raw);
  if (next.version !== 16) return next;
  const done = typeof next.chapter === 'number' && next.chapter >= CHAPTERS.length && typeof next.minutes === 'number';
  const festivalsFrom = done ? dayOf(next.minutes as number) : 0;
  return { ...next, festivalsFrom, offering: { n: 0, points: {} }, keepsakes: {}, version: 17 };
}

/** Version 18 brought Tingulir and Lomborong, and graded milk and ore. What is in stock is fine. */
function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  const next = toVersion17(raw);
  if (next.version !== 17) return next;
  const fine = isRecord(next.fine) && isRecord(next.ore) ? { ...next.fine, ...next.ore, milk: next.milk } : next.fine;
  return {
    ...next,
    fine,
    tingulirCalmed: false,
    tingulirHelps: false,
    milkByHand: 0,
    milked: { day: 0, milk: 0 },
    lomborongCalmed: false,
    lomborongHelps: false,
    oreByHand: 0,
    dug: { day: 0, ore: 0 },
    version: SAVE_VERSION,
  };
}

/** Never more fine goods than there are goods. */
function readFine(value: unknown, stock: Record<FineId, number>): Record<FineId, number> {
  const fine = readCounts(FINE_IDS, value);
  return perFine((id) => Math.min(fine[id], stock[id]));
}

/** What a helper did on its last day of work. */
function readHaul<K extends string>(key: K, value: unknown): { day: number } & Record<K, number> {
  if (!isRecord(value) || !isCount(value.day) || !isCount(value[key])) throw new SaveError('The save is damaged.');
  return { day: value.day, [key]: value[key] } as { day: number } & Record<K, number>;
}

export const serialize = (state: GameState, savedAt: number): string =>
  JSON.stringify({ version: SAVE_VERSION, savedAt, ...state } satisfies SaveData);

export function parseSave(text: string): SaveData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new SaveError('That is not a save file.');
  }
  if (!isRecord(parsed) || !isCount(parsed.version)) throw new SaveError('That is not a save file.');
  if (parsed.version > SAVE_VERSION) throw new SaveError('This save is from a newer version of the game.', true);
  const raw = migrate(parsed);
  const { savedAt, minutes, seeds, produce, plots, fertiliser, fedToday, penDirty, nestEggs, eggs, money, orderCount, trust, honey } = raw;
  if (
    raw.version !== SAVE_VERSION ||
    !isTimestamp(savedAt) || !isAmount(minutes) || !isRecord(plots) ||
    !isCount(fertiliser) || !isCount(eggs) || !isCount(raw.milk) || !isCount(money) || !isCount(orderCount) ||
    !isCount(nestEggs) || nestEggs > MAX_NEST_EGGS ||
    !isCount(trust) || trust > MAX_TRUST ||
    !isCount(raw.chapter) || raw.chapter > CHAPTERS.length || !isCount(raw.festivalsFrom) ||
    typeof fedToday !== 'boolean' || typeof raw.tengguliCalmed !== 'boolean' || typeof raw.tengguliHelps !== 'boolean' || !isCount(raw.honeyByHand) ||
    typeof raw.nawabulanCalmed !== 'boolean' || typeof raw.nawabulanHelps !== 'boolean' || !isCount(raw.bedsByHand) ||
    typeof raw.tingulirCalmed !== 'boolean' || typeof raw.tingulirHelps !== 'boolean' || !isCount(raw.milkByHand) ||
    typeof raw.lomborongCalmed !== 'boolean' || typeof raw.lomborongHelps !== 'boolean' || !isCount(raw.oreByHand) || typeof penDirty !== 'boolean' ||
    !(raw.market === null || oneOf(ITEMS, raw.market)) ||
    !isLevel(raw.pier) || !isLevel(raw.mineDepth) || !isCount(raw.fishLeft) ||
    !oneOf(CROP_IDS, raw.seedChoice) || !oneOf(['none', ...BAIT_IDS] as const, raw.baitChoice)
  ) {
    throw new SaveError('The save is damaged.');
  }

  // Plots that no longer exist on the map are dropped rather than failing the whole save.
  const known = farmPlots.filter(({ id }) => Object.hasOwn(plots, id));
  const jars = readCounts(HONEY_IDS, honey);
  const crops = readCounts(CROP_IDS, produce);
  const ores = readCounts(ORE_IDS, raw.ore);
  return {
    version: SAVE_VERSION,
    savedAt,
    minutes,
    seeds: readCounts(CROP_IDS, seeds),
    produce: crops,
    areas: readList(EXPANSION_IDS, raw.areas),
    discovered: readList(CROP_IDS, raw.discovered),
    seedChoice: raw.seedChoice,
    baitChoice: raw.baitChoice,
    bait: readCounts(BAIT_IDS, raw.bait),
    plots: Object.fromEntries(known.map(({ id }) => [id, readCrop(plots[id])])),
    fertiliser,
    hens: readHens(raw.hens),
    fedToday,
    penDirty,
    nestEggs,
    eggs,
    mossoas: readHerd(raw.mossoas),
    dishes: readCounts(DISH_IDS, raw.dishes),
    tengguliCalmed: raw.tengguliCalmed,
    milk: raw.milk,
    money,
    market: raw.market,
    orders: readOrders(raw.orders),
    orderCount,
    trust,
    chapter: raw.chapter,
    given: readGiven(raw.given),
    festivalsFrom: raw.festivalsFrom,
    offering: readOffering(raw.offering),
    keepsakes: readKeepsakes(raw.keepsakes),
    creel: readCounts(COMMON_FISH, raw.creel),
    fishLog: readFishLog(raw.fishLog),
    honey: jars,
    fine: readFine(raw.fine, { ...crops, ...jars, ...ores, milk: raw.milk }),
    tingulirCalmed: raw.tingulirCalmed,
    tingulirHelps: raw.tingulirHelps,
    milkByHand: raw.milkByHand,
    milked: readHaul('milk', raw.milked),
    lomborongCalmed: raw.lomborongCalmed,
    lomborongHelps: raw.lomborongHelps,
    oreByHand: raw.oreByHand,
    dug: readHaul('ore', raw.dug),
    tengguliHelps: raw.tengguliHelps,
    honeyByHand: raw.honeyByHand,
    haul: readHaul('jars', raw.haul),
    nawabulanCalmed: raw.nawabulanCalmed,
    nawabulanHelps: raw.nawabulanHelps,
    bedsByHand: raw.bedsByHand,
    watering: readHaul('beds', raw.watering),
    flowersTried: readList(FLOWER_IDS, raw.flowersTried),
    hives: readHives(raw.hives),
    pier: raw.pier,
    fishLeft: raw.fishLeft,
    mineDepth: raw.mineDepth,
    rocks: readRocks(raw.rocks),
    ore: ores,
  };
}
