/** What the shed sells, besides seeds (see crops.ts). */
export const BAIT_IDS = ['worm', 'glow'] as const;
export type BaitId = (typeof BAIT_IDS)[number];

export const BAITS: Record<BaitId, { name: string; price: number; effect: string }> = {
  worm: { name: 'Worm bait', price: 5, effect: 'Fish bite much sooner' },
  glow: { name: 'Glow bait', price: 15, effect: 'Golden Carp bite far more often' },
};

/** New areas, in the order they open up. Ids match the area ids. */
export const EXPANSION_IDS = ['grove', 'pasture', 'stream', 'mine'] as const;
export type ExpansionId = (typeof EXPANSION_IDS)[number];

interface Expansion {
  name: string;
  /** What the deed to the land is called at the shed. */
  deed: string;
  effect: string;
  /** Missing when the village opens it (see chapters.ts). */
  price?: number;
  requires?: ExpansionId;
}

export const EXPANSIONS: Record<ExpansionId, Expansion> = {
  grove: { name: 'Honey grove', deed: 'Honey grove', effect: 'Two hives to start, and honey orders' },
  pasture: { name: 'Pasture', deed: 'Pasture land', effect: 'The northern field, with a Mossoa and milk orders', price: 700, requires: 'grove' },
  stream: { name: 'Fishing lake', deed: 'Fishing lake', effect: 'Fishing, and fish orders', requires: 'grove' },
  mine: { name: 'Old mine', deed: 'Old mine land', effect: 'The western hill: ore to dig, and orders from the smith', price: 1400, requires: 'stream' },
};

export const COMING_LATER = ['Mushroom hollow', 'Bug thicket'];
