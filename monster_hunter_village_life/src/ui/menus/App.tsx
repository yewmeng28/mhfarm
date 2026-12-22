import { useState, useSyncExternalStore } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import type { GameStore } from '../../app/gameStore';
import type { ScreenStore } from '../../app/screenStore';
import { DISCLAIMER, WORKING_TITLE } from '../../content/branding';
import { Hud } from '../hud/Hud';

interface Props {
  store: ScreenStore;
  farm: FarmUiStore;
  game: GameStore;
}

export function App({ store, farm, game }: Props) {
  const screen = useSyncExternalStore(store.subscribe, store.get);
  const [aboutOpen, setAboutOpen] = useState(false);

  if (screen === 'farm') {
    return <Hud farm={farm} game={game} onMenu={() => store.set('menu')} />;
  }

  return (
    <main className="menu">
      <h1>{WORKING_TITLE}</h1>
      {aboutOpen ? (
        <section aria-labelledby="about-heading">
          <h2 id="about-heading">About / Credits</h2>
          <p>{DISCLAIMER}</p>
          <button type="button" onClick={() => setAboutOpen(false)}>
            Back
          </button>
        </section>
      ) : (
        <>
          <nav>
            <button type="button" onClick={() => store.set('farm')}>
              Start
            </button>
            <button type="button" onClick={() => setAboutOpen(true)}>
              About / Credits
            </button>
          </nav>
          <footer>{DISCLAIMER}</footer>
        </>
      )}
    </main>
  );
}
