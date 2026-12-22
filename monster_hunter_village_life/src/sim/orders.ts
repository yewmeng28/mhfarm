/**
 * Orders with due dates. A missed one is lost and costs some trust, nothing more.
 * Trust earns bigger, better paid orders.
 */
import { FERTILISER_PRICE, MAX_ORDERS, MAX_TRUST, PRICES, TRUST_TIERS, URGENT_MINUTES } from '../content/balance';
import { MINUTES_PER_DAY } from './clock';

export type Item = 'herb' | 'egg' | 'fish' | 'honey';

/** Where each item is kept. */
const STOCK = { herb: 'produce', egg: 'eggs', fish: 'fish', honey: 'honey' } as const;

export interface Order {
  client: string;
  item: Item;
  quantity: number;
  /** Game minutes; late once the clock passes this. */
  dueAt: number;
  reward: number;
  urgent: boolean;
}

export interface Business {
  orders: readonly Order[];
  /** How many orders have been issued, which decides the next one. */
  orderCount: number;
  trust: number;
  money: number;
  produce: number;
  eggs: number;
  fish: number;
  honey: number;
  seeds: number;
  fertiliser: number;
}

interface Template {
  client: string;
  item: Item;
  quantity: number;
  /** Whole days after today, or null for a rush job due in a few hours. */
  days: number | null;
}

const ROTATION: Template[] = [
  { client: 'the village cook', item: 'herb', quantity: 2, days: 3 },
  { client: 'the innkeeper', item: 'egg', quantity: 3, days: 2 },
  { client: 'the village cook', item: 'fish', quantity: 2, days: 2 },
  { client: 'the healer', item: 'herb', quantity: 1, days: null },
  { client: 'the sweet seller', item: 'honey', quantity: 2, days: 3 },
  { client: 'the healer', item: 'herb', quantity: 4, days: 3 },
  { client: 'the innkeeper', item: 'egg', quantity: 5, days: 2 },
  { client: 'the village cook', item: 'herb', quantity: 2, days: null },
  { client: 'the innkeeper', item: 'fish', quantity: 3, days: 2 },
  { client: 'the sweet seller', item: 'honey', quantity: 3, days: 3 },
];

/** Stages a herb needs from seed, and so the fertiliser to rush one. */
const RUSH_FERTILISER = 2;

/** A rush job is only offered when the player has the means to meet it. */
function canRush(state: Business, quantity: number): boolean {
  const short = Math.max(0, quantity - state.produce);
  const fertiliser = state.fertiliser + Math.floor(state.money / FERTILISER_PRICE);
  return state.seeds >= short && fertiliser >= short * RUSH_FERTILISER;
}

export const tierFor = (trust: number) => [...TRUST_TIERS].reverse().find((tier) => trust >= tier.from)!;

function newOrder(state: Business, now: number): Order {
  const tier = tierFor(state.trust);
  let template = ROTATION[state.orderCount % ROTATION.length]!;
  const quantity = template.quantity + tier.extra;
  // One rush at a time, and only when it can be met.
  const rushing = state.orders.some((order) => order.urgent);
  if (template.days === null && (rushing || !canRush(state, quantity))) template = { ...template, days: 3 };

  const urgent = template.days === null;
  const today = Math.floor(now / MINUTES_PER_DAY);
  return {
    client: template.client,
    item: template.item,
    quantity,
    urgent,
    dueAt: template.days === null ? now + URGENT_MINUTES : (today + 1 + template.days) * MINUTES_PER_DAY,
    reward: Math.round(PRICES[template.item] * quantity * tier.rate) * (urgent ? 2 : 1),
  };
}

/** Tops the list back up to its full size. */
export function fillOrders<S extends Business>(state: S, now: number): S {
  let next = state;
  while (next.orders.length < MAX_ORDERS) {
    next = { ...next, orders: [...next.orders, newOrder(next, now)], orderCount: next.orderCount + 1 };
  }
  return next;
}

export const stockOf = (state: Business, item: Item) => state[STOCK[item]];

export const canDeliver = (state: Business, order: Order) => stockOf(state, order.item) >= order.quantity;

/** Positions of the orders that stock can fill now, the soonest due first. */
export const readyOrders = (state: Business): number[] =>
  state.orders
    .map((order, index) => ({ order, index }))
    .filter(({ order }) => canDeliver(state, order))
    .sort((a, b) => a.order.dueAt - b.order.dueAt)
    .map(({ index }) => index);

export function deliver<S extends Business>(state: S, index: number, now: number): S {
  const order = state.orders[index];
  if (!order || !canDeliver(state, order)) return state;
  const stock = { [STOCK[order.item]]: stockOf(state, order.item) - order.quantity };
  return fillOrders(
    {
      ...state,
      ...stock,
      orders: state.orders.filter((_, i) => i !== index),
      money: state.money + order.reward,
      trust: Math.min(MAX_TRUST, state.trust + 1),
    },
    now,
  );
}

/** Each late order is lost and costs a point of trust. */
export function expire<S extends Business>(state: S, now: number): S {
  const orders = state.orders.filter((order) => now <= order.dueAt);
  const missed = state.orders.length - orders.length;
  if (missed === 0) return state;
  return fillOrders({ ...state, orders, trust: Math.max(0, state.trust - missed) }, now);
}
