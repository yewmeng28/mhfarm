/**
 * What makes one day differ from the next: the weather and the morning news. Both follow from the
 * day's number, so they are the same however the day is reached. No Phaser imports.
 */
import { FISH_PER_DAY, RAIN_FISH } from '../content/balance';
import { FRIENDLY_FISH, HELPER_BEDS } from '../content/nawabulan';
import { HELPER_JARS } from '../content/tengguli';
import { HELPER_ORE } from '../content/lomborong';
import { HELPER_MILKINGS } from '../content/tingulir';
import { FESTIVALS } from '../content/festival';
import { festivalOn } from './festivalDays';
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

/** The wild keep their own days. A sighting in the news is always true. */
export const tengguliAbout = (day: number) => newsOn(day) === 'sighting' || chance(day, 4) < 0.45;

/** The serpent keeps its own, apart from Tengguli's. */
export const nawabulanAbout = (day: number) => chance(day, 5) < 0.45;

export const tingulirAbout = (day: number) => chance(day, 11) < 0.45;
export const lomborongAbout = (day: number) => chance(day, 12) < 0.45;

/** What a market day can ask for: only things the player is able to make. */
const GOODS: Item[] = ['herb', 'egg', 'clearleaf', 'emberleaf', 'wild', 'fish', 'milk', 'tin', 'custard', 'honeycake'];

export function marketOn(state: Business, day: number): Item | null {
  if (newsOn(day) !== 'market') return null;
  const possible = GOODS.filter((item) => canProduce(state, item));
  return possible[Math.floor(chance(day, 3) * possible.length)] ?? null;
}

/** `herded`: a friendly serpent drives a few more towards the pier. */
export const fishFor = (pier: number, day: number, herded = false) =>
  FISH_PER_DAY[pier - 1]! + (weatherOn(day) === 'rain' ? RAIN_FISH : 0) + (herded ? FRIENDLY_FISH : 0);

/** Golden Carp are on the move, for anyone who can fish for them. */
export const carpStirring = (state: Business, minutes: number) => newsOn(dayOf(minutes)) === 'carp' && state.areas.includes('stream');

/** Rain does the watering. Returns the same state when there is nothing left dry. */
export function rainOn<S extends FarmState>(state: S, minutes: number): S {
  if (weatherOn(dayOf(minutes)) !== 'rain' || Object.values(state.plots).every((crop) => crop.watered)) return state;
  return { ...state, plots: Object.fromEntries(Object.entries(state.plots).map(([id, crop]) => [id, { ...crop, watered: true }])) };
}

/** The morning's news, a line at a time. */
export function headlines(
  state: Business & {
    minutes: number;
    tengguliCalmed: boolean;
    honeyByHand: number;
    haul: { day: number; jars: number };
    nawabulanCalmed: boolean;
    nawabulanHelps: boolean;
    bedsByHand: number;
    watering: { day: number; beds: number };
    festivalsFrom: number;
    tingulirCalmed: boolean;
    tingulirHelps: boolean;
    milkByHand: number;
    milked: { day: number; milk: number };
    lomborongCalmed: boolean;
    lomborongHelps: boolean;
    oreByHand: number;
    dug: { day: number; ore: number };
  },
  itemLabel: (item: Item) => string,
): string[] {
  const day = dayOf(state.minutes);
  const lines = [weatherOn(day) === 'rain' ? 'Rain today: your crops water themselves and the fish are lively. Nobody will call, but the crate still takes deliveries.' : 'A fine, clear day.'];
  const kind = newsOn(day);
  const market = marketOn(state, day);
  if (market) lines.push(`Market day: ${itemLabel(market)} orders pay double.`);
  else if (kind === 'carp' && state.areas.includes('stream')) lines.push('Anglers say the Golden Carp are stirring.');
  else if (kind === 'sighting' && state.areas.includes('grove')) {
    lines.push(state.tengguliCalmed ? 'Tengguli was seen early, dozing by your hives.' : 'Something heavy has been snuffling round the grove. It seems to like sweet things.');
  } else lines.push('Nothing else to report. A good day to get on with things.');

  const festival = festivalOn(state.festivalsFrom, day);
  if (festival) {
    const { name } = FESTIVALS[festival.id];
    const wait = festival.opens - day;
    if (wait > 0) lines.push(`The village is getting ready for the ${name}: it opens ${wait === 1 ? 'tomorrow' : `in ${wait} days`}.`);
    else lines.push(day === festival.closes ? `Last day of the ${name}.` : `The ${name} is on! Take goods to the village square.`);
  }

  const { haul } = state;
  if (haul.day === day - 1 && haul.jars > 0) lines.push(`Tengguli gathered ${haul.jars} ${haul.jars === 1 ? 'jar' : 'jars'} of honey for you yesterday.`);
  if (state.tengguliCalmed && !state.tengguliHelps && state.honeyByHand >= HELPER_JARS) {
    lines.push('Tengguli has been watching you work the hives. Another honey cake might win a helper.');
  }
  // Word of the serpent, some of the days it is in the lake.
  if (state.areas.includes('stream') && !state.nawabulanCalmed && nawabulanAbout(day) && chance(day, 6) < 0.5) {
    lines.push('Something long and pale was seen in the lake at dawn. They say it likes food with some heat to it.');
  }
  const { watering } = state;
  if (watering.day === day - 1 && watering.beds > 0) lines.push(`Nawabulan watered ${watering.beds} ${watering.beds === 1 ? 'bed' : 'beds'} for you yesterday.`);
  if (state.nawabulanCalmed && !state.nawabulanHelps && state.bedsByHand >= HELPER_BEDS) {
    lines.push('Nawabulan has been watching you water the beds. More chilli fish might win a helper.');
  }

  // The pasture's and the mine's own visitors, with word of them some of the days they are about.
  if (state.areas.includes('pasture') && !state.tingulirCalmed && tingulirAbout(day) && chance(day, 13) < 0.5) {
    lines.push('The Mossoa were restless: something with twisting horns was at the fence. It eyed anything blue.');
  }
  if (state.areas.includes('mine') && !state.lomborongCalmed && lomborongAbout(day) && chance(day, 14) < 0.5) {
    lines.push('Scratching was heard down the old mine. Whatever it is left claw marks, and sniffed at a sweet-smelling cloth.');
  }
  const { milked, dug } = state;
  if (milked.day === day - 1 && milked.milk > 0) lines.push(`Tingulir milked ${milked.milk} for you yesterday.`);
  if (dug.day === day - 1 && dug.ore > 0) lines.push(`Lomborong dug out ${dug.ore} ore for you yesterday.`);
  if (state.tingulirCalmed && !state.tingulirHelps && state.milkByHand >= HELPER_MILKINGS) {
    lines.push('Tingulir has been watching you at the milking. More blue pea milk might win a helper.');
  }
  if (state.lomborongCalmed && !state.lomborongHelps && state.oreByHand >= HELPER_ORE) {
    lines.push('Lomborong has been watching you swing the pick. Another pandan custard might win a helper.');
  }
  return lines;
}
