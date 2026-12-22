/** Hen care. Pure functions. Neglect lowers happiness and stops eggs; nothing dies. */
import { LAYING_HAPPINESS, MAX_NEST_EGGS } from '../content/balance';

export interface Hen {
  name: string;
  /** 0 to 100. */
  happiness: number;
  petted: boolean;
}

export interface CoopState {
  hens: readonly Hen[];
  fedToday: boolean;
  penDirty: boolean;
  /** Laid and waiting to be collected. */
  nestEggs: number;
  eggs: number;
  fertiliser: number;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function pet<S extends CoopState>(state: S, index: number): S {
  const hen = state.hens[index];
  if (!hen || hen.petted) return state;
  const hens = state.hens.map((h, i) => (i === index ? { ...h, petted: true, happiness: clamp(h.happiness + 5) } : h));
  return { ...state, hens };
}

export function feed<S extends CoopState>(state: S): S {
  return state.fedToday ? state : { ...state, fedToday: true };
}

/** Cleaning the pen yields fertiliser. */
export function clean<S extends CoopState>(state: S): S {
  return state.penDirty ? { ...state, penDirty: false, fertiliser: state.fertiliser + 1 } : state;
}

export function collectEgg<S extends CoopState>(state: S): S {
  return state.nestEggs > 0 ? { ...state, nestEggs: state.nestEggs - 1, eggs: state.eggs + 1 } : state;
}

/** The morning routine. Time spent away from the game is never held against the player. */
export function newDay<S extends CoopState>(state: S, away: boolean): S {
  const fed = state.fedToday;
  const change = (fed ? 10 : away ? 0 : -15) + (state.penDirty && !away ? -3 : 0);
  const laid = fed ? state.hens.filter((h) => h.happiness >= LAYING_HAPPINESS).length : 0;
  return {
    ...state,
    hens: state.hens.map((h) => ({ ...h, petted: false, happiness: clamp(h.happiness + change) })),
    fedToday: false,
    penDirty: true,
    nestEggs: Math.min(MAX_NEST_EGGS, state.nestEggs + laid),
  };
}
