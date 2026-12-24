/**
 * For tests: a stand-in for Phaser that runs the area scene without a screen. Whatever the scene
 * draws is kept as plain records, so tests can read where things are and what they show.
 */
import { createFarmUiStore } from '../../app/farmUiStore';
import { createGameStore, type GameState } from '../../app/gameStore';
import type { AreaId } from '../../content/areas';
import type { Point } from '../../sim/movement';

export interface Drawn {
  key: string;
  x: number;
  y: number;
  frame: string | number;
  visible: boolean;
  depth: number;
  alpha: number;
  flipX: boolean;
  /** Rectangles filled since the last clear, for drawings made by hand. */
  ink: number;
  /** For painting a picture: the anchor, a plain shape's size and colour, and the rectangles filled. */
  originX: number;
  originY: number;
  width: number;
  height: number;
  color?: number;
  stroke?: number;
  /** The part of its picture that shows, if not all of it. */
  crop?: [x: number, y: number, width: number, height: number];
  ops: [x: number, y: number, width: number, height: number, color: number][];
}

/** A game object: remembers what matters and lets everything else be chained and ignored. */
function thing(key: string, x = 0, y = 0, frame: string | number = 0): Drawn {
  const record: Drawn = { key, x, y, frame, visible: true, depth: 0, alpha: 1, flipX: false, ink: 0, originX: 0.5, originY: 0.5, width: 0, height: 0, color: undefined, stroke: undefined, crop: undefined, ops: [] };
  let brush = 0;
  const methods: Record<string, (...args: never[]) => unknown> = {
    setPosition: (nx: number, ny: number) => void Object.assign(record, { x: nx, y: ny }),
    setY: (ny: number) => void (record.y = ny),
    setFrame: (next: string | number) => void (record.frame = next),
    setText: (text: string) => void (record.frame = text),
    setCrop: (...[x, y, width, height]: number[]) => void (record.crop = [x!, y!, width!, height!]),
    setTexture: (key: string, next: number = 0) => void Object.assign(record, { key, frame: next }),
    setVisible: (visible: boolean) => void (record.visible = visible),
    setDepth: (depth: number) => void (record.depth = depth),
    setAlpha: (alpha: number) => void (record.alpha = alpha),
    setFlipX: (flipX: boolean) => void (record.flipX = flipX),
    setOrigin: (ox: number, oy: number = ox) => void Object.assign(record, { originX: ox, originY: oy }),
    setStrokeStyle: (_width: number, color: number) => void (record.stroke = color),
    fillStyle: (color: number) => void (brush = color),
    fillRect: (...[fx, fy, width, height]: number[]) => {
      record.ink++;
      record.ops.push([fx!, fy!, width!, height!, brush]);
    },
    clear: () => void Object.assign(record, { ink: 0, ops: [] }),
  };
  const anims = { play: (name: string) => void (record.frame = name), stop: () => {}, timeScale: 1 };
  const proxy: Drawn = new Proxy(record, {
    get(target, property: string) {
      if (property in target) return target[property as keyof Drawn];
      if (property === 'anims') return anims;
      return (...args: never[]) => {
        methods[property]?.(...args);
        return proxy;
      };
    },
  });
  return proxy;
}

const anything = (): unknown =>
  new Proxy(() => {}, { get: () => anything(), apply: () => anything() });

export class FakeScene {
  things: Drawn[] = [];
  restarts: unknown[] = [];
  time = { now: 100_000 };
  private shape = (key: string, x: number, y: number, width: number, height: number, color?: number, alpha = 1) =>
    this.keep(Object.assign(thing(key, x, y), { width, height, color, alpha }));
  private keep = (item: Drawn) => {
    this.things.push(item);
    return item;
  };
  add = {
    image: (x: number, y: number, key: string, frame = 0) => this.keep(thing(key, x, y, frame)),
    sprite: (x: number, y: number, key: string, frame = 0) => this.keep(thing(key, x, y, frame)),
    rectangle: (x: number, y: number, width: number, height: number, color?: number, alpha?: number) =>
      this.shape('(rectangle)', x, y, width, height, color, alpha),
    ellipse: (x: number, y: number, width: number, height: number, color?: number, alpha?: number) =>
      this.shape('(ellipse)', x, y, width, height, color, alpha),
    text: (x: number, y: number) => this.keep(thing('(text)', x, y)),
    graphics: () => this.keep(thing('(graphics)')),
    tileSprite: (x: number, y: number, _w: number, _h: number, key: string) => this.keep(thing(key, x, y)),
  };
  make = { graphics: () => thing('(offscreen)') };
  textures = { exists: () => false, getPixelAlpha: () => 0 };
  anims = { exists: () => false, create: () => {} };
  tweens = { add: () => {}, addCounter: () => {} };
  input = {
    keyboard: {
      addKeys: (keys: Record<string, string>) =>
        Object.fromEntries(Object.entries(keys).map(([key, name]) => [key, { isDown: false, keyCode: name === 'SHIFT' ? 16 : 0 }])),
    },
  };
  scale = { width: 960, height: 600, on: () => {}, off: () => {} };
  events = { once: () => {} };
  cameras = { main: anything() };
  scene = { restart: (data: unknown) => void this.restarts.push(data) };
}

/** What `vi.mock('phaser')` hands back. */
export const fakePhaser = {
  default: { Scene: FakeScene, Scale: { Events: { RESIZE: 'resize' } }, Scenes: { Events: { SHUTDOWN: 'shutdown' } } },
};

/** Always the same run of "random" numbers. */
export const seeded = (seed = 7) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

export async function openArea(area: AreaId, state: GameState) {
  const { AreaScene } = await import('./AreaScene');
  const game = createGameStore();
  game.load(state);
  const ui = createFarmUiStore();
  const scene = new AreaScene(ui, game);
  const fake = scene as unknown as FakeScene;
  scene.init({ area });
  scene.create();

  const player = () => (scene as unknown as { player: { position: Point } }).player;
  /** Runs the scene for a number of frames. */
  const frames = (count: number, delta = 16) => {
    for (let i = 0; i < count; i++) {
      fake.time.now += delta;
      scene.update(0, delta);
    }
  };
  /** What is offered to a player standing here, without any time passing. */
  const offerAt = (position: Point): string => {
    player().position = position;
    fake.restarts.length = 0;
    scene.update(0, 0);
    if (fake.restarts.length) return `leaves ${JSON.stringify(fake.restarts[0])}`;
    const { near } = ui.get();
    if (!near) return '';
    return `${near.label}${near.alt ? ` | ${near.alt.label}` : ''}${near.act ? ' !' : near.message ? ' …' : ''}`;
  };
  return { scene, fake, game, ui, player, frames, offerAt };
}
