import { useSyncExternalStore } from 'react';
import { canLockLandscape, isHeldUpright, lockLandscape, onOrientationChange } from '../app/orientation';

/** Covers the game while a phone is held upright. */
export function RotateNotice() {
  const upright = useSyncExternalStore(onOrientationChange, isHeldUpright);
  if (!upright) return null;

  return (
    <div className="rotate" role="alertdialog" aria-labelledby="rotate-heading">
      <span className="rotate-phone" aria-hidden="true" />
      <h2 id="rotate-heading">Turn your phone sideways</h2>
      <p>This farm is played in landscape. It waits for you meanwhile.</p>
      {canLockLandscape() && (
        <button type="button" onClick={() => void lockLandscape()}>
          Play full screen
        </button>
      )}
    </div>
  );
}
