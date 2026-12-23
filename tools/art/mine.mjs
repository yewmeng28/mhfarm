// The old mine: rock walls, floor, timber, tunnel and track, painted over the area's ground.
// The chamber grows west as the player digs deeper (mineMap.json "west"). Drawn from code.
const INK = '#2b1f33';
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), fx), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), fx), fy);
}

/** The map as it stands at a depth. Mirrors mineMapFor() in src/content/areas.ts. */
export function mineAtDepth(map, depth) {
  const west = map.west[depth - 1];
  return {
    ...map,
    ground: map.ground.map((row, y) => (y >= 3 && y < 16 ? 'c'.repeat(west) + row.slice(west) : row)),
    objects: map.objects.filter((o) => o.key !== 'lantern' || o.x >= west + 1),
  };
}

/** Each pixel belongs to the nearest of a jittered grid of stones, lit from the upper left. */
function stone(x, y, sx, sy) {
  const gx = Math.floor(x / sx), gy = Math.floor(y / sy);
  let best = Infinity, next = Infinity, seed = [0, 0, 0];
  for (let j = gy - 1; j <= gy + 1; j++) for (let i = gx - 1; i <= gx + 1; i++) {
    const px = (i + 0.15 + hash(i, j) * 0.7) * sx, py = (j + 0.15 + hash(j + 31, i + 7) * 0.7) * sy;
    const dist = Math.hypot((x - px) / sx, (y - py) / sy);
    if (dist < best) { next = best; best = dist; seed = [px, py, hash(i + 5, j + 9)]; } else if (dist < next) next = dist;
  }
  const [px, py, tone] = seed;
  return { crack: (next - best) * Math.min(sx, sy) < 1.1, lit: (x - px) / sx + (y - py) / sy, tone };
}

const FACE_TOP = 6, NORTH = 50, SOUTH = 256, SOUTH_END = 21 * 16;

function walls(s, map, west, { W, H, M }) {
  const cell = (x, y) => map.ground[Math.max(0, Math.min(map.ground.length - 1, Math.floor(y / 16)))][Math.max(0, Math.min(map.ground[0].length - 1, Math.floor(x / 16)))];
  const jag = (v, seed) => Math.round((noise(v / 9, seed) - 0.5) * 5);
  /** 'top' of the rock, its front 'face', its 'side', the 'floor', or null to keep grass and path. */
  const zone = (x, y) => {
    if (y < FACE_TOP + jag(x, 1)) return 'top';
    if (y < NORTH + jag(x, 2) && !(x < west - 8 + jag(y, 3))) return 'face';
    if (x < west + jag(y, 4)) return x < west - 8 + jag(y, 3) ? 'top' : 'side';
    if (y >= SOUTH + jag(x, 5) && x < SOUTH_END + jag(y, 6)) return 'top';
    const here = cell(x + (noise(x / 8, y / 8 + 3) - 0.5) * 8, y + (noise(x / 8 + 9, y / 8) - 0.5) * 8);
    return here === 'r' || here === 'c' ? 'floor' : null;
  };

  for (let y = -M; y < H + M; y++) for (let x = -M; x < W + M; x++) {
    const here = zone(x, y);
    if (here === 'top') {
      // the rock mass seen from above: big, dim boulders that stay out of the way
      const r = stone(x, y, 26, 20);
      s.set(x, y, r.crack ? '#2a2231' : r.lit < -0.35 ? '#4a3f50' : r.tone > 0.5 ? '#3f3546' : '#3a3141');
    } else if (here === 'face' || here === 'side') {
      const r = here === 'face' ? stone(x, y, 13, 22) : stone(x, y, 9, 15);
      let c = r.crack ? '#372b39' : r.lit < -0.3 ? '#8f7b83' : r.lit > 0.35 ? '#5a4a55' : r.tone > 0.5 ? '#77656f' : '#6c5b65';
      if (here === 'face' && y > NORTH - 13 && !r.crack) c = r.lit < -0.3 ? '#6c5b65' : '#514350';
      if (here === 'side' && !r.crack) c = r.lit < -0.3 ? '#6c5b65' : '#4e404c';
      s.set(x, y, c);
    } else if (here === 'floor') {
      const n = noise(x / 34, y / 24) + (noise(x / 9, y / 8) - 0.5) * 0.35;
      s.set(x, y, n > 0.64 ? '#8f7f70' : n < 0.34 ? '#7d6d62' : '#86766a');
      if (hash(x, y) > 0.994) { s.set(x, y, '#b3a391'); s.set(x + 1, y, '#a39382'); s.set(x, y + 1, '#635449'); s.set(x + 1, y + 1, '#635449'); }
    }
  }
  // lips where the rock ends
  for (let y = -M; y < H + M; y++) for (let x = -M; x < W + M; x++) {
    const here = zone(x, y), up = zone(x, y - 1), left = zone(x - 1, y);
    if (here === 'face' && up === 'top') { s.set(x, y - 1, INK); s.set(x, y, '#c2adae'); s.set(x, y + 1, '#a5909a'); }
    if (here === 'floor' && up === 'face') s.set(x, y - 1, INK);
    if (here === 'side' && left === 'top') { s.set(x, y, '#a5909a'); s.set(x - 1, y, INK); }
    if (here === 'floor' && left === 'side') s.set(x, y, INK);
    if (here === 'top' && up === 'floor') { s.set(x, y - 1, INK); s.set(x, y, '#a5909a'); s.set(x, y + 1, '#806d78'); }
  }
  // and the shadows it throws on the floor
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (zone(x, y) !== 'floor') continue;
    let k = 0;
    for (let d = 1; d <= 9; d++) if (zone(x, y - d) === 'face') { k = d <= 5 || (x + y) % 2 ? 0.34 : 0; break; }
    for (let d = 1; d <= 6; d++) if (zone(x - d, y) === 'side') { k = Math.max(k, d <= 3 || (x + y) % 2 ? 0.3 : 0); break; }
    if (k) s.tint(x, y, '#241a2e', k);
  }
}

/** A post or beam: outlined timber, lit on the left or top. */
function timber(s, x, y, w, h) {
  s.rect(x - 1, y - 1, w + 2, h + 2, INK);
  s.rect(x, y, w, h, '#8d5c3c');
  if (w < h) { s.rect(x, y, 2, h, '#b98555'); s.rect(x + w - 2, y, 2, h, '#5c3a2c'); }
  else { s.rect(x, y, w, 2, '#b98555'); s.rect(x, y + h - 2, w, 2, '#5c3a2c'); }
}

function support(s, x) {
  timber(s, x - 2, 16, 4, NORTH - 17);
  timber(s, x - 9, 10, 18, 5);
  for (const [a, b] of [[-6, 16], [-4, 18], [3, 18], [5, 16]]) s.rect(x + a, b, 2, 2, '#5c3a2c');
  for (let i = 0; i < 9; i++) s.tint(x + 3 + i, NORTH + 1, '#241a2e', 0.4);
}

function tunnel(s, { x: middle }) {
  const x = middle - 14;
  for (let y = 14; y <= NORTH; y++) {
    const depth = (y - 14) / (NORTH - 14);
    s.rect(x, y, 28, 1, depth < 0.45 ? '#120c18' : depth < 0.75 ? '#1b1322' : '#2a2030');
  }
  timber(s, x - 4, 16, 5, NORTH - 16);
  timber(s, x + 27, 16, 5, NORTH - 16);
  timber(s, x - 8, 10, 44, 7);
  for (const px of [x - 2, x + 29]) s.rect(px, 12, 2, 2, '#c9c5cf');
}

/**
 * One unbroken track: down from the tunnel, round a quarter turn and east to a buffer.
 * Every pixel is placed by how far along the track it is and how far to one side, so the
 * rails and sleepers carry straight on round the bend.
 */
function track(s, { x: TUNNEL, y: TRACK, turn: TURN, end: END }) {
  const cx = TUNNEL + TURN, cy = TRACK - TURN;
  const bend = (TURN * Math.PI) / 2, straight = cy - NORTH;
  const rails = ['#d9d3dc', '#77717f', '#3a3141'];
  for (let y = 36; y <= TRACK + 12; y++) for (let x = TUNNEL - 14; x < END; x++) {
    let along, off, across = false; // off is positive on the outside going down, the top going east
    if (y < cy) { along = y - NORTH; off = x - TUNNEL; }
    else if (x < cx) {
      const angle = Math.atan2(y - cy, cx - x);
      along = straight + TURN * angle; off = TURN - Math.hypot(x - cx, y - cy); across = angle > Math.PI / 4;
    } else { along = straight + bend + (x - cx); off = TRACK - y; across = true; }
    const o = Math.round(off), inTunnel = y < NORTH;
    if (!inTunnel && Math.abs(o) <= 9) s.tint(x, y, '#4a3b36', (x + y) % 2 ? 0.28 : 0.2);
    const step = ((Math.floor(along) % 7) + 7) % 7;
    if (!inTunnel && Math.abs(o) <= 8 && step < 3) s.set(x, y, step === 0 ? '#94653f' : step === 1 ? '#6e4632' : '#3f2a26');
    // two rails, each three pixels, lit on the left or on top
    const left = o >= -6 && o <= -4, right = o >= 4 && o <= 6;
    if (left || right) {
      const shade = left ? o + 6 : o - 4;
      s.set(x, y, rails[across ? 2 - shade : shade]);
    }
  }
  s.rect(END, TRACK - 11, 6, 22, INK);
  s.rect(END + 1, TRACK - 10, 4, 20, '#8d5c3c');
  s.rect(END + 1, TRACK - 10, 1, 20, '#dcab72');
}

/** Ore showing through the wall; its colour hints at what has been reached. */
const CRYSTALS = [['#e3a53a', '#ffe3a0', '#9a6420'], ['#b8c8de', '#ffffff', '#6a7890'], ['#4a6ae0', '#b8ccff', '#2f4ab0']];
function crystals(s, x, y, [main, light, dark]) {
  for (const [dx, h] of [[0, 9], [-4, 5], [4, 6]]) {
    for (let j = 0; j < h; j++) {
      const half = Math.min(1, j);
      s.rect(x + dx - half - 1, y - h + j, half * 2 + 3, 1, INK);
      s.rect(x + dx - half, y - h + j, half * 2 + 1, 1, main);
      s.set(x + dx - half, y - h + j, light);
      s.set(x + dx + half, y - h + j, dark);
    }
  }
  for (let j = -14; j < 6; j++) for (let i = -12; i < 13; i++)
    if (Math.hypot(i, (j + 3) * 1.3) < 12 && (x + i + y + j) % 2) s.tint(x + i, y + j, main, 0.14);
}

/** Warm light round a lantern. */
function glow(s, cx, cy) {
  for (let y = cy - 26; y <= cy + 20; y++) for (let x = cx - 34; x <= cx + 34; x++) {
    const d = Math.hypot((x - cx) / 34, (y - cy) / 22);
    if (d < 0.55) s.tint(x, y, '#ffc46a', 0.17);
    else if (d < 0.8) s.tint(x, y, '#ffc46a', (x + y) % 2 ? 0.17 : 0.08);
    else if (d < 1 && (x + y) % 2) s.tint(x, y, '#ffc46a', 0.08);
  }
}

/**
 * `s` sets and tints pixels in map coordinates; `size` is the area and its painted margin.
 * `map` is the mine at this depth.
 */
export function paintMine(s, map, depth, size) {
  const west = map.west[depth - 1] * 16;
  const pen = { ...s, rect: (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) s.set(x + i, y + j, c); } };
  walls(pen, map, west, size);
  for (const x of [78, 148, 228, 320]) if (x > west + 16) support(pen, x);
  tunnel(pen, map.track);
  track(pen, map.track);
  const found = CRYSTALS[depth - 1];
  for (const x of depth === 1 ? [west + 12] : [west + 10, west + 62]) crystals(pen, x, NORTH + 1, found);
  crystals(pen, west - 12, 204, found);
  for (const { key, x, y } of map.objects) if (key === 'lantern') glow(pen, Math.round(x * 16), Math.round(y * 16) - 6);
}
