/** The dig: rocks that break down, the fall that bars the way deeper, the ore cart and Lomborong. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import type { GameState } from '../../app/gameStore';
import { lomborongPrompt, orePrompt, rockfallPrompt } from '../../app/prompts';
import { mineInteractables, mineMapFor, rockfallAt, ROCK_SPOTS, type AreaMap } from '../../content/areas';
import { ORE_HITS } from '../../content/balance';
import { ORE_IDS, ROCKS } from '../../content/mine';
import type { Interactable } from '../../sim/interaction';
import type { Point, Rect } from '../../sim/movement';
import { diggingWorks, nextSeam } from '../../sim/helper';
import { Beast, type Job } from '../entities/Beast';
import { LOMBORONG_KIND } from '../entities/beasts';
import { OreCart } from '../entities/OreCart';
import { AreaView, type AreaContext, type Frame } from './view';

export class MineView extends AreaView {
  /** The mine is dug out further at each depth. */
  private readonly depth: number;
  private rocks: Phaser.GameObjects.Image[] = [];
  /** Blows each rock had when last drawn, to tell when another lands. */
  private struck: number[];
  private cart!: OreCart;
  private lomborong!: Beast;

  constructor(context: AreaContext, area: ConstructorParameters<typeof AreaView>[1]) {
    super(context, area);
    this.depth = context.game.get().mineDepth;
    this.struck = context.game.get().rocks.map((rock) => rock.hits);
  }

  get map(): AreaMap {
    return mineMapFor(this.depth);
  }

  get ground(): string {
    return `mine-ground-${this.depth}`;
  }

  create(): void {
    const { scene } = this.context;
    this.rocks = ROCK_SPOTS.map(({ x, y }, i) =>
      scene.add.image(x, y, 'ore', 0).setOrigin(0.5, 1).setDepth(y).setVisible(ROCKS[i]!.depth <= this.depth),
    );
    const fall = rockfallAt(this.depth);
    if (fall) scene.add.image(fall.x, fall.y, 'ore', 10).setOrigin(0.5, 1).setDepth(fall.y);
    this.cart = new OreCart(scene);
    this.lomborong = new Beast(scene, this.context.game, LOMBORONG_KIND, () => this.readySeam());
  }

  /** A helping Lomborong stands just east of the next rock, its claws reaching it. */
  private readySeam(): Job | null {
    const state = this.context.game.get();
    const index = diggingWorks(state, state.minutes) ? nextSeam(state) : -1;
    if (index < 0) return null;
    const { x, y } = ROCK_SPOTS[index]!;
    return { stand: { x: x + 44, y: y + 4 }, face: { x, y } };
  }

  solids(): Rect[] {
    const fall = rockfallAt(this.depth);
    const standing = [...ROCK_SPOTS.filter((_, i) => ROCKS[i]!.depth <= this.depth), ...(fall ? [fall] : [])];
    return [...standing.map(({ x, y }) => ({ x: x - 10, y: y - 10, width: 20, height: 10 })), this.cart.solid];
  }

  update({ step }: Frame): void {
    this.cart.update(step, this.context.player().position);
    this.lomborong.update(step, this.context.player().position);
  }

  redraw(state: GameState): void {
    this.rocks.forEach((rock, i) => {
      // Frames: whole, chipped and stump for each ore, then a worked-out rock.
      const { hits, wait } = state.rocks[i]!;
      const ore = ORE_IDS.indexOf(ROCKS[i]!.ore);
      rock.setFrame(wait > 0 ? 9 : ore * 3 + hits);
      const before = this.struck[i]!;
      this.struck[i] = wait > 0 ? ORE_HITS : hits;
      if (this.struck[i]! > before) this.scatter(ROCK_SPOTS[i]!, ore);
    });
  }

  /** Chips of rock and ore fly off with each blow. */
  private scatter({ x, y }: Point, ore: number): void {
    const { scene } = this.context;
    const colours = [0xe3b86a, 0xd6e2ee, 0x6f8ff0];
    for (let i = 0; i < 8; i++) {
      const chip = scene.add.rectangle(x, y - 8, 2, 2, i % 3 ? 0x8f838c : colours[ore]!).setDepth(y + 1);
      const angle = Math.PI * (1.05 + (i / 7) * 0.9);
      const reach = 10 + (i % 3) * 5;
      scene.tweens.add({ targets: chip, x: x + Math.cos(angle) * reach, duration: 340, ease: 'Linear' });
      scene.tweens.add({
        targets: chip,
        y: y - 8 + Math.sin(angle) * reach,
        duration: 170,
        ease: 'Quad.easeOut',
        yoyo: true,
        onComplete: () => chip.destroy(),
      });
    }
  }

  places(): Interactable[] {
    return mineInteractables(this.depth);
  }

  place(item: Interactable): Prompt | null {
    if (item.id === 'rockfall') return rockfallPrompt;
    return item.id.startsWith('rock-') ? orePrompt(this.context.game, Number(item.id.slice(5))) : null;
  }

  nearby(at: Point): Prompt | null {
    const { game, ui } = this.context;
    if (!this.lomborong.within(at)) return null;
    return lomborongPrompt(game, (line) => ui.show({ id: 'lomborong-gift', label: 'Lomborong', message: line }));
  }
}
