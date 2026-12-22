/** The save file format, and the only place that reads untrusted save data. */
import { newGame, type GameState } from '../app/gameStore';
import { HEN_NAMES, MAX_NEST_EGGS, MAX_TRUST } from '../content/balance';
import { HERB } from '../content/crops';
import { farmPlots } from '../content/farmArt';
import type { Crop } from '../sim/farming';
import type { Hen } from '../sim/husbandry';
import type { Order } from '../sim/orders';

export const SAVE_VERSION = 2;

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
// Milliseconds since 1970 are far larger than any amount in the game.
const isTimestamp = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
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

function readHens(value: unknown): Hen[] {
  if (!Array.isArray(value) || value.length !== HEN_NAMES.length) throw new SaveError('The save has damaged hens.');
  return value.map((hen: unknown, i) => {
    if (!isRecord(hen) || !isAmount(hen.happiness) || hen.happiness > 100 || typeof hen.petted !== 'boolean') {
      throw new SaveError('The save has damaged hens.');
    }
    return { name: HEN_NAMES[i]!, happiness: hen.happiness, petted: hen.petted };
  });
}

function readOrder(value: unknown): Order | null {
  if (value === null) return null;
  if (
    !isRecord(value) ||
    typeof value.client !== 'string' ||
    (value.item !== 'herb' && value.item !== 'egg') ||
    !isCount(value.quantity) || value.quantity < 1 ||
    !isAmount(value.dueAt) ||
    !isCount(value.reward) ||
    typeof value.urgent !== 'boolean'
  ) {
    throw new SaveError('The save has a damaged order.');
  }
  const { client, item, quantity, dueAt, reward, urgent } = value;
  return { client, item, quantity, dueAt, reward, urgent };
}

/** Version 1 had no hens or orders: keep the crops and start those fresh. */
function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  if (raw.version !== 1) return raw;
  const fresh = newGame();
  const { minutes } = raw;
  // The first order counts from the saved day, not day 1.
  const order = isAmount(minutes) && fresh.order ? { ...fresh.order, dueAt: fresh.order.dueAt + minutes } : fresh.order;
  return { ...fresh, ...raw, order, version: 2 };
}

export const serialize = (state: GameState, savedAt: number): string =>
  JSON.stringify({ version: SAVE_VERSION, savedAt, ...state } satisfies SaveData);

export function parseSave(text: string): SaveData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new SaveError('That is not a save file.');
  }
  if (!isRecord(parsed) || !isCount(parsed.version)) throw new SaveError('That is not a save file.');
  if (parsed.version > SAVE_VERSION) throw new SaveError('This save is from a newer version of the game.', true);
  const raw = migrate(parsed);
  const { savedAt, minutes, seeds, produce, plots, fertiliser, fedToday, penDirty, nestEggs, eggs, money, orderCount, trust } = raw;
  if (
    raw.version !== SAVE_VERSION ||
    !isTimestamp(savedAt) || !isAmount(minutes) || !isCount(seeds) || !isCount(produce) || !isRecord(plots) ||
    !isCount(fertiliser) || !isCount(eggs) || !isCount(money) || !isCount(orderCount) ||
    !isCount(nestEggs) || nestEggs > MAX_NEST_EGGS ||
    !isCount(trust) || trust > MAX_TRUST ||
    typeof fedToday !== 'boolean' || typeof penDirty !== 'boolean'
  ) {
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
    fertiliser,
    hens: readHens(raw.hens),
    fedToday,
    penDirty,
    nestEggs,
    eggs,
    money,
    order: readOrder(raw.order),
    orderCount,
    trust,
  };
}
