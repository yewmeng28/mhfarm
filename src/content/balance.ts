/** Tuning values for care and orders. Starting points, not final balance. */
/** In the order they arrive: the farm starts with the first four. */
export const HEN_NAMES = ['Mochi', 'Kiku', 'Azuki', 'Momo', 'Pulut', 'Sago', 'Ubi', 'Kacang'];
export const START_HENS = 4;
export const MAX_HENS = HEN_NAMES.length;
export const HEN_PRICE = 150;
export const MAX_MOSSOAS = 2;
export const MOSSOA_PRICE = 600;
export const START_HAPPINESS = 60;
/** Unhappy hens stop laying until cared for. They are never lost. */
export const LAYING_HAPPINESS = 30;
export const MAX_NEST_EGGS = 16;

export const START_MONEY = 90;
export const START_FERTILISER = 2;
export const FERTILISER_PRICE = 30;

/** Orders open at once. A delivered or missed one is replaced straight away. */
export const MAX_ORDERS = 3;
export const MAX_TRUST = 5;
/** Trust earns better orders. `extra` adds to the quantity, `rate` multiplies the pay. */
export const TRUST_TIERS = [
  { name: 'Newcomer', from: 0, extra: 0, rate: 1 },
  { name: 'Trusted', from: 2, extra: 1, rate: 1.25 },
  { name: 'Favourite', from: 4, extra: 2, rate: 1.5 },
];
export const URGENT_MINUTES = 6 * 60;
export const PRICES = { egg: 20, fish: 30, milk: 70 };

export const START_HIVES = 2;
export const MAX_HIVES = 6;
/** Price of the third hive, the fourth, and so on. */
export const HIVE_PRICES = [150, 220, 300, 400];
/** Price of the second and third pier lengths, and of the second and third mine depths. */
export const PIER_PRICES = [300, 600];
export const DIG_PRICES = [300, 600];
export const MAX_LEVEL = 3;
/** Fish to be had in a day, by pier length. */
export const FISH_PER_DAY = [6, 8, 10];
/** Extra fish about on a rainy day. */
export const RAIN_FISH = 3;
/** Blows to break a rock, and game minutes before it can be mined again. */
export const ORE_HITS = 3;
export const ORE_REGROW_MINUTES = 12 * 60;
export const HIVE_MINUTES = 12 * 60;
export const FLOWER_MINUTES = 3 * 24 * 60;


/** Befriended helpers do a round of work this often, from this hour: the early morning is the player's. */
export const HELPER_MINUTES = 30;
export const HELPER_FROM = 9;
