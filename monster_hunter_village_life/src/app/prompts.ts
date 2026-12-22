/** What the player can do at each place, worked out from the game state. No Phaser imports. */
import { FERTILISER_PRICE, LAYING_HAPPINESS } from '../content/balance';
import { HERB } from '../content/crops';
import { stockOf } from '../sim/orders';
import type { Prompt } from './farmUiStore';
import type { GameStore } from './gameStore';

export const itemName = (item: 'herb' | 'egg', quantity: number) =>
  item === 'herb' ? HERB.name : quantity === 1 ? 'egg' : 'eggs';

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
      const { order } = state;
      if (!order) return { id: place, label: 'The next order comes in the morning' };
      const have = stockOf(state, order.item);
      const wanted = `${order.quantity} ${itemName(order.item, order.quantity)}`;
      return have >= order.quantity
        ? { id: place, label: `Deliver ${wanted}`, act: () => game.deliver() }
        : { id: place, label: `Order needs ${wanted} (you have ${have})` };
    }
    default:
      return null;
  }
}
