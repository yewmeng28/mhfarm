import Phaser from 'phaser';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createFarmUiStore } from './app/farmUiStore';
import { createGameStore } from './app/gameStore';
import { onViewportSettled } from './app/refit';
import { createScreenStore } from './app/screenStore';
import { createSaveManager } from './persistence/saveManager';
import { openIndexedDb } from './persistence/storage';
import { BootScene } from './game/scenes/BootScene';
import { FarmScene } from './game/scenes/FarmScene';
import { MainMenuScene } from './game/scenes/MainMenuScene';
import { App } from './ui/menus/App';
import { RotateNotice } from './ui/RotateNotice';
import './ui/styles.css';

const store = createScreenStore();
const farm = createFarmUiStore();
const gameStore = createGameStore();

// The save is loaded before anything can change the game, so it is never overwritten by accident.
async function start() {
  const storage = await openIndexedDb().catch(() => null);
  const saves = await createSaveManager(gameStore, storage);
  // Records when the player left, for progress while away.
  window.addEventListener('pagehide', () => void saves.save());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void saves.save();
  });

  const phaser = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#1f2d1f',
    pixelArt: true,
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    scene: [new BootScene(store), MainMenuScene, new FarmScene(farm, gameStore)],
  });

  onViewportSettled(() => {
    // Undo any scroll the browser applied while the old, wider page was showing.
    window.scrollTo(0, 0);
    phaser.scale.getParentBounds();
    phaser.scale.refresh();
  });

  createRoot(document.getElementById('ui')!).render(
    <StrictMode>
      <App store={store} farm={farm} game={gameStore} saves={saves} />
      <RotateNotice />
    </StrictMode>,
  );
}

void start();
