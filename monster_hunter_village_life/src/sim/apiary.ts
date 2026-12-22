/** Hives fill over time; flowers beside them double the next harvest. Pure functions. */
import { FLOWER_MINUTES, FLOWER_PRICE, HIVE_MINUTES } from '../content/balance';

export interface Hive {
  /** Game minutes towards the next comb. */
  progress: number;
  /** Ready to collect. The bees wait until it is taken. */
  honey: number;
  /** Game minutes the flowers have left. */
  flowers: number;
}

export interface Apiary {
  hives: readonly Hive[];
  honey: number;
  money: number;
}

export const emptyHive: Hive = { progress: 0, honey: 0, flowers: 0 };

function fill(hive: Hive, minutes: number): Hive {
  const flowers = Math.max(0, hive.flowers - minutes);
  if (hive.honey > 0) return { ...hive, flowers };
  const progress = hive.progress + minutes;
  if (progress < HIVE_MINUTES) return { ...hive, flowers, progress };
  return { flowers, progress: 0, honey: hive.flowers > 0 ? 2 : 1 };
}

export const growHives = <S extends Apiary>(state: S, minutes: number): S => ({
  ...state,
  hives: state.hives.map((hive) => fill(hive, minutes)),
});

const replace = (hives: readonly Hive[], index: number, hive: Hive) => hives.map((h, i) => (i === index ? hive : h));

export function collectHoney<S extends Apiary>(state: S, index: number): S {
  const hive = state.hives[index];
  if (!hive || hive.honey === 0) return state;
  return { ...state, honey: state.honey + hive.honey, hives: replace(state.hives, index, { ...hive, honey: 0 }) };
}

export function plantFlowers<S extends Apiary>(state: S, index: number): S {
  const hive = state.hives[index];
  if (!hive || hive.flowers > 0 || state.money < FLOWER_PRICE) return state;
  return {
    ...state,
    money: state.money - FLOWER_PRICE,
    hives: replace(state.hives, index, { ...hive, flowers: FLOWER_MINUTES }),
  };
}
