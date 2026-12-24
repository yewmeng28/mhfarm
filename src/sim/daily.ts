/**
 * What makes one day differ from the next: the weather and the morning news. Both follow from the
 * day's number, so they are the same however the day is reached. No Phaser imports.
 */
import { FISH_PER_DAY, RAIN_FISH } from '../content/balance';
import { MINUTES_PER_DAY, START_MINUTES } from './clock';
import type { FarmState } from './farming';
import { canProduce, type Business, type Item } from './orders';

export type Weather = 'sunny' | 'rain';
export type NewsKind = 'market' | 'carp' | 'sighting' | 'quiet';

/** Days are counted from one morning to the next. */
export const dayOf = (minutes: number) => Math.floor((minutes - START_MINUTES) / MINUTES_PER_DAY) + 1;

const chance = (day: number, salt: number) => {
  const n = Math.sin(day * 127.1 + salt * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** The first two days are fine, while there is still everything to learn. */
export const weatherOn = (day: number): Weather => (day > 2 && chance(day, 1) < 0.27 ? 'rain' : 'sunny');

export function newsOn(day: number): NewsKind {
  if (day < 2) return 'quiet';
  const roll = chance(day, 2);
  return roll < 0.3 ? 'market' : roll < 0.45 ? 'carp' : roll < 0.65 ? 'sighting' : 'quiet';
}

/** What a market day can ask for: only things the player is able to make. */
const GOODS: Item[] = ['herb', 'egg', 'clearleaf', 'emberleaf', 'wild', 'fish', 'milk', 'tin', 'custard', 'honeycake'];

export function marketOn(state: Business, day: number): Item | null {
  if (newsOn(day) !== 'market') return null;
  const possible = GOODS.filter((item) => canProduce(state, item));
  return possible[Math.floor(chance(day, 3) * possible.length)] ?? null;
}

export const fishFor = (pier: number, day: number) => FISH_PER_DAY[pier - 1]! + (weatherOn(day) === 'rain' ? RAIN_FISH : 0);

/** Golden Carp are on the move, for anyone who can fish for them. */
export const carpStirring = (state: Business, minutes: number) => newsOn(dayOf(minutes)) === 'carp' && state.areas.includes('stream');

/** Rain does the watering. Returns the same state when there is nothing left dry. */
export function rainOn<S extends FarmState>(state: S, minutes: number): S {
  if (weatherOn(dayOf(minutes)) !== 'rain' || Object.values(state.plots).every((crop) => crop.watered)) return state;
  return { ...state, plots: Object.fromEntries(Object.entries(state.plots).map(([id, crop]) => [id, { ...crop, watered: true }])) };
}

/** The morning's news, a line at a time. */
export function headlines(state: Business & { minutes: number; tengguliCalmed: boolean }, itemLabel: (item: Item) => string): string[] {
  const day = dayOf(state.minutes);
  const lines = [weatherOn(day) === 'rain' ? 'Rain today: your crops water themselves and the fish are lively. Nobody will call, but the crate still takes deliveries.' : 'A fine, clear day.'];
  const kind = newsOn(day);
  const market = marketOn(state, day);
  if (market) lines.push(`Market day: ${itemLabel(market)} orders pay double.`);
  else if (kind === 'carp' && state.areas.includes('stream')) lines.push('Anglers say the Golden Carp are stirring.');
  else if (kind === 'sighting' && state.areas.includes('grove')) {
    lines.push(state.tengguliCalmed ? 'Tengguli was seen early, dozing by your hives.' : 'Something heavy has been snuffling round the grove. It seems to like sweet things.');
  } else lines.push('Nothing else to report. A good day to get on with things.');
  return lines;
}
