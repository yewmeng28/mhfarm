/** Cast, wait, one well-timed pull. Pure; randomness is passed in. */
import type { BaitId } from '../content/shop';
export type Fish = 'Snakehead' | 'Catfish' | 'Golden Carp';

export type Bait = 'none' | BaitId;

export type Fishing =
  | { phase: 'idle' }
  | { phase: 'waiting' | 'bite'; left: number; bait: Bait }
  | { phase: 'missed'; left: number }
  | { phase: 'caught'; left: number; fish: Fish };

/** How long until a bite, [shortest, spread], and the chance it is a Golden Carp. */
const EFFECTS: Record<Bait, { wait: [number, number]; golden: number }> = {
  none: { wait: [3, 5], golden: 0.05 },
  worm: { wait: [1, 2], golden: 0.1 },
  glow: { wait: [2, 3], golden: 0.4 },
};

export const BITE_SECONDS = 1.4;
const RESULT_SECONDS = 2;
export const IDLE: Fishing = { phase: 'idle' };

export function cast(random: () => number, bait: Bait = 'none'): Fishing {
  const [shortest, spread] = EFFECTS[bait].wait;
  return { phase: 'waiting', left: shortest + random() * spread, bait };
}

export function step(fishing: Fishing, seconds: number): Fishing {
  if (fishing.phase === 'idle') return fishing;
  const left = fishing.left - seconds;
  if (left > 0) return { ...fishing, left };
  if (fishing.phase === 'waiting') return { phase: 'bite', left: BITE_SECONDS, bait: fishing.bait };
  if (fishing.phase === 'bite') return { phase: 'missed', left: RESULT_SECONDS };
  return IDLE;
}

export function reel(fishing: Fishing, random: () => number): Fishing {
  if (fishing.phase !== 'bite') return fishing;
  const roll = random();
  const { golden } = EFFECTS[fishing.bait];
  const fish: Fish = roll < golden ? 'Golden Carp' : roll < golden + (1 - golden) / 2 ? 'Snakehead' : 'Catfish';
  return { phase: 'caught', left: RESULT_SECONDS, fish };
}
