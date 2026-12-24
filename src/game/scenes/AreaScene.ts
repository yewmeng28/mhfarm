import Phaser from 'phaser';
import type { FarmUiStore, Prompt } from '../../app/farmUiStore';
import type { GameStore } from '../../app/gameStore';
import { heldKeys } from '../../app/heldKeys';
import { placePrompt } from '../../app/prompts';
import { sound } from '../../audio/sound';
import { AREAS, exitAt, HOUSE_ENTRY, type Area, type AreaId, type Edge } from '../../content/areas';
import { farmTiles, TILE } from '../../content/farmArt';
import { depthFor, farmBounds, farmSpawn, solidsFor } from '../../content/farmCollision';
import type { ExpansionId } from '../../content/shop';
import { cameraFor } from '../../sim/camera';
import { nearby } from '../../sim/interaction';
import type { Point } from '../../sim/movement';
import { createView, type AreaView } from '../areas';
import type { DevHooks } from '../devHooks';
import { AreaLife } from '../entities/AreaLife';
import { Player } from '../entities/Player';
import { Ripples } from '../entities/Ripples';
import { Weather } from '../entities/Weather';

type Direction = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'shift';

/**
 * Whichever area the player is in. This handles what every area shares: drawing the map, walking,
 * doors and edges, and offering what is in reach. The rest is the area's view (see game/areas).
 */
export class AreaScene extends Phaser.Scene {
  private area!: Area;
  private entry?: Edge;
  private arriveAt?: Point;
  private view!: AreaView;
  private player!: Player;
  private life!: AreaLife;
  private ripples!: Ripples;
  private weather!: Weather;
  private keys!: Record<Direction, Phaser.Input.Keyboard.Key>;
  private preview?: (seconds: number, player: Point) => void;

  constructor(
    private readonly ui: FarmUiStore,
    private readonly gameStore: GameStore,
    private readonly dev?: DevHooks,
  ) {
    super('farm');
  }

  init(data: { area?: AreaId; entry?: Edge; at?: Point }): void {
    this.arriveAt = data.at;
    this.area = AREAS[data.area ?? this.dev?.area ?? 'farm'];
    this.entry = data.entry;
  }

  preload(): void {
    this.dev?.preload(this);
  }

  create(): void {
    const { id, name } = this.area;
    this.ui.reset(name);
    this.ripples = new Ripples(this);
    this.view = createView(this.area, {
      scene: this,
      game: this.gameStore,
      ui: this.ui,
      ripples: this.ripples,
      life: () => this.life,
      player: () => this.player,
    });
    const { map, ground } = this.view;

    this.add.image(-map.margin, -map.margin, ground).setOrigin(0);
    for (const { frame, x, y, depth } of farmTiles(map)) {
      this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setDepth(depth);
    }
    this.view.create();
    // Lower objects are nearer the viewer, so where one meets the ground sets its depth.
    for (const { key, x, y } of map.objects) {
      this.add.image(x * TILE, y * TILE, key).setOrigin(0.5, 1).setDepth(depthFor(key, y * TILE));
    }

    this.life = new AreaLife(this, [...this.area.animals, ...this.view.animals()], id === 'farm');
    this.view.stock();
    // Without an arrival edge: the farmhouse door, or elsewhere the way in.
    const spawn =
      this.arriveAt ?? ((this.entry && this.area.entries[this.entry]) || (id === 'farm' ? farmSpawn : (Object.values(this.area.entries)[0] ?? HOUSE_ENTRY)));
    this.preview = (id === this.dev?.area && this.dev.create(this)) || undefined;
    const solids = [...solidsFor(map, this.view.planked()), ...this.view.solids()];
    this.player = new Player(this, spawn, solids, farmBounds);

    // No key capture, so arrow keys still behave normally on the menus.
    this.keys = this.input.keyboard!.addKeys(
      { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D', shift: 'SHIFT' },
      false,
    ) as Record<Direction, Phaser.Input.Keyboard.Key>;
    // Whatever is still held from the last area carries on: running through a door stays running.
    for (const key of Object.values(this.keys)) if (heldKeys.has(key.keyCode)) key.isDown = true;

    this.weather = new Weather(this, id, this.area.map.margin);
    this.player.wear(this.weather.falling(this.gameStore.get().minutes));
    this.fitCamera();
    this.cameras.main.startFollow(this.player.sprite, true);
    this.cameras.main.fadeIn(250);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    });
  }

  update(_time: number, delta: number): void {
    const { up, down, left, right, w, a, s, d, shift } = this.keys;
    const dx = Number(right.isDown || d.isDown) - Number(left.isDown || a.isDown);
    const dy = Number(down.isDown || s.isDown) - Number(up.isDown || w.isDown);
    const pad = this.ui.getPad();
    const still = this.ui.get().open !== null || this.ui.get().sleeping;
    const moveX = still ? 0 : dx || pad.x;
    const moveY = still ? 0 : dy || pad.y;
    this.player.update(moveX, moveY, delta / 1000, shift.isDown || this.ui.get().running);
    if (this.leave()) return;

    // A long stall (a background tab) counts as one second; offline growth comes with saving.
    const seconds = Math.min(delta / 1000, 1);
    const step = Math.min(delta / 1000, 0.1);
    this.gameStore.tick(seconds);
    this.life.update(step, this.player.position);
    this.view.update({ seconds, step, walking: Boolean(moveX || moveY) });
    this.preview?.(step, this.player.position);
    this.weather.update(step, this.gameStore.get().minutes);
    this.player.wear(this.weather.falling(this.gameStore.get().minutes));
    this.view.redraw(this.gameStore.get());
    this.ripples.update();
    this.ui.setNear(this.promptHere());
  }

  /** Goes through a door or off an edge, if the player has reached one. */
  private leave(): boolean {
    const { x, y } = this.player.position;
    const door = this.area.doors?.find(({ rect }) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height);
    if (door) {
      sound.play('door');
      this.scene.restart({ area: door.to, at: door.at });
      return true;
    }

    const exit = exitAt(this.area, this.player.position);
    // Home is always open; the rest must have been bought.
    const open = exit && (exit.to === 'farm' || this.gameStore.get().areas.includes(exit.to as ExpansionId));
    if (!open) return false;
    this.scene.restart({ area: exit.to, entry: exit.entry });
    return true;
  }

  /** What is underfoot first, then the fixed places, then whatever else is about. */
  private promptHere(): Prompt | null {
    const position: Point = this.player.position;
    const underfoot = this.view.underfoot(position);
    if (underfoot) return underfoot;
    const item = nearby(position, this.view.places());
    if (item) return this.view.place(item) ?? placePrompt(this.gameStore, item.id) ?? item;
    return this.view.nearby(position);
  }

  private fitCamera(): void {
    const { zoom, bounds } = cameraFor(this.scale.width, this.scale.height, farmBounds);
    this.cameras.main.setZoom(zoom).setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
  }
}
