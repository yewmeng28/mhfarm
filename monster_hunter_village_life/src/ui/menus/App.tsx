import { useState, useSyncExternalStore } from 'react';
import type { FarmUiStore } from '../../app/farmUiStore';
import { lockLandscape } from '../../app/orientation';
import type { GameStore } from '../../app/gameStore';
import type { ScreenStore } from '../../app/screenStore';
import { DISCLAIMER } from '../../content/branding';
import type { Cloud } from '../../persistence/cloudSync';
import type { SaveManager } from '../../persistence/saveManager';
import { Hud } from '../hud/Hud';
import { SavePanel } from './SavePanel';
import { TitleGuests, TitleHeading } from './TitleScreen';

interface Props {
  store: ScreenStore;
  farm: FarmUiStore;
  game: GameStore;
  saves: SaveManager;
  cloud?: Cloud | null;
}

export function App({ store, farm, game, saves, cloud = null }: Props) {
  const screen = useSyncExternalStore(store.subscribe, store.get);
  const [panel, setPanel] = useState<'about' | 'saves' | null>(null);

  if (screen === 'farm') {
    return <Hud farm={farm} game={game} onMenu={() => store.set('menu')} />;
  }

  return (
    <main className="menu">
      <TitleGuests />
      <TitleHeading />
      {panel === 'saves' ? (
        <SavePanel saves={saves} cloud={cloud} onBack={() => setPanel(null)} />
      ) : panel === 'about' ? (
        <section aria-labelledby="about-heading">
          <h2 id="about-heading">About / Credits</h2>
          <p>{DISCLAIMER}</p>
          <button type="button" onClick={() => setPanel(null)}>
            Back
          </button>
        </section>
      ) : (
        <>
          <nav>
            <button type="button" onClick={() => {
                void lockLandscape();
                store.set('farm');
              }}>
              Start
            </button>
            <button type="button" onClick={() => setPanel('saves')}>
              Save data
            </button>
            <button type="button" onClick={() => setPanel('about')}>
              About / Credits
            </button>
          </nav>
          {saves.notice() && <p role="alert">{saves.notice()}</p>}
          <footer>{DISCLAIMER}</footer>
        </>
      )}
    </main>
  );
}
