/** What the player can do at each place, worked out from the game state. No Phaser imports. */
import { LAYING_HAPPINESS, ORE_HITS } from '../content/balance';
import { ORES, ROCKS, type OreId } from '../content/mine';
import { CROP_IDS, CROPS } from '../content/crops';
import { HONEY, type HoneyId } from '../content/honey';
import { BAITS, EXPANSIONS, type ExpansionId } from '../content/shop';
import { SALE_PRICES, type Fishing } from '../sim/fishing';
import { readyOrders, type Item } from '../sim/orders';
import type { Prompt } from './farmUiStore';
import { baitToUse, seedToPlant, type GameStore } from './gameStore';

export const itemName = (item: Item, quantity: number) =>
  item === 'egg'
    ? quantity === 1 ? 'egg' : 'eggs'
    : item === 'fish' || item === 'milk'
      ? item
      : item in ORES
        ? ORES[item as OreId].name
        : item in HONEY
        ? HONEY[item as HoneyId].name
        : CROPS[item as keyof typeof CROPS].name;

export function fishingPrompt(game: GameStore, fishing: Fishing, start: () => void, pull: () => void): Prompt {
  const id = 'fishing';
  switch (fishing.phase) {
    case 'idle': {
      const state = game.get();
      const bait = baitToUse(state);
      const label = bait === 'none' ? 'Cast your line' : `Cast with ${BAITS[bait].name} (${state.bait[bait]})`;
      const owned = state.bait.worm + state.bait.glow > 0;
      return { id, label, act: start, alt: owned ? { label: 'Change bait', act: () => game.changeBait() } : undefined };
    }
    case 'waiting':
      return { id, label: 'Waiting for a bite…' };
    case 'bite':
      return { id, label: 'Reel it in!', act: pull };
    case 'missed':
      return { id, label: 'It got away' };
    case 'caught': {
      const price = SALE_PRICES[fishing.fish];
      return { id, label: price ? `${fishing.fish}! Sold for ${price}c` : `Caught a ${fishing.fish}` };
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
export function lockedPrompt(id: ExpansionId): Prompt {
  const { name, price } = EXPANSIONS[id];
  return { id: `locked-${id}`, label: `${name}: buy it at the shed (${price}c)` };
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
  if (crop.stage >= stages) return { id: plot, label: `Harvest ${name}`, act: () => game.harvest(plot) };

  const alt = fertiliser > 0 ? { label: 'Fertilise', act: () => game.fertilise(plot) } : undefined;
  return crop.watered
    ? { id: plot, label: `${name} is growing`, alt }
    : { id: plot, label: `Water ${name}`, act: () => game.water(plot), alt };
}

export function henPrompt(game: GameStore, index: number): Prompt {
  const hen = game.get().hens[index]!;
  const id = `hen-${index}`;
  if (!hen.petted) return { id, label: `Pet ${hen.name}`, act: () => game.pet(index) };
  const mood = hen.happiness >= 75 ? 'is delighted' : hen.happiness >= LAYING_HAPPINESS ? 'is content' : 'is unhappy';
  return { id, label: `${hen.name} ${mood}` };
}

export function mossoaPrompt(game: GameStore): Prompt {
  const { happiness, brushed, milkReady } = game.get().mossoa;
  const id = 'mossoa';
  const brush = brushed ? undefined : { label: 'Brush Mossoa', act: () => game.brush() };
  if (milkReady) return { id, label: 'Milk Mossoa', act: () => game.milk(), alt: brush };
  if (brush) return { id, ...brush };
  const mood = happiness >= 75 ? 'is delighted' : happiness >= LAYING_HAPPINESS ? 'is content' : 'is unhappy';
  return { id, label: `Mossoa ${mood}` };
}

export function placePrompt(game: GameStore, place: string): Prompt | null {
  const state = game.get();
  switch (place) {
    case 'feeder':
      return state.fedToday
        ? { id: place, label: 'The feeder is full' }
        : { id: place, label: 'Fill the feeder', act: () => game.feed() };
    case 'trough':
      return state.mossoa.fed
        ? { id: place, label: 'The trough is full' }
        : { id: place, label: 'Fill the trough', act: () => game.fillTrough() };
    case 'compost':
      return state.penDirty
        ? { id: place, label: 'Clean the pen', act: () => game.clean() }
        : { id: place, label: 'The pen is clean' };
    case 'egg':
      return { id: place, label: 'Collect egg', act: () => game.collectEgg() };
    case 'shed':
      return { id: 'shop', label: 'Open the shop', message: 'shop' };
    case 'crate': {
      const offer = (index: number) => {
        const order = state.orders[index]!;
        return {
          label: `Deliver ${order.quantity} ${itemName(order.item, order.quantity)} (${order.reward}c)`,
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
