import Phaser from 'phaser';
import type { Animal } from '../../content/farmLife';
import { ANIMAL_SHEETS } from '../../content/spriteSheets';
import type { Point } from '../../sim/movement';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';

/** The cat dozes on the veranda, just in front of the farmhouse. */
const CAT = { x: 130, y: 85, depth: 100 };

/** What each animal casts on the ground; ducks are on the water and cast nothing. */
const SHADOWS: Partial<Record<Animal['texture'], string>> = {
  hen: 'shadow', mossoa: 'shadow-wide', butterfly: 'shadow-small', bee: 'shadow-small',
};

/** Draws an area's ambient animals and moves them each frame. */
export class AreaLife {
  private animals: { kind: Animal; state: Wanderer; sprite: Phaser.GameObjects.Sprite; shadow?: Phaser.GameObjects.Image }[];
  private readonly cat?: Phaser.GameObjects.Sprite;
  private time = 0;

  constructor(private readonly scene: Phaser.Scene, animals: Animal[], withCat: boolean) {
    this.animals = [];
    animals.forEach((kind) => this.add(kind));
    if (withCat) {
      scene.add.image(CAT.x, CAT.y - 1, 'shadow').setDepth(CAT.depth - 0.5);
      this.cat = scene.add.sprite(CAT.x, CAT.y, 'cat', 0).setOrigin(0.5, 1).setDepth(CAT.depth);
    }
  }

  add(kind: Animal): void {
    const state = createWanderer(kind.area, Math.random);
    const frame = kind.variant * ANIMAL_SHEETS[kind.texture].columns;
    const cast = SHADOWS[kind.texture];
    const shadow = cast ? this.scene.add.image(state.x, state.y - 1, cast).setDepth(0.5) : undefined;
    const sprite = this.scene.add.sprite(state.x, state.y, kind.texture, frame).setOrigin(0.5, 1);
    this.animals.push({ kind, state, sprite, shadow });
  }

  count(texture: Animal['texture']): number {
    return this.animals.filter(({ kind }) => kind.texture === texture).length;
  }

  /** The hen within reach, by its place in the game's list of hens. */
  henNear(player: Point): number | null {
    let found: number | null = null;
    let closest = 18;
    this.animals
      .filter(({ kind }) => kind.texture === 'hen')
      .forEach(({ state }, index) => {
        const distance = Math.hypot(state.x - player.x, state.y - player.y);
        if (distance < closest) [found, closest] = [index, distance];
      });
    return found;
  }

  /** Where each Mossoa stands, in the order of the herd. */
  get mossoas(): Point[] {
    return this.animals.filter(({ kind }) => kind.texture === 'mossoa').map(({ state }) => state);
  }

  update(seconds: number, player: Point): void {
    this.time += seconds;
    this.cat?.setFrame(this.time % 4 < 0.6 ? 1 : 0);

    this.animals.forEach((animal, index) => {
      const { kind, sprite } = animal;
      const before = animal.state;
      const next = wander(before, seconds, kind.area, kind.speed, Math.random, kind.tame ? player : undefined, kind.calm);
      animal.state = next;
      const first = kind.variant * ANIMAL_SHEETS[kind.texture].columns;
      const moving = next.x !== before.x || next.y !== before.y;
      if (next.x !== before.x) sprite.setFlipX(next.x < before.x);

      const beat = this.time + index * 0.37;
      const flying = kind.texture === 'butterfly' || kind.texture === 'bee';
      let frame = 0;
      let lift = 0;
      if (kind.texture === 'hen') frame = moving ? Math.floor(beat * 8) % 2 : beat % 2.4 < 0.5 ? 2 : 0;
      // Frames: standing, breathing, blinking, then three of walking.
      if (kind.texture === 'mossoa') {
        frame = moving ? [3, 4, 5, 4][Math.floor(beat * 5) % 4]! : beat % 4 < 0.16 ? 2 : Math.floor(beat * 1.2) % 2;
      }
      if (kind.texture === 'duck') frame = Math.floor(beat * 1.5) % 2;
      if (flying) {
        frame = Math.floor(beat * (kind.texture === 'bee' ? 18 : 9)) % 2;
        lift = 12 + Math.sin(beat * 4) * 4;
      }
      sprite.setFrame(first + frame);
      sprite.setPosition(Math.round(next.x), Math.round(next.y - lift));
      animal.shadow?.setPosition(Math.round(next.x), Math.round(next.y) - 1);
      // Fliers pass over everything.
      sprite.setDepth(flying ? 10_000 : kind.depth === undefined ? next.y : kind.depth + next.y / 1000);
    });
  }
}
