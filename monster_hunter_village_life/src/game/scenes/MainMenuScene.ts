import Phaser from 'phaser';

/** Plain backdrop behind the React main menu. */
export class MainMenuScene extends Phaser.Scene {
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

  private draw(): void {
    this.children.removeAll(true);
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height * 0.9, width, height * 0.2, 0x4f7a3a);
  }
}
