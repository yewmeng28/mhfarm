/** Giving to the village's current project. Pure functions. */
import { CHAPTERS } from '../content/chapters';
import { fillOrders, stockOf, takeStock, type Business, type Item } from './orders';

export type Gift = Item | 'coins';

export interface Village extends Business {
  /** How many chapters are finished, which is also the one in hand. */
  chapter: number;
  /** What has been handed over towards it so far. */
  given: Readonly<Partial<Record<Gift, number>>>;
}

export interface Requirement {
  gift: Gift;
  need: number;
  given: number;
  /** What the player could hand over now. */
  have: number;
}

export function requirements(state: Village): Requirement[] {
  const chapter = CHAPTERS[state.chapter];
  if (!chapter) return [];
  return (Object.entries(chapter.needs) as [Gift, number][]).map(([gift, need]) => ({
    gift,
    need,
    given: state.given[gift] ?? 0,
    have: gift === 'coins' ? state.money : stockOf(state, gift),
  }));
}

export const canGive = (state: Village) => requirements(state).some((r) => r.given < r.need && r.have > 0);

/** Hands over as much of one thing as is wanted. The last of it finishes the chapter. */
export function give<S extends Village>(state: S, gift: Gift, now: number): S {
  const wanted = requirements(state).find((r) => r.gift === gift);
  const amount = wanted ? Math.min(wanted.have, wanted.need - wanted.given) : 0;
  if (!wanted || amount <= 0) return state;

  const paid = gift === 'coins' ? { ...state, money: state.money - amount } : takeStock(state, gift, amount);
  const next: S = { ...paid, given: { ...state.given, [gift]: wanted.given + amount } };
  if (requirements(next).some((r) => r.given < r.need)) return next;

  const { opens } = CHAPTERS[state.chapter]!;
  return fillOrders(
    { ...next, chapter: state.chapter + 1, given: {}, areas: next.areas.includes(opens) ? next.areas : [...next.areas, opens] },
    now,
  );
}
