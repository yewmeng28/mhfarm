import { HERB } from '../content/crops';
import type { Prompt } from './farmUiStore';
import type { GameStore } from './gameStore';

/** What the player can do with the plot they are standing on. */
export function plotPrompt(game: GameStore, plot: string): Prompt {
  const { plots, seeds } = game.get();
  const crop = plots[plot];
  const name = HERB.name;

  if (!crop) {
    return seeds > 0
      ? { id: plot, label: `Plant ${name} seed`, act: () => game.plant(plot) }
      : { id: plot, label: `No ${name} seeds left` };
  }
  if (crop.stage >= HERB.stages) return { id: plot, label: `Harvest ${name}`, act: () => game.harvest(plot) };
  if (!crop.watered) return { id: plot, label: `Water ${name}`, act: () => game.water(plot) };
  return { id: plot, label: `${name} is growing` };
}
