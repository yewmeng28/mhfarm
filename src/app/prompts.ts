/** What the player can do at each place, worked out from the game state. No Phaser imports. */
import { LAYING_HAPPINESS, ORE_HITS } from '../content/balance';
import { ORES, ROCKS, type OreId } from '../content/mine';
import { CROP_IDS, CROPS } from '../content/crops';
import { DISHES, type DishId } from '../content/recipes';
import { HONEY, type HoneyId } from '../content/honey';
import { BAITS, EXPANSIONS, type ExpansionId } from '../content/shop';
import { VILLAGERS } from '../content/villagers';
import { formatTime, MINUTES_PER_DAY } from '../sim/clock';
import { SALE_PRICES, type Fishing } from '../sim/fishing';
import { canDeliver, payFor, readyOrders, type Item, type Order } from '../sim/orders';
import { readyToDig, readyToHelp, readyToMilk, readyToWater } from '../sim/helper';
import { orderFrom } from '../sim/visitor';
import type { Prompt } from './farmUiStore';
import { baitToUse, seedToPlant, type GameState, type GameStore } from './gameStore';

export const itemName = (item: Item, quantity: number): string =>
  item in DISHES
    ? DISHES[item as DishId].name
    : item === 'egg'
    ? quantity === 1 ? 'egg' : 'eggs'
    : item === 'fish' || item === 'milk'
      ? item
      : item in ORES
        ? ORES[item as OreId].name
        : item in HONEY
        ? HONEY[item as HoneyId].name
        : CROPS[item as keyof typeof CROPS].name;

/** An order's goods, as in "2 fine Wild honey". */
export const orderGoods = ({ quantity, item, fine }: Order) => `${quantity} ${fine ? 'fine ' : ''}${itemName(item, quantity)}`;

export function fishingPrompt(game: GameStore, fishing: Fishing, start: () => void, pull: () => void): Prompt {
  const id = 'fishing';
  switch (fishing.phase) {
    case 'idle': {
      const state = game.get();
      if (state.fishLeft < 1) return { id, label: 'No fish stirring: try tomorrow' };
      const bait = baitToUse(state);
      const label = bait === 'none' ? 'Cast your line' : `Cast with ${BAITS[bait].name} (${state.bait[bait]})`;
      const owned = state.bait.worm + state.bait.glow > 0;
      return { id, label, act: start, alt: owned ? { label: 'Change bait', act: () => game.changeBait() } : undefined };
    }
    case 'casting':
      return { id, label: 'Casting…' };
    case 'waiting':
      return { id, label: 'Waiting for a bite…' };
    case 'bite':
      return { id, label: 'Reel it in!', act: pull };
    case 'missed':
      return { id, label: 'It got away' };
    case 'caught': {
      const price = SALE_PRICES[fishing.fish];
      return { id, label: price ? `${fishing.fish}, ${fishing.size}cm! Sold for ${price}c` : `Caught a ${fishing.fish}, ${fishing.size}cm` };
    }
  }
}

export function orePrompt(game: GameStore, index: number): Prompt {
  const { rocks } = game.get();
  const { ore } = ROCKS[index]!;
  const { hits, wait } = rocks[index]!;
  const id = `rock-${index}`;
  if (wait > 0) return { id, label: 'Mined out for now' };
  return { id, label: `Mine ${ORES[ore].name} (${hits}/${ORE_HITS})`, act: () => game.strike(index) };
}

export const rockfallPrompt: Prompt = { id: 'rockfall', label: 'Rockfall: dig deeper at the shed' };

/** Shown at the edge of the farm where an expansion has not been bought. */
export function lockedPrompt(id: ExpansionId, owned: readonly ExpansionId[]): Prompt {
  const { name, price, requires } = EXPANSIONS[id];
  const label =
    price === undefined
      ? `${name}: help the village open it (see the board)`
      : // Not for sale yet, so the shed is not mentioned.
        requires && !owned.includes(requires)
        ? 'Not your land yet'
        : `Not your land yet: buy it at the shed (${price}c)`;
  return { id: `locked-${id}`, label };
}

export function hivePrompt(game: GameStore, index: number, chooseFlowers: () => void): Prompt {
  const hive = game.get().hives[index]!;
  const id = `hive-${index}`;
  const alt = hive.flowers <= 0 ? { label: 'Plant flowers', act: chooseFlowers } : undefined;
  if (hive.honey > 0) {
    return { id, label: `Collect ${HONEY[hive.comb].name} (${hive.honey})`, act: () => game.collectHoney(index), alt };
  }
  return { id, label: hive.flower ? `Bees busy among the ${hive.flower === 'torch' ? 'torch ginger' : hive.flower}` : 'The bees are at work', alt };
}

/** What the player can do with the plot they are standing on. */
export function plotPrompt(game: GameStore, plot: string): Prompt {
  const state = game.get();
  const { plots, seeds, fertiliser } = state;
  const crop = plots[plot];

  if (!crop) {
    const seed = seedToPlant(state);
    if (!seed) return { id: plot, label: 'No seeds left: buy some at the shed' };
    const choice = CROP_IDS.filter((id) => seeds[id] > 0).length > 1;
    return {
      id: plot,
      label: `Plant ${CROPS[seed].name} seed (${seeds[seed]})`,
      act: () => game.plant(plot),
      alt: choice ? { label: 'Change seed', act: () => game.changeSeed() } : undefined,
    };
  }
  const { name, stages } = CROPS[crop.kind];
  // Whose bed it is only matters once there is a second gardener.
  const graded = state.nawabulanHelps;
  if (crop.stage >= stages) {
    return { id: plot, label: `Harvest ${graded && crop.by !== 'helper' ? 'fine ' : ''}${name}`, act: () => game.harvest(plot) };
  }
  const tended = !graded || !crop.by ? '' : crop.by === 'hand' ? ' · your bed' : ' · Nawabulan’s bed';

  const alt = fertiliser > 0 ? { label: 'Fertilise', act: () => game.fertilise(plot) } : undefined;
  return crop.watered
    ? { id: plot, label: `${name} is growing${tended}`, alt }
    : { id: plot, label: `Water ${name}${tended}`, act: () => game.water(plot), alt };
}

export function henPrompt(game: GameStore, index: number): Prompt {
  const hen = game.get().hens[index]!;
  const id = `hen-${index}`;
  if (!hen.petted) return { id, label: `Pet ${hen.name}`, act: () => game.pet(index) };
  const mood = hen.happiness >= 75 ? 'is delighted' : hen.happiness >= LAYING_HAPPINESS ? 'is content' : 'is unhappy';
  return { id, label: `${hen.name} ${mood}` };
}

export function mossoaPrompt(game: GameStore, index: number): Prompt {
  const { happiness, brushed, milkReady } = game.get().mossoas[index]!;
  const id = `mossoa-${index}`;
  const brush = brushed ? undefined : { label: 'Brush Mossoa', act: () => game.brush(index) };
  if (milkReady) return { id, label: 'Milk Mossoa', act: () => game.milk(index), alt: brush };
  if (brush) return { id, ...brush };
  const mood = happiness >= 75 ? 'is delighted' : happiness >= LAYING_HAPPINESS ? 'is content' : 'is unhappy';
  return { id, label: `Mossoa ${mood}` };
}

export const TENGGULI_CALMED = 'Tengguli takes the cake, licks every crumb and settles by the hives. The bees seem to like it: they will work faster now.';

export const TENGGULI_HELPS =
  'Tengguli eats the cake slowly, has a long think, and shuffles off towards the hives. On the days it visits, it will gather ripe honey for you from nine. What you gather yourself is finer, and some will pay well for it.';

/** How a creature is won over: with a dish first, and with another once it has learnt the work. */
interface Courtship {
  id: string;
  name: string;
  dish: DishId;
  /** What it is after, in the words used before the player has the dish. */
  craving: string;
  offering: string;
  another: string;
  helping: string;
  calmed: boolean;
  helps: boolean;
  ready: boolean;
  calm: () => void;
  recruit: () => void;
  calmedLine: string;
  helpsLine: string;
}

function court(game: GameStore, say: (line: string) => void, c: Courtship): Prompt {
  const { id, name, offering } = c;
  const dish = game.get().dishes[c.dish] >= 1;
  const offer = (label: string, accept: () => void, line: string): Prompt => ({
    id,
    label,
    act: () => {
      accept();
      say(line);
    },
  });
  if (c.helps) return { id, label: c.helping };
  if (!c.calmed) {
    return dish ? offer(`Offer ${name} ${offering}`, c.calm, c.calmedLine) : { id, label: `${name} is wary: it sniffs for ${c.craving}` };
  }
  // Friends first; it takes the work on once it has watched enough of it.
  if (!c.ready) return { id, label: `${name} is content, and watches how you work` };
  return dish ? offer(`Offer ${name} ${offering}: it wants to help`, c.recruit, c.helpsLine) : { id, label: `${name} wants to help: it sniffs for ${c.another}` };
}

/** `say` puts a line on screen. */
export function tengguliPrompt(game: GameStore, say: (line: string) => void): Prompt {
  const state = game.get();
  return court(game, say, {
    id: 'tengguli', name: 'Tengguli', dish: 'honeycake',
    craving: 'something sweet', offering: 'a honey cake', another: 'another honey cake', helping: 'Tengguli is gathering honey for you',
    calmed: state.tengguliCalmed, helps: state.tengguliHelps, ready: readyToHelp(state),
    calm: () => game.calmTengguli(), recruit: () => game.recruitTengguli(),
    calmedLine: TENGGULI_CALMED, helpsLine: TENGGULI_HELPS,
  });
}

/** `say` puts a line on screen. */
export function nawabulanPrompt(game: GameStore, say: (line: string) => void): Prompt {
  const state = game.get();
  return court(game, say, {
    id: 'nawabulan', name: 'Nawabulan', dish: 'sambal',
    craving: 'something hot', offering: 'chilli fish', another: 'more chilli fish', helping: 'Nawabulan will see to your beds',
    calmed: state.nawabulanCalmed, helps: state.nawabulanHelps, ready: readyToWater(state),
    calm: () => game.calmNawabulan(), recruit: () => game.recruitNawabulan(),
    calmedLine: NAWABULAN_CALMED, helpsLine: NAWABULAN_HELPS,
  });
}

export const TINGULIR_CALMED =
  'Tingulir lifts the bowl with its little light and drinks. The herd settles around it: they will not mind a missed meal now.';
export const TINGULIR_HELPS =
  'Tingulir considers you through its orb, and a pail rises from the grass. On the days it visits, it will milk for you from nine. What you draw by hand is finer.';

export function tingulirPrompt(game: GameStore, say: (line: string) => void): Prompt {
  const state = game.get();
  return court(game, say, {
    id: 'tingulir', name: 'Tingulir', dish: 'bluemilk',
    craving: 'something blue', offering: 'blue pea milk', another: 'more blue pea milk', helping: 'Tingulir will see to the milking',
    calmed: state.tingulirCalmed, helps: state.tingulirHelps, ready: readyToMilk(state),
    calm: () => game.calmTingulir(), recruit: () => game.recruitTingulir(),
    calmedLine: TINGULIR_CALMED, helpsLine: TINGULIR_HELPS,
  });
}

export const LOMBORONG_CALMED =
  'Lomborong dabs at the custard with one great claw, then eats it whole. It thumps the rock walls happily: the seams will come back sooner.';
export const LOMBORONG_HELPS =
  'Lomborong taps your pick, then raises its own claws beside it. On the days it visits, it will dig for you from nine. What you break out yourself is finer.';

export function lomborongPrompt(game: GameStore, say: (line: string) => void): Prompt {
  const state = game.get();
  return court(game, say, {
    id: 'lomborong', name: 'Lomborong', dish: 'custard',
    craving: 'something fragrant', offering: 'pandan custard', another: 'more pandan custard', helping: 'Lomborong will see to the digging',
    calmed: state.lomborongCalmed, helps: state.lomborongHelps, ready: readyToDig(state),
    calm: () => game.calmLomborong(), recruit: () => game.recruitLomborong(),
    calmedLine: LOMBORONG_CALMED, helpsLine: LOMBORONG_HELPS,
  });
}

export const NAWABULAN_CALMED =
  'Nawabulan swallows the fish whole, chilli and all, and blinks slowly. It will herd a few more fish your way each day.';
export const NAWABULAN_HELPS =
  'Nawabulan weighs the fish, and then you, and dips its head. On the days it visits, it will send water to your beds from nine. Any bed you water first it leaves to you, and what grows there is finer.';

const dueBy = ({ urgent, dueAt }: Order) =>
  urgent ? `${formatTime(dueAt).slice(-5)} today` : `day ${Math.ceil(dueAt / MINUTES_PER_DAY)}`;

/** What a villager has to say just now. */
export function chatLine(state: GameState, who: string): string {
  const villager = VILLAGERS[who]!;
  const index = orderFrom(state, who);
  if (index === null) return villager.greets;
  const order = state.orders[index]!;
  if (canDeliver(state, order)) return villager.ready;
  const own = order.item in HONEY ? 'gathered' : 'grown';
  const line = villager.asks(order.fine ? `${orderGoods(order)}, ${own} by your own hand,` : orderGoods(order), dueBy(order));
  return state.chapter === 0 ? `${line} And have you read the village board? There is word about the honey grove.` : line;
}

/** `say` puts the villager's words on screen. */
export function villagerPrompt(game: GameStore, who: string, say: (line: string) => void): Prompt {
  const state = game.get();
  const { name, thanks } = VILLAGERS[who]!;
  // Looked up by client, so anyone met in the village or at the crate can take their order.
  const id = `villager-${who}`;
  const talk = { label: `Talk to ${name}`, act: () => say(chatLine(game.get(), who)) };
  const index = orderFrom(state, who);
  const order = index === null ? undefined : state.orders[index]!;
  if (!order || !canDeliver(state, order)) return { id, ...talk };
  return {
    id,
    label: `Hand over ${orderGoods(order)} (${payFor(state, order)}c)`,
    act: () => {
      // Looked up again: the list may have changed since the button was drawn.
      const now = orderFrom(game.get(), who);
      if (now === null || !canDeliver(game.get(), game.get().orders[now]!)) return;
      game.deliver(now);
      say(thanks);
    },
    alt: talk,
  };
}

export function placePrompt(game: GameStore, place: string): Prompt | null {
  const state = game.get();
  switch (place) {
    case 'feeder':
      return state.fedToday
        ? { id: place, label: 'The feeder is full' }
        : { id: place, label: 'Fill the feeder', act: () => game.feed() };
    case 'trough':
      return state.mossoas.every((m) => m.fed)
        ? { id: place, label: 'The trough is full' }
        : { id: place, label: 'Fill the trough', act: () => game.fillTrough() };
    case 'compost':
      return state.penDirty
        ? { id: place, label: 'Clean the pen', act: () => game.clean() }
        : { id: place, label: 'The pen is clean' };
    case 'egg':
      return { id: place, label: 'Collect egg', act: () => game.collectEgg() };
    case 'stove':
      return { id: 'kitchen', label: 'Cook at the stove', message: 'kitchen' };
    case 'chest':
      return { id: 'storage', label: 'Open the storage chest', message: 'storage' };
    case 'board':
      return { id: 'village', label: 'Read the village board', message: 'village' };
    case 'shed':
      return { id: 'shop', label: 'Open the shop', message: 'shop' };
    case 'crate': {
      const offer = (index: number) => {
        const order = state.orders[index]!;
        return {
          label: `Deliver ${orderGoods(order)} (${payFor(state, order)}c)`,
          act: () => game.deliver(index),
        };
      };
      // The soonest due first, with the next one on the second button.
      const [first, second] = readyOrders(state);
      if (first === undefined) return { id: place, label: 'No order is ready to deliver' };
      return { id: place, ...offer(first), alt: second === undefined ? undefined : offer(second) };
    }
    default:
      return null;
  }
}
