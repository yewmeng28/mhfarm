/** Frame sizes of the animal sheets written by tools/art/generate.mjs. */
export const ANIMAL_SHEETS = {
  hen: { frameWidth: 21, frameHeight: 19, columns: 3 },
  mossoa: { frameWidth: 52, frameHeight: 40, columns: 6 },
  duck: { frameWidth: 16, frameHeight: 14, columns: 2 },
  butterfly: { frameWidth: 10, frameHeight: 8, columns: 2 },
  cat: { frameWidth: 18, frameHeight: 14, columns: 2 },
  bee: { frameWidth: 8, frameHeight: 8, columns: 2 },
  hive: { frameWidth: 24, frameHeight: 30, columns: 3 },
  // Festival keepsakes: plain, then gilded.
  'keepsake-supper': { frameWidth: 20, frameHeight: 24, columns: 2 },
  'keepsake-honey': { frameWidth: 20, frameHeight: 24, columns: 2 },
  'keepsake-lantern': { frameWidth: 236, frameHeight: 26, columns: 2 },
  ore: { frameWidth: 24, frameHeight: 22, columns: 11 },
  fish: { frameWidth: 32, frameHeight: 18, columns: 5 },
  'fish-shadow': { frameWidth: 18, frameHeight: 9, columns: 2 },
  flame: { frameWidth: 14, frameHeight: 12, columns: 3 },
  steam: { frameWidth: 14, frameHeight: 22, columns: 4 },
  ripple: { frameWidth: 14, frameHeight: 5, columns: 4 },
  cart: { frameWidth: 24, frameHeight: 24, columns: 4 },
  plank: { frameWidth: 16, frameHeight: 20, columns: 2 },
  flowerbed: { frameWidth: 32, frameHeight: 16, columns: 4 },
  bobber: { frameWidth: 12, frameHeight: 16, columns: 2 },
} as const;
