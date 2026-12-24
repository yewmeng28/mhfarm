/** The living room: a fire in the hearth, the cat beside it, and the bed where the day ends. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import { depthFor } from '../../content/farmCollision';
import type { Interactable } from '../../sim/interaction';
import { Hearth } from '../entities/Hearth';
import { AreaView } from './view';

/** Where things burn and doze, in map pixels. */
const EMBERS = { x: 296, y: 168 };
const CAT = { x: 348, y: 196 };

export class HouseView extends AreaView {
  private hearth!: Hearth;
  private cat!: Phaser.GameObjects.Sprite;

  create(): void {
    const { scene } = this.context;
    this.hearth = new Hearth(scene);
    this.hearth.fire(EMBERS, depthFor('irori', 180));
    this.cat = scene.add.sprite(CAT.x, CAT.y, 'cat', 0).setOrigin(0.5, 1).setDepth(CAT.y);
  }

  redraw(): void {
    this.hearth.update();
    // A flick of the tail now and then.
    this.cat.setFrame(this.context.scene.time.now % 4000 < 600 ? 1 : 0);
  }

  place(item: Interactable): Prompt | null {
    if (item.id !== 'bed') return null;
    const { ui, game } = this.context;
    // Nothing moves on until the screen is dark.
    return { id: item.id, label: item.label, act: () => ui.setSleeping(true, () => game.sleep()) };
  }
}
