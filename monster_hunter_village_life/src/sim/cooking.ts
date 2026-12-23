/** Turning goods into dishes. Pure functions. */
import { DISHES, type DishId } from '../content/recipes';
import { stockOf, takeStock, type Business, type Item } from './orders';

export interface Ingredient {
  item: Item;
  need: number;
  have: number;
}

export const ingredients = (state: Business, dish: DishId): Ingredient[] =>
  (Object.entries(DISHES[dish].needs) as [Item, number][]).map(([item, need]) => ({ item, need, have: stockOf(state, item) }));

export const canCook = (state: Business, dish: DishId) => ingredients(state, dish).every(({ need, have }) => have >= need);

export function cook<S extends Business>(state: S, dish: DishId): S {
  if (!canCook(state, dish)) return state;
  const used = ingredients(state, dish).reduce((next, { item, need }) => takeStock(next, item, need), state);
  return { ...used, dishes: { ...used.dishes, [dish]: used.dishes[dish] + 1 } };
}
