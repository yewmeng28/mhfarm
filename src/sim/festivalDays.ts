/** Which days the festivals fall on, counted from the end of the village's projects. No Phaser imports. */
import { CYCLE_DAYS, FESTIVAL_IDS, FIRST_NOTICE, NOTICE_DAYS, OPEN_DAYS, type FestivalId } from '../content/festival';

export interface Festivity {
  /** Counted from the first one held. */
  n: number;
  id: FestivalId;
  phase: 'notice' | 'open';
  /** The first and last days it is open. */
  opens: number;
  closes: number;
}

/** The festival being announced or held on a day, if there is one. */
export function festivalOn(from: number, day: number): Festivity | null {
  const since = day - from - FIRST_NOTICE;
  if (from < 1 || since < 0 || since % CYCLE_DAYS >= NOTICE_DAYS + OPEN_DAYS) return null;
  const n = Math.floor(since / CYCLE_DAYS);
  const opens = from + FIRST_NOTICE + n * CYCLE_DAYS + NOTICE_DAYS;
  return { n, id: FESTIVAL_IDS[n % FESTIVAL_IDS.length]!, phase: day < opens ? 'notice' : 'open', opens, closes: opens + OPEN_DAYS - 1 };
}

/** When the next one will be announced. */
export function nextNotice(from: number, day: number): number {
  const first = from + FIRST_NOTICE;
  return day < first ? first : first + (Math.floor((day - first) / CYCLE_DAYS) + 1) * CYCLE_DAYS;
}
