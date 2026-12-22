/** Frame sizes of the animal sheets written by tools/art/generate.mjs. */
export const ANIMAL_SHEETS = {
  hen: { frameWidth: 16, frameHeight: 16, columns: 3 },
  duck: { frameWidth: 16, frameHeight: 14, columns: 2 },
  butterfly: { frameWidth: 10, frameHeight: 8, columns: 2 },
  cat: { frameWidth: 18, frameHeight: 14, columns: 2 },
} as const;
