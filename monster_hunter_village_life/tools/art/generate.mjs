// Original pixel art for the farm, drawn from code. No reference images are read.
// Run `npm run art` after editing; output is deterministic.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { encodePng } from './png.mjs';

const C = {
  ink: '#2a2233',
  grass: '#6aa84f', grassDark: '#558c42', grassLight: '#86c064',
  path: '#c9a26b', pathDark: '#ab8452', pathLight: '#dcbb85',
  soil: '#7a5135', soilDark: '#5c3a27', soilLight: '#94684a',
  wood: '#a9713f', woodDark: '#7c4f2c', woodLight: '#c99258',
  roof: '#b5523b', roofDark: '#8a3a30', roofLight: '#d3704c',
  wall: '#e8d5ac', wallDark: '#c7ae85',
  stone: '#9a9aa6', stoneDark: '#6e6e7e', stoneLight: '#bcbcc6',
  water: '#4f95c9', waterDark: '#37709f', waterLight: '#8cc4e4',
  leaf: '#3f7d3a', leafDark: '#2c5a30', leafLight: '#62a34a',
  glass: '#9fd4e0', gold: '#f2cf5b', white: '#f6f1e4', pink: '#e58fa6',
};

const rgba = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255);

function image(w, h) {
  const data = new Uint8Array(w * h * 4);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const img = {
    w, h, data,
    set(x, y, colour) {
      if (inside(x, y)) data.set(rgba(colour), (y * w + x) * 4);
    },
    solid: (x, y) => inside(x, y) && data[(y * w + x) * 4 + 3] > 0,
    rect(x, y, rw, rh, colour) {
      for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) img.set(i, j, colour);
    },
    oval(cx, cy, rx, ry, colour) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1) img.set(i, j, colour);
      }
    },
    /** One-pixel dark outline around everything drawn so far. */
    outline() {
      const edge = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!img.solid(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => img.solid(x + dx, y + dy))) {
          edge.push([x, y]);
        }
      }
      edge.forEach(([x, y]) => img.set(x, y, C.ink));
    },
    paste(src, x, y) {
      for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
        if (src.solid(i, j) && inside(x + i, y + j)) {
          data.set(src.data.subarray((j * src.w + i) * 4, (j * src.w + i) * 4 + 4), ((y + j) * w + x + i) * 4);
        }
      }
    },
  };
  return img;
}

/** Small seeded generator so textures do not change between runs. */
function random(seed) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}

function speckle(img, seed, colour, count, rw = 1, rh = 1) {
  const next = random(seed);
  for (let n = 0; n < count; n++) {
    img.rect(Math.floor(next() * (img.w - rw)), Math.floor(next() * (img.h - rh)), rw, rh, colour);
  }
}

function ground(base, dark, light, seed) {
  const t = image(16, 16);
  t.rect(0, 0, 16, 16, base);
  speckle(t, seed, dark, 7, 1, 2);
  speckle(t, seed + 1, light, 6);
  return t;
}

const grass = (seed) => ground(C.grass, C.grassDark, C.grassLight, seed);

function flowers(seed, petal) {
  const t = grass(seed);
  for (const [x, y] of [[3, 4], [11, 9], [6, 12]]) {
    t.rect(x - 1, y, 3, 1, petal);
    t.rect(x, y - 1, 1, 3, petal);
    t.set(x, y, C.gold);
  }
  return t;
}

function soil() {
  const t = image(16, 16);
  t.rect(0, 0, 16, 16, C.soil);
  for (const y of [2, 7, 12]) {
    t.rect(1, y, 14, 1, C.soilLight);
    t.rect(1, y + 2, 14, 1, C.soilDark);
  }
  t.rect(0, 0, 16, 1, C.soilDark);
  t.rect(0, 0, 1, 16, C.soilDark);
  return t;
}

function wetSoil() {
  const t = soil();
  const dry = [C.soil, C.soilLight, C.soilDark].map((c) => rgba(c).join());
  const wet = ['#56392a', '#6b4833', '#402a1f'];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const i = dry.indexOf(t.data.subarray((y * 16 + x) * 4, (y * 16 + x) * 4 + 4).join());
    if (i >= 0) t.set(x, y, wet[i]);
  }
  return t;
}

/** Grass fringe laid over a path tile on the side that touches grass. */
function fringe(side) {
  const t = image(16, 16);
  const next = random(side + 40);
  for (let i = 0; i < 16; i++) {
    const depth = 1 + Math.floor(next() * 3);
    for (let d = 0; d < depth; d++) {
      const [x, y] = [[i, d], [15 - d, i], [i, 15 - d], [d, i]][side];
      t.set(x, y, d === depth - 1 ? C.grassDark : C.grass);
    }
  }
  return t;
}

function herb(stage) {
  const t = image(16, 16);
  const leaf = (cx, cy, rx, ry) => {
    t.oval(cx, cy, rx, ry, C.leaf);
    t.oval(cx - 0.5, cy - 0.5, rx / 2, ry / 2, C.leafLight);
  };
  if (stage === 1) {
    leaf(6, 11, 2, 1.5);
    leaf(10, 11, 2, 1.5);
  } else {
    t.rect(7, stage === 2 ? 8 : 5, 2, stage === 2 ? 5 : 8, C.leafDark);
    leaf(4.5, 11, 3.5, 2);
    leaf(11.5, 11, 3.5, 2);
    leaf(8, 7, 2.5, 2.5);
  }
  if (stage === 3) {
    leaf(4.5, 7, 3, 2);
    leaf(11.5, 7, 3, 2);
    leaf(8, 3.5, 2.5, 2.5);
  }
  t.outline();
  return t;
}

/** `sides` names the neighbours the rails reach: l, r, u, d. */
function fence(sides) {
  const t = image(16, 16);
  for (const [y, colour] of [[6, C.woodLight], [10, C.wood]]) {
    if (sides.includes('l')) t.rect(0, y, 8, 2, colour);
    if (sides.includes('r')) t.rect(8, y, 8, 2, colour);
  }
  if (sides.includes('u')) t.rect(7, 0, 2, 8, C.wood);
  if (sides.includes('d')) t.rect(7, 8, 2, 8, C.wood);
  t.rect(6, 3, 4, 11, C.wood);
  t.rect(6, 3, 4, 2, C.woodLight);
  t.rect(9, 5, 1, 9, C.woodDark);
  return t;
}

function farmhouse() {
  const t = image(80, 72);
  t.rect(8, 36, 64, 34, C.wall);
  t.rect(8, 36, 64, 4, C.wallDark);
  for (const x of [8, 26, 52, 69]) t.rect(x, 36, 3, 34, C.woodDark);
  t.rect(8, 66, 64, 4, C.stone);
  speckle(t, 5, C.wallDark, 0);
  // chimney, then the roof over it
  t.rect(56, 4, 8, 16, C.stone);
  t.rect(55, 3, 10, 3, C.stoneDark);
  for (let y = 8; y < 38; y++) {
    const inset = Math.max(0, Math.floor((26 - y) * 0.9));
    const band = (y - 8) % 6;
    t.rect(2 + inset, y, 76 - inset * 2, 1, band === 5 ? C.roofDark : band === 0 ? C.roofLight : C.roof);
  }
  t.rect(2, 36, 76, 2, C.roofDark);
  // door
  t.rect(33, 48, 14, 22, C.wood);
  t.rect(33, 48, 14, 2, C.woodDark);
  t.rect(39, 50, 1, 20, C.woodDark);
  t.rect(43, 59, 2, 2, C.gold);
  // windows with flower boxes
  for (const x of [14, 56]) {
    t.rect(x, 46, 10, 10, C.woodDark);
    t.rect(x + 1, 47, 8, 8, C.glass);
    t.rect(x + 4, 47, 2, 8, C.woodDark);
    t.rect(x + 1, 50, 8, 1, C.woodDark);
    t.rect(x - 1, 57, 12, 3, C.wood);
    for (let i = 0; i < 5; i++) t.set(x + i * 2, 56, i % 2 ? C.pink : C.leafLight);
  }
  t.outline();
  return t;
}

function shed() {
  const t = image(48, 44);
  t.rect(4, 18, 40, 24, C.wood);
  for (let x = 8; x < 44; x += 6) t.rect(x, 18, 1, 24, C.woodDark);
  for (let y = 4; y < 21; y++) {
    const inset = Math.max(0, 12 - y);
    t.rect(1 + inset, y, 46 - inset * 2, 1, y % 4 === 3 ? C.woodDark : C.woodLight);
  }
  t.rect(16, 26, 16, 16, C.woodDark);
  t.rect(23, 26, 1, 16, C.ink);
  t.rect(19, 34, 2, 2, C.stoneLight);
  t.rect(26, 34, 2, 2, C.stoneLight);
  t.outline();
  return t;
}

function well() {
  const t = image(32, 40);
  t.rect(6, 10, 3, 20, C.woodDark);
  t.rect(23, 10, 3, 20, C.woodDark);
  for (let y = 2; y < 13; y++) {
    const inset = Math.max(0, 10 - y);
    t.rect(2 + inset, y, 28 - inset * 2, 1, y % 4 === 0 ? C.roofDark : C.roof);
  }
  t.rect(15, 13, 1, 9, C.stoneDark);
  t.rect(13, 20, 5, 4, C.wood);
  t.oval(16, 27, 13, 6, C.stoneLight);
  t.oval(16, 27, 9, 3.5, C.waterDark);
  t.rect(3, 27, 26, 9, C.stone);
  t.oval(16, 36, 13, 3, C.stone);
  t.oval(16, 27, 9, 3.5, C.waterDark);
  for (const [x, y] of [[7, 31], [15, 33], [22, 30], [11, 36], [20, 36]]) t.rect(x, y, 4, 1, C.stoneDark);
  t.outline();
  return t;
}

function pond() {
  const t = image(96, 64);
  t.oval(48, 32, 46, 30, C.stoneDark);
  t.oval(48, 31, 44, 28, C.stone);
  t.oval(48, 32, 39, 24, C.waterDark);
  t.oval(48, 34, 37, 21, C.water);
  for (const [x, y, w] of [[26, 24, 12], [52, 40, 16], [62, 27, 8], [32, 45, 9]]) t.rect(x, y, w, 1, C.waterLight);
  for (const [x, y] of [[36, 36], [64, 45]]) {
    t.oval(x, y, 6, 3.5, C.leaf);
    t.rect(x, y - 3, 2, 3, C.water);
  }
  t.rect(34, 34, 3, 2, C.pink);
  for (const x of [13, 17, 80]) {
    t.rect(x, 20, 1, 16, C.leafDark);
    t.rect(x - 1, 20, 3, 5, C.woodDark);
  }
  t.outline();
  return t;
}

function tree() {
  const t = image(40, 52);
  t.rect(16, 34, 8, 15, C.wood);
  t.rect(21, 34, 3, 15, C.woodDark);
  t.rect(13, 47, 14, 3, C.wood);
  for (const [x, y, r] of [[20, 14, 13], [11, 24, 10], [29, 24, 10], [20, 28, 12]]) t.oval(x, y, r, r, C.leafDark);
  for (const [x, y, r] of [[19, 13, 11], [11, 22, 8], [28, 22, 8], [19, 26, 9]]) t.oval(x, y, r, r, C.leaf);
  for (const [x, y, r] of [[16, 9, 5], [9, 20, 3.5], [24, 19, 4], [15, 26, 3]]) t.oval(x, y, r, r, C.leafLight);
  t.outline();
  return t;
}

function bush() {
  const t = image(16, 16);
  t.oval(8, 10, 7, 5, C.leafDark);
  t.oval(7, 9, 5.5, 4, C.leaf);
  t.oval(6, 8, 2.5, 2, C.leafLight);
  t.set(10, 10, C.pink);
  t.set(5, 11, C.pink);
  t.outline();
  return t;
}

/** The player: rows face down, left, right, up; columns are stand, step, step. */
function farmer(facing, step) {
  const t = image(16, 24);
  const side = facing === 'left' || facing === 'right';
  const lift = (foot) => (step === foot ? 1 : 0);
  // legs and boots
  const legs = side ? (step ? [4, 9] : [6, 7]) : [5, 9];
  legs.forEach((x, i) => {
    t.rect(x, 18, 2, 4 - lift(i + 1), C.soilDark);
    t.rect(x, 21 - lift(i + 1), 2, 2, C.ink);
  });
  // tunic, arms and belt
  t.rect(4, 12, 8, 7, C.water);
  t.rect(4, 17, 8, 1, C.woodDark);
  if (side) {
    t.rect(step === 1 ? 6 : step === 2 ? 8 : 7, 13, 2, 5, C.waterDark);
  } else {
    t.rect(3, 13, 1, 5 - lift(1), C.waterDark);
    t.rect(12, 13, 1, 5 - lift(2), C.waterDark);
    t.set(3, 18 - lift(1), C.wall);
    t.set(12, 18 - lift(2), C.wall);
  }
  // head
  t.rect(4, 6, 8, 6, facing === 'up' ? C.woodDark : C.wall);
  if (facing === 'down') {
    t.rect(4, 6, 1, 4, C.woodDark);
    t.rect(11, 6, 1, 4, C.woodDark);
    t.rect(6, 8, 1, 2, C.ink);
    t.rect(9, 8, 1, 2, C.ink);
  }
  if (facing === 'left') {
    t.rect(9, 6, 3, 5, C.woodDark);
    t.rect(5, 8, 1, 2, C.ink);
  }
  if (facing === 'right') {
    t.rect(4, 6, 3, 5, C.woodDark);
    t.rect(10, 8, 1, 2, C.ink);
  }
  // straw hat
  t.rect(4, 2, 8, 3, C.gold);
  t.rect(2, 5, 12, 2, C.gold);
  t.rect(4, 4, 8, 1, C.roof);
  t.outline();
  return t;
}

// Frame order is mirrored in src/content/farmArt.ts.
const tiles = [
  grass(11), grass(23), grass(37), flowers(41, C.white), flowers(43, C.pink),
  ground(C.path, C.pathDark, C.pathLight, 51), soil(),
  fringe(0), fringe(1), fringe(2), fringe(3),
  herb(1), herb(2), herb(3),
  ...['lr', 'ud', 'rd', 'ld', 'ru', 'lu'].map(fence), bush(), wetSoil(),
];
const sheet = image(tiles.length * 16, 16);
tiles.forEach((tile, i) => sheet.paste(tile, i * 16, 0));

const out = (path, img) => {
  const file = fileURLToPath(new URL(`../../src/assets/${path}`, import.meta.url));
  mkdirSync(new URL('.', `file://${file}`), { recursive: true });
  writeFileSync(file, encodePng(img.w, img.h, img.data));
};
out('tilesets/farm-tiles.png', sheet);
const player = image(3 * 16, 4 * 24);
['down', 'left', 'right', 'up'].forEach((facing, row) => {
  for (let step = 0; step < 3; step++) player.paste(farmer(facing, step), step * 16, row * 24);
});
out('sprites/farmer.png', player);
for (const [name, make] of Object.entries({ farmhouse, shed, well, pond, tree })) out(`sprites/${name}.png`, make());
