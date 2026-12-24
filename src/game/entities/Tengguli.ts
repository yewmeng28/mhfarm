import type Phaser from 'phaser';
import type { GameStore } from '../../app/gameStore';
import { HIVE_SPOTS } from '../../content/areas';
import { HELPER_SPEED, TENGGULI } from '../../content/tengguli';
import { dayOf, tengguliAbout } from '../../sim/daily';
import { helperWorks, nextRipe } from '../../sim/helper';
import { TILE } from '../../content/farmArt';
import type { Point } from '../../sim/movement';
import { isVisitingHour } from '../../sim/visitor';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';

/** Where it stands to work a hive: on the side nearer the path, facing it. */
const beside = ({ x, y }: Point): Point => ({ x: x < 14 * TILE ? x + 56 : x - 56, y: y + 6 });

/**
 * It comes some days and not others. Wild, it watches the player; a friend, it calls by daylight;
 * a helper, it goes from one ripe hive to the next.
 */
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
    // Already at work when the player walks in.
    const hive = this.ripeHive();
    if (hive) this.state = { ...this.state, ...beside(hive) };
    const { x, y } = this.state;
    this.sprite = scene.add.sprite(x, y, 'tengguli', 0).setOrigin(0.5, 1);
    this.shadow = scene.add.ellipse(x, y, 76, 10, 0x1f2d1f, 0.35);
    this.label = scene.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', color: '#f4e3b2', backgroundColor: '#2b2438' })
      .setOrigin(0.5, 1)
      .setDepth(10_001);
  }

  /** The hive it is off to, while it is working and one is ready. */
  private ripeHive(): Point | null {
    const state = this.game.get();
    const index = helperWorks(state, state.minutes) ? nextRipe(state) : -1;
    return index < 0 ? null : HIVE_SPOTS[index]!;
  }

  update(seconds: number, player: Point): void {
    const { tengguliCalmed, tengguliHelps, minutes } = this.game.get();
    const about = tengguliAbout(dayOf(minutes)) && (!tengguliCalmed || isVisitingHour(minutes));
    this.sprite.setVisible(about);
    this.shadow.setVisible(about);
    this.label.setVisible(about);
    this.time += seconds;
    const before = this.state;
    const near = Math.hypot(player.x - before.x, player.y - before.y) < TENGGULI.notice;
    const hive = this.ripeHive();
    // It holds still for the player, unless it has work to do; only a wild one bristles.
    if (hive) this.state = { ...before, ...towards(before, beside(hive), HELPER_SPEED * seconds) };
    else if (!near) this.state = wander(before, seconds, TENGGULI.area, TENGGULI.speed, Math.random);
    const { x, y } = this.state;
    const moving = x !== before.x || y !== before.y;
    const wary = near && !tengguliCalmed;
    // The drawings face left.
    if (moving && x !== before.x) this.sprite.setFlipX(x > before.x);
    else if (hive) this.sprite.setFlipX(hive.x > x);
    else if (near) this.sprite.setFlipX(player.x > x);
    const frames = wary ? TENGGULI.alert : moving ? TENGGULI.walk : TENGGULI.idle;
    const blinking = !wary && !moving && this.time % 3.6 < 0.16;
    this.sprite
      .setFrame(blinking ? TENGGULI.blink : frames[Math.floor(this.time * (moving ? 6 : 1.4)) % frames.length]!)
      .setPosition(Math.round(x), Math.round(y))
      .setDepth(y);
    this.shadow.setPosition(this.sprite.x, this.sprite.y - 4).setDepth(y - 1);
    this.label.setText(wary ? 'Tengguli is wary' : tengguliHelps && hive ? 'Tengguli is helping' : 'Tengguli').setPosition(this.sprite.x, this.sprite.y - (wary ? 80 : 66));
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
