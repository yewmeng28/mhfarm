import Phaser from 'phaser';
import { DISCLAIMER, WORKING_TITLE } from '../../content/branding';

/** First scene: title and disclaimer, drawn with plain shapes only. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    this.draw();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.draw, this);
  }

  private draw(): void {
    this.children.removeAll(true);
    const { width, height } = this.scale;
    const text = {
      align: 'center',
      fontFamily: 'monospace',
      wordWrap: { width: Math.min(width - 32, 560) },
    };

    this.add.rectangle(width / 2, height * 0.9, width, height * 0.2, 0x4f7a3a);
    this.add
      .text(width / 2, height * 0.25, WORKING_TITLE, { ...text, fontSize: '28px', color: '#f4e3b2' })
      .setOrigin(0.5);
    this.add
      .text(width / 2, height * 0.55, DISCLAIMER, { ...text, fontSize: '14px', color: '#ffffff' })
      .setOrigin(0.5);
  }
}
