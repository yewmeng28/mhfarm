/** Ready-made situations for trying things out: open the dev server with ?dev=<id>. */
import { newGame, type GameState } from '../app/gameStore';
import { CROP_IDS, CROPS, perCrop } from '../content/crops';
import { farmPlots } from '../content/farmArt';
import { FLOWER_IDS, HONEY_IDS, perHoney } from '../content/honey';
import { perFine } from '../content/fine';
import type { AreaId } from '../content/areas';
import { HELPER_BEDS } from '../content/nawabulan';
import { HELPER_JARS } from '../content/tengguli';
import { newsOn, weatherOn } from '../sim/daily';
import { fillOrders } from '../sim/orders';

export interface Scenario {
  id: string;
  title: string;
  area: AreaId;
  state(): GameState;
}

/** Plenty of everything, to try actions without waiting. */
const stocked = (): GameState => ({
  ...newGame(),
  money: 500,
  fertiliser: 10,
  areas: ['grove', 'pasture', 'stream', 'mine'],
  chapter: 1,
  pier: 2,
  mineDepth: 2,
  ore: { tin: 6, silver: 6, sapphire: 2 },
  discovered: [...CROP_IDS],
  seeds: perCrop(() => 6),
  produce: perCrop(() => 6),
  bait: { worm: 5, glow: 3 },
  eggs: 6,
  milk: 6,
  creel: { Snakehead: 4, Catfish: 2 },
  dishes: { custard: 2, honeycake: 3, bluemilk: 1, sambal: 1 },
  fishLog: { Snakehead: { caught: 9, best: 48, day: 2 }, Catfish: { caught: 5, best: 41, day: 2 }, 'Golden Carp': { caught: 1, best: 67, day: 3 } },
  honey: perHoney(() => 6),
  fine: perFine(() => 4),
  flowersTried: [...FLOWER_IDS],
});

const ripe = (): GameState => ({
  ...stocked(),
  nestEggs: 6,
  plots: Object.fromEntries(
    farmPlots.map(({ id }, i) => {
      const kind = CROP_IDS[Math.floor(i / 8) % CROP_IDS.length]!;
      return [id, { kind, stage: 1 + (i % CROPS[kind].stages), watered: false, progress: 0 }];
    }),
  ),
});

const fullHives = (): GameState => ({
  ...stocked(),
  hives: [...newGame().hives, ...newGame().hives].map((hive, i) => {
    const comb = HONEY_IDS[i % HONEY_IDS.length]!;
    const flower = comb === 'wild' ? null : comb;
    return { ...hive, comb, flower, honey: flower ? 2 : 1, flowers: flower ? 2000 : 0 };
  }),
});

/** A friend that has seen enough, on a morning it visits. */
const watching = (): GameState => ({ ...fullHives(), tengguliCalmed: true, honeyByHand: HELPER_JARS, minutes: 9 * 60 });
const helping = (): GameState => fillOrders({ ...watching(), tengguliHelps: true, orders: [] }, 9 * 60);

/** Two Mossoa, both waiting to be milked. */
const herd = () => [newGame().mossoas[0]!, newGame().mossoas[0]!].map((mossoa) => ({ ...mossoa, happiness: 80, milkReady: true }));

/** The village finished, on the first morning of a festival. */
const festive = (): GameState => ({ ...stocked(), chapter: 2, festivalsFrom: 1, minutes: 4 * 1440 + 8 * 60, eggs: 80, produce: perCrop(() => 30), fine: perFine((id) => (id === 'herb' ? 10 : 4)), orders: [] });

/** The first day that is both wet and a market day. */
const WET_MARKET_DAY = Array.from({ length: 400 }, (_, i) => i + 1).find((day) => weatherOn(day) === 'rain' && newsOn(day) === 'market')!;
const rainy = (): GameState => ({ ...ripe(), minutes: (WET_MARKET_DAY - 1) * 1440 + 8 * 60, market: 'egg', orders: [] });

export const SCENARIOS: Scenario[] = [
  { id: 'rain', title: 'A rainy market day', area: 'farm', state: rainy },
  { id: 'pangolin', title: 'Tengguli in the honey grove, with cake to offer', area: 'grove', state: fullHives },
  { id: 'recruit', title: 'Tengguli ready to become a helper', area: 'grove', state: watching },
  { id: 'helper', title: 'Tengguli gathering honey, with a special request waiting', area: 'grove', state: helping },
  { id: 'festival', title: 'The Harvest Supper is on: give at the village board', area: 'farm', state: festive },
  { id: 'square', title: 'The village square during the Harvest Supper', area: 'village', state: festive },
  { id: 'tingulir', title: 'Tingulir at the pasture, with blue pea milk to offer', area: 'pasture', state: stocked },
  { id: 'milker', title: 'Tingulir milking the herd', area: 'pasture', state: () => ({ ...stocked(), tingulirCalmed: true, tingulirHelps: true, minutes: 9 * 60 + 25, mossoas: herd() }) },
  { id: 'lomborong', title: 'Lomborong down the mine, with custard to offer', area: 'mine', state: stocked },
  { id: 'miner', title: 'Lomborong digging for you', area: 'mine', state: () => ({ ...stocked(), lomborongCalmed: true, lomborongHelps: true, minutes: 9 * 60 + 25 }) },
  { id: 'serpent', title: 'Nawabulan in the lake: wait for it to climb ashore', area: 'stream', state: stocked },
  { id: 'serpent-recruit', title: 'Nawabulan ready to become a helper', area: 'stream', state: () => ({ ...stocked(), nawabulanCalmed: true, bedsByHand: HELPER_BEDS }) },
  {
    id: 'waterer',
    title: 'Nawabulan watering the beds from afar',
    area: 'farm',
    // A moment before its first round of the day, with a special request waiting.
    state: () => fillOrders({ ...ripe(), nawabulanCalmed: true, nawabulanHelps: true, minutes: 9 * 60 + 25, orders: [] }, 9 * 60),
  },
  { id: 'orders', title: 'Stock ready to deliver at the crate', area: 'farm', state: stocked },
  { id: 'harvest', title: 'Crops at every stage and eggs to collect', area: 'farm', state: ripe },
  { id: 'honey', title: 'Hives full of honey', area: 'grove', state: fullHives },
  { id: 'fishing', title: 'The fishing dock', area: 'stream', state: stocked },
  { id: 'pasture', title: 'Mossoa waiting to be milked', area: 'pasture', state: () => ({ ...stocked(), mossoas: [{ happiness: 80, fed: false, brushed: false, milkReady: true }] }) },
  { id: 'village', title: 'A first project to give to, and a visitor at the crate', area: 'farm', state: () => ({ ...newGame(), money: 200, eggs: 8, produce: perCrop((id) => (id === 'herb' ? 6 : 0)) }) },
  { id: 'kitchen', title: 'A stocked kitchen', area: 'kitchen', state: stocked },
  { id: 'house', title: 'Indoors: bed and storage chest', area: 'house', state: stocked },
  { id: 'keepsakes', title: 'Indoors with every festival keepsake', area: 'house', state: () => ({ ...stocked(), keepsakes: { supper: 1, honey: 2, lantern: 1 } }) },
  { id: 'mine', title: 'The old mine', area: 'mine', state: stocked },
  { id: 'shop', title: 'Money to spend at the shed', area: 'farm', state: () => ({ ...newGame(), money: 2000 }) },
  { id: 'fresh', title: 'A brand new game', area: 'farm', state: newGame },
];
