/** How the serpent gets between the lake and the shore, as a run of steps. No Phaser imports. */
import type { Point } from '../sim/movement';

/** The water's edge where it comes ashore, and the row it crawls along there. */
export const BANK = 236;
export const BANK_ROW = 248;
/** Half a frame and a little: this far past the edge, on either side, it is wholly in or out. */
const CLEAR = 60;

export interface Step {
  /**
   * dive and surface: sinking and rising where it floats. under: travelling beneath the water.
   * walk: along the shore. climb and enter: crossing the water's edge, head first.
   */
  kind: 'dive' | 'under' | 'surface' | 'walk' | 'climb' | 'enter';
  from: Point;
  to: Point;
  seconds: number;
}

const DIVE_SECONDS = 1.1;
const UNDER_SECONDS = 1.6;
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

const step = (kind: Step['kind'], from: Point, to: Point, seconds: number): Step => ({ kind, from, to, seconds });
const crawl = (kind: Step['kind'], from: Point, to: Point, speed: number) => step(kind, from, to, distance(from, to) / speed);

const wet = { x: BANK + CLEAR, y: BANK_ROW };
const dry = { x: BANK - CLEAR, y: BANK_ROW };

/** From where it floats in the lake, up onto the bank. */
export const comeAshore = (floating: Point): Step[] => [
  step('dive', floating, floating, DIVE_SECONDS),
  step('under', floating, wet, UNDER_SECONDS),
  crawl('climb', wet, dry, 40),
];

/** From wherever it stands on land, back to a spot in the lake. */
export const returnToWater = (standing: Point, floating: Point): Step[] => [
  crawl('walk', standing, dry, 30),
  crawl('enter', dry, wet, 40),
  step('under', wet, floating, UNDER_SECONDS),
  step('surface', floating, floating, DIVE_SECONDS),
];

/** The step under way after `elapsed` seconds and where it has got to; null once all are done. */
export function progress(steps: Step[], elapsed: number): { step: Step; done: number; at: Point } | null {
  let left = elapsed;
  for (const s of steps) {
    if (left < s.seconds) {
      const done = left / s.seconds;
      return { step: s, done, at: { x: s.from.x + (s.to.x - s.from.x) * done, y: s.from.y + (s.to.y - s.from.y) * done } };
    }
    left -= s.seconds;
  }
  return null;
}
