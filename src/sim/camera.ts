/** How much of the world to show on a screen of a given size. No Phaser imports. */
import type { Rect } from './movement';

/** Aim for about this many map pixels along the screen's shorter side. */
const SHORT_SIDE = 240;

export function cameraFor(width: number, height: number, map: Rect): { zoom: number; bounds: Rect } {
  // Whole numbers keep the pixel art square.
  const zoom = Math.max(2, Math.round(Math.min(width, height) / SHORT_SIDE));
  // On an axis where the screen shows more than the farm, centre the farm.
  const viewWidth = Math.max(map.width, width / zoom);
  const viewHeight = Math.max(map.height, height / zoom);
  return {
    zoom,
    bounds: {
      x: map.x - (viewWidth - map.width) / 2,
      y: map.y - (viewHeight - map.height) / 2,
      width: viewWidth,
      height: viewHeight,
    },
  };
}
