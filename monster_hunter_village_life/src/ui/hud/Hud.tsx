import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import type { GameStore } from '../../app/gameStore';
import { itemName } from '../../app/prompts';
import { MAX_TRUST } from '../../content/balance';
import { HERB } from '../../content/crops';
import { formatTime, MINUTES_PER_DAY } from '../../sim/clock';
import { tierFor, type Order } from '../../sim/orders';
import { SleepScreen } from './SleepScreen';
import { TouchPad } from './TouchPad';

interface Props {
  farm: FarmUiStore;
  game: GameStore;
  onMenu: () => void;
}

function describe(order: Order): string {
  const wanted = `${order.quantity} ${itemName(order.item, order.quantity)} for ${order.client}`;
  const due = order.urgent
    ? `RUSH, due ${formatTime(order.dueAt)}`
    : `due by the end of Day ${Math.ceil(order.dueAt / MINUTES_PER_DAY)}`;
  return `${wanted}, ${due}, pays ${order.reward}z`;
}

export function Hud({ farm, game, onMenu }: Props) {
  const { near, open, sleeping } = useSyncExternalStore(farm.subscribe, farm.get);
  const state = useSyncExternalStore(game.subscribe, game.get);
  const { minutes, money, seeds, produce, eggs, fertiliser, order, trust } = state;
  const wake = useCallback(() => farm.setSleeping(false), [farm]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (farm.get().sleeping) {
        if (event.key === 'Escape') farm.setSleeping(false);
        return;
      }
      if (event.key === 'Escape') farm.close();
      if (event.key === 'f' || event.key === 'F') farm.interactAlt();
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
        <div>
          <p>
            Kamura Village · {formatTime(minutes)} · {money}z
          </p>
          <p>
            {HERB.name} {produce} · Eggs {eggs} · Seeds {seeds} · Fertiliser {fertiliser}
          </p>
          <p className={order?.urgent ? 'urgent' : undefined}>
            <span aria-label={`Trust ${trust} of ${MAX_TRUST}`}>
              {'♥'.repeat(trust)}
              {'♡'.repeat(MAX_TRUST - trust)}
            </span>{' '}
            {tierFor(trust).name} ·{' '}
            {order ? `Order: ${describe(order)}` : 'No order until morning'}
          </p>
        </div>
        <button type="button" onClick={onMenu}>
          Main menu
        </button>
      </header>
      {sleeping ? (
        <SleepScreen day={Math.floor(minutes / MINUTES_PER_DAY) + 1} onWake={wake} />
      ) : (
        <>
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
              <div className="actions">
                {near.act || near.message ? (
                  <button type="button" onClick={() => farm.interact()}>
                    {near.label} <kbd>E</kbd>
                  </button>
                ) : (
                  <p className="status">{near.label}</p>
                )}
                {near.alt && (
                  <button type="button" onClick={() => farm.interactAlt()}>
                    {near.alt.label} <kbd>F</kbd>
                  </button>
                )}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
