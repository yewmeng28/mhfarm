/** Phones report their old size for a moment while turning, so measure again once settled. */
export const SETTLE_DELAYS = [100, 400, 1000];

export function onViewportSettled(refit: () => void): () => void {
  let timers: ReturnType<typeof setTimeout>[] = [];
  const schedule = () => {
    timers.forEach(clearTimeout);
    timers = SETTLE_DELAYS.map((delay) => setTimeout(refit, delay));
  };

  const sources: [EventTarget | null | undefined, string][] = [
    [window, 'resize'],
    [window, 'orientationchange'],
    [window.visualViewport, 'resize'],
    [document, 'fullscreenchange'],
  ];
  sources.forEach(([target, type]) => target?.addEventListener(type, schedule));

  return () => {
    timers.forEach(clearTimeout);
    sources.forEach(([target, type]) => target?.removeEventListener(type, schedule));
  };
}
