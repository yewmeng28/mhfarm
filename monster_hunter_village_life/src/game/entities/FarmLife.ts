import Phaser from 'phaser';
import { farmMap, TILE } from '../../content/farmArt';
import { farmAnimals, type Animal } from '../../content/farmLife';
import { ANIMAL_SHEETS } from '../../content/spriteSheets';
import type { Point } from '../../sim/movement';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';

/** The cat dozes on the veranda, just in front of the farmhouse. */
const CAT = { x: 130, y: 85, depth: 100 };

const POND_DEPTH = farmMap.objects.find((o) => o.key === 'pond')!.y * TILE;

/** Draws the ambient animals and moves them each frame. */
export class FarmLife {
  private readonly animals: { kind: Animal; state: Wanderer; sprite: Phaser.GameObjects.Sprite }[];
  private readonly cat: Phaser.GameObjects.Sprite;
  private time = 0;

  constructor(scene: Phaser.Scene) {
    this.animals = farmAnimals.map((kind) => {
      const state = createWanderer(kind.area, Math.random);
      const frame = kind.variant * ANIMAL_SHEETS[kind.texture].columns;
      const sprite = scene.add.sprite(state.x, state.y, kind.texture, frame).setOrigin(0.5, 1);
      return { kind, state, sprite };
    });
    this.cat = scene.add.sprite(CAT.x, CAT.y, 'cat', 0).setOrigin(0.5, 1).setDepth(CAT.depth);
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

  update(seconds: number, player: Point): void {
    this.time += seconds;
    this.cat.setFrame(this.time % 4 < 0.6 ? 1 : 0);

    this.animals.forEach((animal, index) => {
      const { kind, sprite } = animal;
      const before = animal.state;
      const next = wander(before, seconds, kind.area, kind.speed, Math.random, kind.tame ? player : undefined);
      animal.state = next;
      const first = kind.variant * ANIMAL_SHEETS[kind.texture].columns;
      const moving = next.x !== before.x || next.y !== before.y;
      if (next.x !== before.x) sprite.setFlipX(next.x < before.x);

      const beat = this.time + index * 0.37;
      let frame = 0;
      let lift = 0;
      if (kind.texture === 'hen') frame = moving ? Math.floor(beat * 8) % 2 : beat % 2.4 < 0.5 ? 2 : 0;
      if (kind.texture === 'duck') frame = Math.floor(beat * 1.5) % 2;
      if (kind.texture === 'butterfly') {
        frame = Math.floor(beat * 9) % 2;
        lift = 12 + Math.sin(beat * 4) * 4;
      }
      sprite.setFrame(first + frame);
      sprite.setPosition(Math.round(next.x), Math.round(next.y - lift));
      // Butterflies fly over everything; ducks float on the pond, whose depth is its base line.
      const depth = { hen: next.y, duck: POND_DEPTH + next.y / 1000, butterfly: 10_000 };
      sprite.setDepth(depth[kind.texture]);
    });
  }
}
