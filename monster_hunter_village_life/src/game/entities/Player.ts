import Phaser from 'phaser';
import { PLAYER_FRAME } from '../../content/farmArt';
import { facingFor, move, type Facing, type Point, type Rect } from '../../sim/movement';

const FACINGS: Facing[] = ['down', 'left', 'right', 'up'];

/** Draws the player and applies the movement rules each frame. */
export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  private facing: Facing = 'down';
  private position: Point;

  constructor(scene: Phaser.Scene, spawn: Point, private readonly solids: Rect[], private readonly bounds: Rect) {
    this.position = spawn;
    for (const facing of FACINGS) {
      const first = PLAYER_FRAME.row[facing] * 3;
      if (!scene.anims.exists(`walk-${facing}`)) {
        scene.anims.create({
          key: `walk-${facing}`,
          frames: [1, 0, 2, 0].map((step) => ({ key: 'farmer', frame: first + step })),
          frameRate: 8,
          repeat: -1,
        });
      }
    }
    this.sprite = scene.add.sprite(spawn.x, spawn.y, 'farmer', 0).setOrigin(0.5, 1).setDepth(spawn.y);
  }

  update(dx: number, dy: number, seconds: number): void {
    const next = move(this.position, dx, dy, seconds, this.solids, this.bounds);
    const moved = next.x !== this.position.x || next.y !== this.position.y;
    this.position = next;
    this.facing = facingFor(dx, dy, this.facing);
    this.sprite.setPosition(next.x, next.y).setDepth(next.y);

    if (moved) {
      this.sprite.anims.play(`walk-${this.facing}`, true);
    } else {
      this.sprite.anims.stop();
      this.sprite.setFrame(PLAYER_FRAME.row[this.facing] * 3);
    }
  }
}
