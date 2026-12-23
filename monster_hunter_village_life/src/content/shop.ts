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

export const EXPANSIONS: Record<ExpansionId, { name: string; price?: number; effect: string; requires?: ExpansionId }> = {
  // No price: the village opens it (see chapters.ts).
  grove: { name: 'Honey grove', effect: 'Two hives to start, and honey orders' },
  pasture: { name: 'Pasture', price: 350, effect: 'A Mossoa to feed, brush and milk, and milk orders', requires: 'grove' },
  stream: { name: 'Fishing lake', price: 500, effect: 'Fishing, and fish orders', requires: 'grove' },
  mine: { name: 'Old mine', price: 700, effect: 'Ore to dig, and orders from the smith', requires: 'stream' },
};

export const COMING_LATER = ['Mushroom hollow', 'Bug thicket'];
