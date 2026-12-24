import { DIG_PRICES, FERTILISER_PRICE, FISH_PER_DAY, HEN_NAMES, HEN_PRICE, HIVE_PRICES, MAX_HENS, MAX_MOSSOAS, MOSSOA_PRICE, START_HENS, MAX_HIVES, MAX_LEVEL, PIER_PRICES, START_HIVES, START_FERTILISER, START_HAPPINESS, START_MONEY } from '../content/balance';
import { CROP_IDS, CROPS, perCrop, STARTING_SEEDS, type CropId } from '../content/crops';
import { BAITS, EXPANSIONS, type BaitId, type ExpansionId } from '../content/shop';
import { GAME_MINUTES_PER_SECOND, morningsBetween, MINUTES_PER_DAY, nextMorning, START_MINUTES } from '../sim/clock';
import { perHoney, type FlowerId } from '../content/honey';
import { perFine } from '../content/fine';
import { CHAPTERS } from '../content/chapters';
import * as festival from '../sim/festival';
import { perDish, type DishId } from '../content/recipes';
import { FRIENDLY_FISH } from '../content/nawabulan';
import { FRIENDLY_ORE } from '../content/lomborong';
import { FRIENDLY_BEES } from '../content/tengguli';
import * as apiary from '../sim/apiary';
import * as cooking from '../sim/cooking';
import * as daily from '../sim/daily';
import * as helper from '../sim/helper';
import * as dairy from '../sim/dairy';
import * as farming from '../sim/farming';
import { emptyCreel, type FishLog } from '../content/fish';
import { SALE_PRICES, type Bait, type Fish } from '../sim/fishing';
import * as mining from '../sim/mining';
import { perOre, ROCKS } from '../content/mine';
import * as husbandry from '../sim/husbandry';
import * as orders from '../sim/orders';
import * as village from '../sim/village';

export interface GameState extends farming.FarmState, husbandry.CoopState, village.Village, helper.Helped, helper.Watered, helper.Milked, helper.Dug, festival.Fete, mining.Mine, dairy.Dairy {
  /** How many are still about in the lake today. */
  fishLeft: number;
  /** Every species landed so far. */
  fishLog: FishLog;
  /** How far the pier reaches, 1 to 3. */
  pier: number;
  minutes: number;
  /** What the next planting and cast will use. */
  seedChoice: CropId;
  baitChoice: Bait;
  bait: Readonly<Record<BaitId, number>>;
}

export const newGame = (): GameState =>
  orders.fillOrders<GameState>(
    {
      minutes: START_MINUTES,
      plots: {},
      seeds: perCrop((id) => (id === 'herb' ? STARTING_SEEDS : 0)),
      produce: perCrop(() => 0),
      discovered: ['herb'],
      areas: [],
      seedChoice: 'herb',
      baitChoice: 'none',
      bait: { worm: 0, glow: 0 },
      fertiliser: START_FERTILISER,
      hens: HEN_NAMES.slice(0, START_HENS).map((name) => ({ name, happiness: START_HAPPINESS, petted: false })),
      fedToday: false,
      penDirty: true,
      nestEggs: 0,
      eggs: 0,
      mossoas: [dairy.newMossoa()],
      milk: 0,
      dishes: perDish(() => 0),
      tengguliCalmed: false,
      tengguliHelps: false,
      honeyByHand: 0,
      fine: perFine(() => 0),
      haul: { day: 0, jars: 0 },
      nawabulanCalmed: false,
      nawabulanHelps: false,
      bedsByHand: 0,
      watering: { day: 0, beds: 0 },
      tingulirCalmed: false,
      tingulirHelps: false,
      milkByHand: 0,
      milked: { day: 0, milk: 0 },
      lomborongCalmed: false,
      lomborongHelps: false,
      oreByHand: 0,
      dug: { day: 0, ore: 0 },
      creel: emptyCreel(),
      fishLog: {},
      fishLeft: FISH_PER_DAY[0]!,
      honey: perHoney(() => 0),
      flowersTried: [],
      hives: Array.from({ length: START_HIVES }, () => apiary.emptyHive),
      pier: 1,
      mineDepth: 1,
      rocks: ROCKS.map(() => mining.freshRock),
      ore: perOre(() => 0),
      money: START_MONEY,
      market: null,
      orders: [],
      orderCount: 0,
      trust: 0,
      chapter: 0,
      given: {},
      festivalsFrom: 0,
      offering: { n: 0, points: {} },
      keepsakes: {},
    },
    START_MINUTES,
  );

/**
 * Moves the clock on. `away` is time with the game closed: crops still grow, but
 * deadlines wait and the hens do not suffer.
 */
function pass(state: GameState, minutes: number, away: boolean): GameState {
  const now = state.minutes + minutes;
  // The helpers' rounds come first: they take only what was already ripe, and what they water
  // grows over the same stretch.
  const from = state.minutes;
  const worked = helper.diggingRounds(helper.milkingRounds(helper.helperRounds(helper.wateringRounds(state, from, now), from, now), from, now), from, now);
  let next: GameState = { ...farming.grow(worked, minutes), minutes: now };
  if (away) next = { ...next, orders: next.orders.map((order) => ({ ...order, dueAt: order.dueAt + minutes })) };
  if (next.areas.includes('grove')) next = apiary.growHives(next, minutes, next.tengguliCalmed ? FRIENDLY_BEES : 1);
  next = orders.expire(mining.settle(next, minutes * (next.lomborongCalmed ? FRIENDLY_ORE : 1)), now);
  const mornings = morningsBetween(state.minutes, now);
  for (let i = 0; i < mornings; i++) {
    next = husbandry.newDay(next, away);
    // A herd calmed by Tingulir takes a missed meal in its stride.
    if (next.areas.includes('pasture')) next = dairy.newDay(next, away || next.tingulirCalmed);
  }
  if (mornings > 0) {
    // A new day: its orders, its market and a lake restocked.
    const day = daily.dayOf(now);
    next = orders.fillOrders({ ...next, fishLeft: daily.fishFor(next.pier, day, next.nawabulanCalmed), market: daily.marketOn(next, day) }, now);
  }
  return daily.rainOn(next, now);
}

/** The seed that will be planted: the chosen one if there is any left, else another. */
export const seedToPlant = (state: GameState): CropId | undefined =>
  state.seeds[state.seedChoice] > 0 ? state.seedChoice : CROP_IDS.find((id) => state.seeds[id] > 0);

export const baitToUse = (state: GameState): Bait =>
  state.baitChoice !== 'none' && state.bait[state.baitChoice] > 0 ? state.baitChoice : 'none';

/** The one after `current`, going round. */
const nextOf = <T>(options: T[], current: T): T => options[(options.indexOf(current) + 1) % options.length]!;

const spend = (state: GameState, price: number, gain: (paid: GameState) => GameState) =>
  state.money < price ? state : gain({ ...state, money: state.money - price });

/** The game's authoritative state. The rules live in src/sim. */
export function createGameStore() {
  let state = newGame();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const update = (next: GameState) => {
    if (next === state) return;
    state = next;
    notify();
  };
  const act = (rule: (current: GameState) => GameState) => update(rule(state));

  return {
    get: (): GameState => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    tick(seconds: number): void {
      const before = state;
      state = pass(state, seconds * GAME_MINUTES_PER_SECOND, false);
      // Called every frame, but the HUD only shows whole minutes.
      if (Math.floor(state.minutes) !== Math.floor(before.minutes) || state.trust !== before.trust) notify();
    },
    advance(minutes: number): void {
      if (minutes > 0) update(pass(state, minutes, true));
    },
    sleep: () => act((s) => pass(s, nextMorning(s.minutes) - s.minutes, false)),
    load: (saved: GameState) => update({ ...saved }),
    reset: () => update(newGame()),

    plant: (plot: string) =>
      act((s) => {
        const seed = seedToPlant(s);
        return seed ? farming.plant(s, plot, seed) : s;
      }),
    water: (plot: string) => act((s) => helper.waterByHand(s, plot)),
    fertilise: (plot: string) => act((s) => farming.fertilise(s, plot)),
    harvest: (plot: string) => act((s) => helper.harvestByHand(s, plot)),
    changeSeed: () =>
      act((s) => {
        const stocked = CROP_IDS.filter((id) => s.seeds[id] > 0);
        const current = seedToPlant(s);
        return current ? { ...s, seedChoice: nextOf(stocked, current) } : s;
      }),

    pet: (index: number) => act((s) => husbandry.pet(s, index)),
    feed: () => act(husbandry.feed),
    clean: () => act(husbandry.clean),
    collectEgg: () => act(husbandry.collectEgg),
    fillTrough: () => act(dairy.fillTrough),
    brush: (index: number) => act((s) => dairy.brush(s, index)),
    milk: (index: number) => act((s) => helper.milkByHand(s, index)),
    collectHoney: (index: number) => act((s) => helper.collectByHand(s, index)),
    plantFlowers: (index: number, flower: FlowerId) => act((s) => apiary.plantFlowers(s, index, flower)),

    changeBait: () =>
      act((s) => {
        const options: Bait[] = ['none', ...(['worm', 'glow'] as const).filter((id) => s.bait[id] > 0)];
        return { ...s, baitChoice: nextOf(options, baitToUse(s)) };
      }),
    /** Takes one of the chosen bait for a cast, and says which. */
    useBait(): Bait {
      const bait = baitToUse(state);
      if (bait !== 'none') update({ ...state, bait: { ...state.bait, [bait]: state.bait[bait] - 1 } });
      return bait;
    },
    catchFish: (fish: Fish, size: number) =>
      act((s) => {
        if (s.fishLeft < 1) return s;
        const before = s.fishLog[fish];
        const record = {
          caught: (before?.caught ?? 0) + 1,
          best: Math.max(before?.best ?? 0, size),
          day: before?.day ?? Math.floor(s.minutes / MINUTES_PER_DAY) + 1,
        };
        const logged = { ...s, fishLeft: s.fishLeft - 1, fishLog: { ...s.fishLog, [fish]: record } };
        const price = SALE_PRICES[fish];
        if (price) return { ...logged, money: s.money + price };
        const kept = fish as keyof typeof s.creel;
        return { ...logged, creel: { ...s.creel, [kept]: s.creel[kept] + 1 } };
      }),

    strike: (index: number) => act((s) => helper.strikeByHand(s, index)),

    cook: (dish: DishId) => act((s) => cooking.cook(s, dish)),
    /** Offers Tengguli a honey cake, which calms it for good. */
    calmTengguli: () =>
      act((s) =>
        s.tengguliCalmed || !s.areas.includes('grove') || s.dishes.honeycake < 1
          ? s
          : { ...s, tengguliCalmed: true, dishes: { ...s.dishes, honeycake: s.dishes.honeycake - 1 } },
      ),
    /** A second honey cake, once Tengguli has seen enough of the work to help with it. */
    recruitTengguli: () =>
      act((s) =>
        !helper.readyToHelp(s) || s.dishes.honeycake < 1
          ? s
          : { ...s, tengguliHelps: true, dishes: { ...s.dishes, honeycake: s.dishes.honeycake - 1 } },
      ),
    /** Chilli fish wins the serpent's friendship: more fish from today on. */
    calmNawabulan: () =>
      act((s) =>
        s.nawabulanCalmed || !s.areas.includes('stream') || s.dishes.sambal < 1
          ? s
          : { ...s, nawabulanCalmed: true, fishLeft: s.fishLeft + FRIENDLY_FISH, dishes: { ...s.dishes, sambal: s.dishes.sambal - 1 } },
      ),
    /** A second helping, once it has seen enough of the work to help with it. */
    recruitNawabulan: () =>
      act((s) =>
        !helper.readyToWater(s) || s.dishes.sambal < 1 ? s : { ...s, nawabulanHelps: true, dishes: { ...s.dishes, sambal: s.dishes.sambal - 1 } },
      ),
    calmTingulir: () =>
      act((s) =>
        s.tingulirCalmed || !s.areas.includes('pasture') || s.dishes.bluemilk < 1
          ? s
          : { ...s, tingulirCalmed: true, dishes: { ...s.dishes, bluemilk: s.dishes.bluemilk - 1 } },
      ),
    recruitTingulir: () =>
      act((s) =>
        !helper.readyToMilk(s) || s.dishes.bluemilk < 1 ? s : { ...s, tingulirHelps: true, dishes: { ...s.dishes, bluemilk: s.dishes.bluemilk - 1 } },
      ),
    calmLomborong: () =>
      act((s) =>
        s.lomborongCalmed || !s.areas.includes('mine') || s.dishes.custard < 1
          ? s
          : { ...s, lomborongCalmed: true, dishes: { ...s.dishes, custard: s.dishes.custard - 1 } },
      ),
    recruitLomborong: () =>
      act((s) =>
        !helper.readyToDig(s) || s.dishes.custard < 1 ? s : { ...s, lomborongHelps: true, dishes: { ...s.dishes, custard: s.dishes.custard - 1 } },
      ),
    give: (gift: village.Gift) =>
      act((s) => {
        const next = village.give(s, gift);
        // The last project done, the festivals are counted from this day.
        return next.chapter >= CHAPTERS.length && !next.festivalsFrom ? { ...next, festivalsFrom: daily.dayOf(next.minutes) } : next;
      }),
    offerToFestival: (item: orders.Item, fine: boolean) => act((s) => festival.offer(s, item, fine)),
    deliver: (index: number) => act((s) => orders.deliver(s, index)),

    buySeed: (id: CropId) =>
      act((s) =>
        spend(s, CROPS[id].seedPrice, (paid) => ({
          ...paid,
          seeds: { ...paid.seeds, [id]: paid.seeds[id] + 1 },
          discovered: paid.discovered.includes(id) ? paid.discovered : [...paid.discovered, id],
          seedChoice: id,
        })),
      ),
    buyBait: (id: BaitId) =>
      act((s) => spend(s, BAITS[id].price, (paid) => ({ ...paid, bait: { ...paid.bait, [id]: paid.bait[id] + 1 }, baitChoice: id }))),
    buyFertiliser: () => act((s) => spend(s, FERTILISER_PRICE, (paid) => ({ ...paid, fertiliser: paid.fertiliser + 1 }))),
    /** Chicks are sold once the village has seen its first project through. */
    buyHen: () =>
      act((s) =>
        s.chapter < 1 || s.hens.length >= MAX_HENS
          ? s
          : spend(s, HEN_PRICE, (paid) => ({ ...paid, hens: [...paid.hens, { name: HEN_NAMES[paid.hens.length]!, happiness: START_HAPPINESS, petted: false }] })),
      ),
    buyMossoa: () =>
      act((s) =>
        !s.areas.includes('pasture') || s.mossoas.length >= MAX_MOSSOAS
          ? s
          : spend(s, MOSSOA_PRICE, (paid) => ({ ...paid, mossoas: [...paid.mossoas, dairy.newMossoa()] })),
      ),
    buyHive: () =>
      act((s) => {
        const price = HIVE_PRICES[s.hives.length - START_HIVES];
        if (!s.areas.includes('grove') || s.hives.length >= MAX_HIVES || price === undefined) return s;
        return spend(s, price, (paid) => ({ ...paid, hives: [...paid.hives, apiary.emptyHive] }));
      }),
    extendPier: () =>
      act((s) =>
        !s.areas.includes('stream') || s.pier >= MAX_LEVEL
          ? s
          : spend(s, PIER_PRICES[s.pier - 1]!, (paid) => ({ ...paid, pier: paid.pier + 1, fishLeft: paid.fishLeft + FISH_PER_DAY[paid.pier]! - FISH_PER_DAY[paid.pier - 1]! })),
      ),
    digDeeper: () =>
      act((s) =>
        !s.areas.includes('mine') || s.mineDepth >= MAX_LEVEL ? s : spend(s, DIG_PRICES[s.mineDepth - 1]!, (paid) => ({ ...paid, mineDepth: paid.mineDepth + 1 })),
      ),
    buyExpansion: (id: ExpansionId) =>
      act((s) => {
        const { price, requires } = EXPANSIONS[id];
        if (price === undefined || s.areas.includes(id) || (requires && !s.areas.includes(requires))) return s;
        return spend(s, price, (paid) => ({ ...paid, areas: [...paid.areas, id] }));
      }),
  };
}

export type GameStore = ReturnType<typeof createGameStore>;
