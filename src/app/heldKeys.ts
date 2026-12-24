/**
 * Which keys are down. A new area starts with fresh keys that only learn of a press when one
 * arrives, and Shift held down sends no more.
 */
export function watchKeys(target?: EventTarget) {
  const held = new Set<number>();
  target?.addEventListener('keydown', (event) => held.add((event as KeyboardEvent).keyCode));
  target?.addEventListener('keyup', (event) => held.delete((event as KeyboardEvent).keyCode));
  // A key let go while the window is elsewhere is never heard.
  target?.addEventListener('blur', () => held.clear());
  return { has: (keyCode: number) => held.has(keyCode) };
}

export const heldKeys = watchKeys(typeof window === 'undefined' ? undefined : window);
