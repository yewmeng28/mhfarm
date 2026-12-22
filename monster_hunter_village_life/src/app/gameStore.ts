import { HERB, STARTING_SEEDS } from '../content/crops';
import { GAME_MINUTES_PER_SECOND, nextMorning, START_MINUTES } from '../sim/clock';
import * as farming from '../sim/farming';

export interface GameState extends farming.FarmState {
  minutes: number;
}

/** The game's authoritative state. Held in memory only until saving arrives. */
const newGame = (): GameState => ({ minutes: START_MINUTES, plots: {}, seeds: STARTING_SEEDS, produce: 0 });

export function createGameStore() {
  let state = newGame();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());
  const update = (next: GameState) => {
    if (next === state) return;
    state = next;
    notify();
  };
  const apply = (next: farming.FarmState) => update(next === state ? state : { ...state, ...next });

  /** Time passing all at once: sleeping, or being away. */
  const advance = (minutes: number) => {
    if (minutes <= 0) return;
    update({ ...state, ...farming.grow(state, minutes, HERB), minutes: state.minutes + minutes });
  };

  return {
    get: (): GameState => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    tick(seconds: number): void {
      const minutes = seconds * GAME_MINUTES_PER_SECOND;
      const before = Math.floor(state.minutes);
      state = { ...state, ...farming.grow(state, minutes, HERB), minutes: state.minutes + minutes };
      // Called every frame, but the HUD only shows whole minutes.
      if (Math.floor(state.minutes) !== before) notify();
    },
    advance,
    sleep: () => advance(nextMorning(state.minutes) - state.minutes),
    load: (saved: GameState) => update({ ...saved }),
    reset: () => update(newGame()),
    plant: (plot: string) => apply(farming.plant(state, plot)),
    water: (plot: string) => apply(farming.water(state, plot, HERB)),
    harvest: (plot: string) => apply(farming.harvest(state, plot, HERB)),
  };
}

export type GameStore = ReturnType<typeof createGameStore>;
