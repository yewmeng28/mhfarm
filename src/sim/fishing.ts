/** Cast, wait, one well-timed pull. Pure; randomness is passed in. */
import { FISH, type Fish } from '../content/fish';
import type { BaitId } from '../content/shop';
export type { Fish };

/** These are bought on the spot by a passing angler; the others are kept for orders. */
export const SALE_PRICES: Partial<Record<Fish, number>> = { 'Giant Gourami': 35, 'Marble Goby': 80, 'Golden Carp': 60 };

/** Chances of the bigger fish by pier length: [Giant Gourami, Marble Goby]. */
const DEEP: Record<number, [number, number]> = { 1: [0, 0], 2: [0.4, 0], 3: [0.3, 0.3] };

export type Bait = 'none' | BaitId;

export type Fishing =
  | { phase: 'idle' }
  | { phase: 'casting'; left: number; wait: number; bait: Bait }
  | { phase: 'waiting' | 'bite'; left: number; bait: Bait }
  | { phase: 'missed'; left: number }
  | { phase: 'caught'; left: number; fish: Fish; size: number };

/** How long until a bite, [shortest, spread], and the chance it is a Golden Carp. */
const EFFECTS: Record<Bait, { wait: [number, number]; golden: number }> = {
  none: { wait: [3, 5], golden: 0.05 },
  worm: { wait: [1, 2], golden: 0.1 },
  glow: { wait: [2, 3], golden: 0.4 },
};

/** Winding back and throwing the line out. */
export const CAST_SECONDS = 0.9;
export const BITE_SECONDS = 1.4;
export const RESULT_SECONDS = 2;
export const IDLE: Fishing = { phase: 'idle' };

export function cast(random: () => number, bait: Bait = 'none'): Fishing {
  const [shortest, spread] = EFFECTS[bait].wait;
  return { phase: 'casting', left: CAST_SECONDS, wait: shortest + random() * spread, bait };
}

export function step(fishing: Fishing, seconds: number): Fishing {
  if (fishing.phase === 'idle') return fishing;
  const left = fishing.left - seconds;
  if (left > 0) return { ...fishing, left };
  if (fishing.phase === 'casting') return { phase: 'waiting', left: fishing.wait, bait: fishing.bait };
  if (fishing.phase === 'waiting') return { phase: 'bite', left: BITE_SECONDS, bait: fishing.bait };
  if (fishing.phase === 'bite') return { phase: 'missed', left: RESULT_SECONDS };
  return IDLE;
}

/** `stirring`: the news says Golden Carp are about. */
export function reel(fishing: Fishing, random: () => number, pier = 1, stirring = false): Fishing {
  if (fishing.phase !== 'bite') return fishing;
  const roll = random();
  const golden = Math.max(EFFECTS[fishing.bait].golden, stirring ? 0.25 : 0);
  // Golden Carp first, then whatever the deeper water adds, then the everyday two.
  const [gourami, goby] = DEEP[pier]!;
  const rest = (roll - golden) / (1 - golden);
  const fish: Fish =
    roll < golden ? 'Golden Carp'
    : rest < goby ? 'Marble Goby'
    : rest < goby + gourami ? 'Giant Gourami'
    : rest < (1 + goby + gourami) / 2 ? 'Snakehead'
    : 'Catfish';
  const [min, max] = FISH[fish].size;
  return { phase: 'caught', left: RESULT_SECONDS, fish, size: Math.round(min + random() * (max - min)) };
}
