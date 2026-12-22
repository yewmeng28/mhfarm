// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RotateNotice } from './RotateNotice';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('rotate notice', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows only while a phone is upright', () => {
    let upright = true;
    let changed = () => {};
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return upright;
      },
      addEventListener: (_type: string, listener: () => void) => (changed = listener),
      removeEventListener: () => {},
    }));
    const container = document.createElement('div');
    const root = createRoot(container);
    act(() => root.render(<RotateNotice />));
    expect(container.textContent).toContain('Turn your phone sideways');

    upright = false;
    act(() => changed());
    expect(container.textContent).toBe('');
    act(() => root.unmount());
  });
});
