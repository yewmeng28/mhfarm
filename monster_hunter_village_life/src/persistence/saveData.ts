/** The save file format, and the only place that reads untrusted save data. */
import type { GameState } from '../app/gameStore';
import { HERB } from '../content/crops';
import { farmPlots } from '../content/farmArt';
import type { Crop } from '../sim/farming';

export const SAVE_VERSION = 1;

export interface SaveData extends GameState {
  version: typeof SAVE_VERSION;
  /** Wall-clock milliseconds, used to work out time spent away. */
  savedAt: number;
}

export class SaveError extends Error {
  constructor(
    message: string,
    /** True when the file is from a newer version of the game and must not be overwritten. */
    readonly newer = false,
  ) {
    super(message);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1e12;
const isCount = (value: unknown): value is number => isAmount(value) && Number.isInteger(value);

function readCrop(value: unknown): Crop {
  if (
    !isRecord(value) ||
    !isCount(value.stage) || value.stage < 1 || value.stage > HERB.stages ||
    typeof value.watered !== 'boolean' ||
    !isAmount(value.progress)
  ) {
    throw new SaveError('The save contains a damaged crop.');
  }
  return { stage: value.stage, watered: value.watered, progress: value.progress };
}

export const serialize = (state: GameState, savedAt: number): string =>
  JSON.stringify({ version: SAVE_VERSION, savedAt, ...state } satisfies SaveData);

export function parseSave(text: string): SaveData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SaveError('That is not a save file.');
  }
  if (!isRecord(raw) || !isCount(raw.version)) throw new SaveError('That is not a save file.');
  if (raw.version > SAVE_VERSION) throw new SaveError('This save is from a newer version of the game.', true);
  // Migrations from older versions go here once there is a version 2.
  const { savedAt, minutes, seeds, produce, plots } = raw;
  if (raw.version !== SAVE_VERSION || !isAmount(savedAt) || !isAmount(minutes) || !isCount(seeds) || !isCount(produce) || !isRecord(plots)) {
    throw new SaveError('The save is damaged.');
  }

  // Plots that no longer exist on the map are dropped rather than failing the whole save.
  const known = farmPlots.filter(({ id }) => Object.hasOwn(plots, id));
  return {
    version: SAVE_VERSION,
    savedAt,
    minutes,
    seeds,
    produce,
    plots: Object.fromEntries(known.map(({ id }) => [id, readCrop(plots[id])])),
  };
}
