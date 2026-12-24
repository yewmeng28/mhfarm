/** The living room: a fire in the hearth, the cat beside it, and the bed where the day ends. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import { TILE } from '../../content/farmArt';
import { depthFor } from '../../content/farmCollision';
import { FESTIVAL_IDS, type FestivalId } from '../../content/festival';
import houseMap from '../../content/houseMap.json';
import type { Interactable } from '../../sim/interaction';
import type { Rect } from '../../sim/movement';
import { Hearth } from '../entities/Hearth';
import { AreaView } from './view';

/** Where things burn and doze, in map pixels. */
const EMBERS = { x: 296, y: 168 };
const CAT = { x: 348, y: 196 };
/** Where each festival's keepsake goes, by its top left corner. The lanterns and wreath hang on the wall. */
const KEEPSAKES: Record<FestivalId, { x: number; y: number; depth: number; solid?: Rect }> = {
  lantern: { x: 104, y: 6, depth: 2 },
  supper: { x: 156, y: 28, depth: 2 },
  honey: { x: 312, y: 82, depth: 106, solid: { x: 314, y: 98, width: 16, height: 8 } },
};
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
    const { keepsakes } = this.context.game.get();
    for (const id of this.won()) {
      const { x, y, depth } = KEEPSAKES[id];
      scene.add.image(x, y, `keepsake-${id}`, keepsakes[id]! - 1).setOrigin(0).setDepth(depth);
    }
  }

  private won(): FestivalId[] {
    return FESTIVAL_IDS.filter((id) => this.context.game.get().keepsakes[id]);
  }

  solids(): Rect[] {
    return this.won().flatMap((id) => KEEPSAKES[id].solid ?? []);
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
