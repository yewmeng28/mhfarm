import Phaser from 'phaser';
import type { FarmUiStore, Prompt } from '../../app/farmUiStore';
import type { GameState, GameStore } from '../../app/gameStore';
import { fishingPrompt, henPrompt, hivePrompt, lockedPrompt, placePrompt, plotPrompt } from '../../app/prompts';
import { FLOWER_IDS } from '../../content/honey';
import type { ExpansionId } from '../../content/shop';
import { AREA_HEIGHT, AREA_WIDTH, AREAS, BOBBER, exitAt, HIVE_SPOTS, type Area, type AreaId, type Edge } from '../../content/areas';
import { farmPlots, farmTiles, FRAME, plotId, TILE } from '../../content/farmArt';
import { farmBounds, farmSpawn, solidsFor } from '../../content/farmCollision';
import { EGG_SPOTS } from '../../content/farmLife';
import { cameraFor } from '../../sim/camera';
import { cast, IDLE, reel, step, type Fishing } from '../../sim/fishing';
import { nearby } from '../../sim/interaction';
import type { Point, Rect } from '../../sim/movement';
import type { DevHooks } from '../devHooks';
import { AreaLife } from '../entities/AreaLife';
import { Player } from '../entities/Player';

type Direction = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd';
type Image = Phaser.GameObjects.Image;

/** Whichever area the player is in, drawn from its map. Walking off an edge changes area. */
export class AreaScene extends Phaser.Scene {
  private area!: Area;
  private entry?: Edge;
  private player!: Player;
  private life!: AreaLife;
  private keys!: Record<Direction, Phaser.Input.Keyboard.Key>;

  // Farm
  private plots = new Map<string, { wet: Image; crop: Image }>();
  private cursor?: Phaser.GameObjects.Rectangle;
  private drawn?: GameState['plots'];
  private eggs: Image[] = [];
  private barriers: { area: ExpansionId; image: Image }[] = [];
  // Grove
  private hives: { hive: Image; flowers: Image }[] = [];
  // Stream
  private fishing: Fishing = IDLE;
  private bobber?: Image;
  private preview?: (seconds: number, player: Point) => void;

  constructor(
    private readonly ui: FarmUiStore,
    private readonly gameStore: GameStore,
    private readonly dev?: DevHooks,
  ) {
    super('farm');
  }

  init(data: { area?: AreaId; entry?: Edge }): void {
    this.area = AREAS[data.area ?? this.dev?.area ?? 'farm'];
    this.entry = data.entry;
  }

  preload(): void {
    this.dev?.preload(this);
  }

  create(): void {
    const { map, id, name } = this.area;
    this.ui.reset(name);
    this.plots = new Map();
    this.cursor = undefined;
    this.drawn = undefined;
    this.eggs = [];
    this.barriers = [];
    this.hives = [];
    this.fishing = IDLE;
    this.bobber = undefined;

    this.add.image(-map.margin, -map.margin, this.area.ground).setOrigin(0);
    for (const { frame, x, y, depth } of farmTiles(map)) {
      this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setDepth(depth);
    }
    if (id === 'farm') this.createFarm();
    if (id === 'grove') this.createGrove();
    if (id === 'stream') {
      this.bobber = this.add.image(BOBBER.x, BOBBER.y, 'bobber', 0).setDepth(BOBBER.y).setVisible(false);
    }
    // Lower objects are nearer the viewer, so their base line sets the depth.
    for (const { key, x, y } of map.objects) {
      this.add.image(x * TILE, y * TILE, key).setOrigin(0.5, 1).setDepth(y * TILE);
    }

    this.life = new AreaLife(this, this.area.animals, id === 'farm');
    // Without an arrival edge: the farmhouse door, or elsewhere the way in.
    const spawn =
      (this.entry && this.area.entries[this.entry]) || (id === 'farm' ? farmSpawn : Object.values(this.area.entries)[0]!);
    this.preview = (this.area.id === this.dev?.area && this.dev.create(this)) || undefined;
    this.player = new Player(this, spawn, [...solidsFor(map), ...this.extraSolids()], farmBounds);

    // No key capture, so arrow keys still behave normally on the menus.
    this.keys = this.input.keyboard!.addKeys(
      { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D' },
      false,
    ) as Record<Direction, Phaser.Input.Keyboard.Key>;

    this.fitCamera();
    this.cameras.main.startFollow(this.player.sprite, true);
    this.cameras.main.fadeIn(250);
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
    const moveX = still ? 0 : dx || pad.x;
    const moveY = still ? 0 : dy || pad.y;
    this.player.update(moveX, moveY, delta / 1000);

    const exit = exitAt(this.area, this.player.position);
    // Home is always open; the rest must have been bought.
    if (exit && (exit.to === 'farm' || this.gameStore.get().areas.includes(exit.to))) {
      this.scene.restart({ area: exit.to, entry: exit.entry });
      return;
    }

    // A long stall (a background tab) counts as one second; offline growth comes with saving.
    const seconds = Math.min(delta / 1000, 1);
    this.gameStore.tick(seconds);
    this.life.update(Math.min(delta / 1000, 0.1), this.player.position);
    this.preview?.(Math.min(delta / 1000, 0.1), this.player.position);
    // Walking away pulls the line in.
    this.fishing = moveX || moveY ? IDLE : step(this.fishing, seconds);
    this.redraw();
    this.ui.setNear(this.promptHere());
  }

  private createFarm(): void {
    for (const { id, x, y } of farmPlots) {
      const image = (frame: number) =>
        this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setVisible(false);
      this.plots.set(id, { wet: image(FRAME.wetSoil), crop: image(FRAME.crop.herb[0]) });
    }
    // Outlines the plot the player is standing on.
    this.cursor = this.add.rectangle(0, 0, TILE, TILE).setOrigin(0).setStrokeStyle(1, 0xf4e3b2).setVisible(false);
    this.barriers = [
      { area: 'stream', image: this.add.image(AREA_WIDTH - 10, 10 * TILE + 2, 'barrier-side').setOrigin(0.5, 1).setDepth(10 * TILE) },
      { area: 'grove', image: this.add.image(14 * TILE, AREA_HEIGHT - 4, 'barrier').setOrigin(0.5, 1).setDepth(AREA_HEIGHT) },
    ];
    this.eggs = EGG_SPOTS.map(({ x, y }) => this.add.image(x, y, 'egg').setOrigin(0.5, 1).setDepth(y));
  }

  private createGrove(): void {
    this.hives = HIVE_SPOTS.map(({ x, y }) => ({
      hive: this.add.image(x, y, 'hive', 0).setOrigin(0.5, 1).setDepth(y),
      flowers: this.add.image(x, y + 38, 'flowerbed', 0).setOrigin(0.5, 1).setDepth(1),
    }));
  }

  private extraSolids(): Rect[] {
    return this.area.id === 'grove' ? HIVE_SPOTS.map(({ x, y }) => ({ x: x - 9, y: y - 9, width: 18, height: 9 })) : [];
  }

  private redraw(): void {
    const state = this.gameStore.get();
    if (this.area.id === 'farm') {
      this.eggs.forEach((egg, i) => egg.setVisible(i < state.nestEggs));
      for (const { area, image } of this.barriers) image.setVisible(!state.areas.includes(area));
      this.drawPlots(state.plots);
    }
    this.hives.forEach(({ hive, flowers }, i) => {
      hive.setFrame(state.hives[i]!.honey > 0 ? 1 : 0);
      const { flower } = state.hives[i]!;
      flowers.setFrame(flower ? 1 + FLOWER_IDS.indexOf(flower) : 0);
    });
    if (this.bobber) {
      const out = this.fishing.phase === 'waiting' || this.fishing.phase === 'bite';
      const bite = this.fishing.phase === 'bite';
      this.bobber
        .setVisible(out)
        .setFrame(bite ? 1 : 0)
        .setY(BOBBER.y + (bite ? 0 : Math.round(Math.sin(this.time.now / 300))));
    }
  }

  /** Plots first, then fixed places, then eggs, then hens. */
  private promptHere(): Prompt | null {
    const position: Point = this.player.position;
    const tile = { x: Math.floor(position.x / TILE), y: Math.floor((position.y - 3) / TILE) };
    const plot = plotId(tile.x, tile.y);
    const onPlot = this.plots.has(plot);
    this.cursor?.setPosition(tile.x * TILE, tile.y * TILE).setVisible(onPlot);
    if (onPlot) return plotPrompt(this.gameStore, plot);

    const item = nearby(position, this.area.interactables);
    if (item?.id === 'fishing') return this.fishingHere();
    if (item?.id.startsWith('hive-')) {
      const hive = Number(item.id.slice(5));
      return hivePrompt(this.gameStore, hive, () => this.ui.show({ id: `flowers-${hive}`, label: 'Flowers', message: 'flowers' }));
    }
    if (item?.id === 'farmhouse') return { id: item.id, label: item.label, act: () => this.sleep() };
    if (item) return placePrompt(this.gameStore, item.id) ?? item;
    if (this.area.id !== 'farm') return null;

    const { areas } = this.gameStore.get();
    const atEast = position.x > AREA_WIDTH - 36 && position.y > 8 * TILE && position.y < 11 * TILE;
    const atSouth = position.y > AREA_HEIGHT - 28 && position.x > 12 * TILE && position.x < 16 * TILE;
    if (atEast && !areas.includes('stream')) return lockedPrompt('stream');
    if (atSouth && !areas.includes('grove')) return lockedPrompt('grove');

    const laid = EGG_SPOTS.slice(0, this.gameStore.get().nestEggs);
    if (laid.some((egg) => Math.hypot(egg.x - position.x, egg.y - position.y) < 10)) {
      return placePrompt(this.gameStore, 'egg');
    }
    const hen = this.life.henNear(position);
    return hen === null ? null : henPrompt(this.gameStore, hen);
  }

  private fishingHere(): Prompt {
    return fishingPrompt(
      this.gameStore,
      this.fishing,
      () => (this.fishing = cast(Math.random, this.gameStore.useBait())),
      () => {
        this.fishing = reel(this.fishing, Math.random);
        if (this.fishing.phase === 'caught') this.gameStore.catchFish(this.fishing.fish);
      },
    );
  }

  private sleep(): void {
    this.gameStore.sleep();
    this.ui.setSleeping(true);
  }

  private drawPlots(plots: GameState['plots']): void {
    if (plots === this.drawn) return;
    this.drawn = plots;
    for (const [id, { wet, crop }] of this.plots) {
      const planted = plots[id];
      wet.setVisible(planted?.watered ?? false);
      crop.setVisible(planted !== undefined);
      if (planted) crop.setFrame(FRAME.crop[planted.kind][planted.stage - 1]!);
    }
  }

  private fitCamera(): void {
    const { zoom, bounds } = cameraFor(this.scale.width, this.scale.height, farmBounds);
    this.cameras.main.setZoom(zoom).setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
  }
}
