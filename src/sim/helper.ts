/**
 * Befriended monsters as helpers. Each learns a chore by watching the player, then does it on the
 * days it visits: Tengguli gathers honey, Nawabulan waters the beds, Tingulir milks and Lomborong
 * digs. What the player gets without them is "fine". No Phaser imports.
 */
import { HELPER_FROM, HELPER_MINUTES, ORE_REGROW_MINUTES } from '../content/balance';
import { HELPER_ORE } from '../content/lomborong';
import { ROCKS, type OreId } from '../content/mine';
import { HELPER_MILKINGS } from '../content/tingulir';
import { CROPS } from '../content/crops';
import type { FineId } from '../content/fine';
import { BEDS_PER_ROUND, HELPER_BEDS } from '../content/nawabulan';
import { HELPER_JARS } from '../content/tengguli';
import { collectHoney, type Apiary } from './apiary';
import { MINUTES_PER_DAY } from './clock';
import { dayOf, lomborongAbout, nawabulanAbout, tengguliAbout, tingulirAbout, weatherOn } from './daily';
import { milk, type Dairy } from './dairy';
import { strike, type Mine } from './mining';
import { harvest, water, type FarmState } from './farming';
import { isVisitingHour } from './visitor';

export interface Helped extends Apiary {
  /** Tengguli has taken a gift and become a friend. */
  tengguliCalmed: boolean;
  /** It has taken a second one, and works the hives. */
  tengguliHelps: boolean;
  /** Jars the player has collected themselves. */
  honeyByHand: number;
  /** How much of each good in stock is the player's own work. */
  fine: Readonly<Record<FineId, number>>;
  /** What Tengguli brought in on the last day it worked. */
  haul: { day: number; jars: number };
}

export interface Watered extends FarmState {
  nawabulanCalmed: boolean;
  nawabulanHelps: boolean;
  /** Beds the player has watered themselves. */
  bedsByHand: number;
  /** How many Nawabulan watered on the last day it worked. */
  watering: { day: number; beds: number };
  fine: Readonly<Record<FineId, number>>;
}

/** Each has seen enough of the player's work to take it on. */
export const readyToHelp = (state: Helped) => state.tengguliCalmed && !state.tengguliHelps && state.honeyByHand >= HELPER_JARS;
export const readyToWater = (state: Watered) => state.nawabulanCalmed && !state.nawabulanHelps && state.bedsByHand >= HELPER_BEDS;

/** Helpers leave the early morning to the player. */
const workingHour = (minutes: number) => isVisitingHour(minutes) && (minutes % MINUTES_PER_DAY) / 60 >= HELPER_FROM;
export const helperWorks = (state: Helped, minutes: number) => state.tengguliHelps && tengguliAbout(dayOf(minutes)) && workingHour(minutes);
export const wateringWorks = (state: Watered, minutes: number) => state.nawabulanHelps && nawabulanAbout(dayOf(minutes)) && workingHour(minutes);

/** The times a helper's round comes up, after `from` and up to `to`. */
function* rounds(from: number, to: number) {
  for (let at = (Math.floor(from / HELPER_MINUTES) + 1) * HELPER_MINUTES; at <= to; at += HELPER_MINUTES) yield at;
}

/** The hive Tengguli takes next, or -1. */
export const nextRipe = (state: Apiary) => state.hives.findIndex((hive) => hive.honey > 0);

export function collectByHand<S extends Helped>(state: S, index: number): S {
  const next = collectHoney(state, index);
  if (next === state) return state;
  const { comb, honey } = state.hives[index]!;
  return { ...next, honeyByHand: next.honeyByHand + honey, fine: { ...next.fine, [comb]: next.fine[comb] + honey } };
}

/** One ripe hive at each of Tengguli's rounds between two times. */
export function helperRounds<S extends Helped>(state: S, from: number, to: number): S {
  if (!state.tengguliHelps) return state;
  let next = state;
  for (const at of rounds(from, to)) {
    if (!helperWorks(next, at)) continue;
    const ripe = nextRipe(next);
    if (ripe < 0) break;
    const day = dayOf(at);
    const jars = (next.haul.day === day ? next.haul.jars : 0) + next.hives[ripe]!.honey;
    next = { ...collectHoney(next, ripe), haul: { day, jars } };
  }
  return next;
}

/** Watering a bed nobody has claimed makes it the player's: Nawabulan leaves it alone. */
export function waterByHand<S extends Watered>(state: S, plot: string): S {
  const next = water(state, plot);
  if (next === state) return state;
  const crop = next.plots[plot]!;
  return { ...next, bedsByHand: next.bedsByHand + 1, plots: { ...next.plots, [plot]: { ...crop, by: crop.by ?? 'hand' } } };
}

/** A bed Nawabulan has tended gives ordinary crops; any other gives fine ones. */
export function harvestByHand<S extends Watered>(state: S, plot: string): S {
  const next = harvest(state, plot);
  const crop = state.plots[plot];
  if (next === state || !crop || crop.by === 'helper') return next;
  const { produce } = CROPS[crop.kind].yield;
  return { ...next, fine: { ...next.fine, [crop.kind]: next.fine[crop.kind] + produce } };
}

/** Dry, still growing, and not the player's. */
const dry = (state: Watered) =>
  Object.entries(state.plots)
    .filter(([, crop]) => !crop.watered && crop.by !== 'hand' && crop.stage < CROPS[crop.kind].stages)
    .map(([id]) => id);

const tend = <S extends Watered>(state: S, plot: string): S => {
  const next = water(state, plot);
  return { ...next, plots: { ...next.plots, [plot]: { ...next.plots[plot]!, by: 'helper' } } };
};

/** A few dry beds at each of Nawabulan's rounds. Rain needs no help. */
export function wateringRounds<S extends Watered>(state: S, from: number, to: number): S {
  if (!state.nawabulanHelps) return state;
  let next = state;
  for (const at of rounds(from, to)) {
    const day = dayOf(at);
    if (!wateringWorks(next, at) || weatherOn(day) === 'rain') continue;
    const beds = dry(next).slice(0, BEDS_PER_ROUND);
    if (beds.length === 0) continue;
    const before = next.watering.day === day ? next.watering.beds : 0;
    next = { ...beds.reduce<S>(tend, next), watering: { day, beds: before + beds.length } };
  }
  return next;
}

export interface Milked extends Dairy {
  tingulirCalmed: boolean;
  tingulirHelps: boolean;
  /** Milkings the player has done themselves. */
  milkByHand: number;
  /** What Tingulir milked on the last day it worked. */
  milked: { day: number; milk: number };
  fine: Readonly<Record<FineId, number>>;
}

export interface Dug extends Mine {
  lomborongCalmed: boolean;
  lomborongHelps: boolean;
  /** Ore the player has broken out themselves. */
  oreByHand: number;
  /** What Lomborong dug on the last day it worked. */
  dug: { day: number; ore: number };
  fine: Readonly<Record<FineId, number>>;
}

export const readyToMilk = (state: Milked) => state.tingulirCalmed && !state.tingulirHelps && state.milkByHand >= HELPER_MILKINGS;
export const readyToDig = (state: Dug) => state.lomborongCalmed && !state.lomborongHelps && state.oreByHand >= HELPER_ORE;
export const milkingWorks = (state: Milked, minutes: number) => state.tingulirHelps && tingulirAbout(dayOf(minutes)) && workingHour(minutes);
export const diggingWorks = (state: Dug, minutes: number) => state.lomborongHelps && lomborongAbout(dayOf(minutes)) && workingHour(minutes);

/** The Mossoa waiting to be milked, or -1. */
export const nextFull = (state: Dairy) => state.mossoas.findIndex((mossoa) => mossoa.milkReady);
/** The rock within reach that is ready to break, or -1. */
export const nextSeam = (state: Mine) => state.rocks.findIndex((rock, i) => rock.wait <= 0 && ROCKS[i]!.depth <= state.mineDepth);

export function milkByHand<S extends Milked>(state: S, index: number): S {
  const next = milk(state, index);
  if (next === state) return state;
  return { ...next, milkByHand: next.milkByHand + 1, fine: { ...next.fine, milk: next.fine.milk + 1 } };
}

/** One blow. The piece of ore that the last one frees is the player's own. */
export function strikeByHand<S extends Dug>(state: S, index: number): S {
  const next = strike(state, index);
  if (next === state || next.ore === state.ore) return next;
  const ore: OreId = ROCKS[index]!.ore;
  return { ...next, oreByHand: next.oreByHand + 1, fine: { ...next.fine, [ore]: next.fine[ore] + 1 } };
}

/** One Mossoa at each of Tingulir's rounds. */
export function milkingRounds<S extends Milked>(state: S, from: number, to: number): S {
  if (!state.tingulirHelps) return state;
  let next = state;
  for (const at of rounds(from, to)) {
    if (!milkingWorks(next, at)) continue;
    const full = nextFull(next);
    if (full < 0) break;
    const day = dayOf(at);
    next = { ...milk(next, full), milked: { day, milk: (next.milked.day === day ? next.milked.milk : 0) + 1 } };
  }
  return next;
}

/** One whole rock at each of Lomborong's rounds. */
export function diggingRounds<S extends Dug>(state: S, from: number, to: number): S {
  if (!state.lomborongHelps) return state;
  let next = state;
  for (const at of rounds(from, to)) {
    if (!diggingWorks(next, at)) continue;
    const seam = nextSeam(next);
    if (seam < 0) break;
    const { ore } = ROCKS[seam]!;
    const day = dayOf(at);
    next = {
      ...next,
      ore: { ...next.ore, [ore]: next.ore[ore] + 1 },
      rocks: next.rocks.map((rock, i) => (i === seam ? { hits: 0, wait: ORE_REGROW_MINUTES } : rock)),
      dug: { day, ore: (next.dug.day === day ? next.dug.ore : 0) + 1 },
    };
  }
  return next;
}
