/** Hives fill over time. Flowers double the harvest and flavour it. Pure functions. */
import { FLOWER_MINUTES, HIVE_MINUTES } from '../content/balance';
import { FLOWERS, type FlowerId, type HoneyId } from '../content/honey';

export interface Hive {
  /** Game minutes towards the next comb. */
  progress: number;
  /** Ready to collect. The bees wait until it is taken. */
  honey: number;
  /** What the ready honey is. */
  comb: HoneyId;
  /** What is planted beside the hive, while it lasts. */
  flower: FlowerId | null;
  /** Game minutes the flowers have left. */
  flowers: number;
}

export interface Apiary {
  hives: readonly Hive[];
  honey: Readonly<Record<HoneyId, number>>;
  /** Flowers ever planted, so that orders only ask for honey the player knows. */
  flowersTried: readonly FlowerId[];
  money: number;
}

export const emptyHive: Hive = { progress: 0, honey: 0, comb: 'wild', flower: null, flowers: 0 };

function fill(hive: Hive, minutes: number, pace: number): Hive {
  const flowers = Math.max(0, hive.flowers - minutes);
  const next = { ...hive, flowers, flower: flowers > 0 ? hive.flower : null };
  if (hive.honey > 0) return next;
  const progress = hive.progress + minutes * pace;
  if (progress < HIVE_MINUTES) return { ...next, progress };
  const flowering = hive.flowers > 0 && hive.flower;
  return { ...next, progress: 0, honey: flowering ? 2 : 1, comb: flowering || 'wild' };
}

/** `pace` speeds the bees up; flowers still last as long as they would. */
export const growHives = <S extends Apiary>(state: S, minutes: number, pace = 1): S => ({
  ...state,
  hives: state.hives.map((hive) => fill(hive, minutes, pace)),
});

const replace = (hives: readonly Hive[], index: number, hive: Hive) => hives.map((h, i) => (i === index ? hive : h));

export function collectHoney<S extends Apiary>(state: S, index: number): S {
  const hive = state.hives[index];
  if (!hive || hive.honey === 0) return state;
  const honey = { ...state.honey, [hive.comb]: state.honey[hive.comb] + hive.honey };
  return { ...state, honey, hives: replace(state.hives, index, { ...hive, honey: 0 }) };
}

export function plantFlowers<S extends Apiary>(state: S, index: number, flower: FlowerId): S {
  const hive = state.hives[index];
  const { price } = FLOWERS[flower];
  if (!hive || hive.flowers > 0 || state.money < price) return state;
  return {
    ...state,
    money: state.money - price,
    flowersTried: state.flowersTried.includes(flower) ? state.flowersTried : [...state.flowersTried, flower],
    hives: replace(state.hives, index, { ...hive, flower, flowers: FLOWER_MINUTES }),
  };
}
