/** In-game time, counted in minutes since 00:00 on day 1. */
export const MINUTES_PER_DAY = 24 * 60;
/** One game minute per real second makes a day last 24 real minutes (GDD 4.1: 20–30). */
export const GAME_MINUTES_PER_SECOND = 1;
export const START_MINUTES = 6 * 60;

export function formatTime(minutes: number): string {
  const whole = Math.floor(minutes);
  const day = Math.floor(whole / MINUTES_PER_DAY) + 1;
  const hour = Math.floor((whole % MINUTES_PER_DAY) / 60);
  const minute = whole % 60;
  return `Day ${day} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
