// Lomborong (mining helper) and Tingulir (milking helper): original creatures drawn from code.
// Lomborong: lombong ("mine") + orong-orong (mole cricket).
// Tingulir: khting vor (a cryptid spiral-horned "snake-eating cow") + ulir (spiral thread).
// No reference images, and no Capcom designs.
const INK = '#2b1f33';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const CW = 112, CH = 88; // one game frame

// ---------- canvas and shapes (as in monsters.mjs) ----------
function image(w, h) {
  const d = new Uint8Array(w * h * 4);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  return {
    w, h, d,
    set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (inside(x, y)) d.set([...rgb(c), 255], (y * w + x) * 4); },
    paste(s, ox, oy) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++)
        if (s.d[(y * s.w + x) * 4 + 3] && inside(ox + x, oy + y)) d.set(s.d.subarray((y * s.w + x) * 4, (y * s.w + x) * 4 + 4), ((oy + y) * w + ox + x) * 4);
    },
  };
}
function smooth(pts) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const a = p1[2] ? p1 : p0, b = p2[2] ? p2 : p3;
    for (let k = 0; k < 8; k++) {
      const t = k / 8, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - a[j]) * t + (2 * a[j] - 5 * p1[j] + 4 * p2[j] - b[j]) * t2 + (-a[j] + 3 * p1[j] - 3 * p2[j] + b[j]) * t3)));
    }
  }
  return out;
}
function maskOf(points) {
  const m = new Uint8Array(CW * CH);
  for (let y = 0; y < CH; y++) {
    const xs = [];
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i], [xj, yj] = points[j];
      if (yi > y + 0.5 !== yj > y + 0.5) xs.push(((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi);
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(CW, Math.round(xs[k + 1])); x++) m[y * CW + x] = 1;
  }
  return m;
}
const at = (m, x, y) => x >= 0 && y >= 0 && x < CW && y < CH && m[y * CW + x] === 1;
function outline(t, m, color) {
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    if (at(m, x, y)) continue;
    if (at(m, x, y - 1) || at(m, x - 1, y)) t.set(x, y, INK);
    else if (at(m, x, y + 1) || at(m, x + 1, y)) t.set(x, y, color);
  }
}
/** ramp = [outline, shadow, mid, light, highlight]. */
function part(t, pts, ramp, o = {}) {
  const m = maskOf(o.sharp ? pts : smooth(pts));
  const [sx, sy] = o.depth ?? [2, 3];
  if (o.clip) for (let i = 0; i < m.length; i++) m[i] &= o.clip[i];
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    if (!at(m, x, y)) continue;
    let v = 2;
    if (!at(m, x - 1, y - 2)) v = 3;
    if (!at(m, x + sx, y + sy)) v = 1;
    t.set(x, y, ramp[v]);
  }
  for (const [key, v] of [['mid', 2], ['light', 3], ['glint', 4], ['dark', 1]])
    for (const patch of o[key] ?? []) {
      const p = maskOf(smooth(patch));
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (at(p, x, y) && at(m, x, y)) t.set(x, y, ramp[v]);
    }
  if (o.line !== false && !o.clip) outline(t, m, o.hard ? INK : ramp[0]);
  return m;
}
function stamp(t, x, y, rows, pal) {
  rows.forEach((row, j) => [...row].forEach((c, i) => { if (pal[c]) t.set(x + i, y + j, pal[c]); }));
}
function line(t, pts, c) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
    for (let k = 0; k <= n; k++) t.set(Math.round(ax + ((bx - ax) * k) / n), Math.round(ay + ((by - ay) * k) / n), c);
  }
}
const ring = (x, y, rx, ry = rx, n = 14) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * rx, y + Math.sin((i / n) * 6.283) * ry]);
function curve(spine, steps = 16) {
  const pts = [];
  for (let i = 0; i + 1 < spine.length; i++) {
    const p0 = spine[Math.max(0, i - 1)], p1 = spine[i], p2 = spine[i + 1], p3 = spine[Math.min(spine.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) {
      const u = k / steps, u2 = u * u, u3 = u2 * u;
      pts.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3)));
    }
  }
  pts.push(spine[spine.length - 1]);
  return pts;
}
const direction = (pts, i) => {
  const a = pts[Math.max(0, i - 3)], b = pts[Math.min(pts.length - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
const side = (pts, s) => pts.map(([x, y, w], i) => { const [dx, dy] = direction(pts, i); return [x - dy * w * s, y + dx * w * s]; });
/** A tapering tube through [x, y, halfWidth] points. */
function tube(t, spine, ramp, o = {}) {
  const pts = curve(spine);
  return part(t, [...side(pts, -1), ...side(pts, 1).reverse()], ramp, { sharp: true, depth: [2, 2], ...o });
}
/** A curved claw or tooth from base, through mid, to a sharp tip. */
function claw(t, base, mid, tip, w, ramp = IVORY) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * w * 0.5, ny = (dx / l) * w * 0.5;
  part(t, [[base[0] + nx, base[1] + ny, 1], [mid[0] + nx * 0.7, mid[1] + ny * 0.7], [tip[0], tip[1], 1], [mid[0] - nx * 0.7, mid[1] - ny * 0.7], [base[0] - nx, base[1] - ny, 1]], ramp, { depth: [1, 1] });
}

const IVORY = ['#6b4a44', '#b89a78', '#e8d5a8', '#fbefcb', '#fffbea'];
const STONE = ['#2e2740', '#4f4a62', '#766f86', '#a39cb0', '#d6d2e0'];
const SAPPH = ['#1c2a6e', '#2f55b8', '#4f8ae8', '#8fc4ff', '#eaf6ff'];
const COPPER = ['#5a2a1a', '#9a4a22', '#d07a32', '#f0b050', '#ffeaa0'];
const GLOW = ['#236a86', '#3fb0c4', '#79e4e0', '#c4fff0', '#ffffff'];

const PINK = ['#6e2c40', '#b4586a', '#e28a90', '#f8b4b0', '#ffdcd4'];
/** Big open eye: dark ring, bright iris, round pupil looking left, white glint. */
function eye(t, x, y, rx, ry, iris, o = {}) {
  part(t, ring(x, y, rx + 1, ry + 1), [INK, INK, INK, INK, INK], { line: false, depth: [1, 1] });
  part(t, ring(x, y, rx, ry), iris, { line: false, depth: [1, 2] });
  const pr = o.pupil ?? 0.55;
  part(t, ring(x - rx * 0.18, y, Math.max(1.2, rx * pr), Math.max(1.5, ry * pr * 1.1)), [INK, '#14081e', '#14081e', '#14081e', '#14081e'], { line: false });
  const gx = Math.round(x - rx * 0.55), gy = Math.round(y - ry * 0.55);
  t.set(gx, gy, '#ffffff'); t.set(gx + 1, gy, '#ffffff'); t.set(gx, gy + 1, '#ffffff');
  if (rx >= 4) { t.set(gx + 1, gy + 1, '#ffffff'); t.set(Math.round(x + rx * 0.35), Math.round(y + ry * 0.45), '#ffffff'); }
}
/** A faceted ore crystal standing on (x, y), pointing along `angle`. */
function crystal(t, x, y, angle, len, wide, ramp) {
  const ax = Math.cos(angle), ay = Math.sin(angle);
  const P = (a, c) => [x + ax * a - ay * c, y + ay * a + ax * c];
  const m = part(t, [P(-2, -wide / 2), P(len * 0.65, -wide / 2), P(len, 0), P(len * 0.65, wide / 2), P(-2, wide / 2)], ramp, { sharp: true, hard: true, depth: [1, 1] });
  const facet = maskOf([P(-2, 0), P(len * 0.68, 0), P(len - 1, 0.5), P(len * 0.6, wide / 2), P(-2, wide / 2)]);
  for (let py = 0; py < CH; py++) for (let px = 0; px < CW; px++) if (at(facet, px, py) && at(m, px, py)) t.set(px, py, ramp[1]);
  const g = P(len * 0.6, -wide * 0.2).map(Math.round);
  t.set(g[0], g[1], ramp[4]);
  line(t, [P(1, -wide * 0.18), P(len * 0.5, -wide * 0.18)], ramp[3]);
}
function sparkle(t, x, y, c = '#fff6c0', big = false) {
  stamp(t, x - 1, y - 1, [' g ', 'gwg', ' g '], { g: c, w: '#ffffff' });
  if (big) for (const [i, j] of [[0, -2], [0, 2], [-2, 0], [2, 0]]) t.set(x + i, y + j, c);
}

// =====================================================================
// LOMBORONG
// =====================================================================
const CHITIN = ['#3a1a18', '#6e3020', '#a8502a', '#d47c36', '#ffc478'];
const VELVET = ['#2e1620', '#532634', '#7a3a3c', '#a65848', '#d89072'];
const VELVET_FAR = ['#241018', '#3a1a26', '#522632', '#522632', '#522632'];
const TAN = ['#5a3028', '#a86a40', '#d89c5c', '#f4c884', '#ffe8b8'];
const WING = ['#6e3a14', '#b46a18', '#e8a030', '#ffd060', '#fff2b0'];

/** A shovel forefoot: a broad paddle with blunt ivory digging teeth along its leading edge. */
function shovel(t, x, y, ang, far = false) {
  const R = (px, py) => [x + px * Math.cos(ang) - py * Math.sin(ang), y + px * Math.sin(ang) + py * Math.cos(ang)];
  const paddle = [[...R(9, -5), 1], R(0, -9), [...R(-10, -7), 1], R(-11, 1), [...R(-4, 9), 1], R(4, 8), [...R(9, 3), 1]];
  part(t, paddle, far ? VELVET_FAR : CHITIN, far ? {} : { light: [[R(-8, -5), R(0, -7), R(7, -4), R(-2, -4)]] });
  const teeth = [[[-8, -6], [-18, -6]], [[-10, -1], [-20, 1]], [[-8, 3], [-17, 8]], [[-4, 6], [-10, 13]]];
  for (const [a, c] of teeth) claw(t, R(...a), R((a[0] + c[0]) / 2 - 1, (a[1] + c[1]) / 2 - 1), R(...c), 5.6, far ? ['#4a3238', '#7a5c58', '#a48870', '#b89a78', '#b89a78'] : IVORY);
  if (!far) for (const [a, b] of [[[5, -3], [-6, -4]], [[5, 1], [-6, 1]], [[4, 5], [-3, 5]]]) line(t, [R(...a), R(...b)], CHITIN[1]);
}
function foot(t, x, y) {
  for (const dx of [-3, 1]) claw(t, [x + dx, y - 2], [x + dx - 3, y - 1], [x + dx - 4, y + 2], 3.2);
}
/** Head facing left: a rounded face plate, one large eye, a small mouth and two palps. */
function cricketHead(t, ox, oy, { alert = false, blink = false, feel }) {
  const P = (l) => l.map(([x, y, s]) => [x + ox, y + oy, s]);
  // antennae sweep up and back from the brow
  for (const f of feel) {
    tube(t, f.map(([x, y], i) => [x + ox, y + oy, [1.5, 1.3, 1, 0.6][i]]), TAN, { depth: [1, 1] });
    stamp(t, ox + f[3][0] - 1, oy + f[3][1] - 1, ['yy', 'yo'], { y: WING[3], o: WING[1] });
  }
  part(t, P([[1, 15], [4, 8], [13, 3], [24, 2], [32, 8], [33, 18], [27, 25], [15, 27], [6, 25], [1, 21]]), CHITIN, { light: [P([[5, 9], [13, 5], [22, 4], [16, 8], [9, 12]])] });
  // pale cheek and jaw plate
  part(t, P([[1, 19], [8, 17], [17, 20], [22, 24], [14, 27], [6, 25], [2, 23]]), TAN, { depth: [2, 2] });
  if (blink) stamp(t, ox + 9, oy + 12, ['k         k', ' kk     kk', '   kkkkk'], { k: INK });
  else eye(t, ox + 14, oy + 12, 5, alert ? 6 : 5, ['#6e3a10', '#c87818', '#ffb428', '#ffd860', '#fff6c0']);
  if (alert) { line(t, P([[8, 4], [13, 3], [19, 6]]), INK); line(t, P([[8, 5], [13, 4], [19, 7]]), INK); }
  if (alert) stamp(t, ox + 3, oy + 20, ['kkkkkk', 'krrrrk', ' kppk', '  kk'], { k: INK, r: '#6a2038', p: '#f0708a' });
  else line(t, P([[2, 21], [5, 23], [9, 23], [11, 21]]), INK);
  // two short palps under the chin
  for (const p of [[[4, 25], [1, 29], [3, 32]], [[10, 26], [8, 30], [10, 33]]]) {
    line(t, P(p), INK); line(t, P(p.map(([x, y]) => [x + 1, y])), TAN[2]);
    t.set(ox + p[2][0], oy + p[2][1], TAN[3]); t.set(ox + p[2][0] + 1, oy + p[2][1] + 1, INK);
  }
}
const FEEL = {
  calm: [[[15, 5], [6, -4], [8, -13], [17, -16]], [[23, 4], [23, -9], [31, -16], [41, -14]]],
  sway: [[[15, 5], [7, -4], [10, -13], [19, -15]], [[23, 4], [24, -9], [33, -15], [42, -12]]],
  alert: [[[17, 5], [11, -6], [15, -12], [24, -13]], [[23, 4], [25, -7], [33, -12], [41, -10]]],
  alert2: [[[17, 5], [9, -5], [11, -12], [20, -14]], [[23, 4], [26, -8], [35, -12], [43, -8]]],
  raise: [[[15, 5], [10, -6], [15, -13], [25, -14]], [[23, 4], [27, -7], [36, -11], [45, -7]]],
  strike: [[[14, 6], [5, -2], [6, -10], [14, -14]], [[22, 4], [22, -8], [30, -14], [39, -12]]],
};
/** The domed shield behind the head, studded with ore. */
function shield(t, ox, oy) {
  const P = (l) => l.map(([x, y, s]) => [x + ox, y + oy, s]);
  crystal(t, ox + 9, oy + 6, -2.05, 11, 7, SAPPH);
  crystal(t, ox + 29, oy + 7, -1.0, 12, 7, SAPPH);
  crystal(t, ox + 19, oy + 4, -1.55, 17, 9, SAPPH);
  part(t, P([[0, 17], [4, 7], [14, 1], [27, 1], [37, 8], [41, 20], [38, 32], [26, 37], [12, 36], [3, 29]]), VELVET, {
    depth: [3, 5], light: [P([[5, 11], [12, 4], [25, 3], [31, 7], [19, 8], [10, 14]])],
    glint: [P([[9, 8], [14, 4], [21, 4], [14, 7]])],
  });
  line(t, P([[3, 26], [12, 31], [26, 32], [38, 27]]), VELVET[0]);
  for (const [x, y] of [[9, 27], [18, 29], [28, 29], [35, 25]]) stamp(t, ox + x, oy + y, ['yo', 'oo'], { y: COPPER[4], o: COPPER[2] });
}
function abdomen(t, ox, oy, flare) {
  const P = (l) => l.map(([x, y, s]) => [x + ox, y + oy, s]);
  // two tail feelers
  for (const s of [[[38, 13, 1.8], [44, 8, 1.3], [46, 1, 0.8]], [[39, 21, 1.8], [45, 20, 1.3], [47, 14, 0.8]]]) tube(t, s.map(([x, y, w]) => [x + ox, y + oy, w]), TAN, { depth: [1, 1] });
  part(t, P([[0, 8], [14, 3], [28, 5], [39, 12], [42, 21], [35, 29], [20, 32], [4, 30], [-2, 20]]), TAN, { depth: [3, 4] });
  for (const x of [14, 23, 31]) {
    line(t, P([[x, 4], [x + 3, 13], [x + 3, 22], [x, 31]]), TAN[1]);
    line(t, P([[x + 1, 5], [x + 4, 13], [x + 4, 22]]), TAN[3]);
  }
  if (flare) {
    for (const [pts, vein] of [[[[2, 9], [16, -16], [30, -22], [34, -15], [24, -5], [12, 8]], [[6, 7], [18, -10], [30, -18]]], [[[6, 12], [26, -6], [44, -8], [46, -1], [30, 7], [14, 14]], [[10, 11], [28, 0], [42, -5]]]]) {
      part(t, P(pts), WING, { depth: [2, 2], hard: true });
      line(t, P(vein), WING[1]);
    }
  } else {
    part(t, P([[-2, 8], [8, 1], [22, 2], [34, 9], [39, 17], [26, 16], [12, 17], [0, 16]]), WING, { depth: [2, 3], light: [P([[4, 6], [12, 3], [24, 4], [14, 7]])] });
    line(t, P([[2, 11], [16, 8], [28, 11], [36, 16]]), WING[1]);
  }
}
/** A diagonal walk: [swing, lift] of a foot at each step. Negative swing is forwards. */
const GAIT = [[-6, 0], [0, 0], [6, 0], [0, 4]];

/**
 * Standing and walking. `sink` lowers the body over planted feet (breathing), `step` is null or 0 to 3.
 * The two tripods are near shovel, far middle and near hind against the other three.
 */
function cricketStand({ sink = 0, step = null, blink = false, feel = FEEL.calm } = {}) {
  const t = image(CW, CH);
  const walking = step !== null;
  const [ax, ay] = walking ? GAIT[step] : [0, 0];
  const [bx, by] = walking ? GAIT[(step + 2) % 4] : [0, 0];
  const d = walking ? (step % 2 ? -1 : 0) : sink; // the body rises as the legs pass
  const half = (v) => Math.round(v / 2);
  // far middle and far hind
  tube(t, [[58, 66 + d, 4.5], [55 + half(ax), 75 - half(ay), 3.5], [51 + ax, 81 - ay, 2.5]], VELVET_FAR); foot(t, 51 + ax, 81 - ay);
  tube(t, [[82, 60 + d, 6], [97 + half(bx), 58 + d - half(by), 4], [101 + bx * 0.8, 80 - by, 2]], VELVET_FAR); foot(t, 101 + Math.round(bx * 0.8), 81 - by);
  shovel(t, 37 + bx, 69 - by, -0.1, true);
  abdomen(t, 62, 44 + d, false);
  shield(t, 39, 36 + d);
  // near middle leg, then the big hind leg
  tube(t, [[65, 68 + d, 5], [66 + half(bx), 76 - half(by), 3.8], [61 + bx, 82 - by, 2.6]], CHITIN); foot(t, 61 + bx, 82 - by);
  const knee = [94 + half(ax), 54 + d - half(ay)];
  tube(t, [[76, 66 + d, 6], [87 + half(ax) / 2, 56 + d - half(ay), 6.5], [...knee, 4]], CHITIN);
  tube(t, [[knee[0] - 1, knee[1] + 1, 3.6], [91 + half(ax), 70 - half(ay), 2.8], [88 + ax, 82 - ay, 2.4]], VELVET); foot(t, 88 + ax, 82 - ay);
  stamp(t, 84 + half(ax) / 2, 57 + d, ['gg', 'g'], { g: CHITIN[4] });
  cricketHead(t, 17, 32 + d, { blink, feel });
  tube(t, [[48, 66 + d, 6], [44 + half(ax), 73 - half(ay), 4.5], [34 + ax, 73 - ay, 4]], CHITIN);
  shovel(t, 27 + Math.round(ax * 0.8), 71 - ay, -0.1);
  return t;
}
/** Flying chips of broken stone, some with ore in them. */
function shards(t, list) {
  for (const [x, y, kind] of list) {
    const c = kind === 'ore' ? COPPER : STONE;
    const rows = kind === 'small' ? [' kk ', 'kllk', 'kmk', ' k'] : ['  kk ', ' kllk', 'klllmk', 'kmmmk', ' kkk'];
    stamp(t, x, y, rows, { k: INK, l: kind === 'ore' ? c[3] : c[4], m: c[2] });
  }
}
/** Reared on the hind legs, wings flared and shovel up. */
function cricketAlert(beat) {
  const t = image(CW, CH), d = beat;
  tube(t, [[76, 70 + d, 6], [90, 62 + d, 4], [97, 80, 2]], VELVET_FAR); foot(t, 97, 81);
  tube(t, [[48, 60 + d, 5], [40, 68, 4], [34, 71, 3.5]], VELVET_FAR);
  shovel(t, 28, 70 + d, -0.2, true);
  abdomen(t, 58, 48 + d, true);
  part(t, [[38, 40 + d], [56, 46 + d], [72, 58 + d], [70, 74 + d], [58, 76 + d], [44, 66 + d], [34, 52 + d]], TAN, {});
  for (const y of [52, 60, 68]) line(t, [[36, y - 2 + d], [50, y + 2 + d], [68, y - 1 + d]], TAN[1]);
  shield(t, 42, 28 + d);
  tube(t, [[68, 68 + d, 6], [80, 56 + d, 6.5], [85, 54 + d, 4]], CHITIN);
  tube(t, [[84, 55 + d, 3.6], [79, 72, 2.8], [75, 82, 2.4]], VELVET); foot(t, 75, 82);
  tube(t, [[60, 70 + d, 5], [52, 77, 3.8], [51, 82, 2.6]], CHITIN); foot(t, 51, 82);
  cricketHead(t, 15, 17 + d, { alert: true, feel: beat ? FEEL.alert2 : FEEL.alert });
  tube(t, [[48, 54 + d, 6], [40, 64 + d, 4.8], [28 - beat, 61 - beat, 4]], CHITIN);
  shovel(t, 22 - beat, 58 - beat, beat ? 0.5 : 0.2);
  for (const [x, y, big] of [[6, 12, !beat], [78, 12, !!beat], [97, 32, !beat]]) sparkle(t, x, y, '#8fc4ff', big);
  return t;
}
/**
 * Digging what lies just ahead of the frame: 0 winds up with the shovel high and the head back,
 * 1 drives it down with the whole front of the body and throws chips.
 */
function cricketDig(strike) {
  const t = image(CW, CH);
  const d = strike ? 3 : -3; // front of the body
  const back = strike ? 1 : 0;
  // far legs braced
  tube(t, [[58, 66, 4.5], [55, 75, 3.5], [51, 81, 2.5]], VELVET_FAR); foot(t, 51, 81);
  tube(t, [[82, 60, 6], [97, 58, 4], [101, 80, 2]], VELVET_FAR); foot(t, 101, 81);
  tube(t, [[50, 64 + d, 5], [42, 72, 4], [36, 72, 3.5]], VELVET_FAR);
  shovel(t, strike ? 40 : 34, 70, strike ? 0.1 : -0.15, true);
  abdomen(t, 62, 44 - back, false);
  shield(t, strike ? 38 : 41, strike ? 41 : 32);
  tube(t, [[65, 68 + back, 5], [66, 76, 3.8], [61, 82, 2.6]], CHITIN); foot(t, 61, 82);
  tube(t, [[76, 66, 6], [87, 56 - back, 6.5], [94, 54 - back, 4]], CHITIN);
  tube(t, [[93, 55 - back, 3.6], [91, 70, 2.8], [88, 82, 2.4]], VELVET); foot(t, 88, 82);
  stamp(t, 84, 57, ['gg', 'g'], { g: CHITIN[4] });
  if (!strike) {
    cricketHead(t, 24, 27, { feel: FEEL.raise });
    tube(t, [[50, 62, 6], [34, 58, 4.8], [25, 42, 4]], CHITIN);
    shovel(t, 22, 34, 0.95);
    // the last chips falling
    shards(t, [[3, 73, 'small'], [11, 79, 'ore'], [2, 80, 'small']]);
  } else {
    cricketHead(t, 20, 40, { feel: FEEL.strike });
    tube(t, [[50, 68, 6], [42, 78, 4.5], [32, 72, 4]], CHITIN);
    shovel(t, 25, 69, -0.45);
    // the path the shovel took
    line(t, [[11, 27], [6, 33], [3, 41], [2, 49]], '#fff6c0');
    line(t, [[14, 30], [10, 35], [8, 41]], '#f4c884');
    shards(t, [[1, 58], [9, 49, 'ore'], [18, 45, 'small'], [1, 77, 'ore'], [6, 66, 'small'], [2, 46, 'small']]);
    sparkle(t, 5, 72, '#ffd04a', true); sparkle(t, 19, 54, '#ffd04a');
  }
  return t;
}
const lomborong = () => [
  cricketStand(), cricketStand({ sink: 1, feel: FEEL.sway }), cricketStand({ blink: true }),
  ...[0, 1, 2, 3].map((step) => cricketStand({ step, feel: step % 2 ? FEEL.sway : FEEL.calm })),
  cricketAlert(0), cricketAlert(1),
  cricketDig(false), cricketDig(true),
];

const WOOD = ['#4a2a24', '#7a4830', '#aa6c3c', '#d09658', '#f0c488'];
const METAL = ['#3c3c58', '#6a7090', '#a0aac4', '#d4dcec', '#ffffff'];
const MILK = ['#8890b4', '#c8d0e8', '#f0f2fa', '#ffffff', '#ffffff'];
/** A wooden pail floating in a ring of light, with milk pouring into it. */
function pail(t, x, y) {
  // handle
  line(t, [[x - 8, y], [x - 6, y - 7], [x, y - 9], [x + 6, y - 7], [x + 8, y]], INK);
  line(t, [[x - 7, y], [x - 5, y - 6], [x, y - 8], [x + 5, y - 6], [x + 7, y]], METAL[2]);
  part(t, [[x - 9, y], [x + 9, y], [x + 7, y + 13], [x - 7, y + 13]], WOOD, { sharp: true, hard: true, depth: [3, 2] });
  for (const i of [-3, 2]) line(t, [[x + i, y + 2], [x + i, y + 12]], WOOD[1]);
  for (const j of [3, 10]) { line(t, [[x - 8, y + j], [x + 7, y + j]], METAL[2]); line(t, [[x - 8, y + j + 1], [x + 7, y + j + 1]], METAL[1]); }
  part(t, ring(x, y, 9, 2.6), MILK, { hard: true, depth: [1, 1] });
}
/** Dashed glow ring: the sign that something is being held up by thought. */
function aura(t, x, y, rx, ry, phase = 0) {
  for (let i = 0; i < 40; i++) {
    if (((i + phase) % 5) > 2) continue;
    const a = (i / 40) * 6.283;
    t.set(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), i % 2 ? GLOW[2] : GLOW[3]);
  }
}
function drop(t, x, y) { stamp(t, x, y, [' k ', 'kwk', 'kwsk', ' kk'], { k: '#6a70a0', w: '#ffffff', s: MILK[1] }); }
function orb(t, x, y, r) {
  part(t, ring(x, y, r), GLOW, { depth: [2, 2], line: false });
  outline(t, maskOf(smooth(ring(x, y, r))), GLOW[0]);
  stamp(t, Math.round(x - r * 0.5), Math.round(y - r * 0.55), ['ww', 'w'], { w: '#ffffff' });
}

// =====================================================================
// TINGULIR
// =====================================================================
const HIDE = ['#18203c', '#24406a', '#346488', '#5290a4', '#94ccc8'];
const HIDE_FAR = ['#121830', '#1c2c4c', '#284464', '#284464', '#284464'];
const CREAM = ['#5a3c48', '#b89490', '#e8d0bc', '#fcecd4', '#fffaee'];
const HOOF = ['#1c1224', '#2e2238', '#4a3a54', '#6c5a74', '#9a8aa0'];
const VINE = ['#163c28', '#2a6a38', '#4a9c44', '#84cc54', '#d0f484'];
const HORN = ['#5a3828', '#a87850', '#deb880', '#f8e0a8', '#fff8e0'];

/** A long ringed horn that twists as it climbs. */
function spiralHorn(t, spine, far = false) {
  const ramp = far ? ['#3c2620', '#6e4c3c', '#987058', '#987058', '#987058'] : HORN;
  const m = tube(t, spine, ramp, { hard: true, depth: [1, 2] });
  const pts = curve(spine);
  let run = 0;
  pts.forEach(([x, y, w], i) => {
    if (i) run += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    if (run < 4.2 || w < 1.4) return;
    run = 0;
    const [dx, dy] = direction(pts, i);
    const a = [x - dy * w + dx * 1.5, y + dx * w + dy * 1.5], b = [x + dy * w - dx * 1.5, y - dx * w - dy * 1.5];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
    for (let k = 0; k <= n; k++) {
      const px = Math.floor(a[0] + ((b[0] - a[0]) * k) / n), py = Math.floor(a[1] + ((b[1] - a[1]) * k) / n);
      if (at(m, px, py)) { t.set(px, py, ramp[1]); if (at(m, px, py - 1) && !far) t.set(px, py - 1, ramp[3]); }
    }
  });
}
function cowTail(t, spine) {
  tube(t, spine, HIDE, { depth: [1, 1] });
  const [x, y] = spine[spine.length - 1];
  for (const [a, b] of [[-0.3, 9], [0.7, 10], [1.7, 9]]) {
    const P = (l, c) => [x + Math.cos(a) * l - Math.sin(a) * c, y + Math.sin(a) * l + Math.cos(a) * c];
    part(t, [[...P(-1, 0), 1], P(b * 0.5, -3), [...P(b, 0), 1], P(b * 0.5, 3)], VINE, { depth: [1, 1], hard: true });
    line(t, [P(1, 0), P(b * 0.6, 0)], VINE[3]);
  }
}
function cowBody(t, dy) {
  const P = (l) => l.map(([x, y, s]) => [x, y + dy, s]);
  part(t, P([[37, 46], [48, 41], [62, 45], [76, 43], [88, 46], [94, 57], [91, 68], [80, 71], [66, 67], [52, 72], [40, 68], [34, 58]]), HIDE, {
    depth: [3, 6], light: [P([[44, 45], [52, 43], [66, 47], [80, 45], [86, 49], [66, 51], [48, 49]])],
  });
  part(t, P([[42, 66], [52, 68], [66, 64], [80, 67], [68, 71], [52, 73]]), CREAM, { depth: [2, 2], line: false });
  // spiral whorls on flank and haunch, echoing the horns
  for (const [cx, cy, r] of [[80, 56, 6], [52, 57, 4.5]]) {
    let prev = null;
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.29, k = (r * i) / 40, q = [cx + Math.cos(a) * k, cy + dy + Math.sin(a) * k];
      if (prev) line(t, [prev, q], HIDE[4]);
      prev = q;
    }
  }
}
/** `knee` and `foot` are [x, y]; far legs are darker and stand a little higher. */
function cowLeg(t, hip, knee, foot, ramp) {
  const [footX, footY] = foot;
  tube(t, [[hip[0], hip[1], 4.6], [knee[0], knee[1], 3.2], [footX, footY - 5, 2.6]], ramp);
  tube(t, [[(knee[0] + footX) / 2, (knee[1] + footY - 5) / 2, 2.9], [footX, footY - 4, 2.8]], ramp === HIDE ? CREAM : ['#3c2838', '#6c5458', '#8c7470', '#8c7470', '#8c7470']);
  part(t, [[footX - 4, footY, 1], [footX - 3, footY - 5, 1], [footX + 3, footY - 5, 1], [footX + 4, footY, 1]], HOOF, { sharp: true, hard: true, depth: [1, 1] });
  t.set(footX - 1, footY - 2, INK); t.set(footX - 1, footY - 1, INK);
}
/** Ox head in profile, facing left. */
function oxHead(t, ox, oy, { alert = false, lit = false, blink = false }) {
  const P = (l) => l.map(([x, y, s]) => [x + ox, y + oy, s]);
  spiralHorn(t, [[ox + 18, oy + 5, 3], [ox + 14, oy - 5, 2.8], [ox + 8, oy - 11, 2.2], [ox + 9, oy - 19, 1.6], [ox + 13, oy - 23, 0.8]], true);
  part(t, P([[3, 20], [7, 13], [14, 6], [23, 3], [31, 7], [33, 16], [28, 23], [20, 25], [13, 30], [5, 31], [1, 27]]), HIDE, { light: [P([[10, 11], [16, 6], [24, 5], [18, 9], [12, 14]])] });
  part(t, P([[0, 24], [4, 19], [11, 20], [15, 25], [13, 31], [5, 32], [1, 29]]), CREAM, { depth: [2, 2] });
  stamp(t, ox + 2, oy + 23, [' kk', 'kkk', ' k'], { k: '#3c2030' });
  if (alert) stamp(t, ox + 3, oy + 29, ['kkkkkk', ' kppk'], { k: INK, p: '#e28a90' });
  else line(t, P([[3, 29], [7, 30], [10, 29], [11, 27]]), CREAM[0]);
  // the pale blaze down the brow
  part(t, P([[18, 4], [22, 5], [18, 9], [13, 15], [8, 19], [10, 13], [14, 7]]), CREAM, { line: false, depth: [1, 1] });
  if (blink) stamp(t, ox + 15, oy + 15, ['k       k', ' kk   kk', '   kkk'], { k: INK });
  else eye(t, ox + 19, oy + 15, 4, alert ? 5 : 4, lit ? GLOW : ['#1c5a6c', '#2e96a8', '#58ccd0', '#a8f4e8', '#ffffff']);
  if (alert) { line(t, P([[13, 8], [18, 7], [24, 10]]), INK); line(t, P([[13, 9], [18, 8], [24, 11]]), INK); }
  else line(t, P([[14, 9], [18, 8], [23, 10]]), HIDE[4]);
  // near horn: up, out and back in a lyre curve
  spiralHorn(t, [[ox + 24, oy + 6, 3.6], [ox + 28, oy - 5, 3.3], [ox + 38, oy - 10, 2.7], [ox + 40, oy - 18, 2], [ox + 35, oy - 24, 0.9]]);
  // near ear, out to the side and back
  part(t, P([[27, 12, 1], [35, 9], [43, 13, 1], [35, 18], [28, 17]]), HIDE, {});
  part(t, P([[31, 13], [36, 12], [40, 13], [35, 15]]), PINK, { line: false, depth: [1, 1] });
}
/** A diagonal walk: the near foreleg moves with the far hind leg. */
const STRIDE = [[-6, 0], [0, 0], [6, 0], [0, 4]];
const TAILS = {
  rest: [[90, 50, 3], [99, 56, 2.2], [101, 68, 1.6], [99, 72, 1.2]],
  swing: [[90, 50, 3], [100, 56, 2.2], [103, 67, 1.6], [101, 72, 1.2]],
  up: [[90, 50, 3], [101, 42, 2.2], [103, 29, 1.6], [96, 23, 1.2]],
  flick: [[90, 50, 3], [103, 44, 2.2], [103, 31, 1.6], [99, 26, 1.2]],
};
/** Everything above the legs, plus the legs: `d` is how far the body has sunk. */
function cow({ d = 0, step = null, head, tail = TAILS.rest }) {
  const t = image(CW, CH);
  const walking = step !== null;
  const [ax, ay] = walking ? STRIDE[step] : [0, 0];
  const [bx, by] = walking ? STRIDE[(step + 2) % 4] : [0, 0];
  const half = (v) => Math.round(v / 2);
  cowTail(t, tail.map(([x, y, w]) => [x, y + d, w]));
  cowLeg(t, [50, 62 + d], [52 + half(bx), 72 - half(by)], [51 + bx, 83 - by], HIDE_FAR);
  cowLeg(t, [84, 60 + d], [90 + half(ax), 72 - half(ay)], [88 + ax, 83 - ay], HIDE_FAR);
  const trunk = image(CW, CH);
  cowBody(trunk, 0);
  t.paste(trunk, 0, d);
  cowLeg(t, [42, 62 + d], [40 + half(ax), 73 - half(ay)], [40 + ax, 85 - ay], HIDE);
  cowLeg(t, [76, 60 + d], [80 + half(bx), 74 - half(by)], [76 + bx, 85 - by], HIDE);
  // neck, with the cream of the throat kept inside it
  const { x: hx, y } = head, hy = y + d;
  const neck = part(t, [[hx + 17, hy + 6], [hx + 30, hy + 10], [54, 45 + d], [50, 66 + d], [38, 66 + d], [34, 56 + d], [hx + 15, hy + 28]], HIDE, {});
  part(t, [[hx + 6, hy + 24], [hx + 21, hy + 24], [39, 58 + d], [45, 70 + d], [28, 70 + d], [hx + 8, hy + 36]], CREAM, { clip: neck, line: false, depth: [2, 2] });
  oxHead(t, hx, hy, head);
  return { t, lx: hx + 25, ly: hy - 14 };
}
/** Standing or walking with the small thought-light bobbing between the horns. */
function cowStand({ d = 0, step = null, blink = false, bob = 0, tail } = {}) {
  const { t, lx, ly } = cow({ d: step === null ? d : step % 2 ? -1 : 0, step, tail, head: { x: 13, y: 33, blink } });
  orb(t, lx, ly + bob, 3.5);
  sparkle(t, lx + 8, ly - 3 + bob, GLOW[2]); sparkle(t, lx - 8, ly + 1 + bob, GLOW[2]);
  return t;
}
function cowAlert(beat) {
  const { t, lx, ly } = cow({ d: beat, tail: beat ? TAILS.flick : TAILS.up, head: { x: 14, y: 27, alert: true, lit: true } });
  orb(t, lx, ly, beat ? 6 : 5);
  aura(t, lx, ly, beat ? 11 : 9, beat ? 10 : 9, beat ? 3 : 1);
  for (const [x, y, big] of [[8, 14, !beat], [73, 16, !!beat], [84, 34, !beat]]) sparkle(t, x, y, GLOW[2], big);
  return t;
}
/** Milking by thought: the light swells as the pail rises, and dims a little as it dips. */
function cowMilk(dip) {
  const { t, lx, ly } = cow({ tail: dip ? TAILS.swing : TAILS.rest, head: { x: 19, y: dip ? 28 : 27, lit: true } });
  orb(t, lx, ly, dip ? 4.5 : 6);
  aura(t, lx, ly, dip ? 8 : 11, dip ? 8 : 10, dip ? 3 : 0);
  const y = dip ? 68 : 62;
  pail(t, 12, y);
  aura(t, 12, y + 6, 11, 11, dip ? 2 : 0);
  for (const [x, at_] of dip ? [[9, 47], [12, 56]] : [[11, 38], [8, 47]]) drop(t, x, at_);
  if (dip) for (const [x, i] of [[3, 62], [19, 61]]) stamp(t, x, i, ['w ', ' w'], { w: '#ffffff' }); // splash
  // a thread of light from the horns down to the pail
  for (const [x, sy] of dip ? [[34, 24], [24, 32], [14, 40], [3, 56]] : [[39, 19], [29, 27], [19, 33], [6, 40]]) sparkle(t, x, sy, GLOW[2]);
  return t;
}
const tingulir = () => [
  cowStand(), cowStand({ d: 1 }), cowStand({ blink: true }),
  ...[0, 1, 2, 3].map((step) => cowStand({ step, bob: step % 2 ? -1 : 0, tail: step < 2 ? TAILS.rest : TAILS.swing })),
  cowAlert(0), cowAlert(1),
  cowMilk(false), cowMilk(true),
];

// ---------- game sheets ----------
function strip(frames) {
  const sheet = image(CW * frames.length, CH);
  frames.forEach((frame, i) => sheet.paste(frame, i * CW, 0));
  return sheet;
}
/** One row of 112x88 frames: idle (2), blink, walking (4), alert (2), working (2). */
export const creatureSheets = () => ({ lomborong: strip(lomborong()), tingulir: strip(tingulir()) });
