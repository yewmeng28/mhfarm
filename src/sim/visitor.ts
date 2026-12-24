/** A villager who walks up the road to the order crate by day. No Phaser imports. */
import { MINUTES_PER_DAY } from './clock';
import { dayOf, weatherOn } from './daily';
import { canDeliver, type Business } from './orders';

export interface Visitor {
  /** The client's name, or null when nobody is about. */
  who: string | null;
  x: number;
}

/** Where they stand, on the road beside the crate, and where they step in, short of the east gate. */
export const VISIT_SPOT = { x: 310, y: 143 };
export const ROAD_END = 424;
/** Pixels per second. */
const PACE = 40;

export const isVisitingHour = (minutes: number) => {
  const hour = (minutes % MINUTES_PER_DAY) / 60;
  return hour >= 6 && hour < 19;
};

/** This client's order that can be filled now, or failing that their soonest due. */
export function orderFrom(state: Business, who: string): number | null {
  const theirs = state.orders
    .map((order, index) => ({ order, index }))
    .filter(({ order }) => order.client === who)
    .sort((a, b) => Number(canDeliver(state, b.order)) - Number(canDeliver(state, a.order)) || a.order.dueAt - b.order.dueAt);
  return theirs[0]?.index ?? null;
}

/** Who should be at the crate; nobody calls in the rain. Whoever is there stays while they still have an order open. */
export function wantedVisitor(state: Business & { minutes: number }, present: string | null): string | null {
  if (!isVisitingHour(state.minutes) || weatherOn(dayOf(state.minutes)) === 'rain') return null;
  if (present && orderFrom(state, present) !== null) return present;
  const next = [...state.orders].sort((a, b) => Number(canDeliver(state, b)) - Number(canDeliver(state, a)) || a.dueAt - b.dueAt)[0];
  return next?.client ?? null;
}

export const hasArrived = (visitor: Visitor) => visitor.who !== null && visitor.x === VISIT_SPOT.x;

/** Walks them in, or out again to make way for someone else. */
export function walk(visitor: Visitor, seconds: number, wanted: string | null): Visitor {
  const step = PACE * seconds;
  if (visitor.who !== wanted) {
    const x = Math.min(ROAD_END, visitor.x + step);
    return visitor.who === null || x === ROAD_END ? { who: wanted, x: ROAD_END } : { ...visitor, x };
  }
  if (visitor.who === null || visitor.x === VISIT_SPOT.x) return visitor;
  return { ...visitor, x: Math.max(VISIT_SPOT.x, visitor.x - step) };
}
