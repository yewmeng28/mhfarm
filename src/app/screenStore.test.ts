import { describe, expect, it, vi } from 'vitest';
import { createScreenStore } from './screenStore';

describe('screen store', () => {
  it('starts on the menu and notifies on change only', () => {
    const store = createScreenStore();
    const listener = vi.fn();
    store.subscribe(listener);

    expect(store.get()).toBe('menu');
    store.set('menu');
    store.set('farm');

    expect(store.get()).toBe('farm');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('stops notifying after unsubscribe', () => {
    const store = createScreenStore();
    const listener = vi.fn();
    store.subscribe(listener)();
    store.set('farm');
    expect(listener).not.toHaveBeenCalled();
  });
});
