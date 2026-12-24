/**
 * Tengguli as a helper: it learns the work by watching the player, then gathers honey on the days
 * it visits. What the player gathers themselves is "fine". No Phaser imports.
 */
import { HELPER_FROM, HELPER_JARS, HELPER_MINUTES } from '../content/tengguli';
import type { HoneyId } from '../content/honey';
import { collectHoney, type Apiary } from './apiary';
import { MINUTES_PER_DAY } from './clock';
import { dayOf, tengguliAbout } from './daily';
import { isVisitingHour } from './visitor';

export interface Helped extends Apiary {
  /** Tengguli has taken a gift and become a friend. */
  tengguliCalmed: boolean;
  /** It has taken a second one, and works the hives. */
  tengguliHelps: boolean;
  /** Jars the player has collected themselves. */
  honeyByHand: number;
  /** How much of each honey in stock the player gathered. */
  fine: Readonly<Record<HoneyId, number>>;
  /** What the helper brought in on the last day it worked. */
  haul: { day: number; jars: number };
}

/** It has seen enough of the player's work to take it on. */
export const readyToHelp = (state: Helped) => state.tengguliCalmed && !state.tengguliHelps && state.honeyByHand >= HELPER_JARS;

/** The hive the helper takes next, or -1. */
export const nextRipe = (state: Apiary) => state.hives.findIndex((hive) => hive.honey > 0);

export const helperWorks = (state: Helped, minutes: number) =>
  state.tengguliHelps && tengguliAbout(dayOf(minutes)) && isVisitingHour(minutes) && (minutes % MINUTES_PER_DAY) / 60 >= HELPER_FROM;

export function collectByHand<S extends Helped>(state: S, index: number): S {
  const next = collectHoney(state, index);
  if (next === state) return state;
  const { comb, honey } = state.hives[index]!;
  return { ...next, honeyByHand: next.honeyByHand + honey, fine: { ...next.fine, [comb]: next.fine[comb] + honey } };
}

/** One ripe hive at each of the helper's rounds between two times. */
export function helperRounds<S extends Helped>(state: S, from: number, to: number): S {
  if (!state.tengguliHelps) return state;
  let next = state;
  for (let at = (Math.floor(from / HELPER_MINUTES) + 1) * HELPER_MINUTES; at <= to; at += HELPER_MINUTES) {
    if (!helperWorks(next, at)) continue;
    const ripe = nextRipe(next);
    if (ripe < 0) break;
    const day = dayOf(at);
    const jars = (next.haul.day === day ? next.haul.jars : 0) + next.hives[ripe]!.honey;
    next = { ...collectHoney(next, ripe), haul: { day, jars } };
  }
  return next;
}
