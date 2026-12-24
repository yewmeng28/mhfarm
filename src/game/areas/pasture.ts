/** The Mossoa herd, with a bottle over any that can be milked, and Tingulir. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import type { GameState } from '../../app/gameStore';
import { mossoaPrompt, tingulirPrompt } from '../../app/prompts';
import { mossoaAnimal } from '../../content/areas';
import type { Point } from '../../sim/movement';
import { milkingWorks, nextFull } from '../../sim/helper';
import { Beast, type Job } from '../entities/Beast';
import { TINGULIR_KIND } from '../entities/beasts';
import { AreaView, type Frame } from './view';

export class PastureView extends AreaView {
  private milkSigns: Phaser.GameObjects.Image[] = [];
  private tingulir!: Beast;

  create(): void {
    this.tingulir = new Beast(this.context.scene, this.context.game, TINGULIR_KIND, () => this.fullMossoa());
  }

  /** A helping Tingulir stands a pail's length from the next Mossoa to be milked. */
  private fullMossoa(): Job | null {
    const state = this.context.game.get();
    const index = milkingWorks(state, state.minutes) ? nextFull(state) : -1;
    const beast = this.context.life().mossoas[index];
    return beast ? { stand: { x: beast.x + 60, y: beast.y + 4 }, face: beast } : null;
  }

  update({ step }: Frame): void {
    this.tingulir.update(step, this.context.player().position);
  }

  stock(): void {
    const { scene, game, life } = this.context;
    for (let i = life().count('mossoa'); i < game.get().mossoas.length; i++) {
      life().add(mossoaAnimal);
      this.milkSigns.push(scene.add.image(0, 0, 'milk-bottle').setOrigin(0.5, 1).setDepth(10_000));
    }
  }

  redraw(state: GameState): void {
    this.stock();
    const { scene, life } = this.context;
    life().mossoas.forEach((beast, i) => {
      this.milkSigns[i]
        ?.setVisible(state.mossoas[i]!.milkReady)
        .setPosition(Math.round(beast.x), Math.round(beast.y - 40 + Math.sin(scene.time.now / 300 + i)));
    });
  }

  nearby(at: Point): Prompt | null {
    // Reach is wider than tall, to match the animal.
    const beast = this.context.life().mossoas.findIndex((m) => Math.hypot((m.x - at.x) / 1.6, m.y - at.y) < 20);
    if (beast >= 0) return mossoaPrompt(this.context.game, beast);
    const { game, ui } = this.context;
    if (!this.tingulir.within(at)) return null;
    return tingulirPrompt(game, (line) => ui.show({ id: 'tingulir-gift', label: 'Tingulir', message: line }));
  }
}
