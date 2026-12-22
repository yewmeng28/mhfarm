/** What the shed sells, besides seeds (see crops.ts). */
export const BAIT_IDS = ['worm', 'glow'] as const;
export type BaitId = (typeof BAIT_IDS)[number];

export const BAITS: Record<BaitId, { name: string; price: number; effect: string }> = {
  worm: { name: 'Worm bait', price: 5, effect: 'Fish bite much sooner' },
  glow: { name: 'Glow bait', price: 15, effect: 'Golden Carp bite far more often' },
};

/** New areas, in the order they open up. Ids match the area ids. */
export const EXPANSION_IDS = ['grove', 'stream'] as const;
export type ExpansionId = (typeof EXPANSION_IDS)[number];

export const EXPANSIONS: Record<ExpansionId, { name: string; price: number; effect: string; requires?: ExpansionId }> = {
  grove: { name: 'Honey grove', price: 200, effect: 'Four hives, and honey orders' },
  stream: { name: 'Fishing lake', price: 500, effect: 'Fishing, and fish orders', requires: 'grove' },
};

export const COMING_LATER = ['Mushroom hollow', 'Bug thicket'];
