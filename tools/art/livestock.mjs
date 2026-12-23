// Farm animals in the spirit of Monster Hunter, drawn from code. Original designs.
// Kukuria: a fan-crested ground fowl. Mossoa: a shaggy moss-backed buffalo.
const INK = '#2b1f33';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function image(w, h) {
  const d = new Uint8Array(w * h * 4);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const im = {
    w, h, d,
    set(x, y, c) { if (inside(x, y)) d.set([...rgb(c), 255], (y * w + x) * 4); },
    has: (x, y) => inside(x, y) && d[(y * w + x) * 4 + 3] > 0,
    /** Character map; '.' is transparent. */
    grid(rows, pal, ox = 0, oy = 0) {
      rows.forEach((row, j) => [...row].forEach((c, i) => { if (pal[c]) im.set(ox + i, oy + j, pal[c]); }));
      return im;
    },
    outline(c = INK) {
      const e = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
        if (!im.has(x, y) && (im.has(x + 1, y) || im.has(x - 1, y) || im.has(x, y + 1) || im.has(x, y - 1))) e.push([x, y]);
      e.forEach(([x, y]) => im.set(x, y, c));
      return im;
    },
    paste(s, ox, oy) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++)
        if (s.has(x, y) && inside(ox + x, oy + y)) d.set(s.d.subarray((y * s.w + x) * 4, (y * s.w + x) * 4 + 4), ((oy + y) * w + ox + x) * 4);
    },
    shade(cx, cy, rx, ry) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1 || !inside(x, y)) continue;
        const i = (y * w + x) * 4; d[i] *= 0.7; d[i + 1] *= 0.76; d[i + 2] *= 0.88;
      }
    },
  };
  return im;
}

/** A polygon part: flat colour, a shadow band lower right, a light band upper left, own outline. */
function part(t, pts, [shadow, mid, light], o = {}) {
  const m = new Set();
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) m.add(y * t.w + x);
  }
  const at = (x, y) => x >= 0 && x < t.w && m.has(y * t.w + x);
  const [sx, sy] = o.depth ?? [1, 2];
  for (const k of m) {
    const x = k % t.w, y = (k - x) / t.w;
    t.set(x, y, !at(x + sx, y + sy) ? shadow : !at(x, y - 2) ? light : mid);
  }
  if (o.line === false) return;
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++)
    if (!at(x, y) && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) t.set(x, y, INK);
}

// =====================================================================
// 1. KUKURIA: fan-crested ground fowl
// =====================================================================
const HEN = {
  r: '#e0473c', R: '#a32c3c', o: '#f79a30', y: '#ffd45c', b: '#b9512c', B: '#80302a', n: '#d8733a',
  g: '#17605c', G: '#2f9c76', w: '#fff4dc', a: '#ffd04a', A: '#cf8a2c', k: INK, e: '#ffffff', l: '#e8a23c',
};
const HEN_BODY = [
  '.......y..y..y..',
  '.......ry.r.yr..',
  '........rrrrr...',
  '.........RRR....',
  '........oooooo..',
  '.g.....ooooekoo.',
  'gGg....ooookkoaa',
  'gGGg..yooooooaaA',
  '.gGGbbyyyyoorr..',
  '.wgbbbbbyyyyo...',
  '.wwbyyyyybbbbb..',
  '..bbnnnnnybbbb..',
  '..bbBnnnBBbbbb..',
  '...bbBBBbbbbb...',
  '.....bbbbbbb....',
];
const HEN_LEGS = [
  ['......l...l.....', '......ll..ll....'],
  ['....l......l....', '....ll.....ll...'],
];
/** The head and crest are the top eight rows, to the right of the tail. */
const isHead = (x, y) => y < 8 && x >= 7;
const only = (rows, keep) => rows.map((row, y) => [...row].map((c, x) => (keep(x, y) ? c : '.')).join(''));

/** Frames: 0 stand, 1 step, 2 peck. */
function hen(frame, palette = HEN) {
  // wide enough for the head to reach forward when pecking
  const t = image(21, 19);
  const step = frame === 1;
  t.grid(HEN_LEGS[step ? 1 : 0], palette, 1, 16);
  if (frame === 2) {
    t.grid(only(HEN_BODY, (x, y) => !isHead(x, y)), palette, 1, 1);
    t.grid(only(HEN_BODY, isHead), palette, 4, 7);
  } else {
    t.grid(HEN_BODY, palette, 1, step ? 0 : 1);
  }
  if (step) t.grid(['l...l'], palette, 6, 15);
  // stubby wing
  t.grid(['.BBBB.', 'ByyyyB', '.BnnnnB', '..BBBB'], palette, 4, step ? 9 : 10);
  return t.outline();
}
/** A paler, golden plumage, so the flock can be told apart. */
const GOLDEN = { ...HEN, b: '#d9a85c', B: '#a4753a', n: '#ecc98a', y: '#ffedb0', o: '#ffd086' };
function egg() {
  return image(9, 11).grid([
    '..www..',
    '.wwwcc.',
    '.wecccc',
    'wwccpcc',
    'wcccccc',
    'wcpcccd',
    'cccccpd',
    '.cccdd.',
    '..ddd..',
  ], { w: '#fff8e4', e: '#ffffff', c: '#f4d9a8', d: '#d5a874', p: '#b9512c' }, 1, 1).outline();
}

// =====================================================================
// 4. MOSSOA: shaggy moss-backed buffalo
// =====================================================================
const HIDE = ['#4c3450', '#705066', '#906a76'];
const HIDE_FAR = ['#38243f', '#4c344c', '#4c344c'];
const MOSS = ['#38703e', '#5a9c46', '#9cc84e'];
const HORN = ['#b08c68', '#ead6a8', '#fff4d4'];
const HORN_FAR = ['#8c6c58', '#b89c7c', '#cdb490'];
const MUZZLE = ['#8c6068', '#c09490', '#dcb8ac'];

function buffaloLeg(t, x, dx, lift, far) {
  const y = 38 - lift;
  part(t, [[x, 24], [x + 6, 24], [x + 6 + dx, y], [x + dx, y]], far ? HIDE_FAR : HIDE, { depth: [2, 0] });
  for (let i = 0; i < 6; i++) { t.set(x + dx + i, y - 1, INK); t.set(x + dx + i, y - 2, far ? '#2e2036' : '#3c2a40'); }
}
/** [swing, lift] for the far hind, far fore, near hind and near fore legs. */
const STANCES = {
  stand: [[0, 0], [0, 0], [0, 0], [0, 0]],
  strideA: [[3, 1], [-2, 0], [-2, 0], [3, 2]],
  strideB: [[-2, 0], [3, 2], [3, 1], [-2, 0]],
};
function buffalo({ stance = 'stand', bob = 0, blink = false } = {}) {
  const t = image(52, 40);
  const [farHind, farFore, nearHind, nearFore] = STANCES[stance];
  const P = (pts) => pts.map(([x, y]) => [x, y + bob]);
  buffaloLeg(t, 13, ...farHind, true);
  buffaloLeg(t, 27, ...farFore, true);
  // far horn
  part(t, P([[42, 15], [47, 12], [49, 7], [46, 2], [46, 7], [44, 10], [40, 12]]), HORN_FAR);
  // tail with a tuft
  part(t, P([[6, 15], [3, 17], [2, 25], [1, 29], [5, 29], [5, 20], [8, 18]]), HIDE, { depth: [1, 1] });
  buffaloLeg(t, 6, ...nearHind, false);
  buffaloLeg(t, 31, ...nearFore, false);
  // body with a shaggy hem
  part(t, P([[5, 17], [8, 11], [15, 8], [23, 10], [31, 6], [37, 9], [40, 18], [39, 27], [36, 31], [34, 28], [31, 32], [28, 29], [24, 31], [21, 28], [17, 31], [14, 28], [10, 31], [8, 28], [5, 27], [4, 22]]), HIDE, { depth: [2, 4] });
  // hair locks
  for (const [x, y] of [[11, 21], [19, 24], [28, 22], [15, 18], [24, 19]]) for (const [i, j] of [[0, 0], [0, 1], [1, 2], [1, 3]]) t.set(x + i, y + j + bob, HIDE[0]);
  // moss grows over the back and trails down into the hair
  part(t, P([[6, 15], [8, 11], [15, 8], [23, 10], [31, 6], [37, 9], [36, 13], [34, 12], [33, 16], [30, 13], [27, 14], [25, 18], [23, 14], [19, 14], [17, 17], [15, 13], [11, 14], [9, 18], [8, 15]]), MOSS, { line: false, depth: [1, 2] });
  for (const [x, y] of [[13, 10], [21, 11], [29, 8]]) t.grid(['.w.', 'wyw', '.w.'], { w: '#fff4dc', y: '#ffc23c' }, x, y - 1 + bob);
  // broad low head
  part(t, P([[34, 14], [40, 12], [45, 14], [48, 20], [51, 25], [50, 30], [46, 32], [41, 31], [36, 26], [33, 20]]), HIDE, { depth: [1, 2] });
  part(t, P([[43, 24], [49, 23], [51, 26], [50, 30], [46, 32], [42, 30]]), MUZZLE, { depth: [1, 2] });
  t.grid(['k..k'], { k: INK }, 45, 27 + bob);
  for (const x of [45, 46, 47]) t.set(x, 30 + bob, MUZZLE[0]);
  // forelock
  part(t, P([[37, 13], [44, 13], [43, 17], [41, 15], [40, 18], [38, 15]]), [MOSS[0], MOSS[1], MOSS[2]], { line: false });
  // ear
  part(t, P([[37, 17], [30, 18], [32, 21], [37, 21]]), HIDE, { depth: [1, 1] });
  for (const x of [33, 34, 35]) t.set(x, 19 + bob, '#d89484');
  // near crescent horn, rooted on the brow and sweeping back over the shoulder
  part(t, P([[43, 16], [43, 10], [39, 6], [33, 5], [28, 4], [24, 0], [24, 5], [28, 8], [34, 9], [37, 12], [37, 16]]), HORN, { depth: [1, 2] });
  for (const [x, y] of [[39, 9], [39, 10], [34, 7], [34, 6], [29, 5]]) t.set(x, y + bob, HORN[0]);
  // open eye
  for (const [x, y] of [[41, 19], [42, 19], [43, 19], [44, 20], [44, 21], [40, 20], [40, 21]]) t.set(x, y + bob, '#c89c94');
  t.grid(blink ? ['...', 'kkk'] : ['wkk', 'kkk', 'kk.'], { w: '#ffffff', k: '#140c1c' }, 41, 20 + bob);
  return t;
}
function bottle() {
  return image(9, 13).grid([
    '..ttt..',
    '..ccc..',
    '..gwg..',
    '.gwwwg.',
    'gwewwwg',
    'gwewwwg',
    'gbbbbbg',
    'gbbybbg',
    'gwwwwwg',
    'gwwwwwg',
    '.ggggg.',
  ], { t: '#c98a50', c: '#a06436', g: '#9cc8dc', w: '#fbf6ea', e: '#ffffff', b: '#4ca4c4', y: '#e4fcff' }, 1, 1).outline();
}

// ---------- game sheets ----------
function strip(rows) {
  const { w, h } = rows[0][0];
  const sheet = image(w * rows[0].length, h * rows.length);
  rows.forEach((frames, row) => frames.forEach((frame, col) => sheet.paste(frame, col * w, row * h)));
  return sheet;
}

/** Frame order is mirrored in src/content/spriteSheets.ts and the scene code. */
export const livestockSheets = () => ({
  // one row per plumage: stand, step, peck
  hen: strip([HEN, GOLDEN].map((palette) => [0, 1, 2].map((frame) => hen(frame, palette)))),
  // stand, breathe, blink, stride, passing, other stride
  mossoa: strip([[
    buffalo(), buffalo({ bob: 1 }), buffalo({ blink: true }),
    buffalo({ stance: 'strideA', bob: -1 }), buffalo(), buffalo({ stance: 'strideB', bob: -1 }),
  ]]),
  egg: egg(),
  'milk-bottle': bottle(),
});
