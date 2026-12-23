import { describe, expect, it } from 'vitest';
import { GUESTS, pickGuests } from './guests';

describe('title screen guests', () => {
  it('picks two different ones, whatever the dice say', () => {
    for (const roll of [0, 0.3, 0.6, 0.999]) {
      const picked = pickGuests(() => roll);
      expect(new Set(picked.map((g) => g.name)).size).toBe(2);
    }
  });

  it('copes with only one', () => {
    expect(pickGuests(() => 0.5, GUESTS.slice(0, 1))).toHaveLength(1);
  });
});
