/** Gates across the farm's paths to land the player does not have yet. */
import type { Rect } from '../sim/movement';
import { TILE } from './farmArt';
import type { ExpansionId } from './shop';

export interface Barrier {
  area: ExpansionId;
  sprite: 'barrier' | 'barrier-side';
  /** Bottom centre of the sprite. */
  x: number;
  y: number;
  depth: number;
  /** What it stops the player walking through, while the land is not theirs. */
  solid: Rect;
}

export const BARRIERS: Barrier[] = [
  { area: 'pasture', sprite: 'barrier', x: 20 * TILE, y: 22, depth: 20, solid: { x: 302, y: 12, width: 36, height: 10 } },
  { area: 'mine', sprite: 'barrier-side', x: 10, y: 162, depth: 160, solid: { x: 4, y: 118, width: 12, height: 44 } },
  { area: 'stream', sprite: 'barrier-side', x: 438, y: 162, depth: 160, solid: { x: 432, y: 118, width: 12, height: 44 } },
  { area: 'grove', sprite: 'barrier', x: 14 * TILE, y: 284, depth: 288, solid: { x: 206, y: 272, width: 36, height: 10 } },
];
