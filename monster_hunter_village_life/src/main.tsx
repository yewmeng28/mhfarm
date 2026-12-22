import Phaser from 'phaser';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createScreenStore } from './app/screenStore';
import { BootScene } from './game/scenes/BootScene';
import { FarmScene } from './game/scenes/FarmScene';
import { MainMenuScene } from './game/scenes/MainMenuScene';
import { App } from './ui/menus/App';
import './ui/styles.css';

const store = createScreenStore();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1f2d1f',
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [new BootScene(store), MainMenuScene, FarmScene],
});

createRoot(document.getElementById('ui')!).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
);
