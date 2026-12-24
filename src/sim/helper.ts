/**
 * Befriended monsters as helpers. Each learns a chore by watching the player, then does it on the
 * days it visits: Tengguli gathers honey, Nawabulan waters the beds. What the player gathers or
 * grows without them is "fine". No Phaser imports.
 */
import { HELPER_FROM, HELPER_MINUTES } from '../content/balance';
import { CROPS } from '../content/crops';
import type { FineId } from '../content/fine';
import { BEDS_PER_ROUND, HELPER_BEDS } from '../content/nawabulan';
import { HELPER_JARS } from '../content/tengguli';
import { collectHoney, type Apiary } from './apiary';
import { MINUTES_PER_DAY } from './clock';
import { dayOf, nawabulanAbout, tengguliAbout, weatherOn } from './daily';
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
