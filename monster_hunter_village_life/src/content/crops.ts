export interface CropDefinition {
  id: string;
  name: string;
  /** Game minutes a watered crop takes to reach its next stage. */
  minutesPerStage: number;
  stages: number;
  yield: { produce: number; seeds: number };
}

/** Starting values for tuning, not final balance. */
export const HERB: CropDefinition = {
  id: 'herb',
  name: 'Herb',
  // Two waterings and two nights from seed to harvest, so rush orders need fertiliser.
  minutesPerStage: 600,
  stages: 3,
  // A seed comes back, so the player cannot run out before there is a shop.
  yield: { produce: 1, seeds: 1 },
};

export const STARTING_SEEDS = 8;
