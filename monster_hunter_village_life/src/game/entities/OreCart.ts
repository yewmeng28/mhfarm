import type Phaser from 'phaser';
import mineMap from '../../content/mineMap.json';
import type { Point, Rect } from '../../sim/movement';
import { cartFootprint, cartPose, roll, type Cart } from '../../sim/rail';

/** The cart that trundles between the tunnel and the buffer. */
export class OreCart {
  /** Kept under the cart as it moves, for the player to bump into. */
  readonly solid: Rect;
  // It starts part way down the track, in the open.
  private state: Cart = { along: 76, heading: 1, rest: 1 };
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.image(0, 0, 'cart', 0).setOrigin(0.5, 1);
    this.shadow = scene.add.image(0, 0, 'shadow').setDepth(0.5);
    this.solid = cartFootprint(cartPose(mineMap.track, this.state.along));
    this.draw();
  }

  update(seconds: number, player: Point): void {
    this.state = roll(this.state, seconds, mineMap.track, player);
    this.draw();
  }

  private draw(): void {
    const pose = cartPose(mineMap.track, this.state.along);
    const x = Math.round(pose.x);
    const y = Math.round(pose.y);
    // The wheels turn with the distance covered.
    const frame = (pose.side ? 2 : 0) + (Math.floor(this.state.along / 3) % 2);
    this.sprite.setPosition(x, y).setDepth(y).setAlpha(pose.visible).setFrame(frame);
    this.shadow.setPosition(x, y - 1).setAlpha(pose.visible);
    Object.assign(this.solid, cartFootprint(pose));
  }
}
