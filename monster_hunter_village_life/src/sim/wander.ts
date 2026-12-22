/** Idle wandering for ambient animals. No Phaser imports; randomness is passed in. */
import type { Point, Rect } from './movement';

export interface Wanderer extends Point {
  target: Point;
  /** Seconds left standing still. */
  rest: number;
  fleeing: boolean;
}

const SCARE_RADIUS = 22;

const within = (area: Rect, x: number, y: number): Point => ({
  x: Math.min(area.x + area.width, Math.max(area.x, x)),
  y: Math.min(area.y + area.height, Math.max(area.y, y)),
});

export function createWanderer(area: Rect, random: () => number): Wanderer {
  const at = { x: area.x + random() * area.width, y: area.y + random() * area.height };
  return { ...at, target: at, rest: random() * 2, fleeing: false };
}

export function wander(
  w: Wanderer,
  seconds: number,
  area: Rect,
  speed: number,
  random: () => number,
  threat?: Point,
): Wanderer {
  let { target, rest, fleeing } = w;

  if (threat && Math.hypot(w.x - threat.x, w.y - threat.y) < SCARE_RADIUS) {
    target = within(area, w.x + (w.x - threat.x) * 3, w.y + (w.y - threat.y) * 3);
    rest = 0;
    fleeing = true;
  }
  if (rest > 0) return { ...w, rest: rest - seconds };

  const dx = target.x - w.x;
  const dy = target.y - w.y;
  const distance = Math.hypot(dx, dy);
  const step = speed * (fleeing ? 2.5 : 1) * seconds;
  if (distance <= step) {
    const next = { x: area.x + random() * area.width, y: area.y + random() * area.height };
    return { ...target, target: next, rest: 0.8 + random() * 3, fleeing: false };
  }
  return { x: w.x + (dx / distance) * step, y: w.y + (dy / distance) * step, target, rest: 0, fleeing };
}
