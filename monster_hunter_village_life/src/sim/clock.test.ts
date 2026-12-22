import { describe, expect, it } from 'vitest';
import { formatTime, MINUTES_PER_DAY, START_MINUTES } from './clock';

describe('clock', () => {
  it('shows day and time', () => {
    expect(formatTime(START_MINUTES)).toBe('Day 1 06:00');
    expect(formatTime(MINUTES_PER_DAY + 65.9)).toBe('Day 2 01:05');
  });
});
