/** The Mossoa herd, with a bottle over any that can be milked. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import type { GameState } from '../../app/gameStore';
import { mossoaPrompt } from '../../app/prompts';
import { mossoaAnimal } from '../../content/areas';
import type { Point } from '../../sim/movement';
import { AreaView } from './view';

export class PastureView extends AreaView {
  private milkSigns: Phaser.GameObjects.Image[] = [];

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
    return beast >= 0 ? mossoaPrompt(this.context.game, beast) : null;
  }
}
