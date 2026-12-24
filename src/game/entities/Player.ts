import Phaser from 'phaser';
import { PLAYER_FRAME } from '../../content/farmArt';
import { facingFor, move, SPRINT, type Facing, type Point, type Rect } from '../../sim/movement';

const FACINGS: Facing[] = ['down', 'left', 'right', 'up'];
/** Each outfit's sheet, and what its walks are called. */
const OUTFITS = { farmer: 'walk-', 'farmer-rain': 'walk-rain-' };

/** Draws the player and applies the movement rules each frame. */
export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Image;
  private facing: Facing = 'down';
  private outfit: keyof typeof OUTFITS = 'farmer';
  position: Point;

  constructor(scene: Phaser.Scene, spawn: Point, private readonly solids: Rect[], private readonly bounds: Rect) {
    this.position = spawn;
    for (const [sheet, walk] of Object.entries(OUTFITS)) {
      for (const facing of FACINGS) {
        const first = PLAYER_FRAME.row[facing] * PLAYER_FRAME.columns;
        if (!scene.anims.exists(`${walk}${facing}`)) {
          scene.anims.create({
            key: `${walk}${facing}`,
            frames: [1, 2, 3, 4].map((step) => ({ key: sheet, frame: first + step })),
            frameRate: 8,
            repeat: -1,
          });
        }
      }
    }
    // Just above the ground and crops, under everything that stands.
    this.shadow = scene.add.image(spawn.x, spawn.y - 1, 'shadow').setDepth(0.5);
    this.sprite = scene.add.sprite(spawn.x, spawn.y, 'farmer', 0).setOrigin(0.5, 1).setDepth(spawn.y);
  }

  /** Puts the raincoat on or takes it off. */
  wear(raincoat: boolean): void {
    const outfit = raincoat ? 'farmer-rain' : 'farmer';
    if (outfit === this.outfit) return;
    this.outfit = outfit;
    this.sprite.setTexture(outfit, PLAYER_FRAME.row[this.facing] * PLAYER_FRAME.columns);
  }

  /** Turns to face a way while standing still. */
  face(facing: Facing): void {
    this.facing = facing;
  }

  update(dx: number, dy: number, seconds: number, running = false): void {
    const pace = running ? SPRINT : 1;
    const next = move(this.position, dx, dy, seconds * pace, this.solids, this.bounds);
    this.sprite.anims.timeScale = pace;
    const moved = next.x !== this.position.x || next.y !== this.position.y;
    this.position = next;
    this.facing = facingFor(dx, dy, this.facing);
    this.sprite.setPosition(next.x, next.y).setDepth(next.y);
    this.shadow.setPosition(next.x, next.y - 1);

    if (moved) {
      this.sprite.anims.play(`${OUTFITS[this.outfit]}${this.facing}`, true);
    } else {
      this.sprite.anims.stop();
      this.sprite.setFrame(PLAYER_FRAME.row[this.facing] * PLAYER_FRAME.columns);
    }
  }
}
