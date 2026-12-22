import { describe, expect, it } from 'vitest';
import { farmMap } from '../content/farmArt';
import { farmBounds } from '../content/farmCollision';
import { cameraFor } from './camera';

const SCREENS = {
  'small phone': [360, 640],
  phone: [390, 844],
  'phone sideways': [844, 390],
  tablet: [768, 1024],
  laptop: [1280, 700],
  'full HD': [1920, 960],
  ultrawide: [3440, 1340],
  '4K': [3840, 2000],
} as const;

describe('camera', () => {
  it.each(Object.entries(SCREENS))('never shows past the painted ground: %s', (_name, [width, height]) => {
    const { bounds } = cameraFor(width, height, farmBounds);
    expect(bounds.x).toBeGreaterThanOrEqual(-farmMap.margin);
    expect(bounds.y).toBeGreaterThanOrEqual(-farmMap.margin);
  });

  it('keeps enough of the farm in view on a phone', () => {
    const { zoom } = cameraFor(390, 844, farmBounds);
    expect(390 / zoom).toBeGreaterThanOrEqual(12 * 16);
  });
});
