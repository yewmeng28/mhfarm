/**
 * Orders with due dates. A missed one is lost and costs some trust, nothing more.
 * Trust earns bigger, better paid orders. New ones are posted in the morning.
 */
import { FERTILISER_PRICE, MAX_ORDERS, MAX_TRUST, PRICES, TRUST_TIERS, URGENT_MINUTES } from '../content/balance';
import { CROPS, CROP_IDS, type CropId } from '../content/crops';
import type { FineId } from '../content/fine';
import { COMMON_FISH, type Creel } from '../content/fish';
import { HONEY, HONEY_IDS, type FlowerId, type HoneyId } from '../content/honey';
import { ORE_IDS, ORES, type OreId } from '../content/mine';
import type { ExpansionId } from '../content/shop';
import { FINE_PAY } from '../content/tengguli';
import { DISH_IDS, DISHES, type DishId } from '../content/recipes';
import { MINUTES_PER_DAY } from './clock';

export type Item = CropId | 'egg' | 'milk' | 'fish' | HoneyId | OreId | DishId;

const isCrop = (item: Item): item is CropId => (CROP_IDS as readonly string[]).includes(item);
const isHoney = (item: Item): item is HoneyId => (HONEY_IDS as readonly string[]).includes(item);
const isOre = (item: Item): item is OreId => (ORE_IDS as readonly string[]).includes(item);
const isDish = (item: Item): item is DishId => (DISH_IDS as readonly string[]).includes(item);
/** What an order pays for one, before trust. */
export const priceOf = (item: Item) =>
  isDish(item) ? DISHES[item].price : isCrop(item) ? CROPS[item].orderPrice : isHoney(item) ? HONEY[item].orderPrice : isOre(item) ? ORES[item].orderPrice : PRICES[item];

export interface Order {
  client: string;
  item: Item;
  quantity: number;
  /** Game minutes; late once the clock passes this. */
  dueAt: number;
  reward: number;
  urgent: boolean;
  /** A special request: only goods of the player's own work will do. */
  fine?: true;
}

export interface Business {
  orders: readonly Order[];
  /** How many orders have been issued, which decides the next one. */
  orderCount: number;
  trust: number;
  money: number;
  /** What orders pay double for today, on a market day. */
  market: Item | null;
  produce: Readonly<Record<CropId, number>>;
  seeds: Readonly<Record<CropId, number>>;
  eggs: number;
  milk: number;
  dishes: Readonly<Record<DishId, number>>;
  /** Common fish on hand, by kind. */
  creel: Creel;
  honey: Readonly<Record<HoneyId, number>>;
  /** How much of each crop and honey is the player's own work. */
  fine: Readonly<Record<FineId, number>>;
  /** With a helper at work, there is a call for the player's own. */
  tengguliHelps: boolean;
  nawabulanHelps: boolean;
  tingulirHelps: boolean;
  lomborongHelps: boolean;
  flowersTried: readonly FlowerId[];
  fertiliser: number;
  /** Expansions bought. */
  areas: readonly ExpansionId[];
  ore: Readonly<Record<OreId, number>>;
  mineDepth: number;
  /** Crops the player has ever had seeds for. */
  discovered: readonly CropId[];
}

interface Template {
  client: string;
  item: Item;
  quantity: number;
  /** Whole days after today, or null for a rush job due in a few hours. */
  days: number | null;
}

// Orders for things the player cannot make yet are passed over.
const ROTATION: Template[] = [
  { client: 'the village cook', item: 'herb', quantity: 2, days: 3 },
  { client: 'the innkeeper', item: 'egg', quantity: 3, days: 2 },
  { client: 'the healer', item: 'herb', quantity: 3, days: 4 },
  { client: 'the village cook', item: 'fish', quantity: 2, days: 2 },
  { client: 'the village cook', item: 'custard', quantity: 1, days: 3 },
  { client: 'the healer', item: 'herb', quantity: 1, days: null },
  { client: 'the sweet seller', item: 'wild', quantity: 2, days: 3 },
  { client: 'the village cook', item: 'milk', quantity: 1, days: 3 },
  { client: 'the healer', item: 'clearleaf', quantity: 2, days: 4 },
  { client: 'the innkeeper', item: 'egg', quantity: 5, days: 2 },
  { client: 'the village cook', item: 'herb', quantity: 2, days: null },
  { client: 'the innkeeper', item: 'fish', quantity: 3, days: 2 },
  { client: 'the smith', item: 'emberleaf', quantity: 1, days: 5 },
  { client: 'the sweet seller', item: 'jasmine', quantity: 2, days: 4 },
  { client: 'the sweet seller', item: 'honeycake', quantity: 1, days: 4 },
  { client: 'the innkeeper', item: 'sambal', quantity: 1, days: 4 },
  { client: 'the healer', item: 'hibiscus', quantity: 2, days: 4 },
  { client: 'the innkeeper', item: 'torch', quantity: 2, days: 5 },
  { client: 'the village cook', item: 'herb', quantity: 4, days: 3 },
  { client: 'the sweet seller', item: 'milk', quantity: 2, days: 5 },
  { client: 'the smith', item: 'tin', quantity: 3, days: 3 },
  { client: 'the healer', item: 'bluemilk', quantity: 1, days: 4 },
  { client: 'the smith', item: 'silver', quantity: 2, days: 4 },
  { client: 'the jeweller', item: 'sapphire', quantity: 1, days: 5 },
];

export function canProduce(state: Business, item: Item): boolean {
  // The village starts asking for cooking once the first project has opened the grove.
  if (isDish(item)) return state.areas.includes('grove') && (Object.keys(DISHES[item].needs) as Item[]).every((needed) => canProduce(state, needed));
  if (isOre(item)) return state.areas.includes('mine') && ORES[item].depth <= state.mineDepth;
  if (item === 'fish') return state.areas.includes('stream');
  if (item === 'milk') return state.areas.includes('pasture');
  if (isHoney(item)) return state.areas.includes('grove') && (item === 'wild' || state.flowersTried.includes(item));
  return item === 'egg' || item === 'herb' || state.discovered.includes(item);
}

/** Stages a herb needs from seed, and so the fertiliser to rush one. */
const RUSH_FERTILISER = 2;

/** A rush job is only offered when the player has the means to meet it. */
function canRush(state: Business, quantity: number): boolean {
  const short = Math.max(0, quantity - state.produce.herb);
  const fertiliser = state.fertiliser + Math.floor(state.money / FERTILISER_PRICE);
  return state.seeds.herb >= short && fertiliser >= short * RUSH_FERTILISER;
}

export const tierFor = (trust: number) => [...TRUST_TIERS].reverse().find((tier) => trust >= tier.from)!;

/** The next order, and how far along the rotation it was found. */
function newOrder(state: Business, now: number): { order: Order; count: number } {
  const tier = tierFor(state.trust);
  let position = state.orderCount;
  while (!canProduce(state, ROTATION[position % ROTATION.length]!.item)) position++;
  let template = ROTATION[position % ROTATION.length]!;
  const quantity = template.quantity + tier.extra;
  // One rush at a time, and only when it can be met.
  const rushing = state.orders.some((order) => order.urgent);
  if (template.days === null && (rushing || !canRush(state, quantity))) template = { ...template, days: 3 };

  const urgent = template.days === null;
  const today = Math.floor(now / MINUTES_PER_DAY);
  const order: Order = {
    client: template.client,
    item: template.item,
    quantity,
    urgent,
    dueAt: template.days === null ? now + URGENT_MINUTES : (today + 1 + template.days) * MINUTES_PER_DAY,
    reward: Math.round(priceOf(template.item) * quantity * tier.rate) * (urgent ? 2 : 1),
  };
  return { order, count: position + 1 };
}

/** Who pays well for each of the player's own goods. */
const CONNOISSEUR: Record<FineId, string> = {
  herb: 'the village cook', clearleaf: 'the healer', emberleaf: 'the smith',
  wild: 'the sweet seller', jasmine: 'the sweet seller', hibiscus: 'the sweet seller', torch: 'the sweet seller',
  milk: 'the innkeeper', tin: 'the smith', silver: 'the smith', sapphire: 'the jeweller',
};

/** One at a time: someone who will pay well for what a helper had no hand in. */
function specialOrder(state: Business, now: number): { order: Order; count: number } | null {
  if (state.orders.some((order) => order.fine)) return null;
  // Only goods a helper could have made otherwise.
  const helped: FineId[] = [
    ...(state.nawabulanHelps ? CROP_IDS : []),
    ...(state.tengguliHelps ? HONEY_IDS : []),
    ...(state.tingulirHelps ? (['milk'] as const) : []),
    ...(state.lomborongHelps ? ORE_IDS : []),
  ];
  const kinds = helped.filter((id) => canProduce(state, id));
  const item = kinds[state.orderCount % kinds.length];
  if (!item) return null;
  const tier = tierFor(state.trust);
  const quantity = 2 + tier.extra;
  const order: Order = {
    client: CONNOISSEUR[item],
    item,
    quantity,
    urgent: false,
    fine: true,
    dueAt: (Math.floor(now / MINUTES_PER_DAY) + 5) * MINUTES_PER_DAY,
    reward: Math.round(priceOf(item) * quantity * tier.rate) * FINE_PAY,
  };
  return { order, count: state.orderCount + 1 };
}

/** Tops the list back up to its full size. */
export function fillOrders<S extends Business>(state: S, now: number): S {
  let next = state;
  while (next.orders.length < MAX_ORDERS) {
    const { order, count } = specialOrder(next, now) ?? newOrder(next, now);
    next = { ...next, orders: [...next.orders, order], orderCount: count };
  }
  return next;
}

export const stockOf = (state: Business, item: Item): number =>
  isDish(item) ? state.dishes[item]
  : isCrop(item) ? state.produce[item]
  : isHoney(item) ? state.honey[item]
  : isOre(item) ? state.ore[item]
  : item === 'egg' ? state.eggs
  : item === 'milk' ? state.milk
  : COMMON_FISH.reduce((sum, fish) => sum + state.creel[fish], 0);

/** What delivering an order brings in today. */
export const payFor = (state: Business, order: Order) => order.reward * (order.item === state.market ? 2 : 1);

/** Stock that counts towards an order. */
export const heldFor = (state: Business, order: Order): number =>
  order.fine ? state.fine[order.item as FineId] : stockOf(state, order.item);

export const canDeliver = (state: Business, order: Order) => heldFor(state, order) >= order.quantity;

/** Positions of the orders that stock can fill now, the soonest due first. */
export const readyOrders = (state: Business): number[] =>
  state.orders
    .map((order, index) => ({ order, index }))
    .filter(({ order }) => canDeliver(state, order))
    .sort((a, b) => a.order.dueAt - b.order.dueAt)
    .map(({ index }) => index);

/** Removes goods from stock. The caller has checked there are enough. */
export function takeStock<S extends Business>(state: S, item: Item, amount: number): S {
  const left = stockOf(state, item) - amount;
  if (isDish(item)) return { ...state, dishes: { ...state.dishes, [item]: left } };
  // Ordinary goods are used up first, so the fine ones are kept for whoever asks for them.
  const keep = (id: FineId) => ({ ...state.fine, [id]: Math.min(state.fine[id], left) });
  if (isCrop(item)) return { ...state, produce: { ...state.produce, [item]: left }, fine: keep(item) };
  if (isHoney(item)) return { ...state, honey: { ...state.honey, [item]: left }, fine: keep(item) };
  if (isOre(item)) return { ...state, ore: { ...state.ore, [item]: left }, fine: keep(item) };
  if (item === 'egg') return { ...state, eggs: left };
  if (item === 'milk') return { ...state, milk: left, fine: keep(item) };
  // Fish come out of whichever basket is fuller, one at a time.
  const creel = { ...state.creel };
  for (let i = 0; i < amount; i++) creel[creel.Catfish > creel.Snakehead ? 'Catfish' : 'Snakehead'] -= 1;
  return { ...state, creel };
}

export function deliver<S extends Business>(state: S, index: number): S {
  const order = state.orders[index];
  if (!order || !canDeliver(state, order)) return state;
  const taken = takeStock(state, order.item, order.quantity);
  const item = order.item as FineId;
  return {
    ...taken,
    // A special request is filled from the fine goods.
    ...(order.fine ? { fine: { ...state.fine, [item]: state.fine[item] - order.quantity } } : {}),
    orders: state.orders.filter((_, i) => i !== index),
    money: state.money + payFor(state, order),
    trust: Math.min(MAX_TRUST, state.trust + 1),
  };
}

/** Each late order is lost and costs a point of trust. Missing a special request costs nothing. */
export function expire<S extends Business>(state: S, now: number): S {
  const orders = state.orders.filter((order) => now <= order.dueAt);
  if (orders.length === state.orders.length) return state;
  const missed = state.orders.filter((order) => now > order.dueAt && !order.fine).length;
  return { ...state, orders, trust: Math.max(0, state.trust - missed) };
}
