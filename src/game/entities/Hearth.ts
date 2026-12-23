import type Phaser from 'phaser';
import type { Point } from '../../sim/movement';

/** Flickering fires, and the steam off whatever is cooking over them. */
export class Hearth {
  private readonly moving: { sprite: Phaser.GameObjects.Sprite; frames: number; pace: number; offset: number }[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  /** `depth` is that of the thing it burns in, so the player passes in front of both together. */
  fire({ x, y }: Point, depth: number): void {
    this.add('flame', x, y, depth, 3, 130);
  }

  steam({ x, y }: Point, depth: number): void {
    this.add('steam', x, y, depth, 4, 210);
  }

  private add(texture: string, x: number, y: number, depth: number, frames: number, pace: number): void {
    const sprite = this.scene.add.sprite(x, y, texture, 0).setOrigin(0.5, 1).setDepth(depth + 0.1);
    this.moving.push({ sprite, frames, pace, offset: this.moving.length });
  }

  update(): void {
    for (const { sprite, frames, pace, offset } of this.moving) {
      sprite.setFrame((Math.floor(this.scene.time.now / pace) + offset) % frames);
    }
  }
}
