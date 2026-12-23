import type Phaser from 'phaser';
import type { Point } from '../../sim/movement';

/** Rings that spread on open water now and then. */
export class Ripples {
  private readonly rings: { image: Phaser.GameObjects.Image; offset: number }[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  add(spots: Point[], depth: number): void {
    this.rings.push(
      ...spots.map(({ x, y }, i) => ({ image: this.scene.add.image(x, y, 'ripple', 0).setDepth(depth), offset: i * 4.7 })),
    );
  }

  update(): void {
    for (const { image, offset } of this.rings) {
      // Four frames of spreading ring, then still water for a while.
      const frame = Math.floor(this.scene.time.now / 260 + offset) % 11;
      image.setVisible(frame < 4).setFrame(Math.min(frame, 3));
    }
  }
}
