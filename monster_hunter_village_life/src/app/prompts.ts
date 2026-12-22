/** What the player can do at each place, worked out from the game state. No Phaser imports. */
import { FERTILISER_PRICE, FLOWER_PRICE, GOLDENFISH_PRICE, LAYING_HAPPINESS } from '../content/balance';
import { HERB } from '../content/crops';
import type { Fishing } from '../sim/fishing';
import { readyOrders, type Item } from '../sim/orders';
import type { Prompt } from './farmUiStore';
import type { GameStore } from './gameStore';

export const itemName = (item: Item, quantity: number) =>
  item === 'herb' ? HERB.name : item === 'egg' ? (quantity === 1 ? 'egg' : 'eggs') : item;

export function fishingPrompt(fishing: Fishing, start: () => void, pull: () => void): Prompt {
  const id = 'fishing';
  switch (fishing.phase) {
    case 'idle':
      return { id, label: 'Cast your line', act: start };
    case 'waiting':
      return { id, label: 'Waiting for a bite…' };
    case 'bite':
      return { id, label: 'Reel it in!', act: pull };
    case 'missed':
      return { id, label: 'It got away' };
    case 'caught':
      return {
        id,
        label:
          fishing.fish === 'Goldenfish'
            ? `A Goldenfish! Sold for ${GOLDENFISH_PRICE}z`
            : `Caught a ${fishing.fish}`,
      };
  }
}

export function hivePrompt(game: GameStore, index: number): Prompt {
  const { hives, money } = game.get();
  const hive = hives[index]!;
  const id = `hive-${index}`;
  const alt =
    hive.flowers <= 0 && money >= FLOWER_PRICE
      ? { label: `Plant flowers (${FLOWER_PRICE}z)`, act: () => game.plantFlowers(index) }
      : undefined;
  return hive.honey > 0
    ? { id, label: `Collect honey (${hive.honey})`, act: () => game.collectHoney(index), alt }
    : { id, label: hive.flowers > 0 ? 'Busy bees, among the flowers' : 'The bees are at work', alt };
}

/** What the player can do with the plot they are standing on. */
export function plotPrompt(game: GameStore, plot: string): Prompt {
  const { plots, seeds, fertiliser } = game.get();
  const crop = plots[plot];
  const name = HERB.name;

  if (!crop) {
    return seeds > 0
      ? { id: plot, label: `Plant ${name} seed`, act: () => game.plant(plot) }
      : { id: plot, label: `No ${name} seeds left` };
  }
  if (crop.stage >= HERB.stages) return { id: plot, label: `Harvest ${name}`, act: () => game.harvest(plot) };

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

export function placePrompt(game: GameStore, place: string): Prompt | null {
  const state = game.get();
  switch (place) {
    case 'feeder':
      return state.fedToday
        ? { id: place, label: 'The feeder is full' }
        : { id: place, label: 'Fill the feeder', act: () => game.feed() };
    case 'compost':
      return state.penDirty
        ? { id: place, label: 'Clean the pen', act: () => game.clean() }
        : { id: place, label: 'The pen is clean' };
    case 'egg':
      return { id: place, label: 'Collect egg', act: () => game.collectEgg() };
    case 'shed':
      return state.money >= FERTILISER_PRICE
        ? { id: place, label: `Buy fertiliser (${FERTILISER_PRICE}z)`, act: () => game.buyFertiliser() }
        : { id: place, label: `Fertiliser costs ${FERTILISER_PRICE}z` };
    case 'crate': {
      const offer = (index: number) => {
        const order = state.orders[index]!;
        return {
          label: `Deliver ${order.quantity} ${itemName(order.item, order.quantity)} (${order.reward}z)`,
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
