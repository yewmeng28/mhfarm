import Phaser from 'phaser';
import type { FarmUiStore, Prompt } from '../../app/farmUiStore';
import type { GameState, GameStore } from '../../app/gameStore';
import { henPrompt, placePrompt, plotPrompt } from '../../app/prompts';
import { farmMap, farmPlots, farmTiles, FRAME, plotId, TILE } from '../../content/farmArt';
import { farmBounds, farmSolids, farmSpawn } from '../../content/farmCollision';
import { farmInteractables } from '../../content/farmInteractables';
import { nearby } from '../../sim/interaction';
import { EGG_SPOTS } from '../../content/farmLife';
import { FarmLife } from '../entities/FarmLife';
import { Player } from '../entities/Player';

type Direction = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd';

/** The farm, drawn from the map data, with the player walking on it. */
export class FarmScene extends Phaser.Scene {
  private player!: Player;
  private life!: FarmLife;
  private keys!: Record<Direction, Phaser.Input.Keyboard.Key>;

  private plots = new Map<string, { wet: Phaser.GameObjects.Image; crop: Phaser.GameObjects.Image }>();
  private cursor!: Phaser.GameObjects.Rectangle;
  private drawn?: GameState['plots'];
  private eggs: Phaser.GameObjects.Image[] = [];

  constructor(
    private readonly ui: FarmUiStore,
    private readonly gameStore: GameStore,
  ) {
    super('farm');
  }

  create(): void {
    this.ui.reset();
    this.add.image(0, 0, 'farm-ground').setOrigin(0);
    for (const { frame, x, y, depth } of farmTiles()) {
      this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setDepth(depth);
    }
    for (const { id, x, y } of farmPlots) {
      const image = (frame: number) =>
        this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setVisible(false);
      this.plots.set(id, { wet: image(FRAME.wetSoil), crop: image(FRAME.herb[0]) });
    }
    this.drawn = undefined;
    // Outlines the plot the player is standing on.
    this.cursor = this.add.rectangle(0, 0, TILE, TILE).setOrigin(0).setStrokeStyle(1, 0xf4e3b2).setVisible(false);
    // Lower objects are nearer the viewer, so their base line sets the depth.
    for (const { key, x, y } of farmMap.objects) {
      this.add.image(x * TILE, y * TILE, key).setOrigin(0.5, 1).setDepth(y * TILE);
    }

    this.eggs = EGG_SPOTS.map(({ x, y }) => this.add.image(x, y, 'egg').setOrigin(0.5, 1).setDepth(y));
    this.life = new FarmLife(this);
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
    const pad = this.ui.getPad();
    const still = this.ui.get().open !== null || this.ui.get().sleeping;
    this.player.update(still ? 0 : dx || pad.x, still ? 0 : dy || pad.y, delta / 1000);

    // A long stall (a background tab) counts as one second; offline growth comes with saving.
    this.gameStore.tick(Math.min(delta / 1000, 1));
    this.drawPlots();
    this.life.update(Math.min(delta / 1000, 0.1), this.player.position);

    const { nestEggs } = this.gameStore.get();
    this.eggs.forEach((egg, i) => egg.setVisible(i < nestEggs));
    this.ui.setNear(this.promptHere());
  }

  /** Plots first, then fixed places, then eggs, then hens. */
  private promptHere(): Prompt | null {
    const position = this.player.position;
    const tile = { x: Math.floor(position.x / TILE), y: Math.floor((position.y - 3) / TILE) };
    const plot = plotId(tile.x, tile.y);
    const onPlot = this.plots.has(plot);
    this.cursor.setPosition(tile.x * TILE, tile.y * TILE).setVisible(onPlot);
    if (onPlot) return plotPrompt(this.gameStore, plot);

    const item = nearby(position, farmInteractables);
    if (item?.id === 'farmhouse') return { id: item.id, label: item.label, act: () => this.sleep() };
    if (item) return placePrompt(this.gameStore, item.id) ?? item;

    const laid = EGG_SPOTS.slice(0, this.gameStore.get().nestEggs);
    if (laid.some((egg) => Math.hypot(egg.x - position.x, egg.y - position.y) < 10)) {
      return placePrompt(this.gameStore, 'egg');
    }
    const hen = this.life.henNear(position);
    return hen === null ? null : henPrompt(this.gameStore, hen);
  }

  private sleep(): void {
    this.gameStore.sleep();
    this.ui.setSleeping(true);
  }

  private drawPlots(): void {
    const { plots } = this.gameStore.get();
    if (plots === this.drawn) return;
    this.drawn = plots;
    for (const [id, { wet, crop }] of this.plots) {
      const planted = plots[id];
      wet.setVisible(planted?.watered ?? false);
      crop.setVisible(planted !== undefined);
      if (planted) crop.setFrame(FRAME.herb[planted.stage - 1]!);
    }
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
