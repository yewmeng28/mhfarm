/**
 * The serpent in the lake. On the days it visits it floats below the pier, and now and then dives
 * and climbs onto the west bank, where it can be offered something.
 */
import Phaser from 'phaser';
import type { GameStore } from '../../app/gameStore';
import { ASHORE, DIVE, FRAME, HABITATS, IN_WATER, type Habitat } from '../../content/nawabulan';
import { BANK, comeAshore, progress, returnToWater, type Step } from '../../sim/crossing';
import { dayOf, nawabulanAbout } from '../../sim/daily';
import type { Point } from '../../sim/movement';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';

const NAME = 'Nawabulan';

interface Crossing {
  steps: Step[];
  elapsed: number;
  arrives: Habitat;
  last: Step['kind'] | null;
}

export class Nawabulan {
  private habitat: Habitat = HABITATS.lake;
  private state: Wanderer = createWanderer(HABITATS.lake.area, Math.random);
  private time = 0;
  /** Seconds since it last arrived where it is. */
  private here = 0;
  private crossing: Crossing | null = null;
  private sinceRipple = 0;
  private about = true;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly label: Phaser.GameObjects.Text;
  // Crossing between the lake and the shore: the masks hide whatever is still in the water.
  private readonly bank: Phaser.Display.Masks.GeometryMask;
  private readonly wake: Phaser.GameObjects.Ellipse;
  private readonly dim: Phaser.GameObjects.Sprite;
  private readonly foam: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly game: GameStore,
  ) {
    const { x, y } = this.state;
    this.sprite = scene.add.sprite(x, y, this.habitat.texture, 0).setOrigin(0.5, 1);
    this.shadow = scene.add.ellipse(x, y, 76, 10, 0x1f2d1f, 0.35);
    this.label = scene.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', color: '#f4e3b2', backgroundColor: '#2b2438' })
      .setOrigin(0.5, 1)
      .setDepth(10_001);
    this.bank = scene.make.graphics({}, false).fillStyle(0xffffff).fillRect(0, 0, BANK, 288).createGeometryMask();
    this.wake = scene.add.ellipse(0, 0, 46, 9, 0x123049, 0.45).setDepth(0.45).setVisible(false);
    // Just past the edge the body still shows, dimly, through the shallows; foam rings it there.
    const shallows = scene.make.graphics({}, false).fillStyle(0xffffff).fillRect(BANK, 0, 9, 288).createGeometryMask();
    this.dim = scene.add.sprite(0, 0, HABITATS.shore.texture, 0).setOrigin(0.5, 1).setTint(0x2f6fc4).setAlpha(0.35).setMask(shallows).setVisible(false);
    this.foam = scene.add.graphics();
    this.update(0, { x: -1000, y: -1000 });
  }

  /** It is on the bank, and close enough to be offered something. */
  within(at: Point): boolean {
    const ashore = this.about && !this.crossing && this.habitat === HABITATS.shore;
    return ashore && Math.hypot(this.state.x - at.x, this.state.y - 20 - at.y) < 60;
  }

  update(seconds: number, player: Point): void {
    const { minutes, nawabulanCalmed } = this.game.get();
    const about = nawabulanAbout(dayOf(minutes));
    if (about !== this.about) this.come(about);
    if (!about) return;

    this.time += seconds;
    this.here += seconds;
    if (this.crossing) {
      if (this.cross(seconds)) return;
      this.arrive();
    }
    const near = Math.hypot(player.x - this.state.x, player.y - this.state.y) < this.habitat.notice;
    // Only a wild one bristles; a friend just holds still.
    const wary = near && !nawabulanCalmed;
    // Left to itself, it comes ashore now and then.
    if (!near && this.here > (this.habitat === HABITATS.lake ? IN_WATER : ASHORE)) {
      this.setOff();
      return;
    }

    const { habitat, sprite, time } = this;
    const before = this.state;
    if (!near) this.state = wander(before, seconds, habitat.area, habitat.speed, Math.random);
    const { x, y } = this.state;
    // The drawings face left.
    if (near) sprite.setFlipX(player.x > x);
    else if (x !== before.x) sprite.setFlipX(x > before.x);

    const moving = x !== before.x || y !== before.y;
    const frames = wary ? habitat.alert : moving ? habitat.walk : habitat.idle;
    // Steps match the ground covered; breathing is slow, and water keeps a steady ripple.
    const rate = habitat === HABITATS.lake ? 3 : !wary && moving ? 6 : 1.4;
    const blinking = !wary && (habitat === HABITATS.lake || !moving) && time % 3.6 < 0.16;
    sprite
      .setFrame(blinking ? habitat.blink : frames[Math.floor(time * rate) % frames.length]!)
      .setPosition(Math.round(x), Math.round(y))
      .setDepth(y);
    this.shadow.setPosition(sprite.x, sprite.y - 4).setDepth(y - 1).setVisible(habitat.grounded);
    this.label.setText(wary ? `${NAME} is wary` : NAME).setPosition(sprite.x, sprite.y - (wary ? 80 : 66));
  }

  /** Appears in the lake for the day, or slips away. */
  private come(about: boolean): void {
    this.about = about;
    this.crossing = null;
    this.here = 0;
    this.habitat = HABITATS.lake;
    this.state = createWanderer(HABITATS.lake.area, Math.random);
    this.wake.setVisible(false);
    this.dim.setVisible(false);
    this.foam.clear();
    this.shadow.setVisible(false);
    this.label.setVisible(about);
    this.sprite.setVisible(about).clearMask().setTexture(this.habitat.texture);
  }

  private setOff(): void {
    const from = { x: this.state.x, y: this.state.y };
    const toShore = this.habitat === HABITATS.lake;
    const spot = createWanderer(HABITATS.lake.area, Math.random);
    this.crossing = {
      steps: toShore ? comeAshore(from) : returnToWater(from, { x: spot.x, y: spot.y }),
      elapsed: 0,
      arrives: toShore ? HABITATS.shore : HABITATS.lake,
      last: null,
    };
  }

  /** Foam along the water's edge, on each row where the body passes through it. */
  private lap(): void {
    const { scene, sprite, foam, time } = this;
    const column = BANK - (sprite.x - FRAME.frameWidth / 2);
    const x = sprite.flipX ? FRAME.frameWidth - 1 - column : column;
    if (x < 0 || x >= FRAME.frameWidth) return;
    for (let row = 0; row < FRAME.frameHeight; row++) {
      if (!scene.textures.getPixelAlpha(x, row, sprite.texture.key, sprite.frame.name)) continue;
      // Broken and shifting: a scatter that changes several times a second.
      const n = Math.sin(row * 12.9898 + Math.floor(time * 7) * 78.233) * 43758.5453;
      const r = n - Math.floor(n);
      if (r < 0.35) continue;
      const y = sprite.y - FRAME.frameHeight + row;
      foam.fillStyle(r > 0.7 ? 0xeaf8ff : 0x8cc4e4).fillRect(BANK - 3 + (Math.floor(r * 97) % 5), y, 1 + (Math.floor(r * 53) % 3), 1);
      if (r > 0.93) foam.fillRect(BANK + 6 + (Math.floor(r * 71) % 6), y, 2, 1);
    }
  }

  private ripple(x: number, y: number): void {
    const { scene } = this;
    const ring = scene.add.sprite(x, y, 'ripple', 0).setDepth(0.46).setScale(2);
    scene.tweens.addCounter({
      from: 0,
      to: 4,
      duration: 700,
      onUpdate: (tween) => ring.setFrame(Math.min(3, Math.floor(tween.getValue() ?? 0))),
      onComplete: () => ring.destroy(),
    });
  }

  private splash(x: number, y: number): void {
    const { scene } = this;
    for (let i = 0; i < 9; i++) {
      const drop = scene.add.rectangle(x + (i - 4) * 3, y, 2, 2, i % 2 ? 0xeaf8ff : 0x8cc4e4).setDepth(y + 2);
      scene.tweens.add({ targets: drop, x: drop.x + (i - 4) * 3, duration: 460 });
      scene.tweens.add({ targets: drop, y: y - 9 - (i % 3) * 5, duration: 230, ease: 'Quad.easeOut', yoyo: true, onComplete: () => drop.destroy() });
    }
    this.ripple(x, y);
  }

  /** Draws one moment of a crossing, and returns false once it is over. */
  private cross(seconds: number): boolean {
    const { sprite, foam, dim, wake, shadow, label, bank, time } = this;
    const run = this.crossing!;
    run.elapsed += seconds;
    const now = progress(run.steps, run.elapsed);
    if (!now) return false;
    const { step, done, at } = now;
    const entered = step.kind !== run.last;
    run.last = step.kind;
    const inWater = step.kind === 'dive' || step.kind === 'surface';
    const hidden = step.kind === 'under';

    sprite.setVisible(!hidden).setTexture(inWater ? HABITATS.lake.texture : HABITATS.shore.texture);
    foam.clear();
    dim.setVisible(false);
    wake.setVisible(hidden).setPosition(at.x, at.y - 6);
    // The waterline sits above the foot of the swimming frame.
    const line = inWater ? at.y - 24 : at.y;
    if (entered && step.kind !== 'walk') this.splash(inWater ? at.x - 20 : hidden ? at.x : BANK, line);
    if (hidden && (this.sinceRipple += seconds) > 0.22) {
      this.sinceRipple = 0;
      this.ripple(at.x, at.y - 6);
    }

    if (inWater) {
      const frame = Math.min(DIVE.count - 1, Math.floor(done * DIVE.count));
      sprite.setFrame(DIVE.first + (step.kind === 'dive' ? frame : DIVE.count - 1 - frame)).setFlipX(false);
      sprite.clearMask();
    } else {
      // The land drawings face left: turned about when heading for the water.
      sprite.setFrame(HABITATS.shore.walk[Math.floor(time * 6) % 2]!).setFlipX(step.to.x > step.from.x);
      if (step.kind === 'walk') sprite.clearMask();
      else {
        sprite.setMask(bank);
        if ((this.sinceRipple += seconds) > 0.3) {
          this.sinceRipple = 0;
          this.ripple(BANK + 4, at.y - 8 - Math.random() * 24);
        }
      }
    }
    sprite.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(at.y);
    if (step.kind === 'climb' || step.kind === 'enter') {
      dim.setVisible(true).setFrame(sprite.frame.name).setFlipX(sprite.flipX).setPosition(sprite.x, sprite.y).setDepth(sprite.y - 0.1);
      foam.setDepth(sprite.y + 1);
      this.lap();
    }
    const onLand = step.kind === 'walk' || ((step.kind === 'climb' || step.kind === 'enter') && at.x < BANK);
    shadow.setVisible(onLand).setPosition(Math.min(at.x, BANK - 38), at.y - 4).setDepth(at.y - 1);
    label.setText(NAME).setVisible(!hidden).setPosition(sprite.x, sprite.y - 66);
    this.state = { x: at.x, y: at.y, target: { x: at.x, y: at.y }, rest: 1 };
    return true;
  }

  private arrive(): void {
    this.habitat = this.crossing!.arrives;
    this.crossing = null;
    this.here = 0;
    this.wake.setVisible(false);
    this.dim.setVisible(false);
    this.foam.clear();
    this.sprite.setVisible(true).clearMask().setTexture(this.habitat.texture);
    this.label.setVisible(true);
  }
}
