/** The pier, the water around it, fishing off the end, and the serpent that visits. */
import type { Prompt } from '../../app/farmUiStore';
import type { GameState } from '../../app/gameStore';
import { nawabulanPrompt } from '../../app/prompts';
import { bobberAt, fishingSpot, pierCells } from '../../content/areas';
import { TILE } from '../../content/farmArt';
import { waterSpots } from '../../content/water';
import type { Interactable } from '../../sim/interaction';
import type { Point } from '../../sim/movement';
import { Angler } from '../entities/Angler';
import { Nawabulan } from '../entities/Nawabulan';
import { Shoal } from '../entities/Shoal';
import { AreaView, type AreaContext, type Frame } from './view';

export class LakeView extends AreaView {
  private readonly pier: number;
  private angler!: Angler;
  private shoal!: Shoal;
  private nawabulan!: Nawabulan;

  constructor(context: AreaContext, area: ConstructorParameters<typeof AreaView>[1]) {
    super(context, area);
    this.pier = context.game.get().pier;
  }

  create(): void {
    const { scene, game, ripples } = this.context;
    for (const cell of pierCells(this.pier)) {
      scene.add.image(cell.x * TILE, cell.y * TILE, 'plank', cell.y === 9 ? 1 : 0).setOrigin(0);
    }
    this.angler = new Angler(scene, game, bobberAt(this.pier));
    this.shoal = new Shoal(scene, bobberAt(this.pier));
    this.nawabulan = new Nawabulan(scene, game);
    // Under the ducks and anything else that swims.
    ripples.add(waterSpots(this.map, this.planked()), 0.4);
  }

  planked(): ReadonlySet<string> {
    return new Set(pierCells(this.pier).map(({ x, y }) => `${x},${y}`));
  }

  update({ seconds, step, walking }: Frame): void {
    this.angler.update(seconds, walking);
    this.shoal.update(step, this.context.game.get().fishLeft, this.angler.fishing);
    this.nawabulan.update(step, this.context.player().position);
  }

  redraw(_state: GameState): void {
    this.angler.draw(this.context.player());
  }

  places(): Interactable[] {
    return [fishingSpot(this.context.game.get().pier)];
  }

  place(item: Interactable): Prompt | null {
    return item.id === 'fishing' ? this.angler.prompt() : null;
  }

  nearby(at: Point): Prompt | null {
    const { game, ui } = this.context;
    if (!this.nawabulan.within(at)) return null;
    return nawabulanPrompt(game, (line) => ui.show({ id: 'nawabulan-gift', label: 'Nawabulan', message: line }));
  }
}
