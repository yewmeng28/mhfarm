// Original monsters drawing on Southeast Asian folklore and wildlife:
// Tengguli (Sunda pangolin) and Nawabulan (a shy moon serpent, after naga and Bakunawa tales).
// Drawn from code. No reference images, and no Capcom designs.
const INK = '#2b1f33';
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const CW = 112, CH = 88; // one game frame

// ---------- canvas ----------
function image(w, h) {
  const d = new Uint8Array(w * h * 4);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const im = {
    w, h, d,
    set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (inside(x, y)) d.set([...rgb(c), 255], (y * w + x) * 4); },
    has: (x, y) => inside(x, y) && d[(y * w + x) * 4 + 3] > 0,
    paste(s, ox, oy) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++)
        if (s.has(x, y) && inside(ox + x, oy + y)) d.set(s.d.subarray((y * s.w + x) * 4, (y * s.w + x) * 4 + 4), ((oy + y) * w + ox + x) * 4);
    },
    shade(cx, cy, rx, ry) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const r = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (r > 1 || !inside(x, y) || (r > 0.75 && (x + y) % 2)) continue;
        const i = (y * w + x) * 4; d[i] *= 0.64; d[i + 1] *= 0.71; d[i + 2] *= 0.85;
      }
    },
  };
  return im;
}

// ---------- shapes ----------
/** Closed Catmull-Rom curve through the points; a third value of 1 keeps that corner sharp. */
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
/**
 * One part in flat village-style clusters: mid tone, a shadow band on the lower right,
 * a light band on the upper left, then hand placed patches. No dithering.
 * ramp = [outline, shadow, mid, light, highlight].
 */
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
    for (let k = 0; k <= n; k++) t.set(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, c);
  }
}
const ring = (x, y, r, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * r, y + Math.sin((i / n) * 6.283) * r]);
const IVORY = ['#6b4a44', '#b89a78', '#e8d5a8', '#fbefcb', '#fffbea'];
function claw(t, base, mid, tip, w, ramp = IVORY) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], l = Math.hypot(dx, dy) || 1;
  const nx = (-dy / l) * w * 0.5, ny = (dx / l) * w * 0.5;
  part(t, [[base[0] + nx, base[1] + ny, 1], [mid[0] + nx * 0.7, mid[1] + ny * 0.7], [tip[0], tip[1], 1], [mid[0] - nx * 0.7, mid[1] - ny * 0.7], [base[0] - nx, base[1] - ny, 1]], ramp, { depth: [1, 1] });
}
/** Points along a curve through [x, y, halfWidth] control points. */
function curve(spine, steps = 20) {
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
/** Outline of a tapering tube. s = +1 and -1 are its two sides. */
const side = (pts, s, k = 1) => pts.map(([x, y, w], i) => {
  const [dx, dy] = direction(pts, i);
  return [x - dy * w * s * k, y + dx * w * s * k];
});

// =====================================================================
// TENGGULI: overlapping mahogany scales tipped with amber, a crest of set amber and an amber tail club
// =====================================================================
const PLATE = ['#22102a', '#43193a', '#6c2a42', '#96424a', '#e39a72'];
const AMBER = ['#6e2416', '#c65c14', '#ff9d1e', '#ffd04a', '#fff6c0'];
const CREAM = ['#5a3048', '#c08c84', '#ecc9a8', '#fce6c8', '#fff8e8'];
const CREAM_FAR = ['#3c2138', '#7c5464', '#a47874', '#a47874', '#a47874'];

/**
 * One pointed scale lying along (dx, dy), its free end towards the tail. A light rim runs round
 * the point, a shadow falls behind it, and the very tip is amber.
 */
function scale(t, x, y, dx, dy, len, wide, within) {
  const P = (along, across) => [x + dx * along * len - dy * across * wide, y + dy * along * len + dx * across * wide];
  const m = maskOf([P(-0.5, -0.5), P(0.12, -0.52), P(0.42, -0.3), P(0.66, 0), P(0.42, 0.3), P(0.12, 0.52), P(-0.5, 0.5)]);
  const sx = Math.round(dx * 2), sy = Math.round(dy * 2) + 1;
  for (let py = 0; py < CH; py++) for (let px = 0; px < CW; px++)
    if (!at(m, px, py) && at(m, px - sx, py - sy) && at(within, px, py)) t.set(px, py, PLATE[0]);
  const inside = (px, py, d) => at(m, px + d, py) && at(m, px - d, py) && at(m, px, py + d) && at(m, px, py - d);
  for (let py = 0; py < CH; py++) for (let px = 0; px < CW; px++) {
    if (!at(m, px, py) || !at(within, px, py)) continue; // nothing pokes out past the outline
    const along = ((px + 0.5 - x) * dx + (py + 0.5 - y) * dy) / len, across = (-(px + 0.5 - x) * dy + (py + 0.5 - y) * dx) / wide;
    const free = along > -0.1; // the end that shows; the root is hidden by the row in front
    let c = across > 0.14 ? PLATE[2] : PLATE[3];
    if (free && !inside(px, py, 2)) c = PLATE[4];
    if (along > 0.4) c = across < 0 ? AMBER[3] : AMBER[2];
    if (free && !inside(px, py, 1)) c = PLATE[0];
    t.set(px, py, c);
  }
}
/**
 * Rows of scales over the roots of any spikes. Spine runs from the neck to the tail tip. `within`
 * keeps them on a limb, with no edge of their own.
 */
function armour(t, spine, spikes = [], within) {
  const pts = curve(spine);
  const body = part(t, [...side(pts, -1), ...side(pts, 1).reverse()], PLATE, { sharp: true, line: false, clip: within });
  const size = (w) => Math.max(8, Math.min(15, w * 0.9));
  const stops = [];
  let travelled = 99;
  for (let i = 0; i < pts.length; i++) {
    if (i) travelled += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (travelled >= size(pts[i][2]) * 0.72) { stops.push(i); travelled = 0; }
  }
  if (!within) outline(t, body, INK);
  for (const spike of spikes) crest(t, body, spike);
  for (let r = stops.length - 1; r >= 0; r--) { // tail first, so each row lies over the one behind
    const i = stops[r], [x, y, w] = pts[i], [dx, dy] = direction(pts, i);
    const len = size(w), wide = len * 0.78;
    // alternate rows are offset by half a scale, like roof tiles
    const count = Math.max(1, Math.round((w * 2) / wide) - (r % 2));
    for (let c = count - 1; c >= 0; c--) { // and belly first, so upper ones lie over lower
      const offset = count === 1 ? 0 : (c / (count - 1)) * 2 - 1;
      const s = offset * (1 - (wide * 0.42) / w);
      scale(t, x - dy * s * w, y + dx * s * w, dx, dy, len, wide, body);
    }
  }
  return body;
}
/** A blade of set honey: two facets, a bright core and a white glint. */
function blade(t, x, y, angle, len, wide) {
  const ax = Math.cos(angle), ay = Math.sin(angle);
  const P = (along, across) => [x + ax * along - ay * across, y + ay * along + ax * across];
  const pts = [[...P(-3, -wide / 2), 1], P(len * 0.45, -wide * 0.55), [...P(len, wide * 0.12), 1], P(len * 0.5, wide * 0.55), [...P(-3, wide / 2), 1]];
  const m = part(t, pts, AMBER, { depth: [2, 2], hard: true });
  const facet = maskOf([P(-2, -1), P(len - 2, wide * 0.1), P(-2, wide / 2 - 1)]);
  for (let py = 0; py < CH; py++) for (let px = 0; px < CW; px++) if (at(facet, px, py) && at(m, px, py)) t.set(px, py, AMBER[1]);
  line(t, [P(0, -1), P(len * 0.65, 0)].map((p) => p.map(Math.round)), AMBER[3]);
  const g = P(len * 0.45, -wide * 0.22).map(Math.round);
  t.set(g[0], g[1], AMBER[4]); t.set(g[0] + 1, g[1], AMBER[4]); t.set(g[0], g[1] + 1, AMBER[4]);
}
/**
 * A spike grown from the armour itself: plate-dark at the root, turning to amber, and
 * outlined only where it stands clear of the back, so that no line cuts it off from the body.
 */
function crest(t, body, [x, y, angle, len, wide]) {
  const ax = Math.cos(angle), ay = Math.sin(angle);
  let d = 0;
  while (d < len && at(body, Math.round(x + ax * d), Math.round(y + ay * d))) d++;
  const ex = x + ax * (d - 1), ey = y + ay * (d - 1), shown = Math.max(9, len - d + 1);
  const P = (along, across) => [ex + ax * along - ay * across, ey + ay * along + ax * across];
  const half = wide * 0.5;
  // flared foot, straight sides, sharp tip
  const spike = maskOf([P(-5, -half - 3), P(0, -half - 0.5), P(shown * 0.5, -half * 0.65), P(shown, 0), P(shown * 0.5, half * 0.65), P(0, half + 0.5), P(-5, half + 3)]);
  for (let py = 0; py < CH; py++) for (let px = 0; px < CW; px++) {
    if (!at(spike, px, py)) continue;
    const along = (px + 0.5 - ex) * ax + (py + 0.5 - ey) * ay;
    const across = -(px + 0.5 - ex) * ay + (py + 0.5 - ey) * ax;
    // a ragged, scale-shaped edge where dark plate gives way to amber
    const root = 2 + Math.abs(((Math.round(across) % 4) + 4) % 4 - 2);
    const lit = across < 0;
    if (along < root) t.set(px, py, PLATE[lit ? 2 : 1]);
    else t.set(px, py, along < root + 1.2 ? AMBER[1] : lit ? AMBER[3] : AMBER[2]);
  }
  for (let py = 0; py < CH; py++) for (let px = 0; px < CW; px++) {
    if (at(spike, px, py) || at(body, px, py)) continue;
    if (at(spike, px + 1, py) || at(spike, px - 1, py) || at(spike, px, py + 1) || at(spike, px, py - 1)) t.set(px, py, INK);
  }
  const g = P(shown * 0.55, -half * 0.25).map(Math.round);
  t.set(g[0], g[1], AMBER[4]); t.set(g[0], g[1] + 1, AMBER[4]);
}
/** The tail ends in a club of hardened honey. */
function club(t, x, y, r, angle) {
  for (const a of [-1.15, 0, 1.15]) blade(t, x + Math.cos(angle + a) * r * 0.5, y + Math.sin(angle + a) * r * 0.5, angle + a, r * 1.05, r * 0.9);
  part(t, ring(x, y, r, 8), AMBER, {
    hard: true, depth: [3, 3],
    light: [[[x - r * 0.75, y - r * 0.2], [x - r * 0.2, y - r * 0.75], [x + r * 0.3, y - r * 0.55], [x - r * 0.3, y + r * 0.1]]],
  });
  stamp(t, Math.round(x - r * 0.45), Math.round(y - r * 0.5), ['gg', 'g'], { g: AMBER[4] });
}
function comb(t, x, y) {
  part(t, [[x, y + 3], [x + 3, y], [x + 11, y - 1], [x + 14, y + 2], [x + 12, y + 6], [x + 3, y + 6]], AMBER, { hard: true });
  for (const [i, j] of [[3, 1], [8, 1], [5, 4], [10, 4]]) stamp(t, x + i, y + j, ['oo'], { o: AMBER[1] });
}
function toes(t, x, y, n, w = 2.6) {
  for (let i = 0; i < n; i++) claw(t, [x + i * 5, y], [x - 3 + i * 5, y], [x - 4 + i * 5, y + 4], w);
}
/** A long narrow face in strict profile, facing left, with scales over the crown. */
function pangolinHead(t, ox, oy, alert, blink = false) {
  const P = (list) => list.map(([x, y, s]) => [x + ox, y + oy, s]);
  if (alert) {
    part(t, P([[4, 22], [15, 22], [26, 18], [28, 25], [17, 27], [8, 26]]), CREAM, { depth: [1, 2] });
    part(t, P([[4, 19, 1], [21, 15, 1], [22, 20], [7, 23]]), ['#200d22', '#4a1830', '#6a2038', '#6a2038', '#6a2038'], { depth: [1, 1] });
    line(t, P([[17, 20], [9, 21], [3, 22], [-1, 26], [0, 30]]), '#f0708a');
  }
  const skull = part(t, P([[0, 18], [3, 15], [11, 13], [19, 8], [28, 6], [35, 10], [36, 18], [27, 21], [14, 21], [3, 22]]), CREAM, { depth: [2, 3], light: [P([[3, 16], [11, 14], [18, 9], [15, 14], [8, 17]])] });
  // the dark stripe through the eye
  part(t, P([[10, 15, 1], [17, 11], [25, 11], [31, 14, 1], [24, 16], [15, 17]]), ['#3a1830', '#5c2740', '#5c2740', '#5c2740', '#5c2740'], { line: false, depth: [1, 1] });
  for (const [x, y, len] of [[34, 12, 11], [31, 7, 11], [23, 7, 10]]) scale(t, ox + x, oy + y, 0.96, 0.28, len, len * 0.76, skull);
  stamp(t, ox + 1, oy + 17, [' nn', 'nhnn', ' nn'], { n: '#321c30', h: '#9a7088' });
  if (!alert && blink) stamp(t, ox + 16, oy + 13, ['c   c', ' ccc'], { c: CREAM[3] });
  else {
    stamp(t, ox + 16, oy + 11, [' kkk', 'kwyyk', 'kyyyk', ' kkk'], { k: INK, y: '#ffd04a', w: '#ffffff' });
    if (alert) line(t, P([[15, 9], [20, 11]]), INK);
  }
  if (!alert) line(t, P([[5, 20], [14, 18]]), CREAM[0]);
  // a small round ear behind the eye
  part(t, P([[25, 18, 1], [28, 13], [31, 12, 1], [30, 17], [28, 19]]), CREAM_FAR, { depth: [1, 1] });
}
/**
 * One leg from hip to foot. The foot swings `dx` forwards or back and lifts by `lift`,
 * while the hip stays under the armour.
 */
function leg(t, hip, dx, lift, far) {
  const foot = hip + dx, floor = 84 - lift - (far ? 2 : 0), ramp = far ? CREAM_FAR : CREAM;
  const limb = part(t, [[hip - 6, 52], [hip + 7, 52], [foot + 5, floor - 8], [foot + 4, floor], [foot - 9, floor], [foot - 9, floor - 4], [foot - 4, floor - 8]], ramp, {});
  if (!far) armour(t, [[hip, 53, 6], [hip + dx * 0.25, 63, 8], [hip + dx * 0.55, 72 - lift, 3]], [], limb);
  toes(t, foot - 5, floor - 3, far ? 2 : 3);
}
/** A diagonal walk: the near foreleg moves with the far hind leg. [swing, lift] per step. */
const GAIT = [[-6, 0], [0, 0], [6, 0], [0, 4]];

/** `step` is null while standing and feeding, or 0 to 3 through a stride. */
function pangolin(alert, step = null, blink = false) {
  const t = image(CW, CH);
  if (!alert) {
    const walking = step !== null;
    const [ax, ay] = walking ? GAIT[step] : [0, 0];
    const [bx, by] = walking ? GAIT[(step + 2) % 4] : [0, 0];
    // the body rises as the legs pass each other
    const rise = walking && step % 2 ? 1 : 0;
    const belly = image(CW, CH), body = image(CW, CH);
    // a shallow belly that stays between the legs' tops
    part(belly, [[30, 55], [42, 60], [56, 64], [70, 63], [79, 58], [76, 67], [60, 70], [44, 68], [32, 63]], CREAM, {});
    armour(body, [[29, 53, 4], [40, 45, 15], [56, 44, 20], [72, 50, 17], [83, 61, 11], [91, 71, 8], [98, 75, 5]],
      [[36, 36, -1.95, 13, 10], [49, 27, -1.55, 17, 13], [63, 27, -1.15, 18, 14], [76, 36, -0.75, 16, 12], [85, 50, -0.45, 12, 9]]);
    club(body, 101, 72 - (walking && step % 2 ? 3 : 0), 8, -0.55);

    leg(t, 48, bx, by, true);
    leg(t, 80, ax, ay, true);
    t.paste(belly, 0, -rise);
    leg(t, 68, bx, by, false);
    leg(t, 36, ax, ay, false);
    // the legs come out from under the scales
    t.paste(body, 0, -rise);
    const head = image(CW, CH);
    pangolinHead(head, 4, walking ? 40 : 44, false, blink);
    t.paste(head, 0, -rise);
    if (!walking) {
      comb(t, 1, 80);
      line(t, [[6, 65], [3, 68], [3, 73], [6, 76], [8, 80]], '#f0708a');
      line(t, [[5, 65], [2, 68], [2, 74], [5, 77], [7, 80]], '#8a2f4c');
    }
  } else {
    // reared, club raised over its back
    part(t, [[62, 62], [76, 62], [78, 76], [80, 83], [64, 84], [66, 74]], CREAM_FAR, {});
    toes(t, 66, 82, 3);
    part(t, [[40, 38], [50, 44], [40, 49], [31, 46], [30, 41]], CREAM_FAR, {});
    claw(t, [32, 44], [26, 42], [24, 48], 3);
    part(t, [[34, 26], [48, 30], [62, 46], [62, 66], [50, 70], [40, 60], [34, 42]], CREAM, {});
    armour(t, [[34, 22, 8], [50, 30, 14], [64, 42, 17], [70, 58, 15], [80, 70, 9], [92, 70, 7], [101, 60, 6], [103, 43, 5], [101, 28, 4]],
      [[47, 21, -1.75, 14, 11], [60, 27, -1.15, 17, 13], [72, 38, -0.7, 18, 13], [80, 52, -0.25, 15, 11], [84, 66, 0.15, 12, 9]]);
    club(t, 95, 19, 9, -2.3);
    const haunch = part(t, [[48, 60], [62, 60], [65, 72], [59, 78], [60, 83], [42, 85], [42, 79], [54, 75]], CREAM, {});
    armour(t, [[50, 53, 6], [56, 63, 10], [57, 74, 5]], [], haunch);
    toes(t, 45, 82, 3, 3);
    const arm = part(t, [[44, 38], [54, 46], [44, 56], [32, 58], [20, 54], [20, 46], [32, 46]], CREAM, {});
    armour(t, [[49, 40, 7], [42, 48, 8], [34, 52, 4]], [], arm);
    for (const [x, y] of [[21, 48], [22, 52], [26, 55]]) claw(t, [x, y], [x - 9, y - 3], [x - 11, y + 6], 3.8);
    pangolinHead(t, 8, 8, true);
    for (const [x, y] of [[108, 5], [80, 5], [108, 31]]) stamp(t, x, y, [' g ', 'ggg', ' g '], { g: AMBER[3] });
  }
  return t;
}

// =====================================================================
// NAWABULAN
// =====================================================================
const SERPENT = ['#26103c', '#4a1e62', '#7a2f80', '#ac4890', '#e682a8'];
const BELLY = ['#7a3c58', '#c98a78', '#f0c896', '#ffe6b8', '#fff6dc'];
const PEARL = ['#5a6296', '#a4b4d8', '#e6eef4', '#fffaea', '#ffffff'];
const CORAL = ['#6c1f3c', '#b33c46', '#ea6648', '#ff9c5c', '#ffd488'];

/** A clean tapering coil with a few scale arcs and, where asked, a smooth throat band. */
function tube(t, spine, o = {}) {
  const pts = curve(spine, 16);
  const m = part(t, [...side(pts, -1), ...side(pts, 1).reverse()], SERPENT, { sharp: true, line: false, depth: [2, 4] });
  if (o.belly) {
    const end = Math.round(pts.length * (o.to ?? 1));
    const edge = side(pts, o.belly, 1).slice(0, end), inner = side(pts, o.belly, 0.25).slice(0, end);
    const bm = maskOf([...edge, ...[...inner].reverse()]);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++)
      if (at(bm, x, y) && at(m, x, y)) t.set(x, y, at(bm, x + 1, y + 2) ? BELLY[2] : BELLY[1]);
    let run = 0;
    pts.forEach((p, i) => {
      if (i) run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      if (run < 8 || i >= end) return;
      run = 0;
      const a = inner[i], b = edge[i], mx = (a[0] + b[0]) / 2 + direction(pts, i)[0] * 2, my = (a[1] + b[1]) / 2 + direction(pts, i)[1] * 2;
      for (const [x, y] of [a, [mx, my]].map((q) => q.map(Math.floor))) if (at(bm, x, y)) t.set(x, y, BELLY[1]);
      line(t, [a, [mx, my]].map((q) => q.map(Math.floor)), BELLY[1]);
    });
  }
  // sparse scales: small arcs in pairs along the flank
  let run = 0, k = 0;
  pts.forEach(([x, y, w], i) => {
    if (i) run += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
    if (run < 7 || w < 6) return;
    run = 0; k++;
    const [dx, dy] = direction(pts, i), s = (o.belly ? -o.belly : 1) * (k % 2 ? 0.45 : 0.05) * w;
    const sx = Math.round(x - dy * s), sy = Math.round(y + dx * s);
    for (const [px, py, c] of [[sx - 1, sy, SERPENT[3]], [sx, sy + 1, SERPENT[3]], [sx + 1, sy + 1, SERPENT[3]], [sx + 2, sy, SERPENT[3]]]) if (at(m, px, py)) t.set(px, py, c);
  });
  outline(t, m, INK);
}
/** A crescent fin: two horns joined by a webbed hollow. */
function crescent(t, x, y, r, ang) {
  const R = (px, py) => [x + px * Math.cos(ang) - py * Math.sin(ang), y + px * Math.sin(ang) + py * Math.cos(ang)];
  part(t, [[...R(-r * 0.45, 2), 1], R(-r, -r * 0.55), [...R(-r * 0.6, -r * 1.35), 1], R(-r * 0.4, -r * 0.6), R(0, -r * 0.4), R(r * 0.55, -r * 0.75), [...R(r * 1.1, -r * 1.45), 1], R(r * 1.05, -r * 0.4), [...R(r * 0.45, 2), 1]], CORAL, { depth: [1, 2] });
  line(t, [R(0, 0), R(-r * 0.55, -r * 0.9)].map((p) => p.map(Math.round)), CORAL[3]);
  line(t, [R(1, 0), R(r * 0.8, -r * 0.95)].map((p) => p.map(Math.round)), CORAL[3]);
}
function moonPearl(t, x, y, r) {
  part(t, ring(x, y, r, 12), PEARL, {
    depth: [3, 3], hard: true,
    glint: [[[x - r * 0.65, y - r * 0.15], [x - r * 0.5, y - r * 0.6], [x - r * 0.05, y - r * 0.65], [x - r * 0.3, y - r * 0.25]]],
  });
  for (const [i, j] of [[2, 1], [3, 0], [0, 3], [-3, 2]]) t.set(x + i, y + j, PEARL[1]); // moon craters
}
/** A forelimb whose three fingers close over the front of the pearl. */
function hand(t, arm, palm, fingers) {
  tube(t, [[...arm, 4.5], [(arm[0] + palm[0]) / 2 + 2, (arm[1] + palm[1]) / 2 + 2, 3.5], [...palm, 3.5]]);
  for (const [a, b] of fingers) {
    claw(t, palm, a, b, 4.6, SERPENT);
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    claw(t, [b[0] - (dx / l), b[1] - (dy / l)], [b[0] + (dx / l), b[1] + (dy / l)], [b[0] + (dx / l) * 4, b[1] + (dy / l) * 4 + 1], 2.4);
  }
}
function serpentHead(t, ox, oy, alert, blink = false) {
  const P = (list) => list.map(([x, y, s]) => [x + ox, y + oy, s]);
  crescent(t, ox + 32, oy + 9, 8, 0.85);
  crescent(t, ox + 33, oy + 19, 6, 1.9);
  if (alert) {
    // jaws hinged under the eye and open towards the front, so the gape shows in outline
    const gape = ['#1c0a1f', '#45102c', '#66193a', '#8c2a48', '#8c2a48'];
    part(t, P([[8, 18, 1], [27, 18], [29, 23], [22, 28], [12, 29, 1], [14, 25], [13, 21]]), gape, { line: false });
    const jaw = part(t, P([[25, 19], [33, 17], [35, 23], [28, 29], [18, 33], [8, 33], [4, 30, 1], [8, 28], [18, 26]]), SERPENT, {});
    part(t, P([[5, 31], [14, 31], [24, 28], [34, 22], [31, 29], [20, 34], [8, 34]]), BELLY, { clip: jaw, line: false });
    // forked tongue lying along the lower jaw and lifting at the tip
    line(t, P([[23, 25], [18, 27], [12, 27], [7, 25]]), CORAL[2]);
    line(t, P([[23, 26], [18, 28], [12, 28]]), CORAL[1]);
    line(t, P([[7, 25], [3, 25]]), CORAL[2]);
    line(t, P([[7, 25], [5, 22]]), CORAL[2]);
    part(t, P([[0, 15], [3, 11], [12, 9], [17, 4], [26, 1], [33, 5], [36, 13], [32, 19], [26, 20], [16, 18], [5, 19], [1, 18]]), SERPENT, { light: [P([[4, 12], [13, 10], [19, 4], [27, 3], [18, 9], [12, 13]])] });
    const fang = { k: INK, w: IVORY[4], s: IVORY[2] };
    stamp(t, ox + 5, oy + 19, ['kwwsk', 'kwwsk', 'kwsk', ' kwk', '  k'], fang);
    stamp(t, ox + 8, oy + 24, [' k', 'kwk', 'kwsk', 'kwwsk'], fang);
    stamp(t, ox + 13, oy + 19, ['www  www', ' w    w'], { w: IVORY[3] });
    stamp(t, ox + 18, oy + 7, ['kkk', ' kkkkkk', ' kyywyk', '  yykk', '   kk'], { k: '#14081e', y: '#ffd24a', w: '#fffbe0' });
  } else {
    part(t, P([[3, 22], [13, 21], [28, 19], [33, 22], [27, 28], [14, 28], [6, 27]]), SERPENT, {});
    part(t, P([[0, 20], [3, 15], [12, 13], [17, 8], [26, 6], [33, 9], [36, 17], [31, 22], [22, 22], [12, 23], [3, 24]]), SERPENT, { light: [P([[4, 16], [13, 14], [19, 9], [27, 8], [19, 13], [12, 17]])] });
    line(t, P([[3, 23], [10, 22], [20, 21], [25, 19]]), SERPENT[0]);
    stamp(t, ox + 5, oy + 22, ['w   w   w'], { w: IVORY[3] });
    // relaxed but awake: a heavy lid over an open eye
    if (blink) stamp(t, ox + 18, oy + 13, ['k    k', ' kkkk'], { k: '#14081e' });
    else stamp(t, ox + 18, oy + 11, [' kkkk ', 'kyywyk', ' yykk ', '  kk  '], { k: '#14081e', y: '#ffd24a', w: '#fffbe0' });
    line(t, P([[17, 9], [21, 8], [25, 10]]), SERPENT[4]);
  }
  claw(t, [ox + 7, oy + (alert ? 13 : 16)], [ox - 1, oy + (alert ? 7 : 10)], [ox + 3, oy + (alert ? -3 : 0)], 5, PEARL);
  t.set(ox + 3, oy + (alert ? 15 : 19), '#14081e'); t.set(ox + 4, oy + (alert ? 14 : 18), '#14081e');
  const b = alert ? [[4, 16], [-2, 17], [-7, 14], [-8, 9]] : [[10, 20], [7, 27], [1, 30], [-3, 27]];
  line(t, P(b), CORAL[3]);
  line(t, P(b.map(([x, y]) => [x, y + 1])), CORAL[1]);
}

/** On land: neck, then a heavy body resting along the ground, then the tail. */
function serpentLand(alert, blink = false) {
  const t = image(CW, CH);
  if (!alert) {
    crescent(t, 98, 47, 11, 0.2);
    for (const [x, y, r, a] of [[65, 66, 6, -0.3], [76, 63, 7, 0.1], [87, 67, 6, 0.6], [47, 47, 6, 0.6], [52, 61, 6, 1.35]]) crescent(t, x, y, r, a);
    tube(t, [[34, 50, 7], [44, 55, 7.5], [45, 66, 8.5], [49, 75, 9], [60, 76, 9], [70, 73, 10.5], [80, 73, 10.5], [89, 76, 8.5], [98, 79, 6], [105, 72, 4.5], [102, 62, 3.5], [98, 49, 2.5]], { belly: 1, to: 0.3 });
    // chin resting on the pearl, a hand curled round each side of it
    moonPearl(t, 22, 71, 11);
    serpentHead(t, 5, 34, false, blink);
    hand(t, [45, 72], [36, 80], [[[31, 74], [30, 68]], [[28, 81], [23, 79]]]);
    hand(t, [14, 82], [9, 80], [[[9, 73], [13, 68]], [[11, 79], [15, 76]]]);
  } else {
    crescent(t, 98, 35, 12, 0.25);
    for (const [x, y, r, a] of [[68, 66, 6, -0.3], [80, 63, 7, 0.15], [90, 68, 6, 0.6], [58, 22, 7, 1.0], [65, 36, 8, 1.4], [62, 51, 7, 2.0]]) crescent(t, x, y, r, a);
    tube(t, [[45, 25, 7], [57, 34, 7.5], [57, 49, 8], [47, 60, 8.5], [45, 72, 9], [53, 76, 9], [64, 76, 9], [73, 73, 10.5], [83, 73, 10], [92, 77, 8], [101, 77, 5.5], [105, 66, 4.5], [101, 53, 3.5], [98, 38, 2.5]], { belly: 1, to: 0.34 });
    // the pearl clutched to its chest
    moonPearl(t, 34, 53, 10);
    hand(t, [50, 62], [42, 62], [[[35, 64], [29, 60]], [[42, 52], [39, 46]]]);
    hand(t, [46, 74], [33, 68], [[[26, 62], [27, 55]], [[31, 64], [34, 59]]]);
    serpentHead(t, 13, 6, true);
  }
  return t;
}

/** In the stream. Parts run below WATER on purpose; submerge() dims and hides them. */
const WATER = 64;
function serpentSwim(alert, blink = false) {
  const t = image(CW, CH);
  if (!alert) {
    // three separate things above the surface: head and pearl, one hump, the tail fluke
    crescent(t, 93, 47, 8, 0.4);
    tube(t, [[95, 80, 3.5], [95, 64, 3], [92, 49, 2]]);
    for (const [x, y, r, a] of [[68, 49, 5, -0.3], [75, 49, 5, 0.35]]) crescent(t, x, y, r, a);
    tube(t, [[64, 80, 5.5], [66, 61, 5.5], [72, 54, 6], [79, 61, 5.5], [80, 80, 5]]);
    for (const [x, y, r, a] of [[43, 36, 5, 0.75], [45, 50, 5, 1.5]]) crescent(t, x, y, r, a);
    tube(t, [[42, 80, 7], [40, 61, 7.5], [41, 46, 7.5], [34, 38, 7]], { belly: 1 });
    moonPearl(t, 24, 55, 10);
    serpentHead(t, 7, 19, false, blink);
    hand(t, [39, 66], [35, 61], [[[33, 53], [31, 47]], [[29, 61], [24, 59]]]);
    hand(t, [18, 76], [13, 63], [[[13, 55], [17, 50]], [[15, 62], [20, 58]]]);
  } else {
    crescent(t, 92, 36, 9, 0.35);
    tube(t, [[94, 80, 4.5], [95, 62, 3.5], [91, 38, 2.5]]);
    for (const [x, y, r, a] of [[70, 45, 6, -0.3], [77, 45, 6, 0.45]]) crescent(t, x, y, r, a);
    tube(t, [[66, 80, 5.5], [68, 57, 6], [74, 50, 6.5], [80, 57, 6], [81, 80, 5]]);
    for (const [x, y, r, a] of [[53, 19, 7, 1.0], [56, 33, 6, 1.4], [52, 47, 5, 1.9]]) crescent(t, x, y, r, a);
    tube(t, [[44, 82, 9], [41, 66, 8], [46, 52, 8], [50, 38, 8], [49, 26, 7.5], [42, 22, 7]], { belly: 1 });
    moonPearl(t, 30, 47, 10);
    hand(t, [50, 56], [39, 56], [[[31, 58], [25, 54]], [[39, 46], [35, 40]]]);
    hand(t, [46, 68], [30, 60], [[[22, 54], [23, 47]], [[27, 56], [30, 51]]]);
    serpentHead(t, 11, 3, true);
  }
  return t;
}

/** Puts a figure into the river: dimmed and tinted below the waterline, with foam and ripples. */
function submerge(still, wl, alert, phase = 0) {
  // bob the animal by a pixel or two without moving the water
  const art = image(CW, CH);
  art.paste(still, 0, [0, 1, 2][phase]);
  const out = image(CW, CH);
  const solid = (x, y) => art.has(x, y);
  const put = (x, y, c, k) => {
    if (x < 0 || y < 0 || x >= CW || y >= CH) return;
    out.d.set([...c, k], (y * CW + x) * 4);
  };
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    if (y < wl) { if (solid(x, y)) out.d.set(art.d.subarray((y * CW + x) * 4, (y * CW + x) * 4 + 4), (y * CW + x) * 4); continue; }
    const depth = y - wl;
    const sx = x + Math.round(Math.sin(depth * 1.3) * 1.4); // the surface bends what is under it
    if (depth > 13 || !solid(sx, y) || (depth > 9 && (x + y) % 2)) continue;
    const i = (y * CW + sx) * 4, water = rgb(depth % 4 === 3 ? '#5aa3d4' : '#3f7fb4');
    const k = Math.min(0.88, 0.56 + depth * 0.035);
    put(x, y, [0, 1, 2].map((j) => Math.round(art.d[i + j] * (1 - k) + water[j] * k)), 255);
  }
  // foam hugging every place the body breaks the surface
  const runs = [];
  for (let x = 0; x < CW; x++) {
    if (!solid(x, wl) && !solid(x, wl - 1)) continue;
    const last = runs[runs.length - 1];
    if (last && x - last[1] <= 2) last[1] = x; else runs.push([x, x]);
  }
  const dash = (x0, x1, y, c) => { for (let x = x0; x <= x1; x++) put(x, y, rgb(c), 255); };
  for (const [a, b] of runs) {
    for (let x = a - 2; x <= b + 2; x++) {
      const end = x - a < 2 || b - x < 2;
      if (end || ((x + phase * 3) * 7) % 11 < 6) put(x, wl, rgb(end || ((x + phase * 2) * 3) % 5 < 2 ? '#eaf8ff' : '#8cc4e4'), 255);
      if (end) put(x, wl - 1, rgb('#eaf8ff'), 255);
      if (((x + phase * 3) * 3) % 7 < 3) put(x, wl + 2, rgb('#8cc4e4'), 255);
    }
    dash(a - 5 - phase, a - 3 - phase, wl + 1, '#8cc4e4'); dash(b + 3 + phase, b + 5 + phase, wl + 1, '#8cc4e4');
  }
  // wider ripples in the water around the whole animal
  if (runs.length) {
    const left = runs[0][0], right = runs[runs.length - 1][1];
    dash(left - 7 - phase * 2, left - 2 - phase * 2, wl + 6, '#8cc4e4'); dash(right + 2 + phase * 2, right + 7 + phase * 2, wl + 6, '#8cc4e4');
    dash(left + 2, left + 12, wl + 16, '#8cc4e4'); dash(right - 20, right - 8, wl + 18, '#8cc4e4'); dash(left + 30, left + 42, wl + 20, '#5aa3d4');
  }
  if (alert) for (const [x, y] of [[8, 58], [12, 53], [16, 60], [52, 56], [56, 59], [95, 57], [99, 61], [70, 59]]) {
    put(x, y, rgb('#eaf8ff'), 255); put(x, y + 1, rgb('#8cc4e4'), 255);
  }
  return out;
}

/** The calm swimmer lowered by `sink` rows, so that less and less of it shows. */
function sinking(sink) {
  const low = image(CW, CH);
  low.paste(serpentSwim(false), 0, sink);
  return submerge(low, WATER, false, 0);
}
/** How far down it is in each frame of a dive. Played backwards, it surfaces. */
const DIVE = [4, 9, 14, 19, 24, 29, 35, 42, 50];

// =====================================================================
// game sheets
// =====================================================================
/** The same pose a breath later: everything above the feet sinks a pixel. */
function breathe(art) {
  const out = image(CW, CH);
  out.paste(art, 0, 1);
  for (let y = CH - 10; y < CH; y++) out.d.set(art.d.subarray(y * CW * 4, (y + 1) * CW * 4), y * CW * 4);
  return out;
}
function strip(frames) {
  const sheet = image(CW * frames.length, CH);
  frames.forEach((frame, i) => sheet.paste(frame, i * CW, 0));
  return sheet;
}

/** Sheet name to image. Frames are 112x88, calm first, then alert. */
export const monsterSheets = () => ({
  // standing (2), blink, walking (4), alert (2)
  tengguli: strip([
    pangolin(false), breathe(pangolin(false)), pangolin(false, null, true),
    ...[0, 1, 2, 3].map((step) => pangolin(false, step)),
    pangolin(true), breathe(pangolin(true)),
  ]),
  // calm (2), blink, alert (2)
  'nawabulan-land': strip([
    serpentLand(false), breathe(serpentLand(false)), serpentLand(false, true),
    serpentLand(true), breathe(serpentLand(true)),
  ]),
  // calm (3), blink, alert (3), diving (9)
  'nawabulan-swim': strip([
    ...[0, 1, 2].map((phase) => submerge(serpentSwim(false), WATER, false, phase)),
    submerge(serpentSwim(false, true), WATER, false, 1),
    ...[0, 1, 2].map((phase) => submerge(serpentSwim(true), WATER, true, phase)),
    ...DIVE.map(sinking),
  ]),
});
