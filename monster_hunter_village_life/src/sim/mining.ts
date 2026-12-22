/** Break a rock in a few blows; it can be mined again later. Pure functions. */
import { ORE_HITS, ORE_REGROW_MINUTES } from '../content/balance';
import { ROCKS, type OreId } from '../content/mine';

export interface Rock {
  hits: number;
  /** Game minutes until it can be mined again. */
  wait: number;
}

export interface Mine {
  mineDepth: number;
  rocks: readonly Rock[];
  ore: Readonly<Record<OreId, number>>;
}

export const freshRock: Rock = { hits: 0, wait: 0 };

const replace = (rocks: readonly Rock[], index: number, rock: Rock) => rocks.map((r, i) => (i === index ? rock : r));

export function strike<S extends Mine>(state: S, index: number): S {
  const rock = state.rocks[index];
  const seam = ROCKS[index];
  if (!rock || !seam || seam.depth > state.mineDepth || rock.wait > 0) return state;
  if (rock.hits + 1 < ORE_HITS) return { ...state, rocks: replace(state.rocks, index, { ...rock, hits: rock.hits + 1 }) };
  return {
    ...state,
    ore: { ...state.ore, [seam.ore]: state.ore[seam.ore] + 1 },
    rocks: replace(state.rocks, index, { hits: 0, wait: ORE_REGROW_MINUTES }),
  };
}

export function settle<S extends Mine>(state: S, minutes: number): S {
  if (!state.rocks.some((rock) => rock.wait > 0)) return state;
  return { ...state, rocks: state.rocks.map((rock) => ({ ...rock, wait: Math.max(0, rock.wait - minutes) })) };
}
