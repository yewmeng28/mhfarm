/** Cast, wait, one well-timed pull. Pure; randomness is passed in. */
export type Fish = 'Sushifish' | 'Pin Tuna' | 'Goldenfish';

export type Fishing =
  | { phase: 'idle' }
  | { phase: 'waiting' | 'bite' | 'missed'; left: number }
  | { phase: 'caught'; left: number; fish: Fish };

export const BITE_SECONDS = 1.4;
const RESULT_SECONDS = 2;
export const IDLE: Fishing = { phase: 'idle' };

export const cast = (random: () => number): Fishing => ({ phase: 'waiting', left: 2 + random() * 4 });

export function step(fishing: Fishing, seconds: number): Fishing {
  if (fishing.phase === 'idle') return fishing;
  const left = fishing.left - seconds;
  if (left > 0) return { ...fishing, left };
  if (fishing.phase === 'waiting') return { phase: 'bite', left: BITE_SECONDS };
  if (fishing.phase === 'bite') return { phase: 'missed', left: RESULT_SECONDS };
  return IDLE;
}

export function reel(fishing: Fishing, random: () => number): Fishing {
  if (fishing.phase !== 'bite') return fishing;
  const roll = random();
  const fish: Fish = roll < 0.1 ? 'Goldenfish' : roll < 0.6 ? 'Sushifish' : 'Pin Tuna';
  return { phase: 'caught', left: RESULT_SECONDS, fish };
}
