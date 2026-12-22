import { useEffect, useSyncExternalStore } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import { TouchPad } from './TouchPad';

export function Hud({ farm, onMenu }: { farm: FarmUiStore; onMenu: () => void }) {
  const { near, open } = useSyncExternalStore(farm.subscribe, farm.get);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === 'Escape') farm.close();
      // A focused button already turns Space and Enter into a click.
      const onButton = event.target instanceof HTMLButtonElement;
      if (event.key === 'e' || event.key === 'E' || (!onButton && (event.key === ' ' || event.key === 'Enter'))) {
        farm.interact();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [farm]);

  return (
    <div className="hud">
      <header>
        {/* Day and money are fixed until the clock and economy exist. */}
        <p>Kamura Village · Day 1 · 0z</p>
        <button type="button" onClick={onMenu}>
          Main menu
        </button>
      </header>
      <TouchPad farm={farm} />
      {open ? (
        <section className="message" aria-live="polite">
          <p>{open.message}</p>
          <button type="button" onClick={() => farm.close()}>
            Close
          </button>
        </section>
      ) : (
        near && (
          <button type="button" className="prompt" onClick={() => farm.interact()}>
            {near.label} <kbd>E</kbd>
          </button>
        )
      )}
    </div>
  );
}
