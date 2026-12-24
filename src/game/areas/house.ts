/** The living room: a fire in the hearth, the cat beside it, and the bed where the day ends. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import { TILE } from '../../content/farmArt';
import { depthFor } from '../../content/farmCollision';
import houseMap from '../../content/houseMap.json';
import type { Interactable } from '../../sim/interaction';
import { Hearth } from '../entities/Hearth';
import { AreaView } from './view';

/** Where things burn and doze, in map pixels. */
const EMBERS = { x: 296, y: 168 };
const CAT = { x: 348, y: 196 };
/** The bed's picture, the columns where its two side posts stand, and how much of the farmer is boots. */
const BED = { width: 46, height: 62, post: 6, boots: 5 };

export class HouseView extends AreaView {
  private hearth!: Hearth;
  private cat!: Phaser.GameObjects.Sprite;
  /** A second copy of the bed, cut down to the bit of post that hides the farmer's feet. */
  private post!: Phaser.GameObjects.Image;
  private readonly bed = (({ x, y }) => ({ x: x * TILE, y: y * TILE }))(houseMap.objects.find((o) => o.key === 'bed')!);

  create(): void {
    const { scene } = this.context;
    this.hearth = new Hearth(scene);
    this.hearth.fire(EMBERS, depthFor('irori', 180));
    this.cat = scene.add.sprite(CAT.x, CAT.y, 'cat', 0).setOrigin(0.5, 1).setDepth(CAT.y);
    this.post = scene.add.image(this.bed.x, this.bed.y, 'bed').setOrigin(0.5, 1).setVisible(false);
  }

  /** Beside the bed the farmer stands in front of it, but with their feet under its frame. */
  private tuckFeet(): void {
    const { x, y } = this.context.player().position;
    const row = Math.round(y) - BED.boots - (this.bed.y - BED.height);
    const beside = y > depthFor('bed', this.bed.y) && row < BED.height && Math.abs(x - this.bed.x) < BED.width;
    const column = x < this.bed.x ? 0 : BED.width - BED.post;
    this.post.setCrop(column, row, BED.post, BED.boots).setDepth(y + 0.1).setVisible(beside);
  }

  redraw(): void {
    this.tuckFeet();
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
