/** Idle wandering for ambient animals. No Phaser imports; randomness is passed in. */
import type { Point, Rect } from './movement';

export interface Wanderer extends Point {
  target: Point;
  /** Seconds left standing still. */
  rest: number;
}

const CALM_RADIUS = 24;

export function createWanderer(area: Rect, random: () => number): Wanderer {
  const at = { x: area.x + random() * area.width, y: area.y + random() * area.height };
  return { ...at, target: at, rest: random() * 2 };
}

/** A tame animal stands still for a `visitor` close by, so it can be petted. */
export function wander(
  w: Wanderer,
  seconds: number,
  area: Rect,
  speed: number,
  random: () => number,
  visitor?: Point,
  calm = CALM_RADIUS,
): Wanderer {
  if (visitor && Math.hypot(w.x - visitor.x, w.y - visitor.y) < calm) return w;
  if (w.rest > 0) return { ...w, rest: w.rest - seconds };

  const dx = w.target.x - w.x;
  const dy = w.target.y - w.y;
  const distance = Math.hypot(dx, dy);
  const step = speed * seconds;
  if (distance <= step) {
    const next = { x: area.x + random() * area.width, y: area.y + random() * area.height };
    return { ...w.target, target: next, rest: 0.8 + random() * 3 };
  }
  return { x: w.x + (dx / distance) * step, y: w.y + (dy / distance) * step, target: w.target, rest: 0 };
}
