/** The game is played sideways on phones. */
const UPRIGHT_PHONE = '(orientation: portrait) and (pointer: coarse) and (max-width: 600px)';
const TOUCH_PHONE = '(pointer: coarse) and (max-width: 950px) and (max-height: 950px)';

const query = (media: string) => window.matchMedia?.(media);

export const isHeldUpright = (): boolean => query(UPRIGHT_PHONE)?.matches ?? false;

export function onOrientationChange(listener: () => void): () => void {
  const media = query(UPRIGHT_PHONE);
  media?.addEventListener('change', listener);
  return () => media?.removeEventListener('change', listener);
}

type Lockable = ScreenOrientation & { lock?: (orientation: 'landscape') => Promise<void> };

/** False where the browser has no way to do it, such as Safari on iPhone. */
export const canLockLandscape = (): boolean =>
  Boolean((screen.orientation as Lockable | undefined)?.lock && document.documentElement.requestFullscreen);

/** Goes full screen and locks to landscape. Must be called from a tap; does nothing on computers. */
export async function lockLandscape(): Promise<void> {
  if (!query(TOUCH_PHONE)?.matches || !canLockLandscape()) return;
  try {
    await document.documentElement.requestFullscreen();
    await (screen.orientation as Lockable).lock!('landscape');
  } catch {
    // Refused by the browser: the "turn your phone" screen still applies.
  }
}
