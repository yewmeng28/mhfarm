// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onViewportSettled, SETTLE_DELAYS } from './refit';

describe('refit after turning the screen', () => {
  afterEach(() => vi.useRealTimers());

  it('measures again after the size settles, restarting on each change', () => {
    vi.useFakeTimers();
    const refit = vi.fn();
    const stop = onViewportSettled(refit);

    window.dispatchEvent(new Event('orientationchange'));
    window.dispatchEvent(new Event('resize'));
    vi.runAllTimers();
    expect(refit).toHaveBeenCalledTimes(SETTLE_DELAYS.length);

    stop();
    window.dispatchEvent(new Event('resize'));
    vi.runAllTimers();
    expect(refit).toHaveBeenCalledTimes(SETTLE_DELAYS.length);
  });
});
