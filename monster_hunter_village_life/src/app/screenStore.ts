/** Which screen is showing. The only state shared between Phaser and React. */
export type Screen = 'menu' | 'farm';

export function createScreenStore(initial: Screen = 'menu') {
  let screen = initial;
  const listeners = new Set<() => void>();

  return {
    get: (): Screen => screen,
    set(next: Screen): void {
      if (next === screen) return;
      screen = next;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type ScreenStore = ReturnType<typeof createScreenStore>;
