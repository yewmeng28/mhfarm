import Phaser from 'phaser';
import { farmMap, farmTiles, TILE } from '../../content/farmArt';

/** The farm, drawn from the map data. Movement and farming come later. */
export class FarmScene extends Phaser.Scene {
  constructor() {
    super('farm');
  }

  create(): void {
    for (const { frame, x, y } of farmTiles()) {
      this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0);
    }
    // Lower objects are nearer the viewer, so their base line sets the depth.
    for (const { key, x, y } of farmMap.objects) {
      this.add.image(x * TILE, y * TILE, key).setOrigin(0.5, 1).setDepth(y * TILE);
    }

    this.fitCamera();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    });
  }

  /** Shows the whole farm, at a whole-number zoom when there is room so pixels stay square. */
  private fitCamera(): void {
    const width = farmMap.ground[0]!.length * TILE;
    const height = farmMap.ground.length * TILE;
    const fit = Math.min(this.scale.width / width, this.scale.height / height);
    this.cameras.main.setZoom(fit >= 1 ? Math.floor(fit) : fit).centerOn(width / 2, height / 2);
  }
}
