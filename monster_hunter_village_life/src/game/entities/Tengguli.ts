import type Phaser from 'phaser';
import type { GameStore } from '../../app/gameStore';
import { TENGGULI } from '../../content/tengguli';
import type { Point } from '../../sim/movement';
import { isVisitingHour } from '../../sim/visitor';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';

/** Wild, it is always about and watches the player; a friend, it calls by day. */
export class Tengguli {
  private state: Wanderer;
  private time = 0;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly label: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    private readonly game: GameStore,
  ) {
    this.state = createWanderer(TENGGULI.area, Math.random);
    const { x, y } = this.state;
    this.sprite = scene.add.sprite(x, y, 'tengguli', 0).setOrigin(0.5, 1);
    this.shadow = scene.add.ellipse(x, y, 76, 10, 0x1f2d1f, 0.35);
    this.label = scene.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', color: '#f4e3b2', backgroundColor: '#2b2438' })
      .setOrigin(0.5, 1)
      .setDepth(10_001);
  }

  update(seconds: number, player: Point): void {
    const { tengguliCalmed, minutes } = this.game.get();
    const about = !tengguliCalmed || isVisitingHour(minutes);
    this.sprite.setVisible(about);
    this.shadow.setVisible(about);
    this.label.setVisible(about);
    this.time += seconds;
    const before = this.state;
    const near = Math.hypot(player.x - before.x, player.y - before.y) < TENGGULI.notice;
    // It holds still for the player either way; only a wild one bristles.
    if (!near) this.state = wander(before, seconds, TENGGULI.area, TENGGULI.speed, Math.random);
    const { x, y } = this.state;
    const moving = x !== before.x || y !== before.y;
    const wary = near && !tengguliCalmed;
    // The drawings face left.
    if (near) this.sprite.setFlipX(player.x > x);
    else if (x !== before.x) this.sprite.setFlipX(x > before.x);
    const frames = wary ? TENGGULI.alert : moving ? TENGGULI.walk : TENGGULI.idle;
    const blinking = !wary && !moving && this.time % 3.6 < 0.16;
    this.sprite
      .setFrame(blinking ? TENGGULI.blink : frames[Math.floor(this.time * (moving ? 6 : 1.4)) % frames.length]!)
      .setPosition(Math.round(x), Math.round(y))
      .setDepth(y);
    this.shadow.setPosition(this.sprite.x, this.sprite.y - 4).setDepth(y - 1);
    this.label.setText(wary ? 'Tengguli is wary' : 'Tengguli').setPosition(this.sprite.x, this.sprite.y - (wary ? 80 : 66));
  }

  /** It is here, and close enough to be offered something. */
  within(at: Point): boolean {
    return this.sprite.visible && Math.hypot(this.state.x - at.x, this.state.y - 20 - at.y) < 52;
  }
}
