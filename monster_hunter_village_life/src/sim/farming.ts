/** Crop rules. Pure functions: each returns a new state, or the same one if nothing applies. */
import type { CropDefinition } from '../content/crops';

export interface Crop {
  /** 1 is a sprout; the definition's last stage is ready to harvest. */
  stage: number;
  /** Watering covers one stage. */
  watered: boolean;
  /** Game minutes grown towards the next stage. */
  progress: number;
}

export interface FarmState {
  /** Planted plots only, keyed by plot id. */
  plots: Readonly<Record<string, Crop>>;
  seeds: number;
  produce: number;
}

export function plant(state: FarmState, plot: string): FarmState {
  if (state.plots[plot] || state.seeds < 1) return state;
  const sprout: Crop = { stage: 1, watered: false, progress: 0 };
  return { ...state, seeds: state.seeds - 1, plots: { ...state.plots, [plot]: sprout } };
}

export function water(state: FarmState, plot: string, crop: CropDefinition): FarmState {
  const planted = state.plots[plot];
  if (!planted || planted.watered || planted.stage >= crop.stages) return state;
  return { ...state, plots: { ...state.plots, [plot]: { ...planted, watered: true } } };
}

export function grow(state: FarmState, minutes: number, crop: CropDefinition): FarmState {
  let changed = false;
  const plots = Object.fromEntries(
    Object.entries(state.plots).map(([id, planted]) => {
      if (!planted.watered) return [id, planted];
      changed = true;
      const progress = planted.progress + minutes;
      const next: Crop =
        progress >= crop.minutesPerStage
          ? { stage: planted.stage + 1, watered: false, progress: 0 }
          : { ...planted, progress };
      return [id, next];
    }),
  );
  return changed ? { ...state, plots } : state;
}

export function harvest(state: FarmState, plot: string, crop: CropDefinition): FarmState {
  const planted = state.plots[plot];
  if (!planted || planted.stage < crop.stages) return state;
  const { [plot]: _harvested, ...plots } = state.plots;
  return { plots, seeds: state.seeds + crop.yield.seeds, produce: state.produce + crop.yield.produce };
}
