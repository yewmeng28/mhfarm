/** Home ground: the beds, the hens and their eggs, the gates to other land, the board and visitors. */
import type Phaser from 'phaser';
import type { Prompt } from '../../app/farmUiStore';
import type { GameState } from '../../app/gameStore';
import { henPrompt, lockedPrompt, placePrompt, plotPrompt, villagerPrompt } from '../../app/prompts';
import { sound } from '../../audio/sound';
import { AREA_HEIGHT, AREA_WIDTH, HOUSE_ENTRY } from '../../content/areas';
import { BARRIERS } from '../../content/barriers';
import { farmMap, farmPlots, FRAME, plotId, TILE } from '../../content/farmArt';
import { depthFor } from '../../content/farmCollision';
import { EGG_SPOTS, henAnimal } from '../../content/farmLife';
import type { ExpansionId } from '../../content/shop';
import { POND_RIPPLES } from '../../content/water';
import type { Interactable } from '../../sim/interaction';
import type { Point, Rect } from '../../sim/movement';
import { dayOf, weatherOn } from '../../sim/daily';
import { today } from '../../sim/festival';
import { canGive } from '../../sim/village';
import { Villager } from '../entities/Villager';
import { AreaView, type Frame } from './view';

type Image = Phaser.GameObjects.Image;

export class FarmView extends AreaView {
  private plots = new Map<string, { wet: Image; crop: Image }>();
  private cursor!: Phaser.GameObjects.Rectangle;
  private drawn?: GameState['plots'];
  private byHand = 0;
  private eggs: Image[] = [];
  private gates: { area: ExpansionId; image: Image; solid: Rect; shutAt: number }[] = [];
  private notice!: Image;
  private called!: Image;
  private villager!: Villager;

  create(): void {
    const { scene, game, ripples } = this.context;
    for (const { id, x, y } of farmPlots) {
      const image = (frame: number) =>
        scene.add.image(x * TILE, y * TILE, 'farm-tiles', frame).setOrigin(0).setVisible(false);
      this.plots.set(id, { wet: image(FRAME.wetSoil), crop: image(FRAME.crop.herb[0]) });
    }
    // Outlines the plot the player is standing on.
    this.cursor = scene.add.rectangle(0, 0, TILE, TILE).setOrigin(0).setStrokeStyle(1, 0xf4e3b2).setVisible(false);
    this.gates = BARRIERS.map(({ area, sprite, x, y, depth, solid }) => ({
      area,
      image: scene.add.image(x, y, sprite).setOrigin(0.5, 1).setDepth(depth),
      solid: { ...solid },
      shutAt: solid.x,
    }));
    this.moveGates();
    this.eggs = EGG_SPOTS.map(({ x, y }) => scene.add.image(x, y, 'egg').setOrigin(0.5, 1).setDepth(y));
    this.notice = scene.add.image(this.board.x, this.board.y - 32, 'notice').setOrigin(0.5, 1).setDepth(10_000);
    // Bobs over the village gate while a festival is on.
    this.called = scene.add.image(this.gate.x, this.gate.y - 50, 'notice').setOrigin(0.5, 1).setDepth(10_000).setVisible(false);
    this.villager = new Villager(scene, game);
    ripples.add(POND_RIPPLES, depthFor('pond', farmMap.objects.find((o) => o.key === 'pond')!.y * TILE) + 0.01);
  }

  private get board(): Point {
    const { x, y } = farmMap.objects.find((o) => o.key === 'board')!;
    return { x: x * TILE, y: y * TILE };
  }

  /** Gates stop the player until the land is theirs. An open one is moved out of the way. */
  private moveGates(): void {
    const { areas } = this.context.game.get();
    for (const { area, image, solid, shutAt } of this.gates) {
      const open = areas.includes(area);
      image.setVisible(!open);
      solid.x = open ? -1000 : shutAt;
    }
  }

  private get gate(): Point {
    const { x, y } = farmMap.objects.find((o) => o.key === 'village-gate')!;
    return { x: x * TILE, y: y * TILE };
  }

  solids(): Rect[] {
    // The two posts of the village gate, which the map's footprints cannot describe.
    const posts = [-18, 14].map((dx) => ({ x: this.gate.x + dx, y: this.gate.y - 6, width: 4, height: 6 }));
    return [...this.gates.map(({ solid }) => solid), ...posts];
  }

  stock(): void {
    const life = this.context.life();
    for (let i = life.count('hen'); i < this.context.game.get().hens.length; i++) life.add(henAnimal(i));
  }

  update({ step }: Frame): void {
    this.villager.update(step);
  }

  redraw(state: GameState): void {
    this.eggs.forEach((egg, i) => egg.setVisible(i < state.nestEggs));
    this.moveGates();
    // Hangs over the board while there is something to hand in.
    this.called.setVisible(today(state)?.phase === 'open').setY(this.gate.y - 50 + Math.round(Math.sin(this.context.scene.time.now / 300)));
    this.notice.setVisible(canGive(state)).setY(this.board.y - 30 + Math.round(Math.sin(this.context.scene.time.now / 300)));
    this.drawPlots(state);
    this.stock();
  }

  private drawPlots({ plots, bedsByHand, nawabulanHelps, minutes }: GameState): void {
    if (plots === this.drawn) return;
    const before = this.drawn;
    this.drawn = plots;
    // Water nobody here poured, on a dry day, is the serpent's.
    const sent = nawabulanHelps && bedsByHand === this.byHand && weatherOn(dayOf(minutes)) !== 'rain';
    this.byHand = bedsByHand;
    for (const [id, { wet, crop }] of this.plots) {
      if (sent && plots[id]?.watered && plots[id].by === 'helper' && before?.[id] && !before[id].watered) this.splash(wet.x, wet.y);
      // Its water leaves the soil with a blue cast, so its beds can be told apart.
      if (plots[id]?.by === 'helper') wet.setTint(0x8fb8ff);
      else wet.clearTint();
      const planted = plots[id];
      wet.setVisible(planted?.watered ?? false);
      crop.setVisible(planted !== undefined);
      if (planted) crop.setFrame(FRAME.crop[planted.kind][planted.stage - 1]!);
    }
  }

  /** Drops falling on a bed. */
  private splash(x: number, y: number): void {
    const { scene } = this.context;
    for (let i = 0; i < 5; i++) {
      const drop = scene.add.rectangle(x + 2 + i * 3, y - 6 - (i % 2) * 5, 1, 4, 0xbfe4ff).setDepth(10_000);
      scene.tweens.add({ targets: drop, y: drop.y + 16, alpha: 0, duration: 500 + i * 60, onComplete: () => drop.destroy() });
    }
  }

  underfoot({ x, y }: Point): Prompt | null {
    const tile = { x: Math.floor(x / TILE), y: Math.floor((y - 3) / TILE) };
    const plot = plotId(tile.x, tile.y);
    const onPlot = this.plots.has(plot);
    this.cursor.setPosition(tile.x * TILE, tile.y * TILE).setVisible(onPlot);
    return onPlot ? plotPrompt(this.context.game, plot) : null;
  }

  place(item: Interactable): Prompt | null {
    if (item.id !== 'farmhouse') return null;
    const enter = () => {
      sound.play('door');
      this.context.scene.scene.restart({ area: 'house', at: HOUSE_ENTRY });
    };
    return { id: item.id, label: item.label, act: enter };
  }

  /** A villager first, then a locked path, then eggs, then hens. */
  nearby(at: Point): Prompt | null {
    const { game, ui, life } = this.context;
    const who = this.villager.within(at);
    if (who) {
      return villagerPrompt(game, who, (line) => {
        sound.play('talk');
        ui.show({ id: `chat-${who}`, label: who, message: line });
      });
    }

    const locked = this.lockedPath(at);
    if (locked) return lockedPrompt(locked, game.get().areas);

    const laid = EGG_SPOTS.slice(0, game.get().nestEggs);
    if (laid.some((egg) => Math.hypot(egg.x - at.x, egg.y - at.y) < 10)) return placePrompt(game, 'egg');
    const hen = life().henNear(at);
    return hen === null ? null : henPrompt(game, hen);
  }

  /** The path the player is at the end of, if the land beyond is not theirs. */
  private lockedPath({ x, y }: Point): ExpansionId | null {
    const onRoad = y > 8 * TILE && y < 11 * TILE;
    const ends: [ExpansionId, boolean][] = [
      ['stream', x > AREA_WIDTH - 36 && onRoad],
      ['grove', y > AREA_HEIGHT - 28 && x > 12 * TILE && x < 16 * TILE],
      ['pasture', y < 30 && x > 18 * TILE && x < 22 * TILE],
      ['mine', x < 36 && onRoad],
    ];
    const { areas } = this.context.game.get();
    return ends.find(([area, there]) => there && !areas.includes(area))?.[0] ?? null;
  }
}
