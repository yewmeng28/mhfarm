/** What a development preview may add to the game. Unused in the published site. */
import type Phaser from 'phaser';
import type { AreaId } from '../content/areas';
import type { Point } from '../sim/movement';

export interface DevHooks {
  /** Where the preview starts. */
  area: AreaId;
  preload(scene: Phaser.Scene): void;
  /** Called when the start area is drawn; returns something to run each frame. */
  create(scene: Phaser.Scene): ((seconds: number, player: Point) => void) | void;
}
