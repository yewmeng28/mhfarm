/** What the old mine holds. Positions are in tiles: where each rock stands. */
export const ORE_IDS = ['tin', 'silver', 'sapphire'] as const;
export type OreId = (typeof ORE_IDS)[number];

export const ORES: Record<OreId, { name: string; orderPrice: number; depth: number }> = {
  tin: { name: 'Tin', orderPrice: 50, depth: 1 },
  silver: { name: 'Silver', orderPrice: 90, depth: 2 },
  sapphire: { name: 'Sapphire', orderPrice: 180, depth: 3 },
};

const rock = (ore: OreId, x: number, y: number) => ({ ore, x, y, depth: ORES[ore].depth });

/** Deeper ores lie further west, away from the entrance. */
export const ROCKS = [
  rock('tin', 18, 6), rock('tin', 15.5, 5), rock('tin', 18, 13), rock('tin', 15.5, 14),
  rock('silver', 11.5, 5), rock('silver', 9.5, 13), rock('silver', 12, 14),
  rock('sapphire', 5.5, 6), rock('sapphire', 5.5, 13),
];

export const perOre = <T>(value: (id: OreId) => T) =>
  Object.fromEntries(ORE_IDS.map((id) => [id, value(id)])) as Record<OreId, T>;
