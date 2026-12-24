/**
 * Paints the README's pictures into docs/screenshots. They are not browser screenshots: the real
 * area scene runs against a stand-in for Phaser, and what it draws is painted here with the real
 * art. The on-screen controls, which are web page elements, are left out.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { it, vi } from 'vitest';
import type { AreaId } from '../../src/content/areas';
import { PLAYER_FRAME } from '../../src/content/farmArt';
import { FRAME } from '../../src/content/nawabulan';
import { ANIMAL_SHEETS } from '../../src/content/spriteSheets';
import { RAIN_STREAKS } from '../../src/content/water';
import { SCENARIOS } from '../../src/dev/scenarios';
import { openArea, seeded, type Drawn } from '../../src/game/scenes/sceneHarness';
import { encodePng } from '../art/png.mjs';

vi.mock('phaser', async () => (await import('../../src/game/scenes/sceneHarness')).fakePhaser);

const WIDTH = 448;
const HEIGHT = 288;
const SCALE = 2;
const assets = new URL('../../src/assets/', import.meta.url);
const out = new URL('../../docs/screenshots/', import.meta.url);

interface Picture {
  width: number;
  height: number;
  data: Uint8Array;
}

/** Reads a PNG made by tools/art/png.mjs, which never filters its rows. */
function decode(file: Buffer): Picture {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const parts: Buffer[] = [];
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) {
    if (file.toString('ascii', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(parts));
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) data.set(raw.subarray(y * (width * 4 + 1) + 1, (y + 1) * (width * 4 + 1)), y * width * 4);
  return { width, height, data };
}

const loaded = new Map<string, Picture>();
/** A piece of the game's art, read once. */
function load(path: string): Picture {
  let picture = loaded.get(path);
  if (!picture) {
    picture = decode(readFileSync(new URL(path, assets)));
    loaded.set(path, picture);
  }
  return picture;
}

const SHEETS: Record<string, { frameWidth: number; frameHeight: number }> = {
  ...ANIMAL_SHEETS,
  'farm-tiles': { frameWidth: 16, frameHeight: 16 },
  farmer: { frameWidth: PLAYER_FRAME.width, frameHeight: PLAYER_FRAME.height },
  'farmer-rain': { frameWidth: PLAYER_FRAME.width, frameHeight: PLAYER_FRAME.height },
  villagers: { frameWidth: PLAYER_FRAME.width, frameHeight: PLAYER_FRAME.height },
  tengguli: FRAME,
  lomborong: FRAME,
  tingulir: FRAME,
  'nawabulan-swim': FRAME,
  'nawabulan-land': FRAME,
};

const isMonster = (key: string) => ['tengguli', 'lomborong', 'tingulir'].includes(key) || key.startsWith('nawabulan-');
const fileFor = (key: string) =>
  key.includes('-ground') || key === 'farm-tiles' ? `tilesets/${key}.png` : isMonster(key) ? `monsters/${key}.png` : `sprites/${key}.png`;

function paint(things: Drawn[]): Uint8Array {
  const canvas = new Uint8Array(WIDTH * HEIGHT * 4);
  const dot = (x: number, y: number, rgb: ArrayLike<number>, alpha: number) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT || alpha <= 0) return;
    const at = (y * WIDTH + x) * 4;
    for (let i = 0; i < 3; i++) canvas[at + i] = Math.round(rgb[i]! * alpha + canvas[at + i]! * (1 - alpha));
    canvas[at + 3] = 255;
  };
  const colour = (value: number) => [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const fill = (x: number, y: number, width: number, height: number, value: number, alpha: number) => {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) dot(x + i, y + j, colour(value), alpha);
  };

  // Array sorting keeps the order of equals, as Phaser's display list does.
  for (const thing of [...things].sort((a, b) => a.depth - b.depth)) {
    if (!thing.visible || thing.key === '(text)' || thing.key === '(offscreen)') continue;
    const { x, y, width, height, originX, originY, alpha } = thing;
    if (thing.key === '(graphics)') {
      for (const [ox, oy, w, h, value] of thing.ops) fill(ox, oy, w, h, value, alpha);
    } else if (thing.key === '(rectangle)') {
      const left = x - width * originX;
      const top = y - height * originY;
      if (thing.color !== undefined) fill(left, top, width, height, thing.color, alpha);
      if (thing.stroke !== undefined) {
        for (const [ex, ey, w, h] of [[0, 0, width, 1], [0, height - 1, width, 1], [0, 0, 1, height], [width - 1, 0, 1, height]]) {
          fill(left + ex!, top + ey!, w!, h!, thing.stroke, 1);
        }
      }
    } else if (thing.key === '(ellipse)') {
      for (let j = -height / 2; j <= height / 2; j++) {
        for (let i = -width / 2; i <= width / 2; i++) {
          if ((i / (width / 2)) ** 2 + (j / (height / 2)) ** 2 <= 1) dot(x + i, y + j, colour(thing.color ?? 0), alpha);
        }
      }
    } else if (thing.key === 'raindrops') {
      for (let ty = 0; ty < HEIGHT; ty += 64) {
        for (let tx = 0; tx < WIDTH; tx += 64) {
          for (let i = 0; i < RAIN_STREAKS; i++) {
            for (let k = 0; k < 5; k++) fill(tx + (((i * 37) % 64) + 64 - k) % 64, ty + (((i * 23) % 64) + k * 2) % 64, 1, 2, 0xcfe8ff, 0.75 * alpha);
          }
        }
      }
    } else {
      const art = load(fileFor(thing.key));
      const sheet = SHEETS[thing.key];
      const w = sheet?.frameWidth ?? art.width;
      const h = sheet?.frameHeight ?? art.height;
      const frame = typeof thing.frame === 'number' ? thing.frame : 0;
      const columns = Math.floor(art.width / w);
      const sx = (frame % columns) * w;
      const sy = Math.floor(frame / columns) * h;
      const left = Math.round(x - w * originX);
      const top = Math.round(y - h * originY);
      const [cx, cy, cw, ch] = thing.crop ?? [0, 0, w, h];
      for (let j = Math.max(cy, 0); j < Math.min(cy + ch, h); j++) {
        for (let i = cx; i < cx + cw; i++) {
          const at = ((sy + j) * art.width + sx + (thing.flipX ? w - 1 - i : i)) * 4;
          dot(left + i, top + j, art.data.subarray(at, at + 3), (art.data[at + 3]! / 255) * alpha);
        }
      }
    }
  }
  return canvas;
}

/** Saves a canvas with each pixel blown up, so the art stays sharp wherever it is shown. */
function save(name: string, canvas: Uint8Array, width: number, height: number, scale: number) {
  const big = new Uint8Array(width * height * scale * scale * 4);
  for (let y = 0; y < height * scale; y++) {
    for (let x = 0; x < width * scale; x++) {
      const at = (Math.floor(y / scale) * width + Math.floor(x / scale)) * 4;
      big.set(canvas.subarray(at, at + 4), (y * width * scale + x) * 4);
    }
  }
  mkdirSync(out, { recursive: true });
  const file = new URL(`${name}.png`, out);
  // Other versions of Node compress differently, so it is the picture that is compared, not the file.
  if (existsSync(file)) {
    const old = decode(readFileSync(file));
    if (old.width === width * scale && old.height === height * scale && Buffer.from(old.data).equals(Buffer.from(big))) return;
  }
  writeFileSync(file, encodePng(width * scale, height * scale, big));
}

type Session = Awaited<ReturnType<typeof openArea>>;
interface Shot {
  name: string;
  area: AreaId;
  scenario: string;
  /** Where the farmer stands, and which way they face. */
  stand: [x: number, y: number, facing: 'up' | 'down' | 'left' | 'right'];
  /** Anything to do once there. */
  act?: (session: Session) => void;
}

const SHOTS: Shot[] = [
  { name: 'farm', area: 'farm', scenario: 'harvest', stand: [338, 148, 'left'] },
  { name: 'home', area: 'house', scenario: 'house', stand: [176, 164, 'down'] },
  { name: 'kitchen', area: 'kitchen', scenario: 'kitchen', stand: [160, 150, 'up'] },
  {
    name: 'lake',
    area: 'stream',
    scenario: 'fishing',
    stand: [310, 150, 'right'],
    act: ({ ui, frames }) => {
      frames(1);
      ui.interact();
      frames(70);
    },
  },
  { name: 'grove', area: 'grove', scenario: 'honey', stand: [128, 240, 'left'] },
  { name: 'pasture', area: 'pasture', scenario: 'pasture', stand: [250, 176, 'left'] },
  { name: 'mine', area: 'mine', scenario: 'mine', stand: [206, 190, 'up'] },
  { name: 'rain', area: 'farm', scenario: 'rain', stand: [230, 150, 'down'] },
  { name: 'village', area: 'village', scenario: 'square', stand: [224, 250, 'up'] },
];

it.each(SHOTS)('paints $name', async ({ name, area, scenario, stand: [x, y, facing], act }) => {
  vi.spyOn(Math, 'random').mockImplementation(seeded(11));
  const state = SCENARIOS.find((s) => s.id === scenario)!.state();
  // Shown fully built: the deepest mine and every hive.
  const built = { ...state, mineDepth: 3, hives: [...state.hives, ...state.hives].slice(0, 6) };
  const session = await openArea(area, scenario === 'mine' || scenario === 'honey' ? built : state);
  const player = session.player() as unknown as { position: { x: number; y: number }; face(way: string): void };
  player.position = { x, y };
  player.face(facing);
  session.frames(45);
  act?.(session);
  save(name, paint(session.fake.things), WIDTH, HEIGHT, SCALE);
  vi.restoreAllMocks();
});

it('paints the title', () => {
  const picture = load('sprites/title-bg.png');
  const logo = load('sprites/logo.png');
  const canvas = new Uint8Array(picture.data);
  // The logo sits where the menu puts it, high in the sky.
  const left = Math.round((picture.width - logo.width) / 2);
  for (let y = 0; y < logo.height; y++) {
    for (let x = 0; x < logo.width; x++) {
      const at = (y * logo.width + x) * 4;
      if (logo.data[at + 3]) canvas.set(logo.data.subarray(at, at + 4), ((y + 24) * picture.width + left + x) * 4);
    }
  }
  save('title', canvas, picture.width, picture.height, 2);
});
