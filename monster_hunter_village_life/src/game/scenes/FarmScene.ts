import Phaser from 'phaser';

/** Placeholder farm, drawn with plain shapes. Movement and plots come later. */
export class FarmScene extends Phaser.Scene {
  constructor() {
    super('farm');
  }

  create(): void {
    this.draw();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.draw, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.draw, this);
    });
  }

  private draw(): void {
    this.children.removeAll(true);
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x4f7a3a);
    this.add.rectangle(width / 2, height / 2, 192, 128, 0x6b4a2b);
    this.add
      .text(width / 2, height / 2 + 88, 'Farm (placeholder)', { fontFamily: 'monospace' })
      .setOrigin(0.5);
  }
}
