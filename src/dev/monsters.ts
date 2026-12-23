/** A look at the monsters moving about. This is a preview, not the visit system. */
import Phaser from 'phaser';
import swim from '../assets/monsters/nawabulan-swim.png';
import land from '../assets/monsters/nawabulan-land.png';
import pangolin from '../assets/monsters/tengguli.png';
import type { Point } from '../sim/movement';
import { createWanderer, wander } from '../sim/wander';
import { BANK, comeAshore, progress, returnToWater, type Step } from './crossing';
import { DIVE, FRAME, HABITATS, type Habitat } from './habitats';

export type MonsterId = 'tengguli' | 'nawabulan';

/** Seconds the serpent spends in the lake, then on the shore. */
const IN_WATER = 14;
const ASHORE = 9;

export function preloadMonster(scene: Phaser.Scene): void {
  if (!scene.textures.exists('tengguli')) scene.load.spritesheet('tengguli', pangolin, FRAME);
  scene.load.spritesheet('nawabulan-land', land, FRAME);
  scene.load.spritesheet('nawabulan-swim', swim, FRAME);
}

/** Wanders while calm, and watches the player when they come close. */
export function createMonster(scene: Phaser.Scene, id: MonsterId, ashore = false) {
  const serpent = id === 'nawabulan';
  const name = serpent ? 'Nawabulan' : 'Tengguli';
  let habitat: Habitat = HABITATS[serpent ? (ashore ? 'shore' : 'lake') : 'pangolin'];
  let state = createWanderer(habitat.area, Math.random);
  let time = 0;
  let here = 0;
  const sprite = scene.add.sprite(state.x, state.y, habitat.texture, 0).setOrigin(0.5, 1);
  const shadow = scene.add.ellipse(state.x, state.y, 76, 10, 0x1f2d1f, 0.35);
  const label = scene.add
    .text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', color: '#f4e3b2', backgroundColor: '#2b2438' })
    .setOrigin(0.5, 1)
    .setDepth(10_001);

  // Crossing between the lake and the shore. The mask hides whatever is still in the water.
  let crossing: { steps: Step[]; elapsed: number; arrives: Habitat; last: Step['kind'] | null } | null = null;
  const bank = scene.make.graphics({}, false).fillStyle(0xffffff).fillRect(0, 0, BANK, 288).createGeometryMask();
  const wake = scene.add.ellipse(0, 0, 46, 9, 0x123049, 0.45).setDepth(0.45).setVisible(false);
  // Just past the edge the body still shows, dimly, through the shallows; foam rings it there.
  const shallows = scene.make.graphics({}, false).fillStyle(0xffffff).fillRect(BANK, 0, 9, 288).createGeometryMask();
  const dim = scene.add.sprite(0, 0, HABITATS.shore.texture, 0).setOrigin(0.5, 1).setTint(0x2f6fc4).setAlpha(0.35).setMask(shallows).setVisible(false);
  const foam = scene.add.graphics();

  /** Foam along the water's edge, on each row where the body passes through it. */
  const lap = () => {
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
  };
  let sinceRipple = 0;

  const ripple = (x: number, y: number) => {
    const ring = scene.add.sprite(x, y, 'ripple', 0).setDepth(0.46).setScale(2);
    scene.tweens.addCounter({
      from: 0,
      to: 4,
      duration: 700,
      onUpdate: (tween) => ring.setFrame(Math.min(3, Math.floor(tween.getValue() ?? 0))),
      onComplete: () => ring.destroy(),
    });
  };
  const splash = (x: number, y: number) => {
    for (let i = 0; i < 9; i++) {
      const drop = scene.add.rectangle(x + (i - 4) * 3, y, 2, 2, i % 2 ? 0xeaf8ff : 0x8cc4e4).setDepth(y + 2);
      scene.tweens.add({ targets: drop, x: drop.x + (i - 4) * 3, duration: 460 });
      scene.tweens.add({ targets: drop, y: y - 9 - (i % 3) * 5, duration: 230, ease: 'Quad.easeOut', yoyo: true, onComplete: () => drop.destroy() });
    }
    ripple(x, y);
  };

  /** Draws one moment of a crossing, and returns false once it is over. */
  function cross(seconds: number): boolean {
    const run = crossing!;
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
    if (entered && step.kind !== 'walk') splash(inWater ? at.x - 20 : hidden ? at.x : BANK, line);
    if (hidden && (sinceRipple += seconds) > 0.22) {
      sinceRipple = 0;
      ripple(at.x, at.y - 6);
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
        if ((sinceRipple += seconds) > 0.3) {
          sinceRipple = 0;
          ripple(BANK + 4, at.y - 8 - Math.random() * 24);
        }
      }
    }
    sprite.setPosition(Math.round(at.x), Math.round(at.y)).setDepth(at.y);
    if (step.kind === 'climb' || step.kind === 'enter') {
      dim.setVisible(true).setFrame(sprite.frame.name).setFlipX(sprite.flipX).setPosition(sprite.x, sprite.y).setDepth(sprite.y - 0.1);
      foam.setDepth(sprite.y + 1);
      lap();
    }
    const onLand = step.kind === 'walk' || ((step.kind === 'climb' || step.kind === 'enter') && at.x < BANK);
    shadow.setVisible(onLand).setPosition(Math.min(at.x, BANK - 38), at.y - 4).setDepth(at.y - 1);
    label.setText(name).setVisible(!hidden).setPosition(sprite.x, sprite.y - 66);
    state = { x: at.x, y: at.y, target: { x: at.x, y: at.y }, rest: 1 };
    return true;
  }

  function arrive(): void {
    habitat = crossing!.arrives;
    crossing = null;
    here = 0;
    wake.setVisible(false);
    dim.setVisible(false);
    foam.clear();
    sprite.setVisible(true).clearMask().setTexture(habitat.texture);
    label.setVisible(true);
  }

  return (seconds: number, player: Point) => {
    time += seconds;
    here += seconds;
    if (crossing) {
      if (cross(seconds)) return;
      arrive();
    }
    const alert = Math.hypot(player.x - state.x, player.y - state.y) < habitat.notice;
    // Left to itself, the serpent comes ashore now and then.
    if (serpent && !ashore && !alert && here > (habitat === HABITATS.lake ? IN_WATER : ASHORE)) {
      const from = { x: state.x, y: state.y };
      const spot = createWanderer(HABITATS.lake.area, Math.random);
      const toShore = habitat === HABITATS.lake;
      crossing = {
        steps: toShore ? comeAshore(from) : returnToWater(from, { x: spot.x, y: spot.y }),
        elapsed: 0,
        arrives: toShore ? HABITATS.shore : HABITATS.lake,
        last: null,
      };
      return;
    }

    const before = state;
    if (!alert) state = wander(before, seconds, habitat.area, habitat.speed, Math.random);
    // The drawings face left.
    if (alert) sprite.setFlipX(player.x > state.x);
    else if (state.x !== before.x) sprite.setFlipX(state.x > before.x);

    const moving = state.x !== before.x || state.y !== before.y;
    const frames = alert ? habitat.alert : moving ? habitat.walk : habitat.idle;
    // Steps match the ground covered; breathing is slow, and water keeps a steady ripple.
    const rate = habitat === HABITATS.lake ? 3 : !alert && moving ? 6 : 1.4;
    const blinking = !alert && (habitat === HABITATS.lake || !moving) && time % 3.6 < 0.16;
    sprite
      .setFrame(blinking ? habitat.blink : frames[Math.floor(time * rate) % frames.length]!)
      .setPosition(Math.round(state.x), Math.round(state.y))
      .setDepth(state.y);
    shadow.setPosition(sprite.x, sprite.y - 4).setDepth(state.y - 1).setVisible(habitat.grounded);
    label.setText(alert ? `${name} is wary` : name).setPosition(sprite.x, sprite.y - (alert ? 80 : 66));
  };
}
