import { describe, expect, it } from 'vitest';
import { watchKeys } from './heldKeys';

const press = (target: EventTarget, type: string, keyCode: number) =>
  target.dispatchEvent(Object.assign(new Event(type), { keyCode }));

describe('held keys', () => {
  it('remembers a key until it is let go', () => {
    const target = new EventTarget();
    const keys = watchKeys(target);
    press(target, 'keydown', 16);
    expect(keys.has(16)).toBe(true);
    press(target, 'keyup', 16);
    expect(keys.has(16)).toBe(false);
  });

  it('forgets everything when the window loses focus', () => {
    const target = new EventTarget();
    const keys = watchKeys(target);
    press(target, 'keydown', 16);
    target.dispatchEvent(new Event('blur'));
    expect(keys.has(16)).toBe(false);
  });
});
