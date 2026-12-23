/** Where the rod, line and lure are at each moment of fishing. No Phaser imports. */
import { CAST_SECONDS, RESULT_SECONDS, type Fishing } from './fishing';
import type { Point } from './movement';

export const ROD_LENGTH = 20;
/** Seconds a landed fish takes to fly up to the player. */
const LANDING_SECONDS = 0.45;

export interface RodPose {
  tip: Point;
  /** How far the rod bows towards the water. */
  bend: number;
  /** The end of the line: the float, or the fish on it. */
  lure: Point;
  /** How far the line hangs below a straight one. */
  sag: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** From `a` to `b`, rising `height` on the way. */
const arc = (a: Point, b: Point, t: number, height: number): Point => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t) - Math.sin(Math.PI * t) * height,
});

/** `degrees` from level, negative being up. */
const tipAt = (hand: Point, degrees: number): Point => ({
  x: hand.x + Math.cos((degrees * Math.PI) / 180) * ROD_LENGTH,
  y: hand.y + Math.sin((degrees * Math.PI) / 180) * ROD_LENGTH,
});

/** `hand` holds the rod and `water` is where the float lands. Null when not fishing. */
export function rodPose(fishing: Fishing, hand: Point, water: Point, time: number): RodPose | null {
  switch (fishing.phase) {
    case 'idle':
      return null;
    case 'casting': {
      const p = Math.min(1, 1 - fishing.left / CAST_SECONDS);
      // Wind back over the shoulder, whip forward, then let the float fly.
      if (p < 0.6) {
        const angle = p < 0.4 ? lerp(-40, -135, p / 0.4) : lerp(-135, -20, (p - 0.4) / 0.2);
        const tip = tipAt(hand, angle);
        return { tip, bend: p < 0.4 ? 0 : 3, lure: { x: tip.x, y: tip.y + 4 }, sag: 0 };
      }
      const q = (p - 0.6) / 0.4;
      const tip = tipAt(hand, lerp(-20, -30, q));
      const from = tipAt(hand, -20);
      return { tip, bend: 1, lure: arc({ x: from.x, y: from.y + 4 }, water, q, 22), sag: 6 * q };
    }
    case 'waiting':
      return {
        tip: tipAt(hand, -30 + Math.sin(time * 2) * 1.5),
        bend: 0,
        lure: { x: water.x, y: water.y + Math.sin(time * 3) },
        sag: 8,
      };
    case 'bite':
      return { tip: tipAt(hand, -12 + Math.sin(time * 30) * 5), bend: 5, lure: { x: water.x, y: water.y + 2 }, sag: 0 };
    case 'missed':
      return { tip: tipAt(hand, -30), bend: 0, lure: water, sag: 10 };
    case 'caught': {
      const q = Math.min(1, (RESULT_SECONDS - fishing.left) / LANDING_SECONDS);
      return {
        tip: tipAt(hand, lerp(-12, -80, q)),
        bend: 5 * (1 - q),
        lure: arc(water, { x: hand.x - 4, y: hand.y - 24 }, q, 26),
        sag: 0,
      };
    }
  }
}
