/**
 * What one area adds to the shared scene. A new view is made every time the player arrives, so
 * nothing has to be reset by hand. Override only what the area needs.
 */
import type Phaser from 'phaser';
import type { FarmUiStore, Prompt } from '../../app/farmUiStore';
import type { GameState, GameStore } from '../../app/gameStore';
import type { Area, AreaMap } from '../../content/areas';
import type { Animal } from '../../content/farmLife';
import type { Interactable } from '../../sim/interaction';
import type { Point, Rect } from '../../sim/movement';
import type { AreaLife } from '../entities/AreaLife';
import type { Player } from '../entities/Player';
import type { Ripples } from '../entities/Ripples';

export interface AreaContext {
  scene: Phaser.Scene;
  game: GameStore;
  ui: FarmUiStore;
  ripples: Ripples;
  /** The animals and the player arrive after `create`, so they are asked for when needed. */
  life: () => AreaLife;
  player: () => Player;
}

export interface Frame {
  /** Time for the game's clocks: a long stall counts as one second. */
  seconds: number;
  /** Time for things that move on screen, kept short so none of them jumps. */
  step: number;
  /** The player is steering. */
  walking: boolean;
}

export class AreaView {
  constructor(
    protected readonly context: AreaContext,
    protected readonly area: Area,
  ) {}

  get map(): AreaMap {
    return this.area.map;
  }

  /** Texture of the painted ground. */
  get ground(): string {
    return this.area.ground;
  }

  /** Draws what the map does not list. Runs before the map's own objects are placed. */
  create(): void {}

  /** Animals beyond the area's own. */
  animals(): Animal[] {
    return [];
  }

  /** Brings the animals and anything that follows them up to the number owned. */
  stock(): void {}

  /** What else the player cannot walk through. The rectangles may be moved later. */
  solids(): Rect[] {
    return [];
  }

  /** Map cells built over, so that water there can be walked on. */
  planked(): ReadonlySet<string> {
    return new Set();
  }

  update(_frame: Frame): void {}

  redraw(_state: GameState): void {}

  /** What lies underfoot, offered ahead of any fixed place. */
  underfoot(_at: Point): Prompt | null {
    return null;
  }

  places(): Interactable[] {
    return this.area.interactables;
  }

  /** What one of this area's own places offers; null leaves it to the usual rules. */
  place(_item: Interactable): Prompt | null {
    return null;
  }

  /** Creatures and other things offered when no fixed place is in reach. */
  nearby(_at: Point): Prompt | null {
    return null;
  }
}
