export const CROP_IDS = ['herb', 'clearleaf', 'emberleaf'] as const;
export type CropId = (typeof CROP_IDS)[number];

export interface CropDefinition {
  id: CropId;
  name: string;
  /** Game minutes a watered crop takes to reach its next stage. */
  minutesPerStage: number;
  stages: number;
  yield: { produce: number; seeds: number };
  seedPrice: number;
  /** What an order pays for one. */
  orderPrice: number;
}

/** Starting values for tuning, not final balance. */
export const CROPS: Record<CropId, CropDefinition> = {
  // Ids are internal and kept for old saves; the names are what players see.
  // Pandan is the starter. A seed comes back with each harvest, so the player can never be stuck.
  herb: { id: 'herb', name: 'Pandan', minutesPerStage: 600, stages: 3, yield: { produce: 1, seeds: 1 }, seedPrice: 5, orderPrice: 40 },
  clearleaf: { id: 'clearleaf', name: 'Butterfly Pea', minutesPerStage: 720, stages: 3, yield: { produce: 1, seeds: 0 }, seedPrice: 15, orderPrice: 60 },
  emberleaf: { id: 'emberleaf', name: 'Chilli', minutesPerStage: 900, stages: 3, yield: { produce: 1, seeds: 0 }, seedPrice: 30, orderPrice: 110 },
};

export const HERB = CROPS.herb;
export const STARTING_SEEDS = 8;

export const perCrop = <T>(value: (id: CropId) => T) =>
  Object.fromEntries(CROP_IDS.map((id) => [id, value(id)])) as Record<CropId, T>;
