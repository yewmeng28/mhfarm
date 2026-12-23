/** The monsters that peek in on the title screen. Add new ones to this list. */
import nawabulan from '../../assets/monsters/nawabulan-land.png';
import tengguli from '../../assets/monsters/tengguli.png';

export interface Guest {
  name: string;
  /** A sprite sheet; its first frame is the calm pose, facing left. */
  sheet: string;
}

export const GUESTS: Guest[] = [
  { name: 'Tengguli', sheet: tengguli },
  { name: 'Nawabulan', sheet: nawabulan },
];

/** Two different guests at random, for the left and right corners. */
export function pickGuests(random: () => number, from: Guest[] = GUESTS): Guest[] {
  const pool = [...from];
  return Array.from({ length: Math.min(2, pool.length) }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]!);
}
