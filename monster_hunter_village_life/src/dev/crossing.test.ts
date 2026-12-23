import { describe, expect, it } from 'vitest';
import { AREAS } from '../content/areas';
import { TILE } from '../content/farmArt';
import { BANK, BANK_ROW, comeAshore, progress, returnToWater, type Step } from './crossing';

const floating = { x: 384, y: 170 };
const standing = { x: 100, y: 230 };

describe('the serpent’s crossing', () => {
  it.each([
    ['ashore', comeAshore(floating)],
    ['back', returnToWater(standing, floating)],
  ])('%s: moves without any jump', (_, steps: Step[]) => {
    for (let i = 1; i < steps.length; i++) expect(steps[i]!.from).toEqual(steps[i - 1]!.to);
    const total = steps.reduce((sum, s) => sum + s.seconds, 0);
    let last = progress(steps, 0)!.at;
    for (let t = 0.05; t < total; t += 0.05) {
      const { at } = progress(steps, t)!;
      expect(Math.hypot(at.x - last.x, at.y - last.y), `at ${t.toFixed(2)}s`).toBeLessThan(8);
      last = at;
    }
    expect(progress(steps, total + 0.01)).toBeNull();
  });

  it('dives before it travels, and surfaces after', () => {
    expect(comeAshore(floating).map((s) => s.kind)).toEqual(['dive', 'under', 'climb']);
    expect(returnToWater(standing, floating).map((s) => s.kind)).toEqual(['walk', 'enter', 'under', 'surface']);
  });

  it('crosses at the water’s edge on the lake map', () => {
    const row = AREAS.stream.map.ground[Math.floor(BANK_ROW / TILE)]!;
    expect(Math.abs(row.indexOf('w') * TILE - BANK)).toBeLessThan(TILE);
  });
});
