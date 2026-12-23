import Phaser from 'phaser';
import type { FarmUiStore, Prompt } from '../../app/farmUiStore';
import type { GameState, GameStore } from '../../app/gameStore';
import { fishingPrompt, henPrompt, hivePrompt, lockedPrompt, mossoaPrompt, orePrompt, placePrompt, plotPrompt, rockfallPrompt, tengguliPrompt, villagerPrompt } from '../../app/prompts';
import { BARRIERS } from '../../content/barriers';
import { ORE_HITS } from '../../content/balance';
import { ROCKS } from '../../content/mine';
import { POND_RIPPLES, waterSpots } from '../../content/water';
import { FISH_IDS } from '../../content/fish';
import { FLOWER_IDS } from '../../content/honey';
import { ORE_IDS } from '../../content/mine';
import type { ExpansionId } from '../../content/shop';
import { TENGGULI } from '../../content/tengguli';
import { VILLAGERS } from '../../content/villagers';
import mineMap from '../../content/mineMap.json';
import { AREA_HEIGHT, AREA_WIDTH, AREAS, beesFor, bobberAt, exitAt, fishingSpot, HIVE_SPOTS, HOUSE_ENTRY, mineInteractables, mineMapFor, mossoaAnimal, pierCells, rockfallAt, ROCK_SPOTS, type Area, type AreaId, type Edge } from '../../content/areas';
import { farmMap, farmPlots, farmTiles, FRAME, PLAYER_FRAME, plotId, TILE } from '../../content/farmArt';
import { farmBounds, farmSpawn, solidsFor } from '../../content/farmCollision';
import { EGG_SPOTS, henAnimal } from '../../content/farmLife';
import { cameraFor } from '../../sim/camera';
import { cast, IDLE, reel, step, type Fishing } from '../../sim/fishing';
import { nearby } from '../../sim/interaction';
import type { Point, Rect } from '../../sim/movement';
import { cartFootprint, cartPose, roll, type Cart } from '../../sim/rail';
import { canGive } from '../../sim/village';
import { createWanderer, wander, type Wanderer } from '../../sim/wander';
import { hasArrived, isVisitingHour, ROAD_END, VISIT_SPOT, walk, wantedVisitor, type Visitor } from '../../sim/visitor';
import type { DevHooks } from '../devHooks';
import { AreaLife } from '../entities/AreaLife';
import { Player } from '../entities/Player';

type Direction = 'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'shift';
type Image = Phaser.GameObjects.Image;

/** Whichever area the player is in, drawn from its map. Walking off an edge changes area. */
export class AreaScene extends Phaser.Scene {
  private area!: Area;
  private entry?: Edge;
  private arriveAt?: Point;
  private player!: Player;
  private life!: AreaLife;
  private keys!: Record<Direction, Phaser.Input.Keyboard.Key>;

  // Farm
  private plots = new Map<string, { wet: Image; crop: Image }>();
  private cursor?: Phaser.GameObjects.Rectangle;
  private drawn?: GameState['plots'];
  private eggs: Image[] = [];
  private barriers: { area: ExpansionId; image: Image; solid: Rect }[] = [];
  private notice?: Image;
  private visitor?: { state: Visitor; sprite: Phaser.GameObjects.Sprite; shadow: Image };
  // Pasture
  private milkSigns: Image[] = [];
  // Grove
  private hives: { hive: Image; flowers: Image; ready: Image }[] = [];
  private tengguli?: { state: Wanderer; sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; label: Phaser.GameObjects.Text };
  private tengguliTime = 0;
  // Mine
  private rocks: Image[] = [];
  private struck: number[] = [];
  private ripples: { image: Image; offset: number }[] = [];
  private mineDepth = 1;
  private cart?: { state: Cart; sprite: Image; shadow: Image; solid: Rect };
  // Stream
  private fishing: Fishing = IDLE;
  private bobber?: Image;
  private landed?: Image;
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
    this.mineDepth = this.gameStore.get().mineDepth;
    // The mine is dug out further at each depth.
    const map = id === 'mine' ? mineMapFor(this.mineDepth) : this.area.map;
    this.ui.reset(name);
    this.plots = new Map();
    this.cursor = undefined;
    this.drawn = undefined;
    this.eggs = [];
    this.barriers = [];
    this.hives = [];
    this.rocks = [];
    this.struck = this.gameStore.get().rocks.map((rock) => rock.hits);
    this.ripples = [];
    this.cart = undefined;
    this.fishing = IDLE;
    this.bobber = undefined;
    this.landed = undefined;
    this.milkSigns = [];
    this.notice = undefined;
    this.visitor = undefined;
    this.tengguli = undefined;

    this.add.image(-map.margin, -map.margin, id === 'mine' ? `mine-ground-${this.mineDepth}` : this.area.ground).setOrigin(0);
    for (const { frame, x, y, depth } of farmTiles(map)) {
      this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setDepth(depth);
    }
    if (id === 'farm') this.createFarm();
    if (id === 'farm') this.addRipples(POND_RIPPLES, farmMap.objects.find((o) => o.key === 'pond')!.y * TILE + 0.01);
    if (id === 'grove') this.createGrove();
    if (id === 'grove') this.createTengguli();
    const { pier, hives } = this.gameStore.get();
    if (id === 'stream') {
      for (const cell of pierCells(pier)) {
        this.add.image(cell.x * TILE, cell.y * TILE, 'plank', cell.y === 9 ? 1 : 0).setOrigin(0);
      }
      const float = bobberAt(pier);
      this.bobber = this.add.image(float.x, float.y, 'bobber', 0).setDepth(float.y).setVisible(false);
      this.landed = this.add.image(0, 0, 'fish', 0).setOrigin(0.5, 1).setDepth(10_000).setVisible(false);
      // Under the ducks and anything else that swims.
      this.addRipples(waterSpots(map, new Set(pierCells(pier).map(({ x, y }) => `${x},${y}`))), 0.4);
    }
    if (id === 'mine') {
      this.rocks = ROCK_SPOTS.map(({ x, y }, i) =>
        this.add.image(x, y, 'ore', 0).setOrigin(0.5, 1).setDepth(y).setVisible(ROCKS[i]!.depth <= this.mineDepth),
      );
      const fall = rockfallAt(this.mineDepth);
      if (fall) this.add.image(fall.x, fall.y, 'ore', 10).setOrigin(0.5, 1).setDepth(fall.y);
      // It starts part way down the track, in the open.
      const state: Cart = { along: 76, heading: 1, rest: 1 };
      this.cart = {
        state,
        sprite: this.add.image(0, 0, 'cart', 0).setOrigin(0.5, 1),
        shadow: this.add.image(0, 0, 'shadow').setDepth(0.5),
        solid: cartFootprint(cartPose(mineMap.track, state.along)),
      };
      this.drawCart();
    }
    // Lower objects are nearer the viewer, so their base line sets the depth.
    for (const { key, x, y } of map.objects) {
      this.add.image(x * TILE, y * TILE, key).setOrigin(0.5, 1).setDepth(y * TILE);
    }

    const bees = id === 'grove' ? HIVE_SPOTS.slice(0, hives.length).flatMap(beesFor) : [];
    this.life = new AreaLife(this, [...this.area.animals, ...bees], id === 'farm');
    this.stock();
    // Without an arrival edge: the farmhouse door, or elsewhere the way in.
    const spawn =
      this.arriveAt ?? ((this.entry && this.area.entries[this.entry]) || (id === 'farm' ? farmSpawn : (Object.values(this.area.entries)[0] ?? HOUSE_ENTRY)));
    this.preview = (this.area.id === this.dev?.area && this.dev.create(this)) || undefined;
    const planked = new Set(id === 'stream' ? pierCells(pier).map(({ x, y }) => `${x},${y}`) : []);
    const solids = [...solidsFor(map, planked), ...this.extraSolids()];
    // The cart's footprint is moved along with it.
    if (this.cart) solids.push(this.cart.solid);
    // Gates stop the player until the land is theirs: see moveBarriers().
    solids.push(...this.barriers.map(({ solid }) => solid));
    this.moveBarriers();
    this.player = new Player(this, spawn, solids, farmBounds);

    // No key capture, so arrow keys still behave normally on the menus.
    this.keys = this.input.keyboard!.addKeys(
      { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D', shift: 'SHIFT' },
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
    const { up, down, left, right, w, a, s, d, shift } = this.keys;
    const dx = Number(right.isDown || d.isDown) - Number(left.isDown || a.isDown);
    const dy = Number(down.isDown || s.isDown) - Number(up.isDown || w.isDown);
    const pad = this.ui.getPad();
    const still = this.ui.get().open !== null || this.ui.get().sleeping;
    const moveX = still ? 0 : dx || pad.x;
    const moveY = still ? 0 : dy || pad.y;
    this.player.update(moveX, moveY, delta / 1000, shift.isDown || this.ui.get().running);

    const { x, y } = this.player.position;
    const door = this.area.doors?.find(({ rect }) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height);
    if (door) {
      this.scene.restart({ area: door.to, at: door.at });
      return;
    }

    const exit = exitAt(this.area, this.player.position);
    // Home is always open; the rest must have been bought.
    if (exit && (exit.to === 'farm' || this.gameStore.get().areas.includes(exit.to as ExpansionId))) {
      this.scene.restart({ area: exit.to, entry: exit.entry });
      return;
    }

    // A long stall (a background tab) counts as one second; offline growth comes with saving.
    const seconds = Math.min(delta / 1000, 1);
    this.gameStore.tick(seconds);
    this.life.update(Math.min(delta / 1000, 0.1), this.player.position);
    if (this.cart) {
      this.cart.state = roll(this.cart.state, Math.min(delta / 1000, 0.1), mineMap.track, this.player.position);
      this.drawCart();
    }
    this.preview?.(Math.min(delta / 1000, 0.1), this.player.position);
    this.drawVisitor(Math.min(delta / 1000, 0.1));
    this.moveTengguli(Math.min(delta / 1000, 0.1), this.player.position);
    // Walking away pulls the line in.
    this.fishing = moveX || moveY ? IDLE : step(this.fishing, seconds);
    this.redraw();
    this.ui.setNear(this.promptHere());
  }

  /** Brings the animals on screen up to the number owned, including any just bought. */
  private stock(): void {
    const { hens, mossoas } = this.gameStore.get();
    if (this.area.id === 'farm') {
      for (let i = this.life.count('hen'); i < hens.length; i++) this.life.add(henAnimal(i));
    }
    if (this.area.id === 'pasture') {
      for (let i = this.life.count('mossoa'); i < mossoas.length; i++) {
        this.life.add(mossoaAnimal);
        this.milkSigns.push(this.add.image(0, 0, 'milk-bottle').setOrigin(0.5, 1).setDepth(10_000));
      }
    }
  }

  private drawVisitor(seconds: number): void {
    if (!this.visitor) return;
    const { sprite, shadow } = this.visitor;
    const before = this.visitor.state;
    const state = walk(before, seconds, wantedVisitor(this.gameStore.get(), before.who));
    this.visitor.state = state;
    const about = state.who !== null;
    sprite.setVisible(about);
    shadow.setVisible(about);
    if (!about) return;
    const { look } = VILLAGERS[state.who!]!;
    sprite.x = shadow.x = Math.round(state.x);
    // They step into view beside the gate.
    const seen = Math.min(1, (ROAD_END - state.x) / 16);
    sprite.setAlpha(seen);
    shadow.setAlpha(seen);
    if (state.x === before.x || state.who !== before.who) {
      sprite.anims.stop();
      sprite.setFrame(look * 4 * PLAYER_FRAME.columns);
    } else {
      sprite.anims.play(`villager-${look}-${state.x < before.x ? 'left' : 'right'}`, true);
    }
  }

  private drawCart(): void {
    const { state, sprite, shadow, solid } = this.cart!;
    const pose = cartPose(mineMap.track, state.along);
    const x = Math.round(pose.x);
    const y = Math.round(pose.y);
    // The wheels turn with the distance covered.
    sprite.setPosition(x, y).setDepth(y).setAlpha(pose.visible).setFrame((pose.side ? 2 : 0) + (Math.floor(state.along / 3) % 2));
    shadow.setPosition(x, y - 1).setAlpha(pose.visible);
    Object.assign(solid, cartFootprint(pose));
  }

  private createFarm(): void {
    for (const { id, x, y } of farmPlots) {
      const image = (frame: number) =>
        this.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setVisible(false);
      this.plots.set(id, { wet: image(FRAME.wetSoil), crop: image(FRAME.crop.herb[0]) });
    }
    // Outlines the plot the player is standing on.
    this.cursor = this.add.rectangle(0, 0, TILE, TILE).setOrigin(0).setStrokeStyle(1, 0xf4e3b2).setVisible(false);
    this.barriers = BARRIERS.map(({ area, sprite, x, y, depth, solid }) => ({
      area,
      image: this.add.image(x, y, sprite).setOrigin(0.5, 1).setDepth(depth),
      solid: { ...solid },
    }));
    this.eggs = EGG_SPOTS.map(({ x, y }) => this.add.image(x, y, 'egg').setOrigin(0.5, 1).setDepth(y));
    const board = farmMap.objects.find((o) => o.key === 'board')!;
    this.notice = this.add.image(board.x * TILE, board.y * TILE - 32, 'notice').setOrigin(0.5, 1).setDepth(10_000);
    // Someone who is due is already at the crate when the player gets home.
    const who = wantedVisitor(this.gameStore.get(), null);
    this.visitor = {
      state: { who, x: who ? VISIT_SPOT.x : ROAD_END },
      sprite: this.add.sprite(ROAD_END, VISIT_SPOT.y, 'villagers', 0).setOrigin(0.5, 1).setDepth(VISIT_SPOT.y),
      shadow: this.add.image(ROAD_END, VISIT_SPOT.y - 1, 'shadow').setDepth(0.5),
    };
    for (const { look } of Object.values(VILLAGERS)) {
      for (const [facing, row] of [['left', 1], ['right', 2]] as const) {
        const key = `villager-${look}-${facing}`;
        const first = (look * 4 + row) * PLAYER_FRAME.columns;
        if (!this.anims.exists(key)) {
          this.anims.create({ key, frames: [1, 2, 3, 4].map((step) => ({ key: 'villagers', frame: first + step })), frameRate: 7, repeat: -1 });
        }
      }
    }
    this.drawVisitor(0);
  }

  /** Shows the gates still shut and takes the rest out of the way. */
  private moveBarriers(): void {
    const { areas } = this.gameStore.get();
    for (const { area, image, solid } of this.barriers) {
      const open = areas.includes(area);
      image.setVisible(!open);
      solid.x = open ? -1000 : BARRIERS.find((b) => b.area === area)!.solid.x;
    }
  }

  private addRipples(spots: Point[], depth: number): void {
    this.ripples.push(
      ...spots.map(({ x, y }, i) => ({ image: this.add.image(x, y, 'ripple', 0).setDepth(depth), offset: i * 4.7 })),
    );
  }

  /** Chips of rock and ore fly off with each blow. */
  private scatter({ x, y }: Point, ore: number): void {
    const colours = [0xe3b86a, 0xd6e2ee, 0x6f8ff0];
    for (let i = 0; i < 8; i++) {
      const chip = this.add.rectangle(x, y - 8, 2, 2, i % 3 ? 0x8f838c : colours[ore]!).setDepth(y + 1);
      const angle = Math.PI * (1.05 + (i / 7) * 0.9);
      const reach = 10 + (i % 3) * 5;
      this.tweens.add({ targets: chip, x: x + Math.cos(angle) * reach, duration: 340, ease: 'Linear' });
      this.tweens.add({
        targets: chip,
        y: y - 8 + Math.sin(angle) * reach,
        duration: 170,
        ease: 'Quad.easeOut',
        yoyo: true,
        onComplete: () => chip.destroy(),
      });
    }
  }

  private createTengguli(): void {
    const state = createWanderer(TENGGULI.area, Math.random);
    this.tengguli = {
      state,
      sprite: this.add.sprite(state.x, state.y, 'tengguli', 0).setOrigin(0.5, 1),
      shadow: this.add.ellipse(state.x, state.y, 76, 10, 0x1f2d1f, 0.35),
      label: this.add
        .text(0, 0, '', { fontFamily: 'monospace', fontSize: '8px', color: '#f4e3b2', backgroundColor: '#2b2438' })
        .setOrigin(0.5, 1)
        .setDepth(10_001),
    };
  }

  /** Wild, it is always about and watches the player; a friend, it calls by day. */
  private moveTengguli(seconds: number, player: Point): void {
    const beast = this.tengguli;
    if (!beast) return;
    const { tengguliCalmed, minutes } = this.gameStore.get();
    const about = !tengguliCalmed || isVisitingHour(minutes);
    beast.sprite.setVisible(about);
    beast.shadow.setVisible(about);
    beast.label.setVisible(about);
    this.tengguliTime += seconds;
    const before = beast.state;
    const near = Math.hypot(player.x - before.x, player.y - before.y) < TENGGULI.notice;
    // It holds still for the player either way; only a wild one bristles.
    if (!near) beast.state = wander(before, seconds, TENGGULI.area, TENGGULI.speed, Math.random);
    const { x, y } = beast.state;
    const moving = x !== before.x || y !== before.y;
    const wary = near && !tengguliCalmed;
    // The drawings face left.
    if (near) beast.sprite.setFlipX(player.x > x);
    else if (x !== before.x) beast.sprite.setFlipX(x > before.x);
    const frames = wary ? TENGGULI.alert : moving ? TENGGULI.walk : TENGGULI.idle;
    const blinking = !wary && !moving && this.tengguliTime % 3.6 < 0.16;
    beast.sprite
      .setFrame(blinking ? TENGGULI.blink : frames[Math.floor(this.tengguliTime * (moving ? 6 : 1.4)) % frames.length]!)
      .setPosition(Math.round(x), Math.round(y))
      .setDepth(y);
    beast.shadow.setPosition(beast.sprite.x, beast.sprite.y - 4).setDepth(y - 1);
    beast.label.setText(wary ? 'Tengguli is wary' : 'Tengguli').setPosition(beast.sprite.x, beast.sprite.y - (wary ? 80 : 66));
  }

  private createGrove(): void {
    this.hives = HIVE_SPOTS.map(({ x, y }) => ({
      hive: this.add.image(x, y, 'hive', 0).setOrigin(0.5, 1).setDepth(y),
      flowers: this.add.image(x, y + 15, 'flowerbed', 0).setOrigin(0.5, 1).setDepth(1),
      ready: this.add.image(x, y - 32, 'honey-ready').setOrigin(0.5, 1).setDepth(10_000),
    }));
  }

  private extraSolids(): Rect[] {
    if (this.area.id === 'grove') return HIVE_SPOTS.map(({ x, y }) => ({ x: x - 9, y: y - 9, width: 18, height: 9 }));
    if (this.area.id === 'mine') {
      const fall = rockfallAt(this.mineDepth);
      const standing = [...ROCK_SPOTS.filter((_, i) => ROCKS[i]!.depth <= this.mineDepth), ...(fall ? [fall] : [])];
      return standing.map(({ x, y }) => ({ x: x - 10, y: y - 10, width: 20, height: 10 }));
    }
    return [];
  }

  private redraw(): void {
    const state = this.gameStore.get();
    if (this.area.id === 'farm') {
      this.eggs.forEach((egg, i) => egg.setVisible(i < state.nestEggs));
      this.moveBarriers();
      // Hangs over the board while there is something to hand in.
      const boardY = farmMap.objects.find((o) => o.key === 'board')!.y * TILE;
      this.notice?.setVisible(canGive(state)).setY(boardY - 30 + Math.round(Math.sin(this.time.now / 300)));
      this.drawPlots(state.plots);
    }
    this.hives.forEach(({ hive, flowers, ready }, i) => {
      const owned = state.hives[i];
      // Frame 2 is an empty stand.
      hive.setFrame(!owned ? 2 : owned.honey > 0 ? 1 : 0);
      ready.setVisible((owned?.honey ?? 0) > 0).setY(HIVE_SPOTS[i]!.y - 30 + Math.round(Math.sin(this.time.now / 300 + i)));
      flowers.setVisible(owned !== undefined).setFrame(owned?.flower ? 1 + FLOWER_IDS.indexOf(owned.flower) : 0);
    });
    this.stock();
    this.life.mossoas.forEach((beast, i) => {
      this.milkSigns[i]
        ?.setVisible(state.mossoas[i]!.milkReady)
        .setPosition(Math.round(beast.x), Math.round(beast.y - 40 + Math.sin(this.time.now / 300 + i)));
    });
    this.rocks.forEach((rock, i) => {
      // Frames: whole, chipped and stump for each ore, then a worked-out rock.
      const { hits, wait } = state.rocks[i]!;
      rock.setFrame(wait > 0 ? 9 : ORE_IDS.indexOf(ROCKS[i]!.ore) * 3 + hits);
      const before = this.struck[i]!;
      this.struck[i] = wait > 0 ? ORE_HITS : hits;
      if (this.struck[i]! > before) this.scatter(ROCK_SPOTS[i]!, ORE_IDS.indexOf(ROCKS[i]!.ore));
    });
    for (const { image, offset } of this.ripples) {
      // Four frames of spreading ring, then still water for a while.
      const frame = Math.floor(this.time.now / 260 + offset) % 11;
      image.setVisible(frame < 4).setFrame(Math.min(frame, 3));
    }
    // Held up over the player's head for as long as the catch is announced.
    if (this.landed) {
      const caught = this.fishing.phase === 'caught' ? this.fishing.fish : null;
      this.landed.setVisible(caught !== null);
      if (caught) {
        const { x, y } = this.player.position;
        this.landed.setFrame(FISH_IDS.indexOf(caught)).setPosition(Math.round(x), Math.round(y) - 32);
      }
    }
    if (this.bobber) {
      const out = this.fishing.phase === 'waiting' || this.fishing.phase === 'bite';
      const bite = this.fishing.phase === 'bite';
      this.bobber
        .setVisible(out)
        .setFrame(bite ? 1 : 0)
        .setY(bobberAt(state.pier).y + (bite ? 0 : Math.round(Math.sin(this.time.now / 300))));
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

    const state = this.gameStore.get();
    const places =
      this.area.id === 'stream' ? [fishingSpot(state.pier)]
      : this.area.id === 'mine' ? mineInteractables(this.mineDepth)
      : this.area.interactables;
    const item = nearby(position, places);
    if (item?.id === 'fishing') return this.fishingHere();
    if (item?.id === 'rockfall') return rockfallPrompt;
    if (item?.id.startsWith('rock-')) return orePrompt(this.gameStore, Number(item.id.slice(5)));
    if (item?.id.startsWith('hive-')) {
      const hive = Number(item.id.slice(5));
      if (hive >= state.hives.length) return { id: item.id, label: 'Empty stand: buy a hive at the shed' };
      return hivePrompt(this.gameStore, hive, () => this.ui.show({ id: `flowers-${hive}`, label: 'Flowers', message: 'flowers' }));
    }
    if (item?.id === 'farmhouse') return { id: item.id, label: item.label, act: () => this.scene.restart({ area: 'house', at: HOUSE_ENTRY }) };
    if (item?.id === 'bed') return { id: item.id, label: item.label, act: () => this.sleep() };
    if (item) return placePrompt(this.gameStore, item.id) ?? item;
    const guest = this.tengguli;
    if (guest?.sprite.visible && Math.hypot(guest.state.x - position.x, guest.state.y - 20 - position.y) < 52) {
      return tengguliPrompt(this.gameStore, (line) => this.ui.show({ id: 'tengguli-gift', label: 'Tengguli', message: line }));
    }

    // Reach is wider than tall, to match the animal.
    const beast = this.life.mossoas.findIndex((m) => Math.hypot((m.x - position.x) / 1.6, m.y - position.y) < 20);
    if (beast >= 0) return mossoaPrompt(this.gameStore, beast);
    if (this.area.id !== 'farm') return null;

    const visitor = this.visitor?.state;
    if (visitor && hasArrived(visitor) && Math.hypot(visitor.x - position.x, VISIT_SPOT.y - position.y) < 22) {
      const who = visitor.who!;
      return villagerPrompt(this.gameStore, who, (line) => this.ui.show({ id: `chat-${who}`, label: who, message: line }));
    }

    const { areas } = this.gameStore.get();
    const atEast = position.x > AREA_WIDTH - 36 && position.y > 8 * TILE && position.y < 11 * TILE;
    const atSouth = position.y > AREA_HEIGHT - 28 && position.x > 12 * TILE && position.x < 16 * TILE;
    if (atEast && !areas.includes('stream')) return lockedPrompt('stream');
    if (atSouth && !areas.includes('grove')) return lockedPrompt('grove');
    const atNorth = position.y < 30 && position.x > 18 * TILE && position.x < 22 * TILE;
    if (atNorth && !areas.includes('pasture')) return lockedPrompt('pasture');
    const atWest = position.x < 36 && position.y > 8 * TILE && position.y < 11 * TILE;
    if (atWest && !areas.includes('mine')) return lockedPrompt('mine');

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
        this.fishing = reel(this.fishing, Math.random, this.gameStore.get().pier);
        if (this.fishing.phase === 'caught') this.gameStore.catchFish(this.fishing.fish, this.fishing.size);
      },
    );
  }

  private sleep(): void {
    // Nothing moves on until the screen is dark.
    this.ui.setSleeping(true, () => this.gameStore.sleep());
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
