import type { Interactable } from '../sim/interaction';
import type { Point } from '../sim/movement';

export interface FarmUi {
  /** What the player is standing next to. */
  near: Interactable | null;
  /** What they are currently looking at; the player stands still meanwhile. */
  open: Interactable | null;
}

const EMPTY: FarmUi = { near: null, open: null };

/** Shared by the farm scene and the React HUD. */
export function createFarmUiStore() {
  let state = EMPTY;
  let pad: Point = { x: 0, y: 0 };
  const listeners = new Set<() => void>();
  const update = (next: FarmUi) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  return {
    get: (): FarmUi => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setNear(near: Interactable | null): void {
      if (near !== state.near) update({ ...state, near });
    },
    /** Opens what is nearby, or closes what is open. */
    interact(): void {
      if (state.open) update({ ...state, open: null });
      else if (state.near) update({ ...state, open: state.near });
    },
    close(): void {
      if (state.open) update({ ...state, open: null });
    },
    /** Touch pad direction. Read every frame, so it does not notify. */
    getPad: (): Point => pad,
    setPad(next: Point): void {
      pad = next;
    },
    reset(): void {
      pad = { x: 0, y: 0 };
      update(EMPTY);
    },
  };
}

export type FarmUiStore = ReturnType<typeof createFarmUiStore>;
