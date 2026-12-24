/** Crop rules. Pure functions: each returns a new state, or the same one if nothing applies. */
import { CROPS, type CropId } from '../content/crops';

export interface Crop {
  kind: CropId;
  /** 1 is a sprout; the definition's last stage is ready to harvest. */
  stage: number;
  /** Watering covers one stage. */
  watered: boolean;
  /** Game minutes grown towards the next stage. */
  progress: number;
  /** Who watered it first, and so keeps it until harvest. Rain claims nothing. */
  by?: 'hand' | 'helper';
}

export interface FarmState {
  /** Planted plots only, keyed by plot id. */
  plots: Readonly<Record<string, Crop>>;
  seeds: Readonly<Record<CropId, number>>;
  produce: Readonly<Record<CropId, number>>;
  fertiliser: number;
}

const ripe = (crop: Crop) => crop.stage >= CROPS[crop.kind].stages;
const replace = <S extends FarmState>(state: S, plot: string, crop: Crop): S => ({
  ...state,
  plots: { ...state.plots, [plot]: crop },
});

export function plant<S extends FarmState>(state: S, plot: string, kind: CropId): S {
  if (state.plots[plot] || state.seeds[kind] < 1) return state;
  const seeds = { ...state.seeds, [kind]: state.seeds[kind] - 1 };
  return replace({ ...state, seeds }, plot, { kind, stage: 1, watered: false, progress: 0 });
}

export function water<S extends FarmState>(state: S, plot: string): S {
  const crop = state.plots[plot];
  if (!crop || crop.watered || ripe(crop)) return state;
  return replace(state, plot, { ...crop, watered: true });
}

/** Uses one fertiliser to finish the current stage at once, watered or not. */
export function fertilise<S extends FarmState>(state: S, plot: string): S {
  const crop = state.plots[plot];
  if (!crop || ripe(crop) || state.fertiliser < 1) return state;
  return replace({ ...state, fertiliser: state.fertiliser - 1 }, plot, { ...crop, stage: crop.stage + 1, watered: false, progress: 0 });
}

export function grow<S extends FarmState>(state: S, minutes: number): S {
  let changed = false;
  const plots = Object.fromEntries(
    Object.entries(state.plots).map(([id, crop]) => {
      if (!crop.watered) return [id, crop];
      changed = true;
      const progress = crop.progress + minutes;
      const next: Crop =
        progress >= CROPS[crop.kind].minutesPerStage
          ? { ...crop, stage: crop.stage + 1, watered: false, progress: 0 }
          : { ...crop, progress };
      return [id, next];
    }),
  );
  return changed ? { ...state, plots } : state;
}

export function harvest<S extends FarmState>(state: S, plot: string): S {
  const crop = state.plots[plot];
  if (!crop || !ripe(crop)) return state;
  const { [plot]: _harvested, ...plots } = state.plots;
  const { produce, seeds } = CROPS[crop.kind].yield;
  return {
    ...state,
    plots,
    seeds: { ...state.seeds, [crop.kind]: state.seeds[crop.kind] + seeds },
    produce: { ...state.produce, [crop.kind]: state.produce[crop.kind] + produce },
  };
}
