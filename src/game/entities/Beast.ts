/**
 * A creature that keeps its own days. Wild, it watches the player; a friend, it pays no heed but
 * holds still for them; a helper, it goes to whatever wants doing and sets about it.
 */
import type Phaser from 'phaser';
import type { GameStore } from '../../app/gameStore';
import type { Point } from '../../sim/movement';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';
import type { BeastKind } from './beasts';

/** Where to stand to do a job, and what to face while doing it. */
export interface Job {
  stand: Point;
  face: Point;
}

export class Beast {
  private state: Wanderer;
  private time = 0;
  /** A helper already at work is found there when the player walks in. */
  private placed = false;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly label: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    private readonly game: GameStore,
    private readonly kind: BeastKind,
    /** What there is for it to do just now; null when it is not working or nothing is ready. */
    private readonly job: () => Job | null,
  ) {
    this.state = createWanderer(kind.area, Math.random);
    const { x, y } = this.state;
    this.sprite = scene.add.sprite(x, y, kind.texture, 0).setOrigin(0.5, 1);
    this.shadow = scene.add.ellipse(x, y, 76, 10, 0x1f2d1f, 0.35);
    this.label = scene.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', color: '#f4e3b2', backgroundColor: '#2b2438' })
      .setOrigin(0.5, 1)
      .setDepth(10_001);
  }

  update(seconds: number, player: Point): void {
    const { kind, sprite } = this;
    const state = this.game.get();
    const about = kind.about(state);
    sprite.setVisible(about);
    this.shadow.setVisible(about);
    this.label.setVisible(about);
    this.time += seconds;

    const job = this.job();
    if (!this.placed && job) this.state = { ...this.state, ...job.stand };
    this.placed = true;
    const before = this.state;
    const near = Math.hypot(player.x - before.x, player.y - before.y) < kind.notice;
    // It holds still for the player, unless it has work to do; only a wild one bristles.
    if (job) this.state = { ...before, ...towards(before, job.stand, kind.helperSpeed * seconds) };
    else if (!near) this.state = wander(before, seconds, kind.area, kind.speed, Math.random);
    const { x, y } = this.state;
    const moving = x !== before.x || y !== before.y;
    const wary = near && !kind.calmed(state);
    // The drawings face left.
    if (moving && x !== before.x) sprite.setFlipX(x > before.x);
    else if (job) sprite.setFlipX(job.face.x > x);
    else if (near) sprite.setFlipX(player.x > x);

    const working = job !== null && !moving && kind.work !== undefined;
    const frames = wary ? kind.alert : moving ? kind.walk : working ? kind.work! : kind.idle;
    const blinking = !wary && !moving && !working && this.time % 3.6 < 0.16;
    sprite
      .setFrame(blinking ? kind.blink : frames[Math.floor(this.time * (moving ? 6 : working ? 3 : 1.4)) % frames.length]!)
      .setPosition(Math.round(x), Math.round(y))
      .setDepth(y);
    this.shadow.setPosition(sprite.x, sprite.y - 4).setDepth(y - 1);
    const name = wary ? `${kind.name} is wary` : kind.helps(state) && job ? `${kind.name} is helping` : kind.name;
    this.label.setText(name).setPosition(sprite.x, sprite.y - (wary ? 80 : 66));
  }

  /** It is here, and close enough to be offered something. */
  within(at: Point): boolean {
    return this.sprite.visible && Math.hypot(this.state.x - at.x, this.state.y - 20 - at.y) < 52;
  }
}

/** A step of the way from one point to another, stopping on arrival. */
function towards(from: Point, to: Point, step: number): Point {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance <= step) return to;
  return { x: from.x + ((to.x - from.x) / distance) * step, y: from.y + ((to.y - from.y) / distance) * step };
}
