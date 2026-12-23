import type Phaser from 'phaser';
import type { GameStore } from '../../app/gameStore';
import { PLAYER_FRAME } from '../../content/farmArt';
import { VILLAGERS } from '../../content/villagers';
import type { Point } from '../../sim/movement';
import { hasArrived, ROAD_END, VISIT_SPOT, walk, wantedVisitor, type Visitor } from '../../sim/visitor';

/** Whoever has an order open, walking up the road to wait by the crate. */
export class Villager {
  private state: Visitor;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    private readonly game: GameStore,
  ) {
    // Someone who is due is already at the crate when the player gets home.
    const who = wantedVisitor(game.get(), null);
    this.state = { who, x: who ? VISIT_SPOT.x : ROAD_END };
    this.sprite = scene.add.sprite(ROAD_END, VISIT_SPOT.y, 'villagers', 0).setOrigin(0.5, 1).setDepth(VISIT_SPOT.y);
    this.shadow = scene.add.image(ROAD_END, VISIT_SPOT.y - 1, 'shadow').setDepth(0.5);
    for (const { look } of Object.values(VILLAGERS)) {
      for (const [facing, row] of [['left', 1], ['right', 2]] as const) {
        const key = `villager-${look}-${facing}`;
        const first = (look * 4 + row) * PLAYER_FRAME.columns;
        if (!scene.anims.exists(key)) {
          scene.anims.create({ key, frames: [1, 2, 3, 4].map((step) => ({ key: 'villagers', frame: first + step })), frameRate: 7, repeat: -1 });
        }
      }
    }
    this.update(0);
  }

  update(seconds: number): void {
    const { sprite, shadow } = this;
    const before = this.state;
    const state = walk(before, seconds, wantedVisitor(this.game.get(), before.who));
    this.state = state;
    const about = state.who !== null;
    sprite.setVisible(about);
    shadow.setVisible(about);
    if (!about) return;
    const { look } = VILLAGERS[state.who!]!;
    sprite.x = shadow.x = Math.round(state.x);
    // They step into view beside the gate.
    const seen = Math.min(1, (ROAD_END - state.x) / 16);
    sprite.setAlpha(seen);
    shadow.setAlpha(seen);
    if (state.x === before.x || state.who !== before.who) {
      sprite.anims.stop();
      sprite.setFrame(look * 4 * PLAYER_FRAME.columns);
    } else {
      sprite.anims.play(`villager-${look}-${state.x < before.x ? 'left' : 'right'}`, true);
    }
  }

  /** The client waiting within reach, if anyone is. */
  within(at: Point): string | null {
    const near = hasArrived(this.state) && Math.hypot(this.state.x - at.x, VISIT_SPOT.y - at.y) < 22;
    return near ? this.state.who : null;
  }
}
