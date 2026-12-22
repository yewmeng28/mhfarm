/** The flowers beside a hive decide the honey it makes. */
export const FLOWER_IDS = ['jasmine', 'hibiscus', 'torch'] as const;
export type FlowerId = (typeof FLOWER_IDS)[number];
export const HONEY_IDS = ['wild', ...FLOWER_IDS] as const;
export type HoneyId = (typeof HONEY_IDS)[number];

export const HONEY: Record<HoneyId, { name: string; orderPrice: number }> = {
  wild: { name: 'Wild honey', orderPrice: 45 },
  jasmine: { name: 'Jasmine honey', orderPrice: 60 },
  hibiscus: { name: 'Hibiscus honey', orderPrice: 75 },
  torch: { name: 'Torch ginger honey', orderPrice: 100 },
};

export const FLOWERS: Record<FlowerId, { name: string; price: number }> = {
  jasmine: { name: 'Jasmine', price: 10 },
  hibiscus: { name: 'Hibiscus', price: 20 },
  torch: { name: 'Torch ginger', price: 35 },
};

export const perHoney = <T>(value: (id: HoneyId) => T) =>
  Object.fromEntries(HONEY_IDS.map((id) => [id, value(id)])) as Record<HoneyId, T>;
