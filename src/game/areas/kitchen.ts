/** The kitchen: two fires under the hearth and steam off the pots. */
import { Hearth } from '../entities/Hearth';
import { AreaView } from './view';

export class KitchenView extends AreaView {
  private hearth!: Hearth;

  create(): void {
    this.hearth = new Hearth(this.context.scene);
    for (const x of [140, 176]) this.hearth.fire({ x, y: 117 }, 120);
    this.hearth.steam({ x: 140, y: 68 }, 120);
    this.hearth.steam({ x: 176, y: 80 }, 120);
  }

  redraw(): void {
    this.hearth.update();
  }
}
