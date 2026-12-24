/** The kitchen: two fires under the hearth and steam off the pots. */
import { depthFor } from '../../content/farmCollision';
import { Hearth } from '../entities/Hearth';
import { AreaView } from './view';

export class KitchenView extends AreaView {
  private hearth!: Hearth;

  create(): void {
    this.hearth = new Hearth(this.context.scene);
    const stove = depthFor('kamado', 120);
    for (const x of [140, 176]) this.hearth.fire({ x, y: 117 }, stove);
    this.hearth.steam({ x: 140, y: 68 }, stove);
    this.hearth.steam({ x: 176, y: 80 }, stove);
  }

  redraw(): void {
    this.hearth.update();
  }
}
