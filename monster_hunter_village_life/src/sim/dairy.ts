/** Mossoa care and milking. Pure functions. Neglect lowers happiness and stops milk; nothing dies. */
import { LAYING_HAPPINESS } from '../content/balance';

export interface Mossoa {
  /** 0 to 100. */
  happiness: number;
  fed: boolean;
  brushed: boolean;
  /** One milking is waiting; it does not pile up. */
  milkReady: boolean;
}

export interface Dairy {
  mossoa: Mossoa;
  milk: number;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));
const change = <S extends Dairy>(state: S, mossoa: Partial<Mossoa>): S => ({ ...state, mossoa: { ...state.mossoa, ...mossoa } });

export function fillTrough<S extends Dairy>(state: S): S {
  return state.mossoa.fed ? state : change(state, { fed: true });
}

export function brush<S extends Dairy>(state: S): S {
  const { brushed, happiness } = state.mossoa;
  return brushed ? state : change(state, { brushed: true, happiness: clamp(happiness + 5) });
}

export function milk<S extends Dairy>(state: S): S {
  return state.mossoa.milkReady ? { ...change(state, { milkReady: false }), milk: state.milk + 1 } : state;
}

/** The morning routine. Time spent away from the game is never held against the player. */
export function newDay<S extends Dairy>(state: S, away: boolean): S {
  const { fed, happiness, milkReady } = state.mossoa;
  return change(state, {
    happiness: clamp(happiness + (fed ? 10 : away ? 0 : -15)),
    fed: false,
    brushed: false,
    milkReady: milkReady || (fed && happiness >= LAYING_HAPPINESS),
  });
}
