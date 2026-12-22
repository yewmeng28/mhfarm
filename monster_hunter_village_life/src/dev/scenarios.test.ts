import { describe, expect, it } from 'vitest';
import { parseSave, serialize } from '../persistence/saveData';
import { SCENARIOS } from './scenarios';

describe('dev scenarios', () => {
  it.each(SCENARIOS)('$id is a valid game', ({ state }) => {
    expect(() => parseSave(serialize(state(), 0))).not.toThrow();
  });
});
