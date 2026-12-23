import type { Point } from '../sim/movement';

/** Something the player can do where they stand. With neither `act` nor `message` it is a status. */
export interface Prompt {
  id: string;
  label: string;
  act?: () => void;
  message?: string;
  /** A second action, on the F key. */
  alt?: { label: string; act: () => void };
}

export interface FarmUi {
  /** What the player is standing next to. */
  near: Prompt | null;
  /** What they are currently looking at; the player stands still meanwhile. */
  open: Prompt | null;
  /** The sleep screen is showing. */
  sleeping: boolean;
  /** The run button is switched on. */
  running: boolean;
  /** Name of the area the player is in. */
  area: string;
}

const EMPTY: FarmUi = { near: null, open: null, sleeping: false, running: false, area: 'Farm' };

/** Shared by the farm scene and the React HUD. */
export function createFarmUiStore() {
  let state = EMPTY;
  let pad: Point = { x: 0, y: 0 };
  const listeners = new Set<() => void>();
  /** The night, waiting for the screen to be dark. */
  let night: (() => void) | undefined;
  const update = (next: FarmUi) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const darken = () => {
    const apply = night;
    night = undefined;
    apply?.();
  };

  return {
    get: (): FarmUi => state,
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setNear(near: Prompt | null): void {
      if (near?.id !== state.near?.id || near?.label !== state.near?.label || !near?.alt !== !state.near?.alt) update({ ...state, near });
    },
    /** Does the nearby action or opens its message; closes a message that is open. */
    interact(): void {
      if (state.open) update({ ...state, open: null });
      else if (state.near?.act) state.near.act();
      else if (state.near?.message) update({ ...state, open: state.near });
    },
    interactAlt(): void {
      if (!state.open) state.near?.alt?.act();
    },
    /** `apply` moves the game on; it runs once the screen is dark, or on waking if sooner. */
    setSleeping(sleeping: boolean, apply?: () => void): void {
      if (sleeping) night = apply;
      else darken();
      if (sleeping !== state.sleeping) update({ ...state, sleeping });
    },
    darken,
    toggleRun(): void {
      update({ ...state, running: !state.running });
    },
    /** Opens a panel from a prompt's extra action. */
    show(prompt: Prompt): void {
      update({ ...state, open: prompt });
    },
    close(): void {
      if (state.open) update({ ...state, open: null });
    },
    /** Touch pad direction. Read every frame, so it does not notify. */
    getPad: (): Point => pad,
    setPad(next: Point): void {
      pad = next;
    },
    reset(area = EMPTY.area): void {
      pad = { x: 0, y: 0 };
      update({ ...EMPTY, area, running: state.running });
    },
  };
}

export type FarmUiStore = ReturnType<typeof createFarmUiStore>;
