import type { GameStore } from '../app/gameStore';
import { GAME_MINUTES_PER_SECOND, MINUTES_PER_DAY } from '../sim/clock';
import { parseSave, SaveError, serialize } from './saveData';
import type { Storage } from './storage';

const SLOT = 'main';
const BACKUP = 'backup';
/** Time away counts for at most one game day (GDD 4.2). */
export const MAX_AWAY_MINUTES = MINUTES_PER_DAY;

/** A device clock that moved backwards, or nonsense, counts as no time at all. */
export function awayMinutes(savedAt: number, now: number): number {
  const minutes = ((now - savedAt) / 1000) * GAME_MINUTES_PER_SECOND;
  return Number.isFinite(minutes) ? Math.min(Math.max(minutes, 0), MAX_AWAY_MINUTES) : 0;
}

/** Loads the save, then keeps it up to date. `storage` is null if the browser offers none. */
export async function createSaveManager(game: GameStore, storage: Storage | null, now = Date.now) {
  let notice = '';
  let writable = storage !== null;
  const unavailable = 'Progress cannot be saved in this browser.';

  const save = async () => {
    if (!writable || !storage) return;
    try {
      await storage.write(SLOT, serialize(game.get(), now()));
    } catch {
      notice = 'Saving failed. Export your progress to keep it.';
    }
  };

  const restore = (text: string) => {
    const { version: _version, savedAt, ...state } = parseSave(text);
    game.load(state);
    game.advance(awayMinutes(savedAt, now()));
  };

  try {
    const text = await storage?.read(SLOT);
    if (text !== undefined) {
      try {
        restore(text);
      } catch (error) {
        if (error instanceof SaveError && error.newer) {
          writable = false;
          notice = `${error.message} It has been left untouched.`;
        } else {
          await storage!.write(BACKUP, text);
          notice = 'Your save was damaged, so a new game was started. A copy of the old one was kept.';
        }
      }
    }
  } catch {
    writable = false;
  }
  if (!storage || (!writable && !notice)) notice = unavailable;

  game.subscribe(() => void save());

  return {
    save,
    notice: () => notice,
    exportText: () => serialize(game.get(), now()),
    /** Replaces the current game. Throws SaveError and changes nothing if the file is bad. */
    async importText(text: string): Promise<void> {
      const { version: _version, savedAt: _savedAt, ...state } = parseSave(text);
      writable = storage !== null;
      notice = writable ? '' : unavailable;
      game.load(state);
      await save();
    },
    async newGame(): Promise<void> {
      writable = storage !== null;
      notice = writable ? '' : unavailable;
      game.reset();
      await save();
    },
  };
}

export type SaveManager = Awaited<ReturnType<typeof createSaveManager>>;
