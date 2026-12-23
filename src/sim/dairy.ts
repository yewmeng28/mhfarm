/** Mossoa care and milking. Pure functions. Neglect lowers happiness and stops milk; nothing dies. */
import { LAYING_HAPPINESS, START_HAPPINESS } from '../content/balance';

export interface Mossoa {
  /** 0 to 100. */
  happiness: number;
  fed: boolean;
  brushed: boolean;
  /** One milking is waiting; it does not pile up. */
  milkReady: boolean;
}

export interface Dairy {
  /** The herd. It has its first animal from the start, waiting for the pasture. */
  mossoas: readonly Mossoa[];
  milk: number;
}

export const newMossoa = (): Mossoa => ({ happiness: START_HAPPINESS, fed: false, brushed: false, milkReady: false });

const clamp = (value: number) => Math.min(100, Math.max(0, value));
const change = <S extends Dairy>(state: S, index: number, mossoa: Partial<Mossoa>): S => ({
  ...state,
  mossoas: state.mossoas.map((m, i) => (i === index ? { ...m, ...mossoa } : m)),
});

/** One trough feeds the whole herd. */
export function fillTrough<S extends Dairy>(state: S): S {
  return state.mossoas.every((m) => m.fed) ? state : { ...state, mossoas: state.mossoas.map((m) => ({ ...m, fed: true })) };
}

export function brush<S extends Dairy>(state: S, index: number): S {
  const mossoa = state.mossoas[index];
  return !mossoa || mossoa.brushed ? state : change(state, index, { brushed: true, happiness: clamp(mossoa.happiness + 5) });
}

export function milk<S extends Dairy>(state: S, index: number): S {
  return state.mossoas[index]?.milkReady ? { ...change(state, index, { milkReady: false }), milk: state.milk + 1 } : state;
}

/** The morning routine. Time spent away from the game is never held against the player. */
export function newDay<S extends Dairy>(state: S, away: boolean): S {
  return {
    ...state,
    mossoas: state.mossoas.map(({ fed, happiness, milkReady }) => ({
      happiness: clamp(happiness + (fed ? 10 : away ? 0 : -15)),
      fed: false,
      brushed: false,
      milkReady: milkReady || (fed && happiness >= LAYING_HAPPINESS),
    })),
  };
}
