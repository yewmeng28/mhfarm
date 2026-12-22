import { useState, useSyncExternalStore } from 'react';
import type { ScreenStore } from '../../app/screenStore';
import { DISCLAIMER, WORKING_TITLE } from '../../content/branding';

export function App({ store }: { store: ScreenStore }) {
  const screen = useSyncExternalStore(store.subscribe, store.get);
  const [aboutOpen, setAboutOpen] = useState(false);

  if (screen === 'farm') {
    return (
      <div className="hud">
        <button type="button" onClick={() => store.set('menu')}>
          Main menu
        </button>
      </div>
    );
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
