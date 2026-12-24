import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import type { GameStore } from '../../app/gameStore';
import { ChatPanel } from './ChatPanel';
import { FishBook } from './FishBook';
import { FlowerPanel } from './FlowerPanel';
import { Icon } from './Icon';
import { KitchenPanel } from './KitchenPanel';
import { NewsPanel } from './NewsPanel';
import { ShopPanel } from './ShopPanel';
import { SleepScreen } from './SleepScreen';
import { SoundButton } from './SoundButton';
import { StatusPanel } from './StatusPanel';
import { StoragePanel } from './StoragePanel';
import { TouchPad } from './TouchPad';
import { VillagePanel } from './VillagePanel';

interface Props {
  farm: FarmUiStore;
  game: GameStore;
  onMenu: () => void;
}

export function Hud({ farm, game, onMenu }: Props) {
  const { near, open, sleeping, running, area } = useSyncExternalStore(farm.subscribe, farm.get);
  const state = useSyncExternalStore(game.subscribe, game.get);
  const { minutes } = state;
  // Waking brings the day's news.
  const wake = useCallback(() => {
    farm.setSleeping(false);
    farm.show({ id: 'news', label: 'Morning news', message: 'news' });
  }, [farm]);
  const darken = useCallback(() => farm.darken(), [farm]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (farm.get().sleeping) {
        if (event.key === 'Escape') wake();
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
  }, [farm, wake]);

  return (
    <div className="hud">
      <header>
        <StatusPanel state={state} area={area} />
        <div className="tools">
          <SoundButton />
          {state.areas.includes('stream') && !sleeping && (
            <button
              type="button"
              className="book-button"
              title="Fish book"
              onClick={() => farm.show({ id: 'fishbook', label: 'Fish book', message: 'fishbook' })}
            >
              <Icon name="fish" />
              <span className="sr">Fish book</span>
            </button>
          )}
          <button type="button" className="menu-button" title="Main menu" onClick={onMenu}>
            <span className="sr">Main menu</span>
          </button>
        </div>
      </header>
      {sleeping ? (
        <SleepScreen minutes={minutes} onDark={darken} onWake={wake} />
      ) : (
        <>
          <TouchPad farm={farm} />
          <button type="button" className="run-button" aria-pressed={running} onClick={() => farm.toggleRun()}>
            Run
          </button>
          {open?.id === 'shop' ? (
            <ShopPanel state={state} game={game} onClose={() => farm.close()} />
          ) : open?.id === 'news' ? (
            <NewsPanel state={state} onClose={() => farm.close()} />
          ) : open?.id === 'kitchen' ? (
            <KitchenPanel state={state} game={game} onClose={() => farm.close()} />
          ) : open?.id === 'storage' ? (
            <StoragePanel state={state} onClose={() => farm.close()} />
          ) : open?.id === 'fishbook' ? (
            <FishBook state={state} onClose={() => farm.close()} />
          ) : open?.id === 'village' || open?.id === 'festival' ? (
            <VillagePanel state={state} game={game} onClose={() => farm.close()} square={open.id === 'festival'} />
          ) : open?.id.startsWith('chat-') ? (
            <ChatPanel who={open.id.slice(5)} line={open.message!} onClose={() => farm.close()} />
          ) : open?.id.startsWith('flowers-') ? (
            <FlowerPanel hive={Number(open.id.slice(8))} money={state.money} game={game} onClose={() => farm.close()} />
          ) : open ? (
            <section className="message" aria-live="polite">
              <p>{open.message}</p>
              <button type="button" onClick={() => farm.close()}>
                Close
              </button>
            </section>
          ) : (
            near && (
              <div className="actions">
                {/* The extra action comes first, so the main one below never moves. */}
                {near.alt && (
                  <button type="button" className="secondary" onClick={() => farm.interactAlt()}>
                    {near.alt.label} <kbd>F</kbd>
                  </button>
                )}
                {near.act || near.message ? (
                  <button type="button" className="primary" onClick={() => farm.interact()}>
                    {near.label} <kbd>E</kbd>
                  </button>
                ) : (
                  <p className="primary status">{near.label}</p>
                )}
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
