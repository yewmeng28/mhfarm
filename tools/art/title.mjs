// The picture behind the title screen and the icon on the browser tab. Original, drawn from code.
const W = 480, H = 270;
const INK = '#2b1f33';

const random = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dithered = (x, y, amount) => amount * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5;

/** A skyline through the given points, filled down to `floor`, with a lit rim along the top. */
function ridge(t, points, floor, body, rim, rough, seed) {
  const r = random(seed);
  let jitter = 0;
  for (let x = 0; x < W; x++) {
    const i = Math.max(1, points.findIndex(([px]) => px >= x));
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const k = (x - ax) / (bx - ax), ease = k * k * (3 - 2 * k);
    jitter = Math.max(-rough, Math.min(rough, jitter + (r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0)));
    const top = Math.round(ay + (by - ay) * ease) + jitter;
    t.rect(x, top, 1, floor - top, body);
    t.rect(x, top, 1, 2, rim);
  }
}

/**
 * `parts` are pieces of the game's own art: the farmhouse, blossom tree, a plain tree, a lantern
 * and the farmer's sheet.
 */
export function titleScene(image, parts) {
  const t = image(W, H);
  const r = random(23);

  // Dawn sky, each band dithered into the next.
  const sky = [[0, '#27305e'], [30, '#3d4784'], [58, '#6a68a6'], [84, '#a87ca6'], [106, '#e09498'], [126, '#f6b48e'], [146, '#ffd8a0'], [190, '#ffd8a0']];
  for (let i = 0; i < sky.length - 1; i++) {
    const [from, colour] = sky[i], [to, next] = sky[i + 1];
    for (let y = from; y < to; y++) for (let x = 0; x < W; x++) t.set(x, y, dithered(x, y, (y - from) / (to - from)) ? next : colour);
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * 56);
    t.set(x, y, r() < 0.25 ? '#fff6dc' : '#9aa0cf');
  }
  // the rising sun, and clouds lit from beneath
  for (const [radius, colour] of [[25, '#ffe2a6'], [19, '#ffedbc'], [14, '#fff8dc']]) t.oval(150, 126, radius, radius, colour);
  for (const [cx, cy, wide, colour, under] of [[52, 62, 34, '#8d78ac', '#d790a0'], [300, 40, 26, '#5d62a0', '#9a7ca8'], [428, 92, 40, '#e79c98', '#ffc59a'], [216, 104, 30, '#e59a9a', '#ffc59a']]) {
    for (let i = 0; i < 7; i++) t.oval(cx - wide + (i * wide) / 3, cy - (i % 3) * 2, wide / 3, 4 + (i % 3), colour);
    t.rect(cx - wide, cy + 2, wide * 2, 2, under);
  }

  // A smoking volcano, far off.
  for (let y = 62; y < 170; y++) {
    const half = Math.round(11 + (y - 62) ** 1.22 * 0.36);
    for (let x = 366 - half; x <= 366 + half; x++) t.set(x, y, x < 366 - half * 0.25 + Math.sin(y / 5) * 3 ? '#8d6f98' : '#6d5a88');
  }
  t.rect(356, 61, 21, 3, '#ffb066');
  t.rect(360, 60, 12, 1, '#ffe0a0');
  for (const [x, y, len] of [[362, 64, 14], [372, 64, 9]]) for (let i = 0; i < len; i++) t.rect(x + Math.round(Math.sin(i / 2)), y + i, 2, 1, i < len / 2 ? '#ff8a5c' : '#c96a68');
  for (const [x, y, size] of [[368, 52, 6], [376, 43, 8], [388, 35, 9], [403, 30, 7]]) {
    t.oval(x, y, size, size * 0.8, '#7f6b98');
    t.oval(x - 2, y - 2, size * 0.6, size * 0.45, '#a48bac');
  }

  // Ranges one behind another, darker as they near.
  ridge(t, [[0, 118], [60, 100], [112, 138], [180, 146], [250, 122], [300, 150], [420, 156], [480, 130]], 190, '#76679a', '#9c84aa', 2, 5);
  ridge(t, [[0, 134], [44, 126], [100, 156], [190, 164], [262, 150], [330, 170], [400, 162], [480, 146]], 200, '#54618a', '#7f83a6', 2, 9);
  ridge(t, [[0, 158], [70, 150], [150, 172], [230, 168], [300, 180], [380, 176], [480, 164]], 215, '#3f6663', '#6f9a78', 1, 13);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(r() * W), y = 170 + Math.floor(r() * 16);
    t.oval(x, y, 3 + r() * 3, 4, '#2f524f');
    t.oval(x - 1, y - 1, 2, 2, '#4a7a62');
  }

  // Rice terraces stepping down on the left.
  for (let step = 0; step < 4; step++) {
    const y = 180 + step * 7;
    for (let x = 0; x < 232 - step * 14; x++) {
      const edge = y + Math.round(Math.sin(x / 31 + step) * 3);
      t.rect(x, edge, 1, 9, step % 2 ? '#79a85a' : '#8ab865');
      t.rect(x, edge, 1, 1, '#d8e58c');
      if ((x + step * 5) % 7 < 2) t.rect(x, edge + 3, 1, 3, '#5d8f4e');
    }
  }

  // The lake on the right, holding the sunrise.
  for (let y = 182; y < 214; y++) {
    const from = Math.round(262 + Math.abs(y - 196) ** 1.6 * 0.55);
    t.rect(from, y, W - from, 1, y < 187 ? '#e8a89a' : y < 193 ? '#a98fae' : y < 203 ? '#6d86b4' : '#4f6c9e');
    t.rect(from - 4, y, 4, 1, '#d9c088');
  }
  for (let i = 0; i < 60; i++) {
    const x = 272 + Math.floor(r() * 200), y = 186 + Math.floor(r() * 26);
    t.rect(x, y, 3 + Math.floor(r() * 7), 1, y < 196 ? '#ffd9b0' : '#9cc0e0');
  }
  // Something long is swimming in it.
  const deep = '#2c3a5c', back = '#44587c';
  const humps = [[402, 199, 15], [432, 200, 11], [454, 201, 7]];
  for (const [x, y, size] of humps) {
    for (let i = -size; i <= size; i++) {
      const rise = Math.round(Math.sqrt(size * size - i * i) * 0.8);
      t.rect(x + i, y - rise, 1, rise, deep);
      if (rise > 3) t.rect(x + i, y - rise, 1, 2, back);
    }
    for (let i = -1; i <= 1; i++) t.rect(x + i * (size / 2), y - Math.round(size * 0.8) - 1 + Math.abs(i), 2, 2, deep);
    t.rect(x - size - 3, y, size * 2 + 6, 1, '#cfe6f6');
  }
  for (let y = 0; y < 34; y++) {
    const x = 372 - Math.round(Math.sin((y / 34) * Math.PI) * 9) - Math.round(y / 8);
    t.rect(x, 200 - y, 7 - Math.floor(y / 14), 1, deep);
    t.rect(x, 200 - y, 2, 1, back);
  }
  t.oval(364, 165, 9, 6, deep); t.oval(357, 167, 6, 4, deep);
  t.rect(366, 156, 2, 5, deep); t.rect(370, 154, 2, 7, deep); t.rect(372, 154, 3, 2, deep);
  t.rect(360, 164, 2, 2, '#ffd66b'); t.rect(350, 168, 8, 1, '#44587c');
  t.rect(362, 200, 22, 1, '#cfe6f6');

  // The meadow, with a path up from the foot of the picture.
  for (let x = 0; x < W; x++) {
    const top = 207 + Math.round(Math.sin(x / 57) * 3 + Math.sin(x / 23) * 1.5);
    t.rect(x, top, 1, H - top, '#5f9a45');
    t.rect(x, top, 1, 2, '#a6cc6a');
  }
  for (let i = 0; i < 520; i++) {
    const x = Math.floor(r() * W), y = 212 + Math.floor(r() * 56);
    t.rect(x, y, 1, 2, r() < 0.5 ? '#77b254' : '#4c8540');
  }
  for (let y = 208; y < H; y++) {
    const k = (y - 208) / (H - 208);
    const centre = 158 + Math.round(Math.sin(k * 3.4) * 26 + k * 66), half = Math.round(6 + k * 20);
    t.rect(centre - half, y, half * 2, 1, '#d2b074');
    t.rect(centre - half, y, 2, 1, '#a9844f'); t.rect(centre + half - 2, y, 2, 1, '#a9844f');
    if (y % 5 === 0) t.rect(centre - half + 5 + ((y * 7) % (half + 4)), y, 3, 1, '#e8cd92');
  }
  // tilled rows with young shoots
  for (let row = 0; row < 3; row++) {
    const y = 224 + row * 13, from = 290 + row * 9;
    t.rect(from, y, 142, 8, '#7a5135');
    t.rect(from, y, 142, 2, '#94684a');
    t.rect(from, y + 7, 142, 1, '#4c3226');
    for (let x = from + 6; x < from + 138; x += 12) {
      t.rect(x + 1, y - 3, 1, 5, '#4f9a3f');
      t.rect(x - 1, y - 3, 2, 2, '#9fdc5c'); t.rect(x + 2, y - 4, 2, 2, '#9fdc5c');
    }
  }

  const stand = (art, x, base, shadow) => {
    t.shade(x + 3, base - 2, shadow, 5);
    t.paste(art, Math.round(x - art.w / 2), base - art.h);
  };
  stand(parts.tree(), 30, 222, 20);
  stand(parts.blossom(), 188, 214, 26);
  stand(parts.house(), 108, 222, 58);
  stand(parts.lantern(), 176, 238, 8);
  stand(parts.tree(), 468, 232, 20);
  // the farmer, off to work
  const farmer = image(20, 30), sheet = parts.farmer();
  for (let y = 0; y < 30; y++) farmer.d.set(sheet.d.subarray(((60 + y) * sheet.w) * 4, ((60 + y) * sheet.w + 20) * 4), y * 20 * 4);
  stand(farmer, 214, 246, 9);

  // Deep grass in the foreground, tallest at the sides.
  const blades = image(W, H);
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor(r() * W);
    const side = Math.abs(x - W / 2) / (W / 2);
    const length = 4 + Math.floor(r() * (5 + side ** 3 * 30)), lean = (r() - 0.5) * 0.7;
    const colour = ['#2f6a36', '#3f8440', '#57a048'][i % 3];
    for (let n = 0; n < length; n++) blades.set(Math.round(x + lean * n * (n / length)), H - 1 - n, n > length - 3 ? '#b4e066' : colour);
  }
  t.paste(blades, 0, 0);
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(r() * W), y = 240 + Math.floor(r() * 24);
    const petal = ['#fdd8dc', '#f2cf5b', '#c8b2ee', '#ffffff'][i % 4];
    t.rect(x - 1, y, 3, 1, petal); t.rect(x, y - 1, 1, 3, petal); t.set(x, y, '#e3953f');
  }
  return t;
}

/** A tuft of grass with something looking out of it. */
export function tabIcon(image) {
  const t = image(32, 32);
  // a dusk tile with rounded corners
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const corner = Math.hypot(Math.max(0, 5 - x, x - 26), Math.max(0, 5 - y, y - 26));
    if (corner <= 5.4) t.set(x, y, y < 9 ? '#3d4784' : y < 16 ? '#8d70a6' : '#e09498');
  }
  const grass = image(32, 32);
  const blade = (x, height, lean, colour, tip) => {
    for (let n = 0; n < height; n++) {
      const bx = Math.round(x + lean * (n / height) ** 2), width = n < height * 0.45 ? 3 : n < height * 0.75 ? 2 : 1;
      grass.rect(bx - (width >> 1), 29 - n, width, 1, n > height - 4 ? tip : colour);
    }
  };
  blade(6, 17, -4, '#3f8440', '#a6e05a'); blade(26, 18, 4, '#3f8440', '#a6e05a');
  blade(11, 24, -3, '#57a048', '#c6ec6e'); blade(21, 26, 3, '#57a048', '#c6ec6e');
  blade(16, 22, 0, '#7fc24a', '#dcf58a');
  grass.oval(16, 25, 13, 7, '#2f6a36');
  for (const [x, h, lean] of [[4, 8, -2], [9, 7, -1], [23, 7, 1], [28, 8, 2], [16, 5, 0]]) blade(x, h, lean, '#57a048', '#a6e05a');
  grass.outline(INK);
  t.paste(grass, 0, 0);
  t.rect(3, 29, 26, 2, '#7a5135');
  // two eyes in the dark of it
  t.oval(16, 23, 9, 4, '#1d2b24');
  for (const x of [10, 18]) {
    t.rect(x, 21, 4, 4, '#ffd66b');
    t.rect(x, 21, 4, 1, '#ffedac');
    t.rect(x + (x < 16 ? 2 : 1), 22, 1, 3, INK);
  }
  return t;
}
