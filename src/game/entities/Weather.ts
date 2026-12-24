import type Phaser from 'phaser';
import { sound } from '../../audio/sound';
import { AREA_HEIGHT, AREA_WIDTH, type AreaId } from '../../content/areas';
import { MINUTES_PER_DAY } from '../../sim/clock';
import { RAIN_STREAKS } from '../../content/water';
import { dayOf, weatherOn } from '../../sim/daily';

/** Indoors and down the mine it stays dry. */
const OUTDOORS: AreaId[] = ['farm', 'pasture', 'stream', 'grove', 'village'];
const INDOORS: AreaId[] = ['house', 'kitchen'];
const EVENING = 18;

/** Rain on screen, and which music and weather should be heard. */
export class Weather {
  private readonly rain?: { shade: Phaser.GameObjects.Rectangle; drops: Phaser.GameObjects.TileSprite };

  constructor(
    scene: Phaser.Scene,
    private readonly area: AreaId,
    /** How far the painted ground runs past the area. */
    margin: number,
  ) {
    if (!OUTDOORS.includes(area)) return;
    const width = AREA_WIDTH + margin * 2;
    const height = AREA_HEIGHT + margin * 2;
    if (!scene.textures.exists('raindrops')) {
      // A tile of slanted streaks, drawn once.
      const tile = scene.make.graphics({}, false);
      tile.fillStyle(0xcfe8ff, 0.75);
      for (let i = 0; i < RAIN_STREAKS; i++) {
        const x = (i * 37) % 64;
        const y = (i * 23) % 64;
        for (let k = 0; k < 5; k++) tile.fillRect((x + 64 - k) % 64, (y + k * 2) % 64, 1, 2);
      }
      tile.generateTexture('raindrops', 64, 64);
      tile.destroy();
    }
    this.rain = {
      shade: scene.add.rectangle(-margin, -margin, width, height, 0x1c2c48, 0.15).setOrigin(0).setDepth(9_000),
      drops: scene.add.tileSprite(-margin, -margin, width, height, 'raindrops').setOrigin(0).setDepth(9_001).setAlpha(0.42),
    };
  }

  /** It is raining where the player is. */
  falling(minutes: number): boolean {
    return OUTDOORS.includes(this.area) && weatherOn(dayOf(minutes)) === 'rain';
  }

  update(seconds: number, minutes: number): void {
    const raining = weatherOn(dayOf(minutes)) === 'rain';
    const evening = (minutes % MINUTES_PER_DAY) / 60 >= EVENING;
    sound.setAmbience({
      music: INDOORS.includes(this.area) || evening ? 'home' : 'fields',
      rain: this.falling(minutes),
    });
    if (!this.rain) return;
    this.rain.shade.setVisible(raining);
    this.rain.drops.setVisible(raining);
    this.rain.drops.tilePositionX += seconds * 80;
    this.rain.drops.tilePositionY -= seconds * 170;
  }
}
