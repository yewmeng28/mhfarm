/** A look at the monsters moving about. This is a preview, not the visit system. */
import Phaser from 'phaser';
import swim from '../assets/monsters/nawabulan-swim.png';
import land from '../assets/monsters/nawabulan-land.png';
import pangolin from '../assets/monsters/tengguli.png';
import type { Point } from '../sim/movement';
import { createWanderer, wander } from '../sim/wander';
import { FRAME, HABITATS, type Habitat } from './habitats';

export type MonsterId = 'tengguli' | 'nawabulan';

/** Seconds the serpent spends in the lake, then on the shore. */
const IN_WATER = 14;
const ASHORE = 9;

export function preloadMonster(scene: Phaser.Scene): void {
  scene.load.spritesheet('tengguli', pangolin, FRAME);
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

  const move = (next: Habitat) => {
    habitat = next;
    state = createWanderer(habitat.area, Math.random);
    sprite.setTexture(habitat.texture).setAlpha(0);
    scene.tweens.add({ targets: sprite, alpha: 1, duration: 700 });
  };

  return (seconds: number, player: Point) => {
    time += seconds;
    here += seconds;
    const alert = Math.hypot(player.x - state.x, player.y - state.y) < habitat.notice;
    // Left to itself, the serpent comes ashore now and then.
    if (serpent && !ashore && !alert && here > (habitat === HABITATS.lake ? IN_WATER : ASHORE)) {
      here = 0;
      move(habitat === HABITATS.lake ? HABITATS.shore : HABITATS.lake);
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
