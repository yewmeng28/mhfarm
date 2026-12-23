// Indoors: the living room and the kitchen, their furniture, and the things that move in them.
// Drawn from code. `image` is the canvas factory from generate.mjs.
const INK = '#2b1f33';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };

/** The floor of both rooms, in map pixels; the back wall stands from WALL_TOP to T. */
const L = 64, R = 384, T = 80, B = 256, WALL_TOP = 6;

/** Soft shadow under each piece: [half width, half height, lift above the anchor]. */
const SHADOWS = {
  bed: [25, 5, 3], nightstand: [13, 4, 2], tansu: [30, 5, 2], chest: [22, 5, 2], irori: [32, 6, 4], teatable: [27, 6, 3],
  plant: [12, 4, 2], kamado: [42, 6, 3], counter: [46, 5, 2], barrel: [17, 5, 2], sacks: [24, 5, 2], firewood: [25, 4, 2],
  dining: [33, 7, 3], basket: [17, 4, 2], crates: [19, 5, 2],
};

// ---------------------------------------------------------------------------
// painting helpers
// ---------------------------------------------------------------------------
function penFor(canvas, M) {
  const at = (x, y) => ((y + M) * canvas.w + x + M) * 4;
  const inside = (x, y) => x >= -M && y >= -M && x < canvas.w - M && y < canvas.h - M;
  const pen = {
    set: (x, y, c) => canvas.set(x + M, y + M, c),
    rect: (x, y, w, h, c) => canvas.rect(x + M, y + M, w, h, c),
    oval: (cx, cy, rx, ry, c) => canvas.oval(cx + M, cy + M, rx, ry, c),
    shade: (cx, cy, rx, ry) => canvas.shade(cx + M, cy + M, rx, ry),
    /** Mixes a colour into what is there: light, or shadow. */
    tint(x, y, c, k) {
      if (!inside(x, y)) return;
      const i = at(x, y);
      rgb(c).forEach((v, j) => { canvas.d[i + j] = Math.round(canvas.d[i + j] * (1 - k) + v * k); });
    },
  };
  return pen;
}

/** Floorboards with their own tones, grain and nail heads. */
function boards(p, x0, y0, x1, y1) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const row = Math.floor(y / 8), shift = Math.floor(hash(row, 3) * 80), board = Math.floor((x + shift) / 80);
    const tone = hash(row, board);
    let c = tone > 0.66 ? '#b98555' : tone < 0.33 ? '#9f6a3c' : '#ab7546';
    if (hash(Math.floor(x / 5), y * 3) > 0.86) c = '#94603a'; // grain
    if (y % 8 === 0) c = '#6e452c';
    else if (y % 8 === 1) c = tone > 0.5 ? '#c99762' : '#bd8a58';
    if ((x + shift) % 80 === 0) c = '#6e452c';
    else if (((x + shift) % 80 === 3 || (x + shift) % 80 === 77) && y % 8 === 4) c = '#5c3a2c';
    p.set(x, y, c);
  }
}

/** Woven mats, edged in dark cloth, laid in a basket pattern. */
function tatami(p, x0, y0, x1, y1) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const bx = Math.floor((x - x0) / 48), by = Math.floor((y - y0) / 48), flat = (bx + by) % 2 === 0;
    const u = (x - x0) % 48, v = (y - y0) % 48;
    const weave = flat ? y % 3 === 0 : x % 3 === 0;
    let c = weave ? '#a8a05c' : hash(x, y) > 0.82 ? '#c9c180' : '#bcb46e';
    // two mats to a square, with a cloth edge along the long sides
    const edge = flat ? v % 24 < 2 : u % 24 < 2;
    if (edge) c = (flat ? u : v) % 4 < 2 ? '#3f5a46' : '#4a6a50';
    if ((flat ? u : v) === 0) c = '#8a8248';
    p.set(x, y, c);
  }
}

/** A floor cushion, seen a little from above. */
function cushion(p, cx, cy, main, light, dark) {
  p.shade(cx + 2, cy + 3, 13, 7);
  p.rect(cx - 11, cy - 6, 22, 12, dark);
  p.rect(cx - 10, cy - 7, 20, 12, main);
  p.rect(cx - 8, cy - 6, 16, 3, light);
  p.rect(cx - 1, cy - 2, 2, 2, '#f1e4c6');
  for (const x of [cx - 12, cx + 11]) p.rect(x, cy + 4, 2, 3, '#e3b23f');
}

/** The shell of a room: dark around, plaster and timber at the back, thin walls at the sides. */
function shell(p, canvas, M, plaster, speck) {
  for (let y = -M; y < canvas.h - M; y++) for (let x = -M; x < canvas.w - M; x++) p.set(x, y, hash(x >> 3, y >> 3) > 0.9 ? '#201828' : '#1a1420');
  // plaster, a little mottled
  for (let y = WALL_TOP; y < T; y++) for (let x = L; x < R; x++) p.set(x, y, hash(x, y) > 0.93 ? speck : plaster);
  // the ceiling beam
  p.rect(L - 10, WALL_TOP - 4, R - L + 20, 10, '#4e2f28');
  p.rect(L - 10, WALL_TOP - 4, R - L + 20, 2, '#7a4c33');
  p.rect(L - 10, WALL_TOP + 4, R - L + 20, 2, '#3a2420');
  for (let x = L; x < R; x += 2) p.tint(x, WALL_TOP + 6, '#3a2420', 0.35);
}

/** Timber posts, side walls and the low front wall with its doorway. */
function frame(p) {
  for (const x of [L - 10, R]) {
    p.rect(x, WALL_TOP, 10, B - WALL_TOP + 10, '#5c3a2c');
    p.rect(x, WALL_TOP, 3, B - WALL_TOP + 10, '#8d5c3c');
    p.rect(x + 8, WALL_TOP, 2, B - WALL_TOP + 10, '#3a2420');
    for (let y = WALL_TOP; y < B; y += 3) if (hash(x, y) > 0.6) p.set(x + 4 + (y % 3), y, '#4e2f28');
  }
  p.rect(L - 10, B, R - L + 20, 10, '#5c3a2c');
  p.rect(L - 10, B, R - L + 20, 3, '#8d5c3c');
  p.rect(L - 10, B + 8, R - L + 20, 2, '#3a2420');
}

/** An opening in a side wall: a timber frame and a long split curtain that reaches into the room. */
function sideDoor(p, x, floor, inward) {
  floor(x, 156, x + 10, 194);
  const left = inward > 0 ? x : x - 6;
  p.rect(left - 1, 144, 18, 6, INK);
  p.rect(left, 145, 16, 4, '#8d5c3c');
  p.rect(left, 145, 16, 1, '#dcab72');
  for (const [dx, w] of [[1, 6], [9, 6]]) {
    p.rect(left + dx - 1, 149, w + 2, 19, INK);
    p.rect(left + dx, 149, w, 18, '#3d5a8a');
    p.rect(left + dx, 149, 2, 18, '#5478a8');
    p.oval(left + dx + 3, 158, 2, 2, '#f1e4c6');
  }
  p.rect(x, 194, 10, 4, '#3a2420');
}

/** A window looking out on the hills, with its paper screen slid part way across. */
function windowOn(p, x, y, w, h) {
  p.rect(x - 4, y - 4, w + 8, h + 8, '#4e2f28');
  p.rect(x - 4, y - 4, w + 8, 2, '#8d5c3c');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const hill = h * 0.62 + Math.sin((x + i) / 9) * 4, near = h * 0.8 + Math.sin((x + i) / 6 + 2) * 3;
    const sky = j < h * 0.25 ? '#8cc4e4' : j < h * 0.45 ? '#b4ddf0' : '#dff2fa';
    p.set(x + i, y + j, j > near ? '#55894a' : j > hill ? '#7fae4e' : sky);
  }
  // a cloud, and a blossom branch reaching in
  p.oval(x + w * 0.45, y + 8, 7, 3, '#ffffff'); p.oval(x + w * 0.45 + 6, y + 9, 5, 2.5, '#ffffff');
  for (let i = 0; i < 16; i++) p.rect(x + w - 1 - i, y + 4 + Math.round(i * 0.35), 2, 2, '#6e4438');
  for (const [dx, dy, r] of [[8, 4, 4], [15, 10, 3.5], [3, 9, 3], [12, 2, 2.5]]) {
    p.oval(x + w - dx, y + dy, r, r * 0.85, '#dc7fa0');
    p.oval(x + w - dx - 1, y + dy - 1, r * 0.6, r * 0.5, '#f2a9bb');
    p.set(Math.round(x + w - dx - 1), Math.round(y + dy - 2), '#fff0ee');
  }
  // the screen
  const screen = Math.round(w * 0.36);
  p.rect(x, y, screen, h, '#fbf1d6');
  for (let i = 8; i < screen; i += 9) p.rect(x + i, y, 1, h, '#b98f62');
  for (let j = 10; j < h; j += 11) p.rect(x, y + j, screen, 1, '#b98f62');
  p.rect(x + screen, y, 3, h, '#6b4330');
  p.rect(x - 6, y + h + 4, w + 12, 4, '#8d5c3c');
  p.rect(x - 6, y + h + 4, w + 12, 1, '#dcab72');
}

/** Sunlight falling across the floor from a window. */
function sunlight(p, x, w) {
  for (let y = T; y < T + 84; y++) {
    const slant = Math.round((y - T) * 0.4), fade = 0.17 * (1 - (y - T) / 96);
    for (let i = 0; i < w; i++) if (i % 27 < 24) p.tint(x + slant + i, y, '#ffe9a8', fade);
  }
}

// ---------------------------------------------------------------------------
// the two rooms
// ---------------------------------------------------------------------------
function livingRoom(p) {
  // lower wall panelled in wood
  p.rect(L, 56, R - L, T - 56, '#8d5c3c');
  p.rect(L, 54, R - L, 3, '#5c3a2c');
  p.rect(L, 54, R - L, 1, '#c99258');
  for (let x = L + 8; x < R; x += 12) { p.rect(x, 58, 1, T - 60, '#6b4330'); p.rect(x + 1, 58, 1, T - 60, '#a9713f'); }
  p.rect(L, T - 3, R - L, 3, '#4e2f28');

  windowOn(p, 98, 16, 56, 32);
  windowOn(p, 292, 16, 56, 32);
  // posts
  for (const x of [L, 172, 270, R - 8]) { p.rect(x, WALL_TOP + 6, 8, T - WALL_TOP - 6, '#6b4330'); p.rect(x, WALL_TOP + 6, 2, T - WALL_TOP - 6, '#9a6a4c'); p.rect(x + 6, WALL_TOP + 6, 2, T - WALL_TOP - 6, '#4e2f28'); }

  // a hanging scroll of the mountain
  p.rect(196, 14, 30, 2, '#4e2f28');
  p.rect(198, 16, 26, 40, '#8c2f35');
  p.rect(201, 20, 20, 32, '#f6ecd4');
  for (let i = 0; i < 9; i++) { p.rect(211 - i, 30 + i, 1 + i * 2, 1, i < 3 ? '#e6eef4' : '#5a6296'); }
  for (let i = 0; i < 5; i++) p.rect(214 - i, 38 + i, 1 + i * 2, 1, '#3f4a7a');
  p.oval(216, 26, 2.5, 2.5, '#d5533f'); p.rect(203, 44, 3, 4, '#d5533f');
  p.rect(197, 56, 28, 3, '#4e2f28');

  // a shelf of books, a sprig in a vase and a round pot
  p.rect(228, 44, 40, 3, '#6b4330'); p.rect(228, 44, 40, 1, '#c99258');
  [['#d5533f', 11], ['#3d5a8a', 14], ['#e3b23f', 9], ['#4a8448', 13], ['#8c2f35', 12]].forEach(([c, h], i) => { p.rect(230 + i * 4, 44 - h, 3, h, c); p.set(230 + i * 4, 46 - h, '#f1e4c6'); });
  p.oval(254, 40, 3.5, 4, '#5478a8'); p.rect(253, 33, 2, 4, '#5478a8'); p.rect(254, 27, 1, 7, '#6e4438');
  for (const [dx, dy] of [[-2, 27], [2, 25], [0, 23], [3, 29]]) p.rect(254 + dx, dy, 2, 2, '#f2a9bb');
  p.oval(264, 40, 4, 4, '#a9713f'); p.rect(261, 36, 6, 2, '#6b4330');

  // the straw hat's spare, and a kerchief on a peg
  p.oval(186, 30, 10, 4, '#a9843f'); p.oval(186, 29, 9, 3, '#e8c96c'); p.oval(186, 26, 5, 3.5, '#e8c96c'); p.rect(181, 27, 10, 2, '#e0573f');
  p.rect(372, 26, 2, 6, '#6b4330'); p.rect(369, 30, 8, 10, '#d5533f'); p.rect(371, 40, 4, 3, '#d5533f'); p.rect(370, 31, 2, 9, '#f08a52');

  tatami(p, L, T, 208, B);
  boards(p, 208, T, R, B);
  p.rect(208, T, 3, B - T, '#6b4330'); p.rect(208, T, 1, B - T, '#c99258');
  sunlight(p, 100, 52);
  sunlight(p, 294, 52);

  // a patterned rug under the tea table
  p.shade(126, 213, 52, 30);
  p.rect(76, 180, 96, 60, '#8c2f35'); p.rect(80, 184, 88, 52, '#e3b23f'); p.rect(82, 186, 84, 48, '#a83a44');
  for (let x = 82; x < 166; x += 6) { p.rect(x + 2, 188, 2, 2, '#f1e4c6'); p.rect(x + 2, 230, 2, 2, '#f1e4c6'); }
  for (let y = 192; y < 228; y += 6) { p.rect(84, y, 2, 2, '#f1e4c6'); p.rect(162, y, 2, 2, '#f1e4c6'); }
  for (let y = 178; y < 242; y += 4) { p.rect(73, y, 3, 1, '#f1e4c6'); p.rect(172, y, 3, 1, '#f1e4c6'); }
  cushion(p, 88, 214, '#3d5a8a', '#5478a8', '#2c3f6b');
  cushion(p, 162, 214, '#3d5a8a', '#5478a8', '#2c3f6b');
  cushion(p, 124, 232, '#d8a23f', '#f0c768', '#a9792c');

  // seats about the hearth, and the cat's own
  cushion(p, 248, 170, '#4a6a50', '#6f9468', '#33493a');
  cushion(p, 344, 162, '#4a6a50', '#6f9468', '#33493a');
  cushion(p, 296, 208, '#4a6a50', '#6f9468', '#33493a');
  cushion(p, 348, 194, '#8c2f35', '#b3454a', '#62202a');

  // the step down at the door, with sandals left on it
  p.rect(204, B - 12, 40, 12, '#8c8a98'); p.rect(204, B - 12, 40, 2, '#c8c5cf'); p.rect(204, B - 2, 40, 2, '#6e6e7e');
  for (const x of [209, 215]) { p.oval(x + 2, B - 6, 2.5, 4, '#c9a45a'); p.rect(x + 1, B - 9, 3, 2, '#8c2f35'); }
}

function kitchen(p) {
  // tiles behind the cooking
  for (let y = 46; y < T; y++) for (let x = L; x < R; x++) {
    const tx = Math.floor((x + (Math.floor(y / 8) % 2) * 6) / 12), ty = Math.floor(y / 8);
    const grout = (x + (ty % 2) * 6) % 12 === 0 || y % 8 === 6;
    p.set(x, y, grout ? '#6b7796' : hash(tx, ty) > 0.7 ? '#c8d4e4' : hash(tx, ty) < 0.2 ? '#8ea0c0' : '#aebdd6');
  }
  p.rect(L, 44, R - L, 3, '#4e2f28'); p.rect(L, 44, R - L, 1, '#c99258');

  windowOn(p, 222, 14, 72, 24);
  for (const x of [L, 196, 312, R - 8]) { p.rect(x, WALL_TOP + 6, 8, T - WALL_TOP - 6, '#6b4330'); p.rect(x, WALL_TOP + 6, 2, T - WALL_TOP - 6, '#9a6a4c'); p.rect(x + 6, WALL_TOP + 6, 2, T - WALL_TOP - 6, '#4e2f28'); }

  // shelves of crocks and jars
  const jar = (x, y, c, lid) => { p.rect(x, y - 8, 8, 8, c); p.rect(x + 1, y - 9, 6, 1, c); p.rect(x + 1, y - 11, 6, 2, lid); p.rect(x + 1, y - 7, 2, 5, '#ffffff'); p.rect(x + 2, y - 5, 5, 3, '#f1e4c6'); };
  for (const [x0, y0] of [[76, 28], [136, 40]]) {
    p.rect(x0, y0, 52, 3, '#8d5c3c'); p.rect(x0, y0, 52, 1, '#dcab72'); p.rect(x0 + 4, y0 + 3, 2, 4, '#5c3a2c'); p.rect(x0 + 46, y0 + 3, 2, 4, '#5c3a2c');
    [['#d5533f', '#6b4330'], ['#e3a53a', '#f1e4c6'], ['#4a8448', '#6b4330'], ['#8a6cc0', '#f1e4c6'], ['#b3542f', '#6b4330']].forEach(([c, lid], i) => jar(x0 + 2 + i * 10, y0, c, lid));
  }
  p.oval(146, 22, 9, 7, '#7a5135'); p.oval(143, 20, 3, 3, '#a9713f'); p.rect(141, 14, 10, 3, '#5c3a2c');
  p.oval(172, 24, 7, 5, '#5478a8'); p.rect(167, 18, 10, 2, '#3d5a8a');

  // a rail of pans and ladles
  p.rect(320, 16, 56, 2, '#4b4a58');
  p.rect(328, 18, 1, 6, '#4b4a58'); p.oval(328, 30, 7, 7, '#4b4a58'); p.oval(326, 28, 4, 4, '#6e6e7e');
  p.rect(344, 18, 1, 14, '#8d5c3c'); p.oval(344, 34, 3, 3, '#b98555');
  p.rect(354, 18, 1, 16, '#8d5c3c'); p.rect(351, 32, 7, 6, '#b98555');
  p.rect(366, 18, 1, 5, '#4b4a58'); p.oval(366, 29, 6, 6, '#a9713f'); p.oval(366, 29, 4, 4, '#c99258');

  // strings of garlic and chillies, and fish hung to dry
  for (const [x, kind] of [[204, 0], [212, 1], [300, 1]]) {
    p.rect(x + 2, 12, 1, 30, '#8c6428');
    for (let y = 16; y < 40; y += 5) {
      const dx = (y / 5) % 2 ? 0 : 2;
      if (kind) { p.rect(x + dx, y, 3, 6, '#d5352f'); p.set(x + dx, y + 1, '#ff8a5c'); p.rect(x + dx + 1, y - 1, 1, 1, '#4a8448'); }
      else { p.oval(x + 1 + dx, y + 2, 2.8, 2.6, '#f1e4c6'); p.set(x + dx, y + 1, '#ffffff'); }
    }
  }
  for (const x of [386 - 80, 388 - 72]) { p.rect(x + 2, 46, 1, 6, '#8c6428'); p.oval(x + 3, 58, 2.5, 7, '#8ea0c0'); p.oval(x + 2, 56, 1, 4, '#e6eef4'); p.rect(x + 1, 64, 5, 3, '#6b7796'); p.set(x + 2, 53, INK); }

  // an earth floor of flagstones by the fire, and boards to eat at
  for (let y = T; y < B; y++) for (let x = L; x < 208; x++) {
    const row = Math.floor((y - T) / 20), u = x - L + (row % 2) * 14, col = Math.floor(u / 28);
    const tone = hash(col, row);
    let c = tone > 0.66 ? '#8f8791' : tone < 0.33 ? '#776f7c' : '#837b87';
    if (u % 28 < 2 || (y - T) % 20 < 2) c = '#544c5a';
    else if (u % 28 === 2 || (y - T) % 20 === 2) c = '#a59da8';
    else if (hash(x, y) > 0.95) c = '#6b6370';
    p.set(x, y, c);
  }
  boards(p, 208, T, R, B);
  p.rect(208, T, 4, B - T, '#4e2f28'); p.rect(208, T, 1, B - T, '#c99258');
  sunlight(p, 224, 70);
  // warmth before the hearth
  for (let y = 112; y < 160; y++) for (let x = 116; x < 200; x++) {
    const d = Math.hypot((x - 158) / 42, (y - 120) / 34);
    if (d < 1) p.tint(x, y, '#ff9d40', (1 - d) * 0.3);
  }
  // a straw mat to stand on, and stools at the table
  p.rect(132, 136, 52, 24, '#a9843f'); for (let x = 134; x < 182; x += 3) p.rect(x, 137, 1, 22, '#c9a45a'); p.rect(132, 136, 52, 2, '#8c6428'); p.rect(132, 158, 52, 2, '#8c6428');
  const stool = (cx, cy) => { p.shade(cx + 2, cy + 7, 11, 4); for (const x of [cx - 7, cx + 4]) { p.rect(x, cy, 4, 9, INK); p.rect(x + 1, cy, 2, 8, '#6b4330'); } p.oval(cx, cy, 10.5, 5.5, INK); p.oval(cx, cy - 0.5, 9, 4.2, '#8c2f35'); p.oval(cx - 1, cy - 1.5, 6, 2.2, '#b3454a'); };
  stool(220, 198); stool(304, 198); stool(262, 224);
}

/** The painted ground of a room. 'f' cells outside the main floor are doorways. */
export function room(image, map, isKitchen) {
  const M = map.margin;
  const canvas = image(448 + M * 2, 288 + M * 2);
  const p = penFor(canvas, M);
  shell(p, canvas, M, isKitchen ? '#e3d3ae' : '#ead9b4', isKitchen ? '#d2bf96' : '#dcc89e');
  (isKitchen ? kitchen : livingRoom)(p);
  frame(p);
  const floor = (x0, y0, x1, y1) => boards(p, x0, y0, x1, y1);
  const open = (col, row) => map.ground[row][col] === 'f';
  if (open(3, 10)) sideDoor(p, L - 10, floor, 1);
  if (open(24, 10)) sideDoor(p, R, floor, -1);
  if (open(13, 16)) {
    // the front doorway: threshold, step and daylight beyond
    boards(p, 208, B, 240, B + 12);
    p.rect(206, B, 2, 14, '#8d5c3c'); p.rect(240, B, 2, 14, '#8d5c3c');
    p.rect(208, B + 12, 32, 8, '#8c8a98'); p.rect(208, B + 12, 32, 2, '#c8c5cf');
  }
  // the shade the walls throw
  for (let x = L; x < R; x++) for (let d = 0; d < 9; d++) p.tint(x, T + d, '#241a2e', 0.34 * (1 - d / 9));
  for (let y = T; y < B; y++) for (let d = 0; d < 8; d++) { p.tint(L + d, y, '#241a2e', 0.32 * (1 - d / 8)); p.tint(R - 1 - d, y, '#241a2e', 0.2 * (1 - d / 8)); }
  for (const { key, x, y } of map.objects) {
    const [rx, ry, lift] = SHADOWS[key];
    p.shade(Math.round(x * 16) + 3, Math.round(y * 16) - lift, rx, ry);
  }
  return canvas;
}

// ---------------------------------------------------------------------------
// furniture: each is anchored at the middle of its foot
// ---------------------------------------------------------------------------
export function furniture(image) {
  const piece = (w, h, draw) => () => { const t = image(w, h); draw(t); t.outline(INK); return t; };
  /** A round thing with its light on the upper left. */
  const ball = (t, x, y, rx, ry, dark, main, light) => { t.oval(x, y, rx, ry, dark); t.oval(x - 0.6, y - 0.6, rx - 0.8, ry - 0.8, main); t.oval(x - rx * 0.35, y - ry * 0.35, rx * 0.35, ry * 0.35, light); };

  return {
    bed: piece(46, 62, (t) => {
      t.rect(2, 2, 42, 14, '#8d5c3c'); t.rect(2, 2, 42, 2, '#dcab72'); for (let x = 9; x < 40; x += 8) t.rect(x, 5, 1, 9, '#6b4330');
      for (const x of [1, 40]) { t.rect(x, 1, 5, 58, '#6b4330'); t.rect(x, 1, 2, 58, '#a9713f'); }
      t.rect(6, 12, 34, 44, '#f1e4c6'); t.rect(6, 12, 34, 2, '#cdb994');
      t.rect(10, 14, 26, 11, '#fbf6e6'); t.rect(10, 22, 26, 3, '#d9c6a2'); t.rect(12, 15, 10, 2, '#ffffff');
      // patchwork quilt, turned down at the top
      t.rect(5, 27, 36, 29, '#3d5a8a');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const c = ['#3d5a8a', '#5478a8', '#b3454a', '#5478a8'][(i + j * 3) % 4];
        t.rect(5 + i * 9, 31 + j * 6 + 1, 9, 6, c); t.set(9 + i * 9, 35 + j * 6, '#f1e4c6'); t.set(5 + i * 9, 32 + j * 6, '#2c3f6b');
      }
      t.rect(5, 26, 36, 5, '#fbf6e6'); t.rect(5, 30, 36, 1, '#cdb994');
      t.rect(2, 55, 42, 6, '#8d5c3c'); t.rect(2, 55, 42, 2, '#dcab72');
    }),
    nightstand: piece(24, 38, (t) => {
      t.rect(3, 24, 18, 12, '#8d5c3c'); t.rect(2, 22, 20, 3, '#b98555'); t.rect(2, 22, 20, 1, '#dcab72'); t.rect(6, 28, 12, 1, '#5c3a2c'); t.rect(11, 30, 2, 2, '#e3b23f');
      t.rect(6, 6, 12, 15, '#fbe9b0'); t.rect(8, 8, 8, 11, '#ffd66b'); t.rect(10, 11, 4, 6, '#fff3bd');
      for (const x of [6, 11, 17]) t.rect(x, 6, 1, 15, '#a9713f');
      t.rect(5, 4, 14, 3, '#6b4330'); t.rect(5, 20, 14, 2, '#6b4330'); t.rect(10, 2, 4, 2, '#6b4330');
    }),
    tansu: piece(54, 58, (t) => {
      t.rect(2, 18, 50, 38, '#7a4c33'); t.rect(2, 18, 50, 3, '#a9713f'); t.rect(2, 18, 50, 1, '#dcab72'); t.rect(44, 21, 8, 35, '#6b4330');
      for (const [x, y, w] of [[5, 23, 21], [28, 23, 21], [5, 34, 44], [5, 45, 44]]) {
        t.rect(x, y, w, 9, '#8d5c3c'); t.rect(x, y, w, 1, '#b98555'); t.rect(x, y + 8, w, 1, '#4e2f28');
        const mid = x + Math.floor(w / 2);
        t.rect(mid - 3, y + 3, 6, 3, '#4b4a58'); t.rect(mid - 1, y + 4, 2, 2, '#e3b23f');
        for (const cx of [x, x + w - 3]) { t.rect(cx, y, 3, 3, '#4b4a58'); t.rect(cx, y + 6, 3, 3, '#4b4a58'); }
      }
      // a little pine in a tray, and a box
      t.rect(8, 14, 18, 4, '#3d5a8a'); t.rect(8, 14, 18, 1, '#5478a8'); t.rect(16, 8, 3, 6, '#6e4438');
      for (const [x, y, r] of [[12, 8, 5], [22, 6, 5], [17, 4, 4]]) ball(t, x, y, r, r * 0.65, '#234a46', '#356b4a', '#8dbb55');
      t.rect(34, 9, 13, 9, '#b3454a'); t.rect(34, 9, 13, 2, '#e5535f'); t.rect(39, 12, 3, 3, '#e3b23f');
    }),
    chest: piece(40, 34, (t) => {
      t.rect(2, 14, 36, 18, '#8d5c38'); t.oval(20, 15, 17.5, 10, '#a9713f'); t.oval(17, 12, 12, 5, '#c99258');
      t.rect(2, 14, 36, 4, '#b98555'); t.rect(2, 18, 36, 2, '#4e2f28'); t.rect(32, 20, 6, 12, '#7a4c33');
      for (const x of [6, 29]) { t.rect(x, 7, 5, 25, '#c9a45a'); t.rect(x, 7, 1, 25, '#f0d98f'); for (let y = 10; y < 30; y += 6) t.set(x + 2, y, '#6b4330'); }
      t.rect(16, 16, 8, 9, '#e3b23f'); t.rect(16, 16, 8, 2, '#ffe39a'); t.rect(19, 19, 2, 4, INK);
    }),
    irori: piece(62, 60, (t) => {
      // the hook hanging from the rafters, with its fish-shaped balance
      t.rect(30, 0, 2, 26, '#6b4330'); t.oval(31, 10, 6, 2.5, '#a9713f'); t.set(27, 9, INK);
      t.rect(3, 26, 56, 32, '#6b4330'); t.rect(3, 26, 56, 3, '#b98555'); t.rect(3, 54, 56, 4, '#4e2f28'); t.rect(3, 26, 3, 32, '#8d5c3c');
      t.rect(9, 31, 44, 22, '#b9ac9c'); t.rect(9, 31, 44, 3, '#8f838c');
      for (let i = 0; i < 40; i++) t.set(10 + Math.floor(hash(i, 5) * 42), 35 + Math.floor(hash(i, 9) * 17), hash(i, 2) > 0.5 ? '#d9d2c4' : '#8f838c');
      for (const [x, y] of [[22, 44], [34, 47]]) { t.rect(x, y, 12, 4, '#4e2f28'); t.rect(x, y, 3, 4, '#ff9d1e'); }
      t.oval(31, 45, 8, 4, '#c65c14'); t.oval(31, 45, 4, 2.5, '#ffd66b');
      ball(t, 31, 31, 10, 8, '#2f2a3a', '#4b4a58', '#8e8ca0');
      t.rect(26, 22, 10, 3, '#6e6e7e'); t.rect(30, 20, 2, 3, '#8d5c3c'); t.rect(40, 27, 6, 2, '#4b4a58'); t.rect(45, 25, 2, 3, '#4b4a58');
    }),
    teatable: piece(52, 34, (t) => {
      for (const x of [6, 42]) { t.rect(x, 18, 4, 14, '#5c3a2c'); t.rect(x, 18, 1, 14, '#8d5c3c'); }
      t.oval(26, 17, 24, 10, '#6b4330'); t.oval(26, 14, 24, 10, '#b98555'); t.oval(23, 12, 17, 6, '#c99258');
      ball(t, 19, 10, 7, 6, '#3d5a8a', '#5478a8', '#a9c4e8'); t.rect(25, 8, 4, 2, '#5478a8'); t.rect(17, 3, 4, 2, '#3d5a8a');
      for (const x of [32, 38]) { t.rect(x, 11, 5, 5, '#e6eef4'); t.rect(x + 1, 11, 3, 2, '#8dbb55'); }
      t.oval(29, 20, 8, 3, '#e6eef4'); for (const [x, c] of [[25, '#f7a1ba'], [29, '#f6ecd4'], [33, '#9cc45c']]) t.oval(x, 19, 2.2, 2, c);
    }),
    plant: piece(26, 40, (t) => {
      t.rect(6, 27, 14, 11, '#b3542f'); t.rect(4, 25, 18, 3, '#d9784a'); t.rect(16, 28, 4, 10, '#8a3a22');
      for (const [x, y, rx, ry] of [[8, 18, 6, 4], [18, 16, 6, 4], [13, 10, 5, 6], [7, 9, 4, 3], [19, 7, 4, 3], [13, 21, 6, 4]]) ball(t, x, y, rx, ry, '#2f5f46', '#4a8448', '#8dbb55');
    }),
    kamado: piece(80, 58, (t) => {
      // a long clay hearth with two fire mouths
      t.rect(2, 28, 76, 28, '#a8624a'); t.rect(2, 28, 76, 5, '#d09270'); t.rect(2, 28, 76, 2, '#e8ae8a'); t.rect(68, 33, 10, 23, '#8a4c3a');
      for (let y = 37; y < 54; y += 6) for (let x = 4 + ((y / 6) % 2) * 6; x < 74; x += 14) t.rect(x, y, 10, 1, '#7f4432');
      for (const x of [10, 46]) {
        t.oval(x + 12, 44, 11, 8, '#c98a6a'); t.rect(x + 2, 44, 20, 12, '#c98a6a');
        t.oval(x + 12, 45, 8, 6, '#2a1a1c'); t.rect(x + 4, 45, 16, 11, '#2a1a1c');
        t.rect(x + 6, 52, 12, 3, '#4e2f28'); t.rect(x + 7, 52, 3, 3, '#c65c14'); t.rect(x + 14, 53, 3, 2, '#ff9d1e');
      }
      // rice pot with its wooden lid, and a broad pan
      ball(t, 22, 22, 15, 10, '#2f2a3a', '#4b4a58', '#8e8ca0'); t.rect(6, 24, 33, 3, '#6e6e7e');
      t.rect(10, 9, 25, 6, '#b98555'); t.rect(10, 9, 25, 2, '#dcab72'); t.rect(19, 5, 7, 4, '#8d5c3c');
      ball(t, 58, 24, 16, 6, '#2f2a3a', '#4b4a58', '#8e8ca0'); t.oval(58, 21, 14, 3.5, '#b3542f'); for (const [x, c] of [[50, '#e3b23f'], [57, '#4f9a45'], [64, '#d5353f'], [61, '#f1e4c6']]) t.oval(x, 21, 2.5, 1.6, c);
    }),
    counter: piece(90, 46, (t) => {
      t.rect(2, 20, 86, 24, '#7a4c33'); t.rect(2, 20, 86, 5, '#c99258'); t.rect(2, 20, 86, 2, '#e3b584');
      for (const x of [6, 34, 62]) { t.rect(x, 28, 22, 14, '#8d5c3c'); t.rect(x, 28, 22, 1, '#b98555'); t.rect(x + 9, 33, 4, 2, '#e3b23f'); }
      // chopping board with a fish and a cleaver
      t.rect(8, 13, 30, 9, '#d9b98a'); t.rect(8, 13, 30, 2, '#ecd4a8');
      t.oval(19, 16, 8, 3, '#8ea0c0'); t.oval(18, 15, 6, 1.6, '#c8d4e4'); t.rect(26, 14, 3, 5, '#6b7796'); t.set(13, 15, INK);
      t.rect(31, 11, 6, 6, '#c9c5cf'); t.rect(33, 17, 2, 5, '#5c3a2c');
      // greens, chillies, stacked bowls and a jug
      for (const [x, y] of [[44, 14], [48, 11], [51, 15]]) ball(t, x, y, 4.5, 4, '#2f6a35', '#4c9140', '#a4cf5c');
      for (const x of [55, 58, 61]) { t.rect(x, 17, 2, 5, '#d5352f'); t.set(x, 17, '#ff8a5c'); t.set(x, 16, '#4a8448'); }
      for (let i = 0; i < 3; i++) { t.rect(66, 17 - i * 4, 11, 3, '#e6eef4'); t.rect(67, 19 - i * 4, 9, 1, '#6fa8d0'); }
      ball(t, 83, 13, 5, 8, '#7a5135', '#a9713f', '#dcab72'); t.rect(80, 3, 7, 3, '#8d5c3c');
    }),
    barrel: piece(32, 46, (t) => {
      t.rect(4, 14, 24, 30, '#a9713f'); t.oval(16, 43, 12, 2, '#8d5c3c');
      for (let x = 8; x < 28; x += 5) t.rect(x, 14, 1, 30, '#7a4c33'); t.rect(23, 14, 5, 30, '#8d5c3c');
      for (const y of [19, 36]) { t.rect(3, y, 26, 3, '#4b4a58'); t.rect(3, y, 26, 1, '#8e8ca0'); }
      t.oval(16, 14, 12.5, 5, '#8d5c3c'); t.oval(16, 14, 10, 3.5, '#4f95c9'); t.rect(10, 13, 7, 1, '#b8dcf0');
      t.rect(19, 3, 2, 11, '#c9a95c'); t.rect(17, 2, 6, 3, '#b98555');
    }),
    sacks: piece(44, 38, (t) => {
      for (const [x, y, rx, ry] of [[12, 24, 11, 12], [31, 26, 11, 10], [22, 13, 9, 8]]) {
        ball(t, x, y, rx, ry, '#a9843f', '#d9c48a', '#f1e4c6');
        t.rect(x - 3, y - ry, 6, 4, '#c9a95c'); t.rect(x - 4, y - ry + 3, 8, 2, '#8c2f35');
        for (let i = -4; i < 5; i += 3) t.set(x + i, y + 2 + (i & 1), '#a9843f');
      }
    }),
    firewood: piece(46, 34, (t) => {
      for (const [row, n] of [[0, 5], [1, 4], [2, 3]]) for (let i = 0; i < n; i++) {
        const x = 7 + i * 8 + row * 4, y = 27 - row * 8;
        ball(t, x, y, 4.6, 4.4, '#5c3a2c', '#c99258', '#e8c08a'); t.oval(x, y, 2, 1.8, '#a9713f'); t.set(x, y, '#6b4330');
      }
    }),
    dining: piece(64, 44, (t) => {
      for (const x of [7, 53]) { t.rect(x, 24, 4, 18, '#5c3a2c'); t.rect(x, 24, 1, 18, '#8d5c3c'); }
      t.rect(2, 12, 60, 18, '#8d5c3c'); t.rect(2, 12, 60, 14, '#b98555'); t.rect(2, 12, 60, 2, '#dcab72'); for (let x = 16; x < 60; x += 15) t.rect(x, 14, 1, 12, '#a9713f');
      // a cloth down the middle, a meal laid on it
      t.rect(21, 12, 22, 21, '#f1e4c6'); t.rect(23, 12, 3, 21, '#b3454a'); t.rect(38, 12, 3, 21, '#b3454a');
      t.oval(32, 19, 9, 4, '#e6eef4'); t.oval(31, 18, 6, 2.2, '#c98a4a'); t.rect(36, 17, 3, 3, '#c98a4a'); t.set(29, 17, '#d5352f');
      for (const x of [11, 52]) { t.oval(x, 18, 5.5, 3, '#e6eef4'); t.oval(x, 17, 4, 2, '#fbf6e6'); t.rect(x - 5, 23, 10, 1, '#5c3a2c'); }
      ball(t, 14, 9, 3.5, 4, '#3d5a8a', '#5478a8', '#a9c4e8');
    }),
    basket: piece(34, 28, (t) => {
      for (const [x, y] of [[9, 9], [16, 7], [23, 10]]) ball(t, x, y, 4, 5, '#cdb994', '#f6ecd4', '#ffffff');
      for (let i = 0; i < 10; i++) { t.rect(22 + (i >> 1), 12 - i, 2, 1, '#4f9a45'); t.rect(26 - (i >> 2), 13 - i, 2, 1, '#8cc75a'); }
      t.rect(3, 13, 28, 13, '#a9713f'); t.oval(17, 25, 14, 2, '#a9713f');
      for (let y = 14; y < 26; y += 3) for (let x = 3 + (y % 2) * 3; x < 30; x += 6) t.rect(x, y, 3, 2, '#c99258');
      t.rect(2, 12, 30, 3, '#dcab72');
    }),
    crates: piece(38, 46, (t) => {
      t.rect(3, 24, 32, 20, '#b98555'); t.rect(3, 24, 32, 3, '#dcab72'); t.rect(30, 27, 5, 17, '#8d5c3c');
      for (const y of [31, 38]) t.rect(3, y, 32, 2, '#6b4330'); for (const x of [3, 18, 32]) t.rect(x, 24, 3, 20, '#8d5c3c');
      for (const [x, c, d] of [[11, '#7a5135', '#a9713f'], [25, '#3d5a8a', '#5478a8']]) {
        ball(t, x, 15, 8, 9, c, d, '#f1e4c6'); t.rect(x - 5, 4, 10, 4, '#d9c6a2'); t.rect(x - 5, 7, 10, 1, '#8c2f35');
      }
    }),
  };
}

// ---------------------------------------------------------------------------
// things that move
// ---------------------------------------------------------------------------
/** Three licks of a cooking fire. */
export function flames(image) {
  const sheet = image(3 * 14, 12);
  [[[4, 4], [7, 1], [10, 5]], [[4, 2], [7, 4], [10, 3]], [[3, 5], [7, 2], [11, 6]]].forEach((tips, frame) => {
    const t = image(14, 12);
    t.oval(7, 9, 6, 2.6, '#c65c14');
    for (const [x, top] of tips) {
      for (let y = top; y < 10; y++) { const half = Math.min(2, (y - top) >> 1); t.rect(x - half, y, half * 2 + 1, 1, '#ff9d1e'); }
    }
    t.oval(7, 9, 3.5, 2, '#ffd66b'); t.set(7, 8, '#fff6c0');
    sheet.paste(t, frame * 14, 0);
  });
  return sheet;
}

/** Steam curling up off a pot, thinning as it rises. */
export function steam(image) {
  const sheet = image(4 * 14, 22);
  for (let frame = 0; frame < 4; frame++) {
    for (let y = 2; y < 22; y++) {
      const rise = (y + frame * 3) % 12;
      const x = 7 + Math.round(Math.sin((y + frame * 3) * 0.55) * 3);
      if (rise > 8) continue;
      const alpha = Math.round(30 + (y / 22) * 110);
      for (let i = -1; i <= (rise % 3 ? 1 : 0); i++) sheet.d.set([236, 244, 250, alpha], (y * sheet.w + frame * 14 + x + i) * 4);
    }
  }
  return sheet;
}
