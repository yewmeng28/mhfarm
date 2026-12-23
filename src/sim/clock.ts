/** In-game time, counted in minutes since 00:00 on day 1. */
export const MINUTES_PER_DAY = 24 * 60;
/** One game minute per real second makes a day last 24 real minutes (GDD 4.1: 20–30). */
export const GAME_MINUTES_PER_SECOND = 1;
export const START_MINUTES = 6 * 60;

/** 06:00 today if it is earlier than that, otherwise 06:00 tomorrow. */
export function nextMorning(minutes: number): number {
  const today = Math.floor(minutes / MINUTES_PER_DAY) * MINUTES_PER_DAY + START_MINUTES;
  return minutes < today ? today : today + MINUTES_PER_DAY;
}

/** How many times 06:00 is reached going from one moment to a later one. */
export function morningsBetween(from: number, to: number): number {
  const count = (minutes: number) => Math.floor((minutes - START_MINUTES) / MINUTES_PER_DAY);
  return count(to) - count(from);
}

export function formatTime(minutes: number): string {
  const whole = Math.floor(minutes);
  const day = Math.floor(whole / MINUTES_PER_DAY) + 1;
  const hour = Math.floor((whole % MINUTES_PER_DAY) / 60);
  const minute = whole % 60;
  return `Day ${day} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
