/** What the kitchen can make. A dish is worth more than what goes into it. */
import type { Item } from '../sim/orders';

export const DISH_IDS = ['custard', 'honeycake', 'bluemilk', 'sambal'] as const;
export type DishId = (typeof DISH_IDS)[number];

export interface Dish {
  name: string;
  needs: Partial<Record<Exclude<Item, DishId>, number>>;
  /** What an order pays for one, before trust. */
  price: number;
}

export const DISHES: Record<DishId, Dish> = {
  custard: { name: 'Pandan custard', needs: { herb: 2, egg: 2 }, price: 170 },
  honeycake: { name: 'Honey cake', needs: { egg: 2, wild: 1 }, price: 140 },
  bluemilk: { name: 'Blue pea milk', needs: { clearleaf: 1, milk: 1 }, price: 190 },
  sambal: { name: 'Chilli fish', needs: { emberleaf: 1, fish: 1 }, price: 200 },
};

export const perDish = <T>(value: (id: DishId) => T) =>
  Object.fromEntries(DISH_IDS.map((id) => [id, value(id)])) as Record<DishId, T>;
