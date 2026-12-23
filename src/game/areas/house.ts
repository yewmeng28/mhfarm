/** The bed is where the day ends. */
import type { Prompt } from '../../app/farmUiStore';
import type { Interactable } from '../../sim/interaction';
import { AreaView } from './view';

export class HouseView extends AreaView {
  place(item: Interactable): Prompt | null {
    if (item.id !== 'bed') return null;
    const { ui, game } = this.context;
    // Nothing moves on until the screen is dark.
    return { id: item.id, label: item.label, act: () => ui.setSleeping(true, () => game.sleep()) };
  }
}
