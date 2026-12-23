import type Phaser from 'phaser';
import { AREA_WIDTH } from '../../content/areas';
import type { Fishing } from '../../sim/fishing';
import type { Point, Rect } from '../../sim/movement';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';

interface Shadow {
  state: Wanderer;
  sprite: Phaser.GameObjects.Image;
}

/** A shadow for each fish still to be had today; one comes up to take the bait. */
export class Shoal {
  private readonly shadows: Shadow[] = [];
  private biter?: Shadow;
  /** Open water off the end of the pier. */
  private readonly water: Rect;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly float: Point,
  ) {
    this.water = { x: float.x - 6, y: 64, width: Math.min(64, AREA_WIDTH - 6 - float.x), height: 160 };
  }

  update(seconds: number, fishLeft: number, fishing: Fishing): void {
    this.match(fishLeft);
    this.tempt(fishing);
    this.shadows.forEach((shadow, i) => this.swim(shadow, i, seconds, fishing));
  }

  /** As many shadows as there are fish. */
  private match(fishLeft: number): void {
    const { shadows, water } = this;
    while (shadows.length < fishLeft) {
      const state = createWanderer(water, Math.random);
      shadows.push({ state, sprite: this.scene.add.image(state.x, state.y, 'fish-shadow', 0).setAlpha(0.5).setDepth(0.35) });
    }
    while (shadows.length > fishLeft) {
      // The one just caught goes; failing that, any.
      const gone = this.biter && shadows.includes(this.biter) ? this.biter : shadows[shadows.length - 1]!;
      shadows.splice(shadows.indexOf(gone), 1);
      gone.sprite.destroy();
      this.biter = undefined;
    }
  }

  /** Picks the nearest to take the bait, or sends it off again. */
  private tempt(fishing: Fishing): void {
    const nibbling = fishing.phase === 'bite' || (fishing.phase === 'waiting' && fishing.left < 1.2);
    if (nibbling && !this.biter) {
      const distance = ({ state }: Shadow) => Math.hypot(state.x - this.float.x, state.y - this.float.y);
      this.biter = [...this.shadows].sort((a, b) => distance(a) - distance(b))[0];
    } else if (!nibbling && this.biter && fishing.phase !== 'caught') {
      // Scared off: it darts for somewhere else.
      this.biter.state = { ...this.biter.state, target: createWanderer(this.water, Math.random), rest: 0 };
      this.biter = undefined;
    }
  }

  private swim(shadow: Shadow, index: number, seconds: number, fishing: Fishing): void {
    const before = shadow.state;
    const biting = shadow === this.biter;
    if (biting) {
      const dx = this.float.x + 7 - before.x;
      const dy = this.float.y + 3 - before.y;
      const far = Math.hypot(dx, dy);
      const pace = Math.min(far, seconds * (fishing.phase === 'bite' ? 90 : 45));
      if (far > 0.5) shadow.state = { ...before, x: before.x + (dx / far) * pace, y: before.y + (dy / far) * pace };
    } else shadow.state = wander(before, seconds, this.water, 11, Math.random);
    const { x, y } = shadow.state;
    // Drawn facing left; the one at the float looks to the float.
    if (biting) shadow.sprite.setFlipX(false);
    else if (Math.abs(x - before.x) > 0.01) shadow.sprite.setFlipX(x > before.x);
    shadow.sprite.setPosition(Math.round(x), Math.round(y)).setFrame(Math.floor(this.scene.time.now / 320 + index) % 2);
  }
}
