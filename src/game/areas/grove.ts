/** The hives and their flowers, the bees about them, and Tengguli. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import type { GameState } from '../../app/gameStore';
import { hivePrompt, tengguliPrompt } from '../../app/prompts';
import { beesFor, HIVE_SPOTS } from '../../content/areas';
import type { Animal } from '../../content/farmLife';
import { FLOWER_IDS } from '../../content/honey';
import type { Interactable } from '../../sim/interaction';
import type { Point, Rect } from '../../sim/movement';
import { Beast, type Job } from '../entities/Beast';
import { TENGGULI_KIND } from '../entities/beasts';
import { TILE } from '../../content/farmArt';
import { helperWorks, nextRipe } from '../../sim/helper';
import { AreaView, type Frame } from './view';

type Image = Phaser.GameObjects.Image;

export class GroveView extends AreaView {
  private hives: { hive: Image; flowers: Image; ready: Image }[] = [];
  private tengguli!: Beast;

  create(): void {
    const { scene, game } = this.context;
    this.hives = HIVE_SPOTS.map(({ x, y }) => ({
      hive: scene.add.image(x, y, 'hive', 0).setOrigin(0.5, 1).setDepth(y),
      flowers: scene.add.image(x, y + 15, 'flowerbed', 0).setOrigin(0.5, 1).setDepth(1),
      ready: scene.add.image(x, y - 32, 'honey-ready').setOrigin(0.5, 1).setDepth(10_000),
    }));
    this.tengguli = new Beast(scene, game, TENGGULI_KIND, () => this.ripeHive());
  }

  /** A helping Tengguli stands on the path side of the next ripe hive, facing it. */
  private ripeHive(): Job | null {
    const state = this.context.game.get();
    const index = helperWorks(state, state.minutes) ? nextRipe(state) : -1;
    if (index < 0) return null;
    const { x, y } = HIVE_SPOTS[index]!;
    return { stand: { x: x < 14 * TILE ? x + 56 : x - 56, y: y + 6 }, face: { x, y } };
  }

  animals(): Animal[] {
    return HIVE_SPOTS.slice(0, this.context.game.get().hives.length).flatMap(beesFor);
  }

  solids(): Rect[] {
    return HIVE_SPOTS.map(({ x, y }) => ({ x: x - 9, y: y - 9, width: 18, height: 9 }));
  }

  update({ step }: Frame): void {
    this.tengguli.update(step, this.context.player().position);
  }

  redraw(state: GameState): void {
    const { now } = this.context.scene.time;
    this.hives.forEach(({ hive, flowers, ready }, i) => {
      const owned = state.hives[i];
      // Frame 2 is an empty stand.
      hive.setFrame(!owned ? 2 : owned.honey > 0 ? 1 : 0);
      ready.setVisible((owned?.honey ?? 0) > 0).setY(HIVE_SPOTS[i]!.y - 30 + Math.round(Math.sin(now / 300 + i)));
      flowers.setVisible(owned !== undefined).setFrame(owned?.flower ? 1 + FLOWER_IDS.indexOf(owned.flower) : 0);
    });
  }

  place(item: Interactable): Prompt | null {
    if (!item.id.startsWith('hive-')) return null;
    const { game, ui } = this.context;
    const hive = Number(item.id.slice(5));
    if (hive >= game.get().hives.length) return { id: item.id, label: 'Empty stand: buy a hive at the shed' };
    return hivePrompt(game, hive, () => ui.show({ id: `flowers-${hive}`, label: 'Flowers', message: 'flowers' }));
  }

  nearby(at: Point): Prompt | null {
    const { game, ui } = this.context;
    if (!this.tengguli.within(at)) return null;
    return tengguliPrompt(game, (line) => ui.show({ id: 'tengguli-gift', label: 'Tengguli', message: line }));
  }
}
