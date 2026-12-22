import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { farmMap, farmTiles, TILE } from './farmArt';

const file = (path: string) => readFileSync(new URL(`../assets/${path}`, import.meta.url));

describe('farm art', () => {
  const width = farmMap.ground[0]!.length;
  const height = farmMap.ground.length;

  it('has a rectangular map using known ground types', () => {
    for (const row of farmMap.ground) {
      expect(row).toHaveLength(width);
      expect(row).toMatch(/^[gps]+$/);
    }
  });

  it('has a ground image the size of the map', () => {
    const png = file('tilesets/farm-ground.png');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width * TILE, height * TILE]);
  });

  it('only places tiles that exist, inside the map', () => {
    const frames = file('tilesets/farm-tiles.png').readUInt32BE(16) / TILE;
    for (const { frame, x, y } of farmTiles()) {
      expect(frame).toBeGreaterThanOrEqual(0);
      expect(frame).toBeLessThan(frames);
      expect(x >= 0 && x < width && y >= 0 && y < height).toBe(true);
    }
  });

  it('has a sprite file for every object', () => {
    for (const { key } of [...farmMap.objects, { key: 'farmer' }]) expect(() => file(`sprites/${key}.png`)).not.toThrow();
  });
});
