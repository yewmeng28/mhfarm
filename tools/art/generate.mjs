// Original pixel art for the farm, drawn from code. No reference images are read.
// Run `npm run art` after editing this file or farmMap.json; output is deterministic.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creatureSheets } from './creatures.mjs';
import { flames, furniture, room, steam } from './interior.mjs';
import { keepsakeSheets } from './keepsakes.mjs';
import { livestockSheets } from './livestock.mjs';
import { mineAtDepth, paintMine } from './mine.mjs';
import { monsterSheets } from './monsters.mjs';
import { encodePng } from './png.mjs';
import { tabIcon, titleScene } from './title.mjs';

const loadMap = (name) => JSON.parse(readFileSync(new URL(`../../src/content/${name}Map.json`, import.meta.url)));
const INK = '#2b1f33';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function image(w, h) {
  const d = new Uint8Array(w * h * 4);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const im = {
    w, h, d,
    set(x, y, c) { x |= 0; y |= 0; if (inside(x, y)) d.set([...rgb(c), 255], (y * w + x) * 4); },
    has: (x, y) => inside(x, y) && d[(y * w + x) * 4 + 3] > 0,
    rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) im.set(x + i, y + j, c); },
    oval(cx, cy, rx, ry, c) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) im.set(x, y, c);
    },
    outline(c) {
      const e = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
        if (!im.has(x, y) && (im.has(x + 1, y) || im.has(x - 1, y) || im.has(x, y + 1) || im.has(x, y - 1))) e.push([x, y]);
      e.forEach(([x, y]) => im.set(x, y, c));
    },
    paste(s, ox, oy) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++)
        if (s.has(x, y) && inside(ox + x, oy + y)) d.set(s.d.subarray((y * s.w + x) * 4, (y * s.w + x) * 4 + 4), ((oy + y) * w + ox + x) * 4);
    },
    /** Soft ground shadow: cools and darkens what is already there. */
    shade(cx, cy, rx, ry) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const r = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (r > 1 || !inside(x, y)) continue;
        const i = (y * w + x) * 4, k = r > 0.7 && (x + y) % 2 ? 1 : 0;
        if (!k) { d[i] *= 0.66; d[i + 1] *= 0.72; d[i + 2] *= 0.86; }
      }
    },
  };
  return im;
}
/** Small seeded generator so textures do not change between runs. */
const random = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), fx), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), fx), fy);
}

// ---------- ground: one image, painted from the map ----------

/** Shadow under each object: [half width, half height, lift above the anchor]. */
const SHADOWS = {
  farmhouse: [64, 10, 8], shed: [30, 6, 3], well: [18, 5, 3], pond: [0, 0, 0],
  tree: [20, 6, 3], blossom: [32, 8, 3], lantern: [11, 3, 2],
  feeder: [13, 3, 2], compost: [11, 3, 2], crate: [11, 3, 2],
  board: [17, 3, 2], signpost: [8, 2, 1], rock: [13, 4, 2], shelter: [36, 7, 4], haystack: [16, 4, 2],
  inn: [64, 10, 8], hall: [64, 10, 8], 'stall-red': [30, 5, 3], 'stall-blue': [30, 5, 3], 'stall-gold': [30, 5, 3],
  'supper-table': [54, 6, 4], 'village-gate': [22, 3, 1],
};

function ground(map, depth) {
  const rows = map.ground;
  const W = rows[0].length * 16, H = rows.length * 16;
  // The painting runs past the farm on every side, so wide and tall screens have no bars.
  const M = map.margin;
  const canvas = image(W + M * 2, H + M * 2);
  const s = {
    set: (x, y, c) => canvas.set(x + M, y + M, c),
    paste: (src, x, y) => canvas.paste(src, x + M, y + M),
    shade: (x, y, rx, ry) => canvas.shade(x + M, y + M, rx, ry),
    /** Mixes a colour into what is already there. */
    tint: (x, y, c, k) => {
      const px = x + M, py = y + M;
      if (px < 0 || py < 0 || px >= canvas.w || py >= canvas.h) return;
      const i = (py * canvas.w + px) * 4;
      rgb(c).forEach((v, j) => { canvas.d[i + j] = Math.round(canvas.d[i + j] * (1 - k) + v * k); });
    },
  };
  const cell = (x, y) => rows[Math.max(0, Math.min(rows.length - 1, Math.floor(y / 16)))][Math.max(0, Math.min(rows[0].length - 1, Math.floor(x / 16)))];
  // Sampling the map through noise gives paths a ragged, worn edge.
  const isPath = (x, y) => cell(x + (noise(x / 7, y / 7) - 0.5) * 9, y + (noise(x / 7 + 40, y / 7) - 0.5) * 9) === 'p';

  for (let y = -M; y < H + M; y++) for (let x = -M; x < W + M; x++) {
    const n = noise(x / 22, y / 18) + (hash(x, y) - 0.5) * 0.12;
    s.set(x, y, n > 0.62 ? '#7fae4e' : n < 0.36 ? '#55894a' : '#699c4b');
    if (isPath(x, y)) {
      const edge = [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => !isPath(x + dx, y + dy));
      s.set(x, y, edge ? '#a98453' : noise(x / 9, y / 7) > 0.6 ? '#dab884' : '#c9a26c');
      if (!edge && hash(x + 5, y) > 0.985) { s.set(x, y, '#9b8a80'); s.set(x + 1, y, '#e7d6b8'); }
    }
  }

  // flagstones, in courses, for the village square
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (cell(x, y) !== 'q') continue;
    const course = Math.floor(y / 10), shifted = x + (course % 2) * 8, stone = Math.floor(shifted / 16);
    const base = hash(stone, course) < 0.5 ? '#c9b694' : '#bfa985';
    s.set(x, y, y % 10 === 0 ? '#dccbaa' : y % 10 === 8 ? '#a89272' : y % 10 === 9 || shifted % 16 === 15 ? '#8fa05f' : base);
  }

  const r = random(7);
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(r() * (W - 8)), y = 3 + Math.floor(r() * (H - 6));
    if ([0, 4, 8].some((dx) => cell(x + dx, y) !== 'g')) continue;
    for (const [dx, dy] of [[0, 0], [2, -1], [4, 0]]) s.set(x + dx, y + dy, '#3f7446');
    for (const [dx, dy] of [[1, -1], [2, -2], [3, -1]]) s.set(x + dx, y + dy, '#9cc45c');
    if (i % 9 === 0) { s.set(x + 6, y - 2, '#fbf1dc'); s.set(x + 7, y - 2, '#f2cf5b'); }
  }

  // water with a sandy, ragged bank, then the dock planks over it
  // Blending between tile centres rounds off the shore; noise keeps it natural.
  const wet = (x, y) => ('wd'.includes(cell(x, y)) ? 1 : 0);
  const isWater = (x, y) => {
    const gx = Math.floor((x - 8) / 16) * 16 + 8, gy = Math.floor((y - 8) / 16) * 16 + 8;
    const fx = (x - gx) / 16, fy = (y - gy) / 16;
    const blend =
      wet(gx, gy) * (1 - fx) * (1 - fy) + wet(gx + 16, gy) * fx * (1 - fy) +
      wet(gx, gy + 16) * (1 - fx) * fy + wet(gx + 16, gy + 16) * fx * fy;
    return blend + (noise(x / 11, y / 11 + 7) - 0.5) * 0.3 > 0.5;
  };
  for (let y = -M; y < H + M; y++) for (let x = -M; x < W + M; x++) {
    if (!isWater(x, y)) {
      if ([3, -3].some((d) => isWater(x + d, y)) && !isPath(x, y)) s.set(x, y, hash(x, y) > 0.8 ? '#c2a878' : '#a98f66');
      continue;
    }
    const shallow = [4, -4].some((d) => !isWater(x + d, y));
    const ripple = hash(Math.floor((x + y) / 9), y) > 0.94;
    s.set(x, y, shallow ? '#2f5d80' : ripple ? '#8cc4e4' : noise(x / 14, y / 30) > 0.6 ? '#5aa3d4' : '#4f95c9');
  }
  if (depth) paintMine(s, map, depth, { W, H, M });

  rows.forEach((row, ty) => [...row].forEach((c, tx) => { if (c === 's') s.paste(soil(), tx * 16, ty * 16); }));

  for (const { key, x, y } of map.objects) {
    const [rx, ry, lift] = SHADOWS[key];
    if (rx) s.shade(x * 16 + 3, y * 16 - lift, rx, ry);
  }
  for (const { x, y } of map.fences) s.shade(x * 16 + 9, y * 16 + 15, 7, 2);
  for (const { x, y } of map.bushes) s.shade(x * 16 + 9, y * 16 + 14, 8, 3);

  // fallen petals around each blossom tree
  for (const { key, x, y } of map.objects) {
    if (key !== 'blossom') continue;
    for (let i = 0; i < 60; i++) {
      const px = Math.floor(x * 16 - 44 + r() * 88), py = Math.floor(y * 16 - 14 + r() * 40);
      s.set(px, py, '#f2a9bb');
      if (i % 3 === 0) s.set(px + 1, py, '#fdd8dc');
    }
  }

  // forest around the farm, leaving the paths open; back rows are drawn first
  const pine = tree();
  for (let y = -M - 30, row = 0; y < H + M; y += 30, row++) {
    for (let x = -M - 40 + (row % 2) * 19; x < W + M; x += 38) {
      const px = Math.floor(x + r() * 12), py = Math.floor(y + r() * 10);
      const overFarm = px + pine.w > 2 && px < W - 2 && py + pine.h > 2 && py < H - 2;
      const onPath = [2, 14, 26, 38, 46].some((dx) => 'pwdrc'.includes(cell(px + dx, py + pine.h - 4)));
      if (overFarm || onPath) continue;
      s.shade(px + 27, py + pine.h - 3, 20, 6);
      s.paste(pine, px, py);
    }
  }
  return canvas;
}

// ---------- tiles drawn over the ground ----------

function soil(palette = ['#7a5135', '#94684a', '#573727', '#3f2a22']) {
  const [base, light, dark, edge] = palette;
  const t = image(16, 16);
  t.rect(0, 0, 16, 16, base);
  for (const y of [2, 7, 12]) {
    t.rect(1, y, 14, 2, light);
    t.rect(1, y + 3, 14, 1, dark);
  }
  t.rect(0, 0, 16, 1, edge);
  t.rect(0, 0, 1, 16, edge);
  for (const [x, y] of [[4, 5], [11, 10], [7, 14]]) t.set(x, y, light);
  return t;
}
const wetSoil = () => soil(['#53372c', '#664538', '#3b2623', '#2c1d22']);

/** Each crop has its own shape: pandan's blades, butterfly pea's blue flowers, chilli's red pods. */
function herb(stage, kind = 'herb') {
  const t = image(16, 16);
  const leaf = (cx, cy, rx, ry, dark, main, shine) => {
    t.oval(cx, cy, rx, ry, dark);
    t.oval(cx - 0.5, cy - 0.5, rx * 0.65, ry * 0.65, main);
    t.set(cx - 1, cy - 1, shine);
  };
  if (kind === 'herb') {
    // long leaves fanning from the root
    const reach = [4, 8, 12][stage - 1];
    for (const [dx, lean, colour] of [[-1, -1, '#2c6a3a'], [1, 1, '#2c6a3a'], [-1, -0.45, '#4f9a45'], [1, 0.45, '#4f9a45'], [0, 0, '#8cc75a']]) {
      for (let i = 0; i < reach - Math.abs(dx); i++) {
        const x = Math.round(7 + dx + lean * i * 0.55), y = 14 - i;
        t.rect(x, y, 2, 1, colour);
      }
    }
  } else {
    const greens = kind === 'emberleaf' ? ['#2f6a35', '#4c9140', '#a4cf5c'] : ['#2f6b5a', '#4a9670', '#a6dcae'];
    if (stage === 1) {
      leaf(6, 11, 2.2, 1.6, ...greens);
      leaf(10, 10, 2.2, 1.6, ...greens);
    } else {
      t.rect(7, stage === 2 ? 8 : 5, 2, stage === 2 ? 5 : 8, '#2c5a3a');
      leaf(4.5, 11, 3.5, 2.2, ...greens);
      leaf(11.5, 11, 3.5, 2.2, ...greens);
      leaf(8, 7, 2.8, 2.6, ...greens);
    }
    if (stage === 3) {
      leaf(4.5, 7, 3, 2.2, ...greens);
      leaf(11.5, 7, 3, 2.2, ...greens);
      leaf(8, 3.5, 2.8, 2.6, ...greens);
      if (kind === 'emberleaf') {
        for (const [x, y] of [[3, 7], [7, 8], [11, 6], [13, 10]]) { t.rect(x, y, 2, 3, '#d5352f'); t.rect(x, y + 3, 1, 1, '#d5352f'); t.set(x, y, '#ff8a5c'); }
      } else {
        for (const [x, y] of [[4, 6], [8, 2], [11, 8]]) { t.oval(x + 1, y + 1, 2, 1.8, '#4a63d8'); t.set(x + 1, y + 1, '#ffe9a0'); t.set(x, y, '#93a8ff'); }
      }
    }
  }
  t.outline(INK);
  return t;
}

/** Bamboo fence. `sides` names the neighbours the rails reach: l, r, u, d. */
function fence(sides) {
  const t = image(16, 16);
  for (const y of [6, 11]) {
    for (const [side, x] of [['l', 0], ['r', 8]]) {
      if (!sides.includes(side)) continue;
      t.rect(x, y, 8, 2, '#c9a95c');
      t.rect(x, y + 2, 8, 1, '#7d6238');
    }
  }
  for (const [side, y] of [['u', 0], ['d', 8]]) {
    if (!sides.includes(side)) continue;
    t.rect(7, y, 2, 8, '#c9a95c');
    t.rect(9, y, 1, 8, '#7d6238');
  }
  t.rect(6, 3, 4, 12, '#d8bb6a');
  t.rect(6, 3, 1, 12, '#f0d98f');
  t.rect(9, 3, 1, 12, '#8c6f3e');
  t.rect(6, 3, 4, 1, '#f6e6a8');
  t.rect(6, 9, 4, 1, '#8c6f3e');
  for (const y of [6, 11]) t.rect(6, y, 4, 1, '#4e3a2c');
  return t;
}

function bush() {
  const t = image(16, 16);
  // a ragged crown of leaf clumps over a dark base
  t.oval(8, 11, 6.5, 3.8, '#2f5f46');
  for (const [x, y, r] of [[3.5, 10, 2.6], [5.5, 7, 2.8], [9, 5.5, 2.8], [12, 8, 2.8], [13, 11, 2.2], [8, 9, 3.5]]) t.oval(x, y, r, r, '#3f7446');
  for (const [x, y, r] of [[5, 6.5, 1.9], [8.5, 5, 1.9], [11.5, 7.5, 1.7], [3.5, 9.5, 1.5], [8, 9, 1.8]]) t.oval(x, y, r, r, '#4a8448');
  for (const [x, y] of [[4, 6], [5, 5], [8, 4], [9, 4], [11, 7], [3, 9], [7, 8]]) t.set(x, y, '#7fb04e');
  for (const [x, y] of [[10, 10], [5, 11], [12, 12]]) { t.set(x, y, '#f2a9bb'); t.set(x + 1, y, '#fdd8dc'); }
  t.outline(INK);
  return t;
}

// ---------- buildings and scenery ----------

/** Dark tiled roof, narrow at the ridge and flaring at the eaves. */
function tiledRoof(t, top, bottom, ridge, eave) {
  for (let y = top; y <= bottom; y++) {
    const half = Math.round(ridge + (eave - ridge) * ((y - top) / (bottom - top)) ** 1.6);
    for (let x = t.w / 2 - half; x < t.w / 2 + half; x++) {
      const rib = (x + 1) % 6, row = (y - top) % 6;
      let c = rib === 0 ? '#323a52' : rib < 3 ? '#6b7796' : '#4d5774';
      if (x > t.w / 2 + half * 0.45 && rib !== 0) c = '#424b66';
      t.set(x, y, row === 5 ? '#2c3248' : c);
    }
  }
  const left = t.w / 2 - eave;
  t.rect(left, bottom - 1, eave * 2, 2, '#2c3248');
  for (let x = left + 1; x < left + eave * 2 - 3; x += 6) t.rect(x, bottom, 3, 2, '#8390ad');
  t.rect(t.w / 2 - ridge - 3, top - 2, ridge * 2 + 6, 4, '#3a4260');
  t.rect(t.w / 2 - ridge - 3, top - 2, ridge * 2 + 6, 1, '#8390ad');
}

/** Makes a building taller by repeating one plain row of its wall, so the farmer fits through the door. */
function grow(art, row, by) {
  const t = image(art.w, art.h + by);
  const rows = (from, to, at) => t.d.set(art.d.subarray(from * art.w * 4, to * art.w * 4), at * art.w * 4);
  rows(0, row, 0);
  for (let i = 0; i < by; i++) rows(row, row + 1, row + i);
  rows(row, art.h, row + by);
  return t;
}

function shed() {
  const t = image(56, 48);
  t.rect(8, 18, 40, 27, '#a9713f');
  t.rect(36, 18, 12, 27, '#8d5c38');
  for (let x = 13; x < 48; x += 6) t.rect(x, 18, 1, 27, '#6b4330');
  t.rect(8, 18, 40, 6, '#5c3a2c');
  t.rect(18, 27, 20, 18, '#4e2f28');
  t.rect(19, 28, 8, 17, '#7a4c33');
  t.rect(29, 28, 8, 17, '#6b4330');
  t.rect(24, 36, 2, 2, '#c9a45a');
  t.rect(30, 36, 2, 2, '#c9a45a');
  t.rect(6, 45, 44, 3, '#8c8a98');
  tiledRoof(t, 4, 21, 13, 27);
  t.outline(INK);
  return t;
}

function well() {
  const t = image(36, 42);
  t.rect(8, 10, 3, 22, '#6b4330');
  t.rect(25, 10, 3, 22, '#4e2f28');
  t.rect(10, 16, 16, 2, '#8d5c3c');
  t.rect(17, 18, 1, 8, '#c9a95c');
  t.rect(15, 23, 6, 5, '#a9713f');
  t.rect(15, 23, 6, 1, '#dcab72');
  t.rect(5, 29, 26, 10, '#8c8a98');
  t.oval(18, 38, 13, 3.5, '#8c8a98');
  t.oval(18, 29, 13, 5.5, '#b6b3bd');
  t.oval(18, 29, 9.5, 3.5, '#2f5d80');
  t.rect(13, 29, 5, 1, '#8cc4e4');
  for (const [x, y] of [[8, 33], [17, 35], [25, 32], [12, 38], [22, 39]]) t.rect(x, y, 4, 1, '#6e6e7e');
  tiledRoof(t, 4, 13, 7, 17);
  t.outline(INK);
  return t;
}

/** An irregular pond with a stony bank, lily pads and reeds. */
function pond() {
  const t = image(96, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 96; x++) {
    const a = Math.atan2((y - 32) / 30, (x - 48) / 46);
    const d = Math.hypot((x - 48) / 46, (y - 32) / 30) + (noise(a * 4 + 9, 2) - 0.5) * 0.22;
    if (d > 0.98) continue;
    const bank = d > 0.8;
    const ripple = hash(Math.floor(x / 7), y) > 0.93;
    t.set(x, y, bank ? (d > 0.9 ? '#6d7d4a' : '#8d7355') : d > 0.68 || y < 17 ? '#2f5d80' : ripple ? '#8cc4e4' : '#4f95c9');
  }
  const r = random(61);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * 6.283 + r() * 0.3;
    const x = 48 + Math.cos(a) * 39, y = 32 + Math.sin(a) * 24, size = 2.5 + r() * 2.5;
    t.oval(x, y, size, size * 0.7, '#7c7a8a');
    t.oval(x - 0.8, y - 0.8, size * 0.6, size * 0.4, '#b6b3bd');
  }
  for (const [x, y] of [[36, 36], [62, 43], [57, 24]]) {
    t.oval(x, y, 6, 3.2, '#3f7d46');
    t.oval(x - 1, y - 1, 3.5, 1.8, '#6fb04c');
    t.rect(x + 1, y - 3, 2, 3, '#4f95c9');
  }
  t.rect(34, 34, 4, 2, '#f2a9bb');
  t.rect(35, 33, 2, 1, '#fdd8dc');
  for (const [x, y] of [[12, 22], [16, 17], [20, 24], [78, 30], [82, 24]]) {
    t.rect(x, y, 1, 16, '#3f7446');
    t.rect(x + 2, y + 5, 1, 11, '#7fae4e');
    t.rect(x - 1, y, 3, 6, '#6b4330');
  }
  t.outline(INK);
  return t;
}

/** A tall pine, to set off the blossom. */
function tree() {
  const t = image(48, 66);
  t.rect(20, 46, 8, 19, '#6e4438');
  t.rect(20, 46, 2, 19, '#9a6a4c');
  t.rect(25, 46, 3, 19, '#4c2e35');
  t.rect(17, 63, 14, 3, '#6e4438');
  const r = random(83);
  // lowest tier first, so each one overlaps the tier below
  for (const [cy, half] of [[46, 22], [34, 19], [23, 15], [12, 10]]) {
    for (const [dy, inset, c, size] of [[2, 0, '#234a46', 3.5], [-1, 3, '#356b4a', 3], [-3, 6, '#57904c', 2.2]]) {
      for (let x = -half + inset; x <= half - inset; x += 3) {
        const droop = (Math.abs(x) / half) * 4;
        t.oval(24 + x - (dy < 0 ? 2 : 0), cy + dy + droop - 3 + r() * 2, size, size, c);
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(6 + r() * 30), y = Math.floor(5 + r() * 40);
    if (t.has(x, y)) t.set(x, y, '#8dbb55');
  }
  t.outline(INK);
  return t;
}

function house() {
  const t = image(120, 96);
  // walls: plaster above, timber below, lit from the upper left
  t.rect(16, 44, 88, 34, '#ead9b4');
  t.rect(16, 44, 88, 7, '#b99f86'); // eave shadow
  t.rect(88, 51, 16, 27, '#d3bd99');
  for (const x of [16, 38, 76, 101]) { t.rect(x, 44, 3, 34, '#6b4330'); t.rect(x, 51, 1, 27, '#8d5c3c'); }
  t.rect(16, 62, 88, 2, '#6b4330');
  // paper screens
  for (const x of [22, 82]) {
    t.rect(x - 1, 52, 15, 24, '#4e2f28');
    t.rect(x, 53, 13, 22, '#fbf1d6');
    for (let i = x + 4; i < x + 13; i += 4) t.rect(i, 53, 1, 22, '#a87f57');
    for (let j = 58; j < 75; j += 6) t.rect(x, j, 13, 1, '#a87f57');
    t.rect(x, 53, 13, 2, '#d9c6a2');
  }
  // doorway with an indigo curtain
  t.rect(46, 51, 26, 27, '#3a2630');
  t.rect(48, 56, 10, 22, '#5a3a32'); t.rect(60, 56, 10, 22, '#4b302e');
  for (const x of [46, 55, 64]) { t.rect(x, 52, 8, 12, '#3d5a8a'); t.rect(x, 52, 8, 2, '#2c3f6b'); t.rect(x + 1, 54, 2, 9, '#5478a8'); }
  t.oval(59, 58, 3, 3, '#f1e4c6');
  // veranda and stone step
  t.rect(10, 78, 100, 4, '#b98555'); t.rect(10, 78, 100, 1, '#dcab72'); t.rect(10, 82, 100, 4, '#6b4330');
  for (let x = 18; x < 110; x += 11) t.rect(x, 79, 1, 3, '#8d5c3c');
  for (const x of [13, 36, 80, 104]) t.rect(x, 86, 3, 5, '#4e2f28');
  t.oval(59, 89, 17, 5, '#8c8a98'); t.oval(58, 87.5, 15, 3.5, '#b6b3bd');
  // tiled roof with upturned eaves
  for (let y = 8; y <= 46; y++) {
    const k = (y - 8) / 38;
    const left = Math.round(32 - 29 * k ** 1.6), right = 119 - left;
    for (let x = left; x <= right; x++) {
      const rib = (x + 1) % 6, row = (y - 8) % 7;
      let c = rib === 0 ? '#323a52' : rib === 1 || rib === 2 ? '#6b7796' : '#4d5774';
      if (row === 6) c = '#2c3248';
      if (x > 82 && rib !== 0) c = row === 6 ? '#272c40' : '#424b66';
      t.set(x, y, c);
    }
  }
  t.rect(3, 45, 114, 3, '#2c3248');
  for (let x = 4; x < 117; x += 6) { t.rect(x, 46, 3, 3, '#8390ad'); }
  for (const [x, dir] of [[3, -1], [116, 1]]) { t.rect(x + dir - 1, 43, 3, 3, '#4d5774'); t.rect(x + dir * 2, 41, 2, 3, '#6b7796'); }
  t.rect(28, 5, 64, 5, '#3a4260'); t.rect(28, 5, 64, 1, '#8390ad');
  for (const x of [25, 90]) { t.rect(x, 2, 6, 9, '#3a4260'); t.rect(x + 1, 2, 3, 2, '#c9a45a'); }
  // paper lantern
  t.rect(77, 49, 1, 5, INK); t.oval(77.5, 59, 4, 6, '#d5533f'); t.oval(76.5, 58, 2, 4, '#f08a52');
  t.rect(75, 53, 6, 2, INK); t.rect(75, 64, 6, 2, INK);
  t.outline(INK);
  return t;
}

function blossom() {
  const t = image(72, 77);
  // leaning trunk and boughs
  for (let y = 36; y < 76; y++) {
    const x = 33 + Math.round(Math.sin((y - 36) / 13) * 4), w = y > 68 ? 9 + (y - 68) : 8;
    t.rect(x - (y > 68 ? (y - 68) >> 1 : 0), y, w, 1, '#6e4438');
    t.rect(x - (y > 68 ? (y - 68) >> 1 : 0), y, 2, 1, '#9a6a4c');
    t.rect(x + 5, y, 3, 1, '#4c2e35');
  }
  for (let i = 0; i < 16; i++) { t.rect(34 - i, 44 - i, 4, 2, '#6e4438'); t.rect(38 + i, 40 - (i >> 1), 4, 2, '#4c2e35'); }
  // clouds of blossom: shadow, body, then light on the upper left of each
  const r = random(19);
  const clusters = [[22, 30, 16], [50, 28, 16], [36, 18, 17], [14, 40, 10], [58, 40, 11], [36, 36, 13]];
  const puff = (cx, cy, rad, c, n, size) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * rad; t.oval(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75, size, size, c); } };
  for (const [x, y, s] of clusters) puff(x, y + 3, s - 2, '#a94f7c', 34, 3);
  for (const [x, y, s] of clusters) { puff(x - 1, y, s - 4, '#dc7fa0', 30, 3); puff(x - 3, y - 3, s - 7, '#f2a9bb', 18, 2.5); puff(x - 5, y - 5, s - 10, '#fdd8dc', 8, 1.6); }
  for (let i = 0; i < 70; i++) { const x = 8 + r() * 56, y = 8 + r() * 40; if (t.has(x | 0, y | 0)) t.set(x, y, r() > 0.5 ? '#fff0ee' : '#8d3d70'); }
  t.outline(INK);
  return t;
}

function lantern() {
  const t = image(18, 30);
  t.rect(7, 16, 4, 9, '#8c8a98'); t.oval(9, 26, 7, 3, '#8c8a98'); t.rect(4, 14, 10, 3, '#b6b3bd');
  t.rect(5, 8, 8, 6, '#9e9ca9'); t.rect(7, 9, 4, 4, '#ffd66b'); t.rect(8, 10, 2, 2, '#fff3bd');
  for (let y = 2; y < 8; y++) t.rect(9 - y, y, y * 2, 1, y > 5 ? '#6f6d7e' : '#a9a6b4');
  t.rect(8, 0, 2, 2, '#b6b3bd');
  t.outline(INK);
  return t;
}

/** An open-fronted stall under thatch, for the pasture. */
function shelter() {
  const t = image(68, 48);
  t.rect(8, 18, 52, 24, '#5c3a2c'); // the shaded back wall
  for (let x = 13; x < 60; x += 7) t.rect(x, 18, 1, 24, '#4a2e26');
  t.rect(8, 37, 52, 6, '#a9843f'); // straw bedding
  for (let x = 10; x < 58; x += 4) t.rect(x, 37 + (x % 3), 3, 1, '#e3c46a');
  for (const x of [6, 58]) { t.rect(x, 18, 4, 28, '#8d5c3c'); t.rect(x, 18, 1, 28, '#b98555'); t.rect(x + 3, 18, 1, 28, '#5c3a2c'); }
  for (let y = 3; y <= 21; y++) {
    const half = Math.round(18 + 15 * ((y - 3) / 18) ** 0.7);
    for (let x = 34 - half; x < 34 + half; x++) {
      const strand = hash(x, Math.floor((y + (x % 3)) / 5));
      t.set(x, y, strand > 0.72 ? '#e8c96c' : strand < 0.25 ? '#8c6428' : x > 50 ? '#a9843f' : '#c9a45a');
    }
  }
  for (let x = 2; x < 66; x += 3) t.rect(x, 21, 2, 2 + (x % 2), '#8c6428'); // ragged eaves
  t.rect(17, 2, 34, 3, '#6b4330');
  t.rect(17, 2, 34, 1, '#a9713f');
  t.outline(INK);
  return t;
}

function haystack() {
  const t = image(26, 22);
  t.oval(13, 14, 11.5, 7.5, '#c9a45a');
  t.oval(12, 10, 8.5, 6.5, '#c9a45a');
  t.oval(10, 9, 5.5, 4, '#e8c96c');
  const r = random(29);
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(3 + r() * 19), y = Math.floor(5 + r() * 15);
    if (t.has(x, y) && t.has(x + 1, y + 1)) { const c = r() > 0.5 ? '#f6e6a8' : '#8c6428'; t.set(x, y, c); t.set(x + 1, y + 1, c); }
  }
  t.outline(INK);
  return t;
}

/**
 * A cart of broken rock. Seen end-on for track running up and down, with its wheels on the two
 * rails, or from the side for track running across. `turn` is the second step of the rolling wheels.
 */
function cart(side, turn) {
  const t = image(24, 24);
  const lumps = (list) => {
    for (const [x, y, c] of list) { t.rect(x, y + 1, 6, 5, INK); t.rect(x + 1, y + 2, 4, 4, c); t.rect(x + 2, y + 2, 2, 1, '#e3b86a'); }
  };
  if (side) {
    lumps([[5, 4, '#8f838c'], [10, 2, '#a5909a'], [15, 5, '#77656f']]);
    t.rect(2, 9, 20, 11, INK);
    t.rect(3, 10, 18, 9, '#8d5c3c');
    t.rect(3, 10, 18, 2, '#b9b5c0');
    t.rect(3, 14, 18, 1, '#5c3a2c');
    for (const x of [5, 17]) t.rect(x, 12, 2, 7, '#6c6676');
    for (const x of [4, 15]) {
      t.rect(x, 18, 5, 5, INK);
      t.rect(x + 1, 19, 3, 3, '#6c6676');
      // two spokes that swap over as the wheel turns
      for (const [dx, dy] of turn ? [[3, 1], [1, 3]] : [[1, 1], [3, 3]]) t.set(x + dx, 18 + dy, '#d9d3dc');
    }
    return t;
  }
  // the wheels first, edge on, so the body sits over them
  for (const x of [5, 15]) {
    t.rect(x, 17, 5, 7, INK);
    t.rect(x + 1, 18, 3, 5, '#6c6676');
    for (let y = turn ? 19 : 18; y < 23; y += 2) t.rect(x + 1, y, 3, 1, '#d9d3dc');
  }
  // looking down into the open top: iron rim, dark inside, heaped rock
  t.rect(3, 4, 18, 11, INK);
  t.rect(4, 5, 16, 9, '#b9b5c0');
  t.rect(6, 7, 12, 6, '#3a2a2c');
  lumps([[6, 3, '#8f838c'], [12, 2, '#77656f'], [9, 6, '#a5909a']]);
  // the near end
  t.rect(3, 13, 18, 8, INK);
  t.rect(4, 14, 16, 6, '#8d5c3c');
  t.rect(4, 14, 16, 1, '#b98555');
  t.rect(4, 17, 16, 1, '#5c3a2c');
  for (const x of [6, 16]) t.rect(x, 14, 2, 6, '#6c6676');
  return t;
}

// ---------- the player, drawn pixel by pixel (20 x 30) ----------

const FARMER = {
  k: '#2b1f33', H: '#fbeeb8', h: '#e8c96c', d: '#a9843f', r: '#e0573f', R: '#9c3a35',
  s: '#f7d0a6', S: '#dba681', p: '#ee8f86', w: '#ffffff', a: '#7a4735', A: '#523029', l: '#9c6446',
  b: '#43639a', B: '#6b91c9', n: '#2f446f', t: '#f6ead0', y: '#d6ae5c', Y: '#9c7a3c',
  g: '#6a5878', G: '#453a58', o: '#8a5638', O: '#54322a',
};

const FARMER_HAT = ['........kk', '......kkHH', '.....kHHhh', '....kHhhhh', '....krrrrr', '..kkHHhhhh', 'kkHHhhhhhh', 'kddddddddd'];
const FARMER_LEGS = ['....kggggg', '....kgggGk', '....kggGk.', '....kggGk.', '....kooOk.', '...koooOk.', '...kkkkkk.'];
// front and back are symmetrical, so only the left half is drawn
const FRONT = [...FARMER_HAT,
  '..kkalaaaa', '...kaasaas', '...kaswkss', '...kaskkss', '...kApssss', '....kSsssS',
  '.....kkrrr', '....kbrrrr', '...kBbtrrr', '..kBbnbtbb', '..kBbnbbtb', '..kBbkbbbt', '..kssknyyy', '..kSSkYYYy', '...kkkbbbb',
  ...FARMER_LEGS];
const BACK = [...FARMER_HAT,
  '..kkaaaaaa', '...kaalaaa', '...kalaaaa', '...kaaaaaa', '...kAaaaaa', '....kAAaaa',
  '.....kkrrr', '....kbbrRr', '...kBbbbrr', '..kBbnbbbn', '..kBbnbbbn', '..kBbkbbbn', '..kssknyyy', '..kSSkYYYy', '...kkkbbbb',
  ...FARMER_LEGS];
const SIDE = [
  '........kkkk........', '......kkHHhhkk......', '.....kHHhhhhhdk.....', '....kHhhhhhhhhdk....', '....krrrrrrrrrRk....',
  '..kkHHhhhhhhhhhhkk..', 'kkHHhhhhhhhhhhhhhhkk', 'kddddddddddddddddddk',
  '.kkkalaaaaaaaakkkkk.', '....kssaaalaaaak....', '....kwksaaaaaaak....', '...ksskkssSsaaAk....', '....kspssssSaaAk....', '.....ksssssSAAk.....',
  '......krrrrrrkk.....', '......krrrrrrrrk....', '.....kBBbnnbbbkRk...', '.....kBbbnnbbnk.....', '.....kBbbnnbbnk.....', '.....kBbbnnbbnk.....',
  '.....kyyykssyyk.....', '.....kYYYkSSYYk.....', '.....kbbbbkkbnk.....',
  '......kggggggk......', '......kgggGGgk......', '......kggGkGgk......', '......kggGkGGk......', '.....kooOOkOOk......', '....koooOOkOOk......', '....kkkkkkkkkk......',
];
/** Side view, rows 16 to 22: the arm hangs, swings ahead (left) and swings behind. */
const ARMS = {
  down: ['.....kbbkBBkbbkRk...', '.....kbbkBBkbnk.....', '.....kbbkBbkbnk.....', '.....kbbkBbkbnk.....', '.....kyykssKyyk.....', '.....kYYkSSkYYk.....', '.....kbbbkkbbnk.....'],
  ahead: ['.....kbbkBBkbbkRk...', '.....kbkBBkbbbnk....', '.....kbkBBkbbbnk....', '.....kkBBkbbbbnk....', '....kksskyyyyyyk....', '....kkSSkYYYYYYk....', '.....kkkbbbbbbnk....'],
  behind: ['.....kbbkBBkbbkRk...', '.....kbbbkBBkbk.....', '.....kbbbkBBkbk.....', '.....kbbbbkBBkk.....', '.....kyyyyyksskk....', '.....kYYYYYkSSkk....', '.....kbbbbbbkkk.....'],
};
ARMS.down = ARMS.down.map((row) => row.replaceAll('K', 'k'));
/** Legs apart: the near leg (g) leads, or the far one (G). */
const STRIDE_NEAR = ['.....kggggkGGGk.....', '....kgggk..kGGGk....', '...kgggk....kGGk....', '..koogk......kOOk...', '..koook......kOOOk..', '..kkkkk......kkkkk..'];
const STRIDE_FAR = STRIDE_NEAR.map((row) => row.replace(/[gGoO]/g, (c) => ({ g: 'G', G: 'g', o: 'O', O: 'o' })[c]));
/** Legs passing: one planted, the other lifted behind. */
const PASS_NEAR = ['......kggggggk......', '......kgggGGgk......', '......kgggggk.......', '......kgggGGGk......', '.....koooOkOOk......', '....koooOOkkk.......', '....kkkkkkk.........'];
const PASS_FAR = PASS_NEAR.map((row) => row.replace(/[gGoO]/g, (c) => ({ g: 'G', G: 'g', o: 'O', O: 'o' })[c]));

const BLANK = '.'.repeat(20);
const NONE = '..........', BARE = '....................';
const upper = (side, arms) => [...side.slice(0, 16), ...ARMS[arms]];
/** A foot-down pose sits a pixel lower than a passing one, which gives the walk its bob. */
const contact = (side, arms, legs) => [BLANK, ...upper(side, arms), ...legs];

function pixels(rows, pal = FARMER) {
  const t = image(20, 30);
  rows.forEach((row, y) => {
    if (row.length !== 20) throw new Error(`farmer row ${y} is ${row.length} wide`);
    [...row].forEach((c, x) => c !== '.' && t.set(x, y, pal[c]));
  });
  return t;
}
const mirrorRows = (half) => half.map((row) => row + [...row].reverse().join(''));
function flip(art) {
  const t = image(art.w, art.h);
  for (let y = 0; y < art.h; y++) for (let x = 0; x < art.w; x++) {
    t.d.set(art.d.subarray((y * art.w + art.w - 1 - x) * 4, (y * art.w + art.w - x) * 4), (y * art.w + x) * 4);
  }
  return t;
}
/** Moves a block of rows and columns up (-) or down (+) within a frame. */
function nudge(art, x0, x1, y0, y1, by) {
  const t = image(20, 30);
  t.d.set(art.d);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const from = y - by;
    const pixel = from >= y0 && from <= y1 ? art.d.subarray((from * 20 + x) * 4, (from * 20 + x) * 4 + 4) : new Uint8Array(4);
    t.d.set(pixel, (y * 20 + x) * 4);
  }
  return t;
}
/** Walking towards or away: one foot lifts and the opposite arm swings up. side is 0 (left) or 1. */
function step(art, side) {
  const leg = side ? [10, 19] : [0, 9];
  const arm = side ? [2, 5] : [14, 17];
  const t = image(20, 30);
  t.d.set(art.d);
  // the boot comes up two pixels, the trouser leg shortening above it
  for (let y = 23; y < 30; y++) for (let x = leg[0]; x <= leg[1]; x++) {
    const below = y < 28 ? art.d.subarray(((y + 2) * 20 + x) * 4, ((y + 2) * 20 + x) * 4 + 4) : new Uint8Array(4);
    t.d.set(below, (y * 20 + x) * 4);
  }
  return nudge(t, arm[0], arm[1], 14, 22, -1);
}

/**
 * One person's sheet. Rows: down, left, right, up. Columns: stand, then the four frames of a walk.
 * Everyone shares a body and walk; `pal` colours them and `head` replaces the top rows.
 */
function person(pal, head = {}) {
  const top = (rows, over = []) => [...over, ...rows.slice(over.length)];
  const paint = (rows) => pixels(rows, pal);
  const front = paint(mirrorRows(top(FRONT, head.front))), back = paint(mirrorRows(top(BACK, head.back)));
  const profile = top(SIDE, head.side);
  const side = [
    [...upper(profile, 'down'), ...profile.slice(23)],
    contact(profile, 'behind', STRIDE_NEAR), [...upper(profile, 'down'), ...PASS_NEAR],
    contact(profile, 'ahead', STRIDE_FAR), [...upper(profile, 'down'), ...PASS_FAR],
  ].map(paint);
  const straight = (art) => [art, step(art, 0), art, step(art, 1), art];
  const facings = [straight(front), side, side.map(flip), straight(back)];
  const sheet = image(5 * 20, 4 * 30);
  facings.forEach((frames, row) => frames.forEach((frame, col) => sheet.paste(frame, col * 20, row * 30)));
  return sheet;
}
const farmer = () => person(FARMER);

/** For wet days: a straw-yellow coat with its hood up, and dark boots. */
const RAINCOAT = {
  H: '#fde59a', h: '#f0bd45', d: '#b07a24', r: '#b07a24', R: '#8c5c1c',
  b: '#dc9c2e', B: '#f4c24a', n: '#a86c1f', t: '#f8d469', y: '#dc9c2e', Y: '#a86c1f', o: '#46506e', O: '#2c3550',
};
const HOOD = {
  front: [NONE, NONE, '.......kkk', '.....kkHHH', '....kHHhhh', '...kHhhhhh', '...kHhhddd', '...khhdaaa', '...khdaaaa',
    '...khasaas', '...khswkss', '...khskkss', '...khpssss', '...khdSssS'],
  back: [NONE, NONE, '.......kkk', '.....kkHHH', '....kHHhhh', '...kHhhhhh', '...kHhhhhh', '...khhhhhh', '...khhhhhh',
    '...khhhhhd', '...khhhhhd', '...khhhhdd', '...kdhhhdd', '....kddddd'],
  side: [BARE, BARE, '........kkkkk.......', '......kkHHHHHkk.....', '.....kHHhhhhhhhk....', '....kHhhhhhhhhhhk...',
    '....kddddhhhhhhhk...', '....kaaaadhhhhhhk...', '....kalaaadhhhhhk...', '....kssaaadhhhhk....', '....kwksaadhhhhk....',
    '...ksskkssdhhhhk....', '....kspsssdhhhdk....', '.....kssssdhhdk.....', '......kddddhhkk.....'],
};

/** The coat hangs over the top of the legs, one unbroken hem in every frame of the walk. */
function raincoat() {
  const sheet = person({ ...FARMER, ...RAINCOAT }, HOOD);
  for (let row = 0; row < sheet.h; row += 30) {
    for (let left = 0; left < sheet.w; left += 20) {
      for (const [y, colour] of [[row + 23, RAINCOAT.b], [row + 24, RAINCOAT.n]]) {
        const across = [...Array(20).keys()].map((i) => left + i).filter((x) => sheet.has(x, y));
        const from = across[0], to = across.at(-1);
        for (let x = from + 1; x < to; x++) sheet.set(x, y, colour);
      }
    }
  }
  return sheet;
}

// ---------- villagers: the farmer's body with other colours and headwear ----------

/** Nine rows of head for the front and back halves and the side. */
const WRAP = {
  front: [NONE, NONE, '.......kkk', '.....kkHHH', '....kHHhhh', '...kHhhhhh', '...khhhhhh', '..khhrrrrr', '..kddaaaaa'],
  back: [NONE, NONE, '.......kkk', '.....kkHHH', '....kHHhhh', '...kHhhhhh', '...khhhhhh', '..khhrrrrr', '..kddddddd'],
  side: [BARE, BARE, '........kkkkk.......', '......kkHHHHHkk.....', '.....kHHhhhhhhhk....', '....kHhhhhhhhhhhk...', '....khhhhhhhhhhhk...', '...khhrrrrrrrrrhdk..', '...kddaaaaaaaaaddk..'],
};
const CAP = {
  front: [NONE, NONE, NONE, '.....kkkkk', '....kHHhhh', '....khhhhh', '....khhhhh', '...kdddddd', '..kkalaaaa'],
  back: [NONE, NONE, NONE, '.....kkkkk', '....kHHhhh', '....khhhhh', '....khhhhh', '...kdddddd', '..kkaaaaaa'],
  side: [BARE, BARE, BARE, '......kkkkkkkk......', '.....kHHhhhhhhk.....', '.....khhhhhhhhk.....', '.....khhhhhhhhk.....', '....kddddddddddk....', '...kalaaaaaaaaaak...'],
};
const BUN = {
  front: [NONE, '.......kkk', '......kaal', '......kaaa', '....kkkkaa', '...kaalaaa', '...kalaaaa', '..kaaaaaaa', '..kkalaaaa'],
  back: [NONE, '.......kkk', '......kaal', '......kaaa', '....kkkkaa', '...kaalaaa', '...kalaaaa', '..kaaaaaaa', '..kkaaaaaa'],
  side: [BARE, BARE, '............kkk.....', '...........kaalk....', '......kkkkkkaaak....', '.....kaalaaaaakk....', '....kalaaaaaaaak....', '....kaaaaaaaaaaak...', '...kalaaaaaaaaaak...'],
};
const BAND = {
  front: [NONE, NONE, NONE, '.......kkk', '.....kkaal', '....kalaaa', '...krrrrrr', '...kRRRRRR', '..kkalaaaa'],
  back: [NONE, NONE, NONE, '.......kkk', '.....kkaal', '....kalaaa', '...krrrrrr', '...kRRRRRR', '..kkaaaaaa'],
  side: [BARE, BARE, BARE, '........kkkkk.......', '......kkaalaakk.....', '.....kalaaaaaaak....', '....krrrrrrrrrrrk...', '....kRRRRRRRRRRRkk..', '...kalaaaaaaaaakRk..'],
};
/** In the order of `look` in src/content/villagers.ts. */
const VILLAGER_LOOKS = [
  [WRAP, { H: '#ffffff', h: '#f1e4c6', d: '#c9b694', r: '#d5533f', a: '#2f2024', A: '#1f1518', l: '#4a3438', b: '#b3542f', B: '#d9784a', n: '#7f3822', y: '#f6ead0', Y: '#c9b694' }],
  [CAP, { H: '#5c5470', h: '#332d42', d: '#c9a45a', r: '#c9a45a', R: '#8c6428', a: '#2f2024', A: '#1f1518', l: '#4a3438', b: '#2f6b5a', B: '#4a9670', n: '#214c40', s: '#e3b084', S: '#c08a62' }],
  [BUN, { r: '#f1e4c6', R: '#c9b694', a: '#b9b5c0', A: '#8f8a9a', l: '#dcd9e2', b: '#4a7a3a', B: '#7fae4e', n: '#35592b', g: '#6b5a48', G: '#4a3e33' }],
  [WRAP, { H: '#fdd8dc', h: '#f2a9bb', d: '#c26d8a', r: '#ffffff', b: '#d24f7c', B: '#f7a1ba', n: '#9c3560', y: '#f6ead0', Y: '#c9b694' }],
  [BAND, { a: '#2f2024', A: '#1f1518', l: '#4a3438', b: '#6e626c', B: '#8f838c', n: '#4b3f49', y: '#4e3a2c', Y: '#33261d', s: '#d9a276', S: '#b47f58' }],
  [{}, { H: '#c8b2ee', h: '#8a6cc0', d: '#5a4488', r: '#ffd66b', R: '#c9963f', a: '#3a2b28', A: '#261b19', l: '#57413b', b: '#3d5a8a', B: '#5478a8', n: '#2c3f6b' }],
];
function villagers() {
  const sheet = image(5 * 20, VILLAGER_LOOKS.length * 4 * 30);
  VILLAGER_LOOKS.forEach(([head, colours], i) => sheet.paste(person({ ...FARMER, ...colours }, head), 0, i * 4 * 30));
  return sheet;
}

/** A roofed notice board by the road. */
function board() {
  const t = image(32, 28);
  for (const x of [3, 26]) { t.rect(x, 6, 3, 21, '#8d5c3c'); t.rect(x, 6, 1, 21, '#b98555'); }
  t.rect(5, 8, 22, 13, '#a9713f');
  t.rect(5, 8, 22, 2, '#5c3a2c');
  for (const [x, y, w, h] of [[7, 11, 6, 8], [15, 12, 5, 6], [21, 10, 4, 7]]) {
    t.rect(x, y, w, h, '#fbf1d6');
    for (let j = y + 2; j < y + h - 1; j += 2) t.rect(x + 1, j, w - 2, 1, '#a87f57');
    t.set(x + (w >> 1), y, '#d5533f');
  }
  tiledRoof(t, 2, 7, 11, 16);
  t.outline(INK);
  return t;
}

// ---------- the village ----------

/** The farmhouse with its roof and curtain dyed, so the village is not one house repeated. */
function dyed(map) {
  const t = grow(house(), 67, 4);
  for (let i = 0; i < t.d.length; i += 4) {
    const hex = `#${[0, 1, 2].map((k) => t.d[i + k].toString(16).padStart(2, '0')).join('')}`;
    if (t.d[i + 3] && map[hex]) t.d.set(rgb(map[hex]), i);
  }
  return t;
}
const roof = (dark, deep, main, mid, light) => ({ '#2c3248': dark, '#272c40': dark, '#323a52': deep, '#3a4260': deep, '#424b66': mid, '#4d5774': main, '#6b7796': light, '#8390ad': light });
const inn = () => dyed({ ...roof('#5c2e26', '#7a3a2c', '#b3542f', '#99462c', '#d9784a'), '#3d5a8a': '#4a7a3a', '#2c3f6b': '#35592b', '#5478a8': '#7fae4e' });
const hall = () => dyed({ ...roof('#26412e', '#2f5238', '#4a7a4a', '#3c653f', '#7fae4e'), '#3d5a8a': '#b3454a', '#2c3f6b': '#8a2f38', '#5478a8': '#d5533f' });

/** One picture from the HUD's icon sheet, for goods laid out on a counter. */
function goods(icon) {
  const t = image(12, 12);
  for (let y = 0; y < 12; y++) t.d.set(iconSheet.d.subarray((y * iconSheet.w + icon * 12) * 4, (y * iconSheet.w + icon * 12 + 12) * 4), y * 12 * 4);
  return t;
}

/** A market stall under a striped awning. `wares` are icon numbers, in the order of Icon.tsx. */
function stall(stripe, wares) {
  const t = image(56, 48);
  for (const x of [4, 49]) t.rect(x, 12, 3, 34, '#8d5c3c');
  t.rect(2, 30, 52, 4, '#dcab72'); t.rect(2, 34, 52, 12, '#a9713f');
  for (let x = 10; x < 52; x += 9) t.rect(x, 35, 1, 10, '#8d5c3c');
  for (let x = 0; x < 56; x++) {
    const c = Math.floor(x / 7) % 2 ? '#f6ead0' : stripe;
    t.rect(x, 6, 1, 10, c); t.rect(x, 16, 1, 3 - Math.abs((x % 7) - 3), c);
  }
  t.rect(2, 3, 52, 3, '#5c3a2c');
  t.outline(INK);
  wares.forEach((icon, i) => t.paste(goods(icon), 8 + i * 14, 19));
  return t;
}

/** The long table, laid, with stools along the near side. */
function supperTable() {
  const t = image(104, 34);
  t.rect(2, 8, 100, 12, '#b98555'); t.rect(2, 8, 100, 2, '#dcab72'); t.rect(2, 20, 100, 4, '#6b4330');
  for (const x of [6, 50, 94]) t.rect(x, 24, 4, 9, '#6b4330');
  for (const x of [14, 38, 62, 86]) { t.rect(x, 28, 14, 4, '#8d5c3c'); t.rect(x, 28, 14, 1, '#dcab72'); }
  t.outline(INK);
  [22, 24, 1, 23, 25, 2].forEach((icon, i) => t.paste(goods(icon), 8 + i * 16, 3));
  return t;
}

/** The way to the village: a roofed gate with a lantern on each post. */
function villageGate() {
  const t = image(44, 52);
  for (const x of [4, 36]) { t.rect(x, 14, 4, 37, '#8d5c3c'); t.rect(x, 14, 1, 37, '#b98555'); t.rect(x - 1, 48, 6, 3, '#6b4330'); }
  t.rect(2, 14, 40, 3, '#6b4330'); t.rect(4, 19, 36, 2, '#8d5c3c');
  tiledRoof(t, 3, 8, 12, 17);
  // the name board, and a lantern on each side
  t.rect(15, 18, 14, 9, '#dcab72'); t.rect(15, 18, 14, 1, '#f0dca0');
  for (let x = 17; x < 27; x += 3) t.rect(x, 21, 2, 3, INK);
  for (const x of [11, 32]) { t.oval(x, 26, 2.6, 3.4, '#d5533f'); t.oval(x - 0.5, 25, 1, 1.6, '#f08a52'); t.rect(x - 1, 22, 3, 1, INK); t.rect(x - 1, 29, 3, 1, INK); }
  t.outline(INK);
  return t;
}

/** Two swags of lanterns across the square. */
function festoon() {
  const t = image(332, 26);
  for (const [x0, x1] of [[2, 165], [166, 329]]) {
    const sag = (x) => 2 + Math.round(10 * Math.sin((Math.PI * (x - x0)) / (x1 - x0)));
    for (let x = x0; x <= x1; x++) t.set(x, sag(x), '#5c3a2c');
    for (let x = x0 + 18, i = 0; x < x1 - 8; x += 24, i++) {
      const y = sag(x), red = i % 2;
      t.oval(x, y + 6, 4, 4.8, INK); t.oval(x, y + 6, 3, 3.8, red ? '#d5533f' : '#f0bd45'); t.oval(x - 1, y + 4.5, 1, 1.4, red ? '#f08a52' : '#fde59a');
    }
  }
  return t;
}

/** Paper lanterns strung between two poles, put up over the board for a festival. */
function bunting() {
  // Tall enough to clear the board's roof, with the middle left for the notice that bobs there.
  const t = image(60, 54);
  for (const x of [2, 55]) { t.rect(x, 4, 3, 50, '#8d5c3c'); t.rect(x, 4, 1, 50, '#b98555'); t.rect(x - 1, 3, 5, 2, '#6b4330'); }
  const sag = (x) => 6 + Math.round(5 * (1 - ((x - 30) / 27) ** 2));
  for (let x = 4; x < 56; x++) t.set(x, sag(x), '#5c3a2c');
  [9, 18, 41, 50].forEach((x, i) => {
    const y = sag(x) + 5, [dark, main, light] = [['#9c3a35', '#d5533f', '#f08a52'], ['#b07a24', '#f0bd45', '#fde59a']][i % 2];
    t.rect(x, y - 5, 1, 2, INK);
    t.oval(x + 0.5, y, 3.2, 3.8, dark); t.oval(x, y - 0.4, 2.4, 3, main); t.oval(x - 0.8, y - 1.4, 1, 1.4, light);
    t.rect(x - 1, y - 4, 3, 1, INK); t.rect(x - 1, y + 4, 3, 1, INK); t.rect(x, y + 5, 1, 2, '#e3b23f');
  });
  t.outline(INK);
  return t;
}

/** Hangs over the board while something can be handed in. */
function notice() {
  const t = image(11, 14);
  t.oval(5.5, 6, 4.5, 5, '#fbf1d6');
  t.rect(4, 10, 3, 2, '#fbf1d6');
  t.rect(5, 3, 2, 5, '#d5533f');
  t.rect(5, 9, 2, 1, '#d5533f');
  t.outline(INK);
  return t;
}

// ---------- farm life (ordinary animals; facing right) ----------

/** Frames: two bobbing positions with a ripple. */
function duck(frame) {
  const t = image(16, 14);
  const y = frame;
  t.oval(7, 8 + y, 5, 3, '#f1e4c6');
  t.oval(6, 7 + y, 3, 1.8, '#fbf6e6');
  t.rect(1, 6 + y, 2, 2, '#f1e4c6');
  t.oval(11, 4.5 + y, 2.6, 2.6, '#3f7d46');
  t.set(11, 4 + y, INK);
  t.rect(13, 5 + y, 2, 1, '#e8a94a');
  t.outline(INK);
  t.rect(frame ? 0 : 2, 12, 4, 1, '#8cc4e4');
  t.rect(frame ? 11 : 10, 12, 4, 1, '#8cc4e4');
  return t;
}

/** Frames: wings open, wings folded. */
function butterfly(frame, [wing, light]) {
  const t = image(10, 8);
  const w = frame ? 1.5 : 3;
  t.oval(5 - w, 3, w, 2.5, wing);
  t.oval(5 + w, 3, w, 2.5, wing);
  t.set(5 - Math.ceil(w), 2, light);
  t.set(4 + Math.ceil(w), 2, light);
  t.rect(4, 2, 2, 5, INK);
  return t;
}

/** A dozing farm cat. Frames: tail down, tail up. */
function cat(frame) {
  const t = image(18, 14);
  t.oval(8, 9, 6, 4, '#e09a52');
  t.oval(12.5, 7, 3.8, 3.5, '#e8a865');
  t.rect(10, 2, 2, 3, '#e8a865');
  t.rect(14, 2, 2, 3, '#e8a865');
  t.rect(11, 7, 2, 1, INK);
  t.rect(14, 7, 1, 1, INK);
  t.set(13, 9, '#e58f86');
  for (const x of [5, 8]) t.rect(x, 6, 1, 3, '#b86f3c');
  t.rect(1, frame ? 7 : 10, 3, 2, '#b86f3c');
  t.rect(1, frame ? 8 : 10, 2, 3, '#b86f3c');
  t.oval(12, 12, 3, 1.5, '#f6e6c8');
  t.outline(INK);
  return t;
}

/** One row per colour variant, one column per frame. */
function strip(make, frames, variants) {
  const first = make(0, variants[0]);
  const s = image(first.w * frames, first.h * variants.length);
  variants.forEach((v, row) => {
    for (let f = 0; f < frames; f++) s.paste(make(f, v), f * first.w, row * first.h);
  });
  return s;
}

// ---------- care and orders ----------

function feeder() {
  const t = image(24, 12);
  t.rect(3, 8, 2, 3, '#6b4330');
  t.rect(19, 8, 2, 3, '#6b4330');
  t.rect(1, 4, 22, 5, '#a9713f');
  t.rect(1, 4, 22, 1, '#dcab72');
  t.rect(3, 2, 18, 3, '#4e2f28');
  for (let x = 4; x < 20; x += 2) t.rect(x, 2 + (x % 4 ? 1 : 0), 2, 2, '#e3c46a');
  t.outline(INK);
  return t;
}

function compost() {
  const t = image(18, 18);
  t.rect(2, 6, 14, 11, '#8d5c38');
  for (let x = 5; x < 16; x += 4) t.rect(x, 6, 1, 11, '#5c3a2c');
  t.rect(1, 9, 16, 1, '#4e3a2c');
  t.oval(9, 6, 7, 3.5, '#5c3a2a');
  for (const [x, y] of [[6, 5], [10, 4], [12, 6]]) t.rect(x, y, 2, 1, '#7fae4e');
  t.outline(INK);
  return t;
}

function crate() {
  const t = image(18, 18);
  t.rect(2, 5, 14, 12, '#b98555');
  t.rect(2, 5, 14, 2, '#dcab72');
  for (const y of [9, 13]) t.rect(2, y, 14, 1, '#6b4330');
  t.rect(2, 5, 2, 12, '#8d5c3c');
  t.rect(14, 5, 2, 12, '#8d5c3c');
  t.rect(6, 1, 6, 5, '#fbf1d6');
  t.rect(7, 2, 4, 1, '#a87f57');
  t.rect(7, 4, 3, 1, '#a87f57');
  t.outline(INK);
  return t;
}

/** The sleep screen picture, two frames: the blanket and the cat rise as they breathe. */
function sleeper(breath) {
  const t = image(64, 40);
  t.oval(52, 8, 5, 5, '#f6e6a8');
  t.oval(54.5, 6.5, 4.5, 4.5, '#100c18');
  for (const [x, y] of [[6, 6], [18, 3], [33, 9], [44, 2], [60, 17]]) t.set(x, y, '#fbf1dc');
  // futon and pillow
  t.rect(4, 31, 56, 5, '#d9c6a2');
  t.rect(4, 36, 56, 2, '#8d7355');
  t.oval(13, 28, 8, 4, '#fbf6e6');
  // the farmer's head
  t.oval(15, 24, 5.5, 5, '#f2c9a0');
  t.oval(14, 21, 5.5, 3, '#5c3a2c');
  t.rect(16, 24, 3, 1, INK);
  t.set(18, 27, '#e58f86');
  // blanket
  const top = 25 - breath;
  t.oval(34, top + 7, 18, 7, '#3d5a8a');
  t.rect(19, 29, 37, 5, '#3d5a8a');
  t.oval(30, top + 4, 11, 3, '#5478a8');
  t.rect(19, 29, 4, 5, '#d5533f');
  // the cat asleep on top
  t.oval(43, top, 7, 4 + breath * 0.5, '#e09a52');
  t.oval(38, top + 1, 3.8, 3.4, '#e8a865');
  t.rect(35, top - 3, 2, 3, '#e8a865');
  t.rect(39, top - 3, 2, 3, '#e8a865');
  t.rect(36, top + 1, 2, 1, INK);
  t.rect(47, top + 1, 4, 2, '#b86f3c');
  return t;
}

/** Sets pixels from rows of characters; anything not in the palette is left clear. */
function stamp(t, x, y, rows, pal) {
  rows.forEach((row, j) => [...row].forEach((c, i) => { if (pal[c]) t.set(x + i, y + j, pal[c]); }));
}

// ---------- HUD icons, 12px each; order is mirrored in src/ui/hud/Icon.tsx ----------

// Lighter than the ink outline used in the world, which vanishes on the dark HUD panel.
const RIM = '#8a779e';
function icon(draw) {
  const t = image(12, 12);
  draw(t);
  t.outline(RIM);
  return t;
}
const pixelIcon = (rows, pal) => icon((t) => stamp(t, 0, 0, rows, pal));
/** A leaf blade two pixels wide from (x0, y0) to (x1, y1). */
const blade = (t, x0, y0, x1, y1, c) => {
  for (let i = 0; i <= 9; i++) t.rect(Math.round(x0 + ((x1 - x0) * i) / 9), Math.round(y0 + ((y1 - y0) * i) / 9), i > 7 ? 1 : 2, 1, c);
};
const ICON_CHILLI = ['', '.......gg', '......gg', '.....gggg', '....rrrrr', '...rhrrrr', '...rhrrr', '..rhrrr', '..rrrr', '.rrr', '.r'];
const ICON_MOON = ['', '....mmm', '...mmm', '..mmm', '..mmm', '..mmm', '..mmmm', '..mmmmm...m', '...mmmmmmmm', '....mmmmmm', '......mm'];
const heart = (main, light) => icon((t) => {
  t.oval(4, 4.5, 2.8, 2.6, main);
  t.oval(8, 4.5, 2.8, 2.6, main);
  for (let i = 0; i < 5; i++) t.rect(2 + i, 6 + i, 8 - i * 2, 1, main);
  t.rect(3, 3, 2, 2, light);
});
const icons = [
  icon((t) => { t.oval(6, 6, 4.6, 4.6, '#e3b23f'); t.oval(5.5, 5.5, 3, 3, '#f6d776'); t.rect(5, 4, 2, 4, '#a9843f'); }),
  icon((t) => { blade(t, 5, 10, 1, 3, '#4f9a45'); blade(t, 5, 10, 9, 3, '#4f9a45'); blade(t, 5, 10, 3, 1, '#6fb04c'); blade(t, 5, 10, 8, 1, '#6fb04c'); blade(t, 5, 10, 5, 1, '#b9dd6a'); }),
  icon((t) => { t.oval(6, 6.5, 3.6, 4.6, '#f6ecd4'); t.oval(5, 5, 1.4, 2, '#fffaf0'); }),
  icon((t) => { t.rect(2, 2, 8, 9, '#f6ecd4'); t.rect(2, 2, 8, 2, '#c9a45a'); t.rect(5, 6, 2, 4, '#3f7d46'); t.rect(3, 5, 2, 2, '#6fb04c'); t.rect(7, 5, 2, 2, '#6fb04c'); }),
  icon((t) => { t.oval(6, 8, 4.5, 3.4, '#a9843f'); t.rect(3, 5, 6, 3, '#c9a95c'); t.rect(4, 3, 4, 2, '#8d5c38'); t.rect(5, 1, 1, 2, '#6fb04c'); t.rect(6, 2, 2, 1, '#6fb04c'); }),
  icon((t) => { t.oval(6, 6, 3, 3, '#ffd66b'); t.set(5, 5, '#fff3bd'); for (const [x, y] of [[6, 1], [6, 10], [1, 6], [10, 6], [2, 2], [9, 2], [2, 9], [9, 9]]) t.set(x, y, '#ffd66b'); }),
  pixelIcon(ICON_MOON, { m: '#f6e6a8' }),
  heart('#d5533f', '#f6a08c'),
  heart('#5a5068', '#7a708a'),
  icon((t) => { t.oval(5, 6, 4, 2.8, '#6fa8d0'); t.oval(4, 5, 2.5, 1.4, '#b8dcf0'); for (let i = 0; i < 3; i++) t.rect(8 + i, 5 - i, 1, 3 + i * 2, '#4f85b0'); t.set(3, 5, INK); }),
  icon((t) => { t.rect(3, 4, 6, 7, '#e39a1f'); t.rect(3, 4, 2, 7, '#ffcf4a'); t.rect(2, 2, 8, 2, '#a9713f'); t.rect(4, 6, 4, 3, '#f6ecd4'); }),
  icon((t) => { t.oval(6, 5, 4.5, 4, '#4a63d8'); t.oval(4.5, 3.5, 2.2, 1.8, '#93a8ff'); t.oval(6, 6, 1.6, 2.2, '#fbf1dc'); t.set(5, 6, '#ffd66b'); t.rect(4, 9, 4, 1, '#4a9670'); t.rect(5, 10, 2, 1, '#4a9670'); }),
  pixelIcon(ICON_CHILLI, { g: '#6fb04c', r: '#d5352f', h: '#ff8a5c' }),
  icon((t) => { for (const [x, y] of [[2, 7], [3, 6], [4, 6], [5, 7], [6, 8], [7, 8], [8, 7], [9, 6]]) t.rect(x, y, 2, 2, '#e58f86'); t.set(10, 6, INK); }),
  icon((t) => { t.oval(6, 7, 3.4, 3.4, '#8cf0c0'); t.oval(5, 6, 1.5, 1.5, '#ffffff'); t.rect(5, 1, 2, 3, '#a9843f'); for (const [x, y] of [[1, 4], [10, 4], [1, 10], [10, 10]]) t.set(x, y, '#c8ffe6'); }),
  icon((t) => { t.rect(3, 4, 6, 7, '#d9d2a8'); t.rect(3, 4, 2, 7, '#fbf6e6'); t.rect(2, 2, 8, 2, '#a9713f'); t.rect(4, 6, 4, 3, '#f6ecd4'); }),
  icon((t) => { t.rect(3, 4, 6, 7, '#b3263a'); t.rect(3, 4, 2, 7, '#e5535f'); t.rect(2, 2, 8, 2, '#a9713f'); t.rect(4, 6, 4, 3, '#f6ecd4'); }),
  icon((t) => { t.rect(3, 4, 6, 7, '#d24f7c'); t.rect(3, 4, 2, 7, '#f7a1ba'); t.rect(2, 2, 8, 2, '#a9713f'); t.rect(4, 6, 4, 3, '#f6ecd4'); }),
  pixelIcon(['', '', '....TTt', '....Ttt', '....ttd', '.TTt..TTt', '.Ttt..Ttt', '.ttdTTtttd', '....Ttt', '....ttd'], { T: '#fbe3a8', t: '#e3b86a', d: '#b8863f' }),
  pixelIcon(['', '', '', '...wwwwww', '..wwwwwwws', '..wsssssss', '.wssssssssd', '.sssssssssd', '.dddddddddd'], { w: '#ffffff', s: '#d6e2ee', d: '#8c98ac' }),
  pixelIcon(['', '...bbbbbb', '..bLLbbbbb', '.bLLbbbbbbb', '.ddbbbbbbdd', '..dbbbbbbd', '...dbbbbd', '....dbbd', '.....dd'], { L: '#b8ccff', b: '#4a6ae0', d: '#2f4ab0' }),
  icon((t) => { t.rect(4, 2, 4, 2, '#a06436'); t.rect(3, 4, 6, 7, '#9cc8dc'); t.rect(4, 5, 4, 5, '#fbf6ea'); t.rect(4, 7, 4, 2, '#4ca4c4'); }),
  // dishes: custard in a bowl, a slice of honey cake, a glass of blue milk, fish with chillies
  icon((t) => { t.oval(6, 8, 4.5, 2.8, '#8d5c3c'); t.oval(6, 6.5, 4.5, 2, '#f6ecd4'); t.oval(6, 6, 3, 1.4, '#9cc45c'); t.set(5, 5, '#dcf58a'); }),
  icon((t) => { for (let i = 0; i < 8; i++) t.rect(2 + i, 9 - (i >> 1), 1, 2 + (i >> 1), '#e3a53a'); t.rect(2, 9, 8, 1, '#a9713f'); t.rect(6, 5, 4, 1, '#ffd66b'); t.set(9, 3, '#ffcf4a'); }),
  icon((t) => { t.rect(3, 3, 6, 8, '#d9eef8'); t.rect(4, 5, 4, 5, '#5a74e0'); t.rect(4, 5, 4, 1, '#93a8ff'); t.rect(7, 1, 1, 4, '#d5533f'); }),
  icon((t) => { t.oval(6, 8, 5, 2.6, '#f1e4c6'); t.oval(5, 7, 3, 1.6, '#b98555'); t.rect(8, 6, 2, 2, '#b98555'); t.set(4, 6, '#d5352f'); t.set(6, 5, '#d5352f'); t.set(7, 8, '#d5352f'); t.set(3, 8, '#4f9a45'); }),
  // weather and sound
  icon((t) => { t.oval(6, 4, 4.5, 3, '#b9c4d8'); t.oval(4, 4, 2.6, 2.4, '#e6eef4'); for (const [x, y] of [[3, 8], [6, 9], [9, 8]]) t.rect(x, y, 1, 3, '#6fa8d0'); }),
  icon((t) => { t.rect(2, 4, 2, 4, '#e8d5a8'); for (let i = 0; i < 4; i++) t.rect(4 + i, 4 - i, 1, 4 + i * 2, '#f6ecd4'); t.rect(9, 4, 1, 4, '#ffd66b'); }),
  icon((t) => { t.rect(2, 4, 2, 4, '#8d80a6'); for (let i = 0; i < 4; i++) t.rect(4 + i, 4 - i, 1, 4 + i * 2, '#a99cc0'); for (const [x, y] of [[8, 4], [9, 5], [10, 6], [10, 4], [8, 6]]) t.set(x, y, '#ff8a5c'); }),
  icon((t) => { t.rect(5, 2, 1, 7, '#f6ecd4'); t.rect(5, 2, 5, 2, '#f6ecd4'); t.rect(9, 3, 1, 5, '#f6ecd4'); t.oval(4, 9, 2, 1.6, '#ffd66b'); t.oval(8, 8, 2, 1.6, '#ffd66b'); }),
];
const iconSheet = image(icons.length * 12, 12);
icons.forEach((i, n) => iconSheet.paste(i, n * 12, 0));

// ---------- stream and honey grove ----------

function signpost() {
  const t = image(18, 22);
  t.rect(8, 8, 3, 13, '#6b4330');
  t.rect(2, 3, 14, 8, '#b98555');
  t.rect(2, 3, 14, 2, '#dcab72');
  t.rect(5, 7, 8, 1, '#4e2f28');
  t.rect(10, 5, 1, 5, '#4e2f28');
  t.outline(INK);
  return t;
}

function rock() {
  const t = image(24, 18);
  t.oval(11, 11, 10, 6, '#7c7a8a');
  t.oval(16, 12, 6, 4.5, '#6e6e7e');
  t.oval(9, 8.5, 6, 3.5, '#a9a6b4');
  t.oval(7, 7.5, 2.5, 1.5, '#c8c5cf');
  // moss, to set it apart from rocks worth mining
  t.oval(12, 7, 5.5, 2.2, '#4a8448');
  t.oval(10, 6.5, 3, 1.4, '#7fb04e');
  t.rect(17, 9, 3, 2, '#4a8448');
  t.outline(INK);
  return t;
}

/** Frames: quiet, and dripping with honey. */
function hive(full) {
  const t = image(24, 30);
  t.rect(5, 24, 2, 5, '#6b4330');
  t.rect(17, 24, 2, 5, '#6b4330');
  t.rect(3, 22, 18, 3, '#a9713f');
  for (const [y, half] of [[19, 9], [15, 9], [11, 8], [7, 6]]) {
    t.oval(12, y, half, 3.2, '#c9963f');
    t.oval(11, y - 1, half - 2, 1.6, '#e8b857');
    t.rect(12 - half + 1, y + 2, half * 2 - 2, 1, '#8c6428');
  }
  t.oval(12, 18, 2.6, 2.2, '#4e2f28');
  if (full) {
    for (const [x, y, h] of [[6, 14, 6], [16, 11, 5], [18, 18, 5]]) { t.rect(x, y, 2, h, '#ffcf4a'); t.rect(x, y + h, 2, 1, '#e39a1f'); }
    t.rect(10, 2, 5, 3, '#ffcf4a');
  }
  t.outline(INK);
  return t;
}

/** Frames: turned earth, then jasmine, hibiscus and torch ginger in bloom. */
function flowerbed(kind) {
  const t = image(32, 16);
  t.oval(16, 11, 15, 4.5, '#7a5135');
  t.oval(16, 10, 12, 2.5, '#94684a');
  if (kind === 0) return t;
  for (let i = 0; i < 6; i++) {
    const x = 4 + i * 5, y = 5 + (i % 2) * 3;
    t.rect(x, y + 1, 1, 5, '#3f7d46');
    t.rect(x - 2, y + 4, 2, 1, '#6fb04c');
    if (kind === 1) {
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) t.rect(x + dx, y + dy, 1, 1, '#fbf6e6');
      t.set(x, y, '#f2cf5b');
    } else if (kind === 2) {
      t.oval(x + 0.5, y + 0.5, 2.6, 2.2, '#d5353f');
      t.rect(x, y - 3, 1, 3, '#f2cf5b');
      t.set(x, y, '#8c1f2c');
    } else {
      t.oval(x + 0.5, y, 1.8, 3, '#e5628c');
      t.rect(x, y - 3, 1, 2, '#f7a1ba');
      t.rect(x - 2, y + 1, 5, 1, '#f7a1ba');
    }
  }
  return t;
}

function bee(frame) {
  const t = image(8, 8);
  t.oval(4, 5, 2.8, 2, '#f2cf5b');
  t.rect(3, 4, 1, 3, INK);
  t.rect(5, 4, 1, 3, INK);
  t.oval(3, 2 + frame, 1.6, 1.4, '#e4f4ff');
  t.oval(5.5, 2 + frame, 1.6, 1.4, '#e4f4ff');
  return t;
}

/** Frames: floating, and pulled under with a splash. */
function bobber(bite) {
  const t = image(12, 16);
  const y = bite ? 9 : 7;
  t.oval(6, y, 2.8, 2.8, '#fbf6e6');
  t.rect(3, y - 3, 6, 3, '#d5533f');
  t.rect(5, y - 5, 2, 2, '#d5533f');
  t.outline(INK);
  t.rect(1, 12, 10, 1, '#8cc4e4');
  if (bite) {
    t.rect(5, 0, 2, 4, '#ffd66b');
    t.rect(5, 5, 2, 2, '#ffd66b');
    for (const [x, sy] of [[1, 9], [10, 9], [2, 7], [9, 7]]) t.set(x, sy, '#e4f4ff');
  }
  return t;
}

/** A closed gate across a path to somewhere not yet bought. */
function barrier() {
  const t = image(36, 20);
  for (const x of [1, 31]) { t.rect(x, 3, 4, 16, '#8d5c3c'); t.rect(x, 3, 4, 2, '#dcab72'); t.rect(x + 3, 5, 1, 14, '#5c3a2c'); }
  for (const y of [7, 13]) { t.rect(5, y, 26, 3, '#b98555'); t.rect(5, y, 26, 1, '#dcab72'); }
  for (let i = 0; i < 22; i++) t.rect(7 + i, 15 - Math.round((i * 7) / 21), 2, 2, '#a9713f');
  t.rect(15, 9, 6, 5, '#d5533f');
  t.rect(15, 9, 6, 1, '#f08a52');
  t.outline(INK);
  return t;
}
/** Across a path that runs sideways: crossed bamboo stakes lashed to a pole. */
function barrierSide() {
  const t = image(16, 44);
  t.rect(7, 3, 2, 38, '#7d6238');
  for (const y of [2, 16, 30]) {
    for (let i = 0; i < 11; i++) {
      t.rect(3 + i, y + i, 2, 2, '#d8bb6a');
      t.rect(11 - i, y + i, 2, 2, '#c9a95c');
      t.set(3 + i, y + i, '#f6e6a8');
    }
    t.rect(6, y + 5, 4, 2, '#d5533f'); // the lashing
  }
  t.outline(INK);
  return t;
}

// ---------- hive stands, pier and mine ----------

function stand() {
  const t = image(24, 30);
  t.rect(5, 24, 2, 5, '#6b4330');
  t.rect(17, 24, 2, 5, '#6b4330');
  t.rect(3, 22, 18, 3, '#a9713f');
  t.outline(INK);
  return t;
}

/** A length of pier; the near edge shows its posts and a shadow on the water. */
function plank(near) {
  const t = image(16, 20);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const edge = near ? y > 12 : y < 2;
    t.set(x, y, edge ? '#6b4330' : x % 5 === 0 ? '#7c4f2c' : y % 7 === 0 ? '#c99258' : '#a9713f');
  }
  if (near) {
    t.rect(1, 16, 3, 4, '#4e2f28');
    t.rect(4, 16, 12, 2, '#2f5d80');
  }
  return t;
}

/** A see-through shadow under whatever is already drawn. */
function shadowUnder(t, cx, cy, rx, ry) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (x < 0 || y < 0 || x >= t.w || y >= t.h || t.has(x, y)) continue;
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) t.d.set([...rgb(INK), 75], (y * t.w + x) * 4);
  }
}

/** A rock before it is touched: tin (round, tan nuggets), silver (angular, pale veins), sapphire (blue crystals), or rubble. */
function wholeRock(kind) {
  const t = image(24, 22);
  const stones = (list) => {
    for (const [x, y, r] of list) {
      const stone = image(24, 22);
      stone.oval(x, y, r, r * 0.8, '#6e626c');
      stone.oval(x - 1, y - 1, r * 0.6, r * 0.45, '#8f838c');
      stone.outline(INK);
      t.paste(stone, 0, 0);
    }
  };
  if (kind === 4) stones([[7, 15, 6], [16, 14, 7], [12, 8, 5], [19, 18, 4], [5, 19, 3]]);
  else if (kind === 3) stones([[6, 18, 3.2], [12, 19, 2.4], [18, 17, 3], [10, 16, 2]]);
  else if (kind === 0) {
    t.oval(12, 14, 10.5, 6.5, '#6e626c');
    t.oval(11, 12.5, 8, 4.5, '#8a7a72');
    for (const [x, y] of [[5, 12], [11, 9], [15, 14], [8, 16]]) { t.rect(x, y, 4, 3, '#b8863f'); t.rect(x, y, 3, 2, '#e3b86a'); t.set(x, y, '#fbe3a8'); }
    t.outline(INK);
  } else if (kind === 1) {
    for (let y = 4; y < 21; y++) {
      const left = y < 10 ? 9 - (y - 4) : 3 - (y > 17 ? -1 : 0), right = y < 9 ? 15 + (y - 4) : 21;
      t.rect(left, y, right - left, 1, y > 15 ? '#5c5460' : '#77707f');
    }
    for (const [x, y, n] of [[6, 14, 7], [11, 14, 9], [16, 17, 6]]) {
      for (let i = 0; i < n; i++) { t.rect(x + Math.floor(i / 2), y - i, 2, 1, '#d6e2ee'); t.set(x + Math.floor(i / 2), y - i, '#ffffff'); }
    }
    t.outline(INK);
  } else {
    t.oval(12, 17, 10, 4.5, '#6e626c');
    t.oval(11, 16, 7, 3, '#8f838c');
    for (const [cx, top, half] of [[6, 8, 2], [18, 10, 2], [12, 2, 3]]) {
      for (let y = top; y < 18; y++) {
        const w = Math.min(half, y - top);
        t.rect(cx - w, y, w, 1, '#6f8ff0');
        t.rect(cx, y, w + 1, 1, '#2f4ab0');
      }
      t.rect(cx - 1, top + half, 1, 17 - top - half - 1, '#b8ccff');
    }
    t.outline(INK);
  }
  return t;
}

/** What is left after some blows: everything above a ragged line has been knocked off. */
function chipped(rock, stage) {
  const t = image(24, 22);
  // a few straight breaks, as stone splits, given as [x, y] corners
  const corners = stage === 1
    ? [[0, 8], [8, 7], [12, 13], [18, 11], [23, 14]]
    : [[0, 15], [7, 13], [13, 16], [19, 14], [23, 17]];
  const cut = (x) => {
    const i = corners.findIndex(([cx]) => cx >= x) || 1;
    const [ax, ay] = corners[i - 1], [bx, by] = corners[i];
    return Math.round(ay + ((by - ay) * (x - ax)) / (bx - ax));
  };
  for (let x = 0; x < 24; x++) {
    let top = -1;
    for (let y = cut(x); y < 22; y++) {
      if (!rock.has(x, y)) continue;
      t.d.set(rock.d.subarray((y * 24 + x) * 4, (y * 24 + x) * 4 + 4), (y * 24 + x) * 4);
      if (top < 0) top = y;
    }
    // the fresh face is one flat, paler tone
    if (top >= 0 && top <= cut(x) + 1) { t.set(x, top, '#b0a5ad'); t.set(x, top + 1, '#9d929b'); }
  }
  t.outline(INK);
  return t;
}

/** Frames: three states of each ore (whole, chipped, a stump), then worked out, then rockfall. */
function oreRock(frame) {
  const kind = frame < 9 ? Math.floor(frame / 3) : frame - 6;
  const stage = frame < 9 ? frame % 3 : 0;
  const t = stage ? chipped(wholeRock(kind), stage) : wholeRock(kind);
  // pieces knocked off lie about the foot
  for (const [x, y] of [[2, 18], [21, 19], [4, 16]].slice(0, stage ? stage + 1 : 0)) {
    const bit = image(24, 22);
    bit.oval(x, y, 2, 1.6, '#8f838c');
    bit.outline(INK);
    t.paste(bit, 0, 0);
  }
  shadowUnder(t, 12, 19, 11.5, 3);
  return t;
}

/** Ground shadows for whoever walks about, drawn under their sprites. */
function shadow(w, h) {
  const t = image(w, h);
  shadowUnder(t, w / 2, h / 2, w / 2, h / 2);
  return t;
}

/** Hangs over a hive whose honey is ready. */
function honeyReady() {
  const t = image(13, 14);
  t.rect(3, 4, 6, 7, '#e39a1f');
  t.rect(3, 4, 2, 7, '#ffcf4a');
  t.rect(2, 2, 8, 2, '#a9713f');
  t.rect(4, 6, 4, 3, '#f6ecd4');
  t.outline(INK);
  for (const [x, y] of [[11, 2], [11, 3], [11, 4], [10, 3], [12, 3]]) t.set(x, y, '#fff3bd');
  return t;
}

// ---------- the lake's fish (32 x 18, facing left), in the order of FISH_IDS ----------

function fishArt(kind) {
  const t = image(32, 18);
  const tail = (x, y, h, c) => { for (let i = 0; i < 6; i++) { const half = 1 + Math.round((i * h) / 5); t.rect(x + i, y - half, 1, half * 2, c); } };
  const eye = (x, y) => { t.rect(x, y, 2, 2, '#ffffff'); t.set(x + 1, y + 1, INK); };
  if (kind === 0) { // snakehead: long and low, banded
    t.rect(8, 5, 16, 1, '#4a5a34');
    t.oval(14, 9, 12, 3.6, '#5c7040');
    t.oval(14, 10.5, 10, 2, '#c9c48a');
    for (const x of [9, 13, 17, 21]) t.rect(x, 6, 2, 5, '#33421f');
    tail(24, 9, 3, '#4a5a34');
    t.rect(2, 10, 5, 1, '#33421f');
    eye(4, 7);
  } else if (kind === 1) { // catfish: broad flat head, whiskers
    t.oval(10, 9, 8, 5, '#7a6a66');
    t.oval(19, 9, 8, 3.2, '#7a6a66');
    t.oval(11, 11, 8, 2.5, '#d9c9b8');
    t.rect(14, 3, 4, 2, '#5c4d4a');
    tail(24, 9, 4, '#5c4d4a');
    for (const [dx, dy] of [[0, 0], [-1, 1], [-2, 2], [-2, 3], [-1, 4]]) t.set(3 + dx, 10 + dy, '#3a2e2c');
    for (const [dx, dy] of [[0, 0], [-1, -1], [-1, -2], [0, -3]]) t.set(3 + dx, 8 + dy, '#3a2e2c');
    for (let i = 0; i < 4; i++) t.set(6 + i, 13 + (i >> 1), '#3a2e2c');
    eye(6, 7);
  } else if (kind === 2) { // giant gourami: deep and round, long feelers
    t.oval(14, 8, 10, 7, '#c9b9a0');
    t.oval(13, 6, 8, 4, '#e8dcc0');
    t.oval(16, 10, 7, 3.5, '#e39a5a');
    for (const x of [12, 16, 20]) t.rect(x, 4, 1, 8, '#a98f7a');
    tail(23, 8, 5, '#b98555');
    for (let i = 0; i < 9; i++) t.set(9 + i, 14 + Math.min(3, i >> 1), '#e39a5a');
    t.rect(3, 9, 3, 2, '#a98f7a');
    eye(7, 5);
  } else if (kind === 3) { // marble goby: stocky, blotched, two back fins
    t.oval(13, 10, 11, 5, '#6e4a3a');
    t.oval(12, 12, 9, 2.5, '#b8966e');
    for (const [x, y, r] of [[8, 8, 2], [15, 10, 2.6], [20, 8, 1.8], [11, 11, 1.4]]) t.oval(x, y, r, r * 0.7, '#3a2620');
    for (const [x, y] of [[12, 7], [18, 11], [6, 10]]) t.rect(x, y, 2, 1, '#e8c9a0');
    t.rect(9, 3, 4, 3, '#8d5c3c');
    t.rect(16, 4, 5, 2, '#8d5c3c');
    tail(23, 10, 4, '#8d5c3c');
    t.rect(2, 11, 4, 1, '#3a2620');
    eye(5, 7);
  } else { // golden carp: big scales and a flowing tail
    t.oval(13, 9, 10, 5.5, '#e3a53a');
    t.oval(12, 7, 8, 3, '#ffd04a');
    for (let x = 10; x < 21; x += 4) for (const [dx, y] of [[0, 8], [2, 11]]) { t.set(x + dx, y, '#fff6c0'); t.set(x + dx + 1, y + 1, '#c65c14'); t.set(x + dx, y + 1, '#c65c14'); }
    for (let i = 0; i < 9; i++) { t.rect(22 + i, 8 - Math.round(i * 0.8), 1, 3, '#ff9d1e'); t.rect(22 + i, 8 + Math.round(i * 0.8), 1, 3, '#ff9d1e'); t.rect(22 + (i >> 1), 8, 1, 3, '#ffd04a'); }
    t.rect(10, 2, 7, 2, '#ff9d1e');
    t.rect(2, 11, 3, 1, '#a8641c');
    for (const [x, y] of [[2, 12], [1, 13], [5, 13]]) t.set(x, y, '#ffd04a');
    eye(6, 7);
  }
  t.outline(INK);
  return t;
}

/** A fish seen as a dark shape under the water, facing left; the tail swings between frames. */
function fishShadow(frame) {
  const t = image(18, 9);
  const dark = '#14304a';
  t.oval(7, 4.5, 6, 3, dark);
  const swing = frame ? 1 : -1;
  for (let i = 0; i < 5; i++) t.rect(12 + i, 4 - (i >> 1) + (i > 1 ? swing : 0), 1, 1 + i, dark);
  t.set(4, 1, dark);
  return t;
}

/** A ring spreading on the water and fading, seen nearly edge on. */
function ripple(frame) {
  const t = image(14, 5);
  const half = [2, 4, 5, 6][frame];
  const alpha = [220, 190, 130, 70][frame];
  const dot = (x, y) => t.d.set([...rgb('#d8f1ff'), alpha], (y * 14 + x) * 4);
  for (let x = 7 - half; x < 7 + half; x++) {
    const inner = frame > 1 && x > 7 - half + 1 && x < 7 + half - 2;
    if (!inner) dot(x, 2);
    else { if (frame === 2 || x % 2) { dot(x, 1); dot(x, 3); } }
  }
  return t;
}

// ---------- title logo ----------

const LETTERS = {
  T: '11111 00100 00100 00100 00100 00100 00100', O: '01110 10001 10001 10001 10001 10001 01110',
  U: '10001 10001 10001 10001 10001 10001 01110', C: '01111 10000 10000 10000 10000 10000 01111',
  H: '10001 10001 10001 11111 10001 10001 10001', G: '01111 10000 10000 10111 10001 10001 01110',
  R: '11110 10001 10001 11110 10100 10010 10001', A: '01110 10001 10001 11111 10001 10001 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
};

/** "TOUCH GRASS" in leafy letters on soil, with grass sprouting from the tops. */
function logo() {
  const text = 'TOUCH GRASS', k = 3, gap = 3, sprout = 9;
  const width = [...text].reduce((n, c) => n + (c === ' ' ? k * 3 : k * 5 + gap), 0) + 6;
  const face = image(width, k * 7 + 6);
  let x = 3;
  for (const c of text) {
    if (c === ' ') { x += k * 3; continue; }
    LETTERS[c].split(' ').forEach((row, j) => [...row].forEach((bit, col) => {
      if (bit !== '1') return;
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
        const height = (j * k + b) / (k * 7);
        face.set(x + col * k + a, 3 + j * k + b, height < 0.3 ? '#c6ec6e' : height < 0.65 ? '#7fc24a' : height < 0.85 ? '#4f9a3f' : '#8d5c3c');
      }
    }));
    x += k * 5 + gap;
  }
  // a raised side under the letters, then the outline
  const letters = image(face.w, face.h + 3);
  for (let d = 3; d > 0; d--) {
    for (let y = 0; y < face.h; y++) for (let i = 0; i < face.w; i++) if (face.has(i, y)) letters.set(i, y + d, '#5c3a27');
  }
  letters.paste(face, 0, 0);
  letters.outline(INK);

  const art = image(letters.w, letters.h + sprout);
  art.paste(letters, 0, sprout);
  const r = random(11);
  for (let i = 2; i < art.w - 2; i++) {
    let top = 0;
    while (top < art.h && !art.has(i, top)) top++;
    if (top > sprout + 5 || r() > 0.4) continue;
    const length = 2 + Math.floor(r() * 6), lean = r() < 0.5 ? -1 : 1;
    for (let n = 1; n <= length; n++) art.set(i + (n > length / 2 ? lean : 0), top - n + 1, n > length - 2 ? '#dcf58a' : '#63ad45');
  }
  return art;
}

// Frame order is mirrored in src/content/farmArt.ts.
const tiles = [herb(1), herb(2), herb(3), wetSoil(), ...['lr', 'ud', 'rd', 'ld', 'ru', 'lu'].map(fence), bush(), ...['clearleaf', 'emberleaf'].flatMap((kind) => [1, 2, 3].map((stage) => herb(stage, kind)))];
const sheet = image(tiles.length * 16, 16);
tiles.forEach((tile, i) => sheet.paste(tile, i * 16, 0));

const out = (path, img) => {
  const url = new URL(`../../src/assets/${path}`, import.meta.url);
  mkdirSync(new URL('.', url), { recursive: true });
  writeFileSync(fileURLToPath(url), encodePng(img.w, img.h, img.d));
};
out('tilesets/farm-tiles.png', sheet);
for (const depth of [1, 2, 3]) out(`tilesets/mine-ground-${depth}.png`, ground(mineAtDepth(loadMap('mine'), depth), depth));
out('tilesets/house-ground.png', room(image, loadMap('house'), false));
out('tilesets/kitchen-ground.png', room(image, loadMap('kitchen'), true));
for (const [name, make] of Object.entries(furniture(image))) out(`sprites/${name}.png`, make());
for (const [name, sheet] of Object.entries(keepsakeSheets(image))) out(`sprites/${name}.png`, sheet);
out('sprites/flame.png', flames(image));
out('sprites/steam.png', steam(image));
for (const name of ['farm', 'pasture', 'stream', 'grove', 'village']) out(`tilesets/${name}-ground.png`, ground(loadMap(name)));
out('sprites/bee.png', strip(bee, 2, [null]));
out('sprites/hive.png', strip((f) => (f === 2 ? stand() : hive(f === 1)), 3, [null]));
out('sprites/ore.png', strip((f) => oreRock(f), 11, [null]));
out('sprites/fish.png', strip((f) => fishArt(f), 5, [null]));
out('sprites/fish-shadow.png', strip((f) => fishShadow(f), 2, [null]));
out('sprites/ripple.png', strip((f) => ripple(f), 4, [null]));
out('sprites/plank.png', strip((f) => plank(f === 1), 2, [null]));
// frames: end-on twice, then side-on twice
out('sprites/cart.png', strip((f) => cart(f >= 2, f % 2), 4, [null]));
out('sprites/flowerbed.png', strip((f) => flowerbed(f), 4, [null]));
out('sprites/bobber.png', strip((f) => bobber(f === 1), 2, [null]));
out('sprites/farmer.png', farmer());
out('sprites/farmer-rain.png', raincoat());
out('sprites/villagers.png', villagers());
for (const [name, sheet] of Object.entries(livestockSheets())) out(`sprites/${name}.png`, sheet);
out('sprites/duck.png', strip(duck, 2, [null]));
out('sprites/butterfly.png', strip(butterfly, 2, [['#f2cf5b', '#fff3bd'], ['#8cc4e4', '#e4f4ff']]));
out('sprites/cat.png', strip(cat, 2, [null]));
const sprites = { barrier, 'barrier-side': barrierSide, signpost, rock, farmhouse: () => grow(house(), 67, 4), shed: () => grow(shed(), 40, 12), well, pond, tree, blossom, lantern, feeder, compost, crate, shelter, haystack, board, bunting, notice, inn, hall, 'village-gate': villageGate, 'supper-table': supperTable, festoon,
  'stall-red': () => stall('#d5533f', [2, 1, 21]), 'stall-blue': () => stall('#43639a', [9, 9, 9]), 'stall-gold': () => stall('#e3b23f', [10, 15, 23]) };
const night = image(128, 40);
[0, 1].forEach((frame) => night.paste(sleeper(frame), frame * 64, 0));
out('sprites/sleep.png', night);
out('sprites/shadow.png', shadow(16, 6));
out('sprites/shadow-wide.png', shadow(38, 10));
out('sprites/shadow-small.png', shadow(9, 4));
out('sprites/honey-ready.png', honeyReady());
out('sprites/logo.png', logo());
out('sprites/title-bg.png', titleScene(image, { house, blossom, tree, lantern, farmer }));
// Served as they are: the page names them before any of the game has loaded.
const tab = tabIcon(image);
const enlarged = image(tab.w * 6, tab.h * 6);
for (let y = 0; y < enlarged.h; y++) for (let x = 0; x < enlarged.w; x++) {
  enlarged.d.set(tab.d.subarray((Math.floor(y / 6) * tab.w + Math.floor(x / 6)) * 4, (Math.floor(y / 6) * tab.w + Math.floor(x / 6)) * 4 + 4), (y * enlarged.w + x) * 4);
}
out('../../public/icon.png', tab);
out('../../public/touch-icon.png', enlarged);
out('sprites/icons.png', iconSheet);
for (const [name, sheet] of Object.entries({ ...monsterSheets(), ...creatureSheets() })) out(`monsters/${name}.png`, sheet);
for (const [name, make] of Object.entries(sprites)) out(`sprites/${name}.png`, make());
