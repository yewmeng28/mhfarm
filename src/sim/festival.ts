/**
 * Festivals: announced a couple of days ahead, open for a few, and scored by what is given. Fine
 * goods score double. Missing one costs nothing. No Phaser imports.
 */
import { FESTIVALS, KIND_CAP, TIERS, type FestivalId } from '../content/festival';
import { FINE_IDS, type FineId } from '../content/fine';
import { dayOf } from './daily';
import { festivalOn, type Festivity } from './festivalDays';
import { canProduce, priceOf, stockOf, takeStock, type Business, type Item } from './orders';

export interface Fete extends Business {
  minutes: number;
  /** The day the village's last project was finished; 0 before that. */
  festivalsFrom: number;
  /** What has been given to festival number `n`, as the score each kind has earned. */
  offering: { n: number; points: Readonly<Partial<Record<Item, number>>> };
  /** Keepsakes won: 1 is plain, 2 gilded. */
  keepsakes: Readonly<Partial<Record<FestivalId, 1 | 2>>>;
}

export const today = (state: Fete) => festivalOn(state.festivalsFrom, dayOf(state.minutes));

export const scoreOf = (state: Fete, n: number): number =>
  state.offering.n === n ? Object.values(state.offering.points).reduce((sum, points) => sum + points, 0) : 0;

/** What a festival asks of this player: the goods they can make, or happen to hold. */
export const wanted = (state: Business, id: FestivalId): Item[] =>
  FESTIVALS[id].goods.filter((item) => canProduce(state, item) || stockOf(state, item) > 0);

export interface Offer {
  item: Item;
  /** What this kind has scored, up to the cap. */
  points: number;
  /** How many ordinary and fine ones could be given now. */
  ordinary: number;
  fine: number;
}

const isGraded = (item: Item): item is FineId => (FINE_IDS as readonly string[]).includes(item);

export function offers(state: Fete, festival: Festivity): Offer[] {
  return wanted(state, festival.id).map((item) => {
    const points = state.offering.n === festival.n ? (state.offering.points[item] ?? 0) : 0;
    const fine = isGraded(item) ? state.fine[item] : 0;
    // No more than it takes to fill this kind, so nothing is thrown away.
    const upTo = (have: number, worth: number) => Math.min(have, Math.ceil((KIND_CAP - points) / worth));
    return { item, points, ordinary: upTo(stockOf(state, item) - fine, priceOf(item)), fine: upTo(fine, priceOf(item) * 2) };
  });
}

export const canOffer = (state: Fete) => {
  const festival = today(state);
  return festival?.phase === 'open' && offers(state, festival).some((offer) => offer.ordinary > 0);
};

/** Coins come to half the score, once bronze is reached. */
export const payFor = (score: number) => (score >= TIERS.bronze ? Math.floor(score / 2) : 0);

/** Hands over one kind of good, ordinary or fine, and pays out whatever it wins. */
export function offer<S extends Fete>(state: S, item: Item, fine: boolean): S {
  const festival = today(state);
  if (festival?.phase !== 'open') return state;
  const found = offers(state, festival).find((o) => o.item === item);
  const amount = found ? (fine ? found.fine : found.ordinary) : 0;
  if (!found || amount <= 0) return state;

  let next: S = takeStock(state, item, amount);
  // Ordinary ones are used up first, so fine ones handed over are taken off separately.
  if (fine && isGraded(item)) next = { ...next, fine: { ...next.fine, [item]: state.fine[item] - amount } };
  const points = Math.min(KIND_CAP, found.points + amount * priceOf(item) * (fine ? 2 : 1));
  const before = scoreOf(state, festival.n);
  next = { ...next, offering: { n: festival.n, points: { ...(state.offering.n === festival.n ? state.offering.points : {}), [item]: points } } };
  const score = scoreOf(next, festival.n);

  const won = score >= TIERS.gold ? 2 : score >= TIERS.silver ? 1 : 0;
  if (won > (next.keepsakes[festival.id] ?? 0)) next = { ...next, keepsakes: { ...next.keepsakes, [festival.id]: won } };
  return { ...next, money: next.money + payFor(score) - payFor(before) };
}
