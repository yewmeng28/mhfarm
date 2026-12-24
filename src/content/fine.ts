/** Goods that come in a "fine" grade: what the player gathered or grew without a helper's hand. */
import { CROP_IDS, type CropId } from './crops';
import { HONEY_IDS, type HoneyId } from './honey';

export const FINE_IDS = [...CROP_IDS, ...HONEY_IDS] as const;
export type FineId = CropId | HoneyId;

export const perFine = <T>(value: (id: FineId) => T) => Object.fromEntries(FINE_IDS.map((id) => [id, value(id)])) as Record<FineId, T>;
