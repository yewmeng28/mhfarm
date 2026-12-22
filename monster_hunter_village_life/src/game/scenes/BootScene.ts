import Phaser from 'phaser';
import type { Screen, ScreenStore } from '../../app/screenStore';

/** Loads shared assets (none yet), then keeps the active scene in step with the screen store. */
export class BootScene extends Phaser.Scene {
  constructor(private readonly store: ScreenStore) {
    super('boot');
  }

  create(): void {
    // Screen names double as scene keys.
    const scenes = this.game.scene;
    let current: Screen = this.store.get();

    this.store.subscribe(() => {
      scenes.stop(current);
      current = this.store.get();
      scenes.start(current);
    });

    this.scene.start(current);
  }
}
