import Phaser from 'phaser';
import { farmMap, farmTiles, TILE } from '../../content/farmArt';
import { farmBounds, farmSolids, farmSpawn } from '../../content/farmCollision';
import { Player } from '../entities/Player';

type Direction = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd';

/** The farm, drawn from the map data, with the player walking on it. */
export class FarmScene extends Phaser.Scene {
  private player!: Player;
  private keys!: Record<Direction, Phaser.Input.Keyboard.Key>;

  constructor() {
    super('farm');
  }

  create(): void {
    for (const { frame, x, y, depth = 0 } of farmTiles()) {
      this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setDepth(depth);
    }
    // Lower objects are nearer the viewer, so their base line sets the depth.
    for (const { key, x, y } of farmMap.objects) {
      this.add.image(x * TILE, y * TILE, key).setOrigin(0.5, 1).setDepth(y * TILE);
    }

    this.player = new Player(this, farmSpawn, farmSolids(), farmBounds);
    // No key capture, so arrow keys still behave normally on the menus.
    this.keys = this.input.keyboard!.addKeys(
      { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D' },
      false,
    ) as Record<Direction, Phaser.Input.Keyboard.Key>;
    this.input.keyboard!.resetKeys();

    this.fitCamera();
    this.cameras.main.startFollow(this.player.sprite, true);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    });
  }

  update(_time: number, delta: number): void {
    const { up, down, left, right, w, a, s, d } = this.keys;
    const dx = Number(right.isDown || d.isDown) - Number(left.isDown || a.isDown);
    const dy = Number(down.isDown || s.isDown) - Number(up.isDown || w.isDown);
    this.player.update(dx, dy, delta / 1000);
  }

  /** Whole-number zoom so pixels stay square; the map is centred on any axis it does not fill. */
  private fitCamera(): void {
    const { width, height } = this.scale;
    const zoom = Math.max(2, Math.floor(Math.min(width / 320, height / 240)));
    const viewWidth = Math.max(farmBounds.width, width / zoom);
    const viewHeight = Math.max(farmBounds.height, height / zoom);
    this.cameras.main
      .setZoom(zoom)
      .setBounds((farmBounds.width - viewWidth) / 2, (farmBounds.height - viewHeight) / 2, viewWidth, viewHeight);
  }
}
