import { useEffect, useSyncExternalStore } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import type { GameStore } from '../../app/gameStore';
import { HERB } from '../../content/crops';
import { formatTime } from '../../sim/clock';
import { TouchPad } from './TouchPad';

interface Props {
  farm: FarmUiStore;
  game: GameStore;
  onMenu: () => void;
}

export function Hud({ farm, game, onMenu }: Props) {
  const { near, open } = useSyncExternalStore(farm.subscribe, farm.get);

  const { minutes, seeds, produce } = useSyncExternalStore(game.subscribe, game.get);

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
        {/* Money is fixed until there is an economy. */}
        <p>
          Kamura Village · {formatTime(minutes)} · 0z
          <br />
          {HERB.name} seeds {seeds} · {HERB.name} {produce}
        </p>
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
        near &&
        (near.act || near.message ? (
          <button type="button" className="prompt" onClick={() => farm.interact()}>
            {near.label} <kbd>E</kbd>
          </button>
        ) : (
          <p className="prompt status">{near.label}</p>
        ))
      )}
    </div>
  );
}
