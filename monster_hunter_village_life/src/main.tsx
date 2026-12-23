import Phaser from 'phaser';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createFarmUiStore } from './app/farmUiStore';
import { soundsFor } from './audio/events';
import { sound } from './audio/sound';
import { createGameStore } from './app/gameStore';
import { isHeldUpright } from './app/orientation';
import { onViewportSettled } from './app/refit';
import { markStage, stageFor } from './app/stage';
import { createScreenStore } from './app/screenStore';
import { cloudConfig } from './persistence/cloudConfig';
import { createSupabaseCloud } from './persistence/cloudSync';
import { createSaveManager } from './persistence/saveManager';
import { openIndexedDb } from './persistence/storage';
import { BootScene } from './game/scenes/BootScene';
import { AreaScene } from './game/scenes/AreaScene';
import { MainMenuScene } from './game/scenes/MainMenuScene';
import { App } from './ui/menus/App';
import './ui/styles.css';

const store = createScreenStore();
const farm = createFarmUiStore();
const gameStore = createGameStore();

// The save is loaded before anything can change the game, so it is never overwritten by accident.
async function start() {
  // Development previews: ?dev lists them. The published site has none of this.
  const asked = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('dev') : null;
  let preview: Awaited<ReturnType<typeof import('./dev/preview').openPreview>> = null;
  if (import.meta.env.DEV && asked !== null) {
    preview = (await import('./dev/preview')).openPreview(asked);
    if (!preview) return;
  }

  // A preview never reads or writes the real save.
  const storage = preview ? null : await openIndexedDb().catch(() => null);
  const saves = await createSaveManager(gameStore, storage);
  if (preview) gameStore.load(preview.scenario.state());
  // Records when the player left, for progress while away.
  window.addEventListener('pagehide', () => void saves.save());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void saves.save();
  });

  // Browsers hold sound back until the first touch or key.
  window.addEventListener('pointerdown', sound.unlock);
  window.addEventListener('keydown', sound.unlock);
  // Some phones only count the lifting of a finger.
  window.addEventListener('pointerup', sound.unlock);
  let last = gameStore.get();
  gameStore.subscribe(() => {
    const now = gameStore.get();
    soundsFor(last, now).forEach((name) => sound.play(name));
    last = now;
  });

  // Lay the stage out before anything reads it.
  const measure = () => stageFor(window.innerWidth, window.innerHeight, isHeldUpright());
  const first = measure();
  markStage(first);

  const phaser = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#1f2d1f',
    pixelArt: true,
    // Sized by hand below: Phaser cannot measure a turned stage.
    scale: { mode: Phaser.Scale.NONE, width: first.width, height: first.height },
    scene: [new BootScene(store), MainMenuScene, new AreaScene(farm, gameStore, preview?.hooks)],
  });

  const layout = () => {
    const stage = measure();
    markStage(stage);
    // Undo any scroll the browser applied while the old, wider page was showing.
    window.scrollTo(0, 0);
    phaser.scale.resize(stage.width, stage.height);
  };
  window.addEventListener('resize', layout);
  onViewportSettled(layout);

  const config = cloudConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);
  // No cloud in a preview, so made-up progress can never be uploaded.
  const cloud = preview ? null : config && createSupabaseCloud(config);
  if (preview) store.set('farm');

  // A long press would otherwise open the browser's menu over the game.
  document.addEventListener('contextmenu', (event) => {
    if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
  });

  createRoot(document.getElementById('ui')!).render(
    <StrictMode>
      <App store={store} farm={farm} game={gameStore} saves={saves} cloud={cloud} />
    </StrictMode>,
  );
}

void start();
