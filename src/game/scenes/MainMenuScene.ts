import Phaser from 'phaser';

const PETALS = 24;

/** The painted valley behind the React main menu, with blossom drifting across it. */
export class MainMenuScene extends Phaser.Scene {
  private petals: { shape: Phaser.GameObjects.Rectangle; fall: number; drift: number }[] = [];

  constructor() {
    super('menu');
  }

  create(): void {
    this.draw();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.draw, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.draw, this);
    });
  }

  update(_time: number, delta: number): void {
    const { width, height } = this.scale;
    for (const petal of this.petals) {
      const { shape, fall, drift } = petal;
      shape.x -= (drift * delta) / 1000;
      shape.y += (fall * delta) / 1000;
      shape.angle += (fall * delta) / 200;
      // Gone off the bottom or the side: in again at the top.
      if (shape.y > height || shape.x < 0) shape.setPosition(Phaser.Math.Between(0, width * 1.3), 0);
    }
  }

  private draw(): void {
    this.children.removeAll(true);
    const { width, height } = this.scale;
    // Covers the screen, keeping the ground in view: a wide one loses some sky.
    const picture = this.add.image(width / 2, height, 'title-bg').setOrigin(0.5, 1);
    const zoom = Math.max(width / picture.width, height / picture.height);
    picture.setScale(zoom);

    const size = Math.max(2, Math.round(zoom));
    this.petals = Array.from({ length: PETALS }, (_, i) => ({
      shape: this.add.rectangle(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), size * 2, size, i % 3 ? 0xf2a9bb : 0xfdd8dc),
      fall: Phaser.Math.Between(25, 60),
      drift: Phaser.Math.Between(8, 40),
    }));
  }
}
