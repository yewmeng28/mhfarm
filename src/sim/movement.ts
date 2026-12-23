/** Player movement and collision in map pixels. No Phaser imports. */
export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; width: number; height: number }
export type Facing = 'down' | 'left' | 'right' | 'up';

/** Pixels per second. */
export const SPEED = 72;
/** Running covers ground this much faster. */
export const SPRINT = 1.7;
/** The space the player's feet take up; the position is its bottom centre. */
export const FEET = { width: 10, height: 6 };
const MAX_STEP = 2;

export function facingFor(dx: number, dy: number, current: Facing): Facing {
  if (dx !== 0) return dx < 0 ? 'left' : 'right';
  if (dy !== 0) return dy < 0 ? 'up' : 'down';
  return current;
}

export function blocked({ x, y }: Point, solids: Rect[], bounds: Rect): boolean {
  const left = x - FEET.width / 2;
  const top = y - FEET.height;
  const right = left + FEET.width;
  if (left < bounds.x || top < bounds.y || right > bounds.x + bounds.width || y > bounds.y + bounds.height) {
    return true;
  }
  return solids.some((s) => left < s.x + s.width && right > s.x && top < s.y + s.height && y > s.y);
}

/**
 * Moves towards (dx, dy) for `seconds`. Each axis is resolved on its own so the player
 * slides along walls, in small steps so a slow frame cannot jump through a fence.
 */
export function move(from: Point, dx: number, dy: number, seconds: number, solids: Rect[], bounds: Rect): Point {
  const length = Math.hypot(dx, dy);
  if (length === 0) return from;

  const distance = SPEED * seconds;
  const steps = Math.ceil(distance / MAX_STEP);
  let { x, y } = from;
  for (let i = 0; i < steps; i++) {
    const nextX = x + (dx / length) * (distance / steps);
    if (!blocked({ x: nextX, y }, solids, bounds)) x = nextX;
    const nextY = y + (dy / length) * (distance / steps);
    if (!blocked({ x, y: nextY }, solids, bounds)) y = nextY;
  }
  return { x, y };
}
