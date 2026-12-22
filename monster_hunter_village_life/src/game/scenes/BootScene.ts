import Phaser from 'phaser';
import type { Screen, ScreenStore } from '../../app/screenStore';
import farmer from '../../assets/sprites/farmer.png';
import blossom from '../../assets/sprites/blossom.png';
import farmhouse from '../../assets/sprites/farmhouse.png';
import lantern from '../../assets/sprites/lantern.png';
import pond from '../../assets/sprites/pond.png';
import shed from '../../assets/sprites/shed.png';
import tree from '../../assets/sprites/tree.png';
import well from '../../assets/sprites/well.png';
import groundUrl from '../../assets/tilesets/farm-ground.png';
import tilesUrl from '../../assets/tilesets/farm-tiles.png';
import { PLAYER_FRAME, TILE } from '../../content/farmArt';

const sprites = { blossom, farmhouse, lantern, pond, shed, tree, well };

/** Loads the art, then keeps the active scene in step with the screen store. */
export class BootScene extends Phaser.Scene {
  constructor(private readonly store: ScreenStore) {
    super('boot');
  }

  preload(): void {
    this.load.image('farm-ground', groundUrl);
    this.load.spritesheet('farm-tiles', tilesUrl, { frameWidth: TILE, frameHeight: TILE });
    this.load.spritesheet('farmer', farmer, { frameWidth: PLAYER_FRAME.width, frameHeight: PLAYER_FRAME.height });
    for (const [key, url] of Object.entries(sprites)) this.load.image(key, url);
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
