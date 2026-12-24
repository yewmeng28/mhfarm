// What the festivals leave in the home: each is drawn plain, then gilded. Original, drawn from code.
const INK = '#2b1f33';

export function keepsakeSheets(image) {
  const dot = (t, x, y, c) => t.set(Math.round(x), Math.round(y), c);

  /** A ring of bound rice straw, with ears of grain and a ribbon. */
  function wreath(gilded) {
    const t = image(20, 24);
    const [dark, main, light, ear] = gilded ? ['#a86c1f', '#f0bd45', '#fff0b0', '#fff7d6'] : ['#8c6428', '#d3ad60', '#f0dca0', '#f6d860'];
    const at = (a, radius) => [9.5 + Math.cos((a * Math.PI) / 180) * radius, 11 + Math.sin((a * Math.PI) / 180) * radius];
    // loose ends of straw, sticking out all round
    for (let a = 10; a < 360; a += 30) for (let r = 7; r <= 9.4; r += 0.6) dot(t, ...at(a + (r - 7) * 7, r), r > 8.4 ? light : main);
    for (let a = 0; a < 360; a += 3) { const [x, y] = at(a, 6); t.oval(x, y, 2.1, 2.1, Math.floor(a / 9) % 2 ? main : dark); }
    for (let a = 0; a < 360; a += 24) dot(t, ...at(a, 6.6), light);
    // red cord binding it at intervals
    for (let a = 20; a < 360; a += 72) for (let r = 4.2; r <= 7.6; r += 0.5) dot(t, ...at(a + (r - 6) * 5, r), '#9c3a35');
    // heads of rice fanning out at the top
    for (const [x, y, dx] of [[7, 5, -1], [10, 4, 0], [13, 5, 1]]) for (let k = 0; k < 4; k++) {
      const gx = x + dx * k, gy = y - k;
      t.set(gx, gy, ear); t.set(gx - 1, gy + 1, main); t.set(gx + 1, gy, k % 2 ? ear : main);
    }
    const [knot, tail] = gilded ? ['#d5533f', '#f08a52'] : ['#9c3a35', '#d5533f'];
    t.rect(7, 16, 6, 3, tail); t.rect(9, 16, 2, 3, knot); t.rect(6, 19, 2, 4, knot); t.rect(12, 19, 2, 4, knot);
    if (gilded) for (const [x, y] of [[2, 8], [17, 14], [14, 18]]) { t.set(x, y, '#ffffff'); t.set(x + 1, y, '#fff7d6'); t.set(x - 1, y, '#fff7d6'); t.set(x, y + 1, '#fff7d6'); t.set(x, y - 1, '#fff7d6'); }
    t.outline(INK);
    return t;
  }

  /** A glazed jar with a cloth lid and a bee painted on its belly. */
  function jar(gilded) {
    const t = image(20, 24);
    const [dark, main, light] = gilded ? ['#a86c1f', '#f0bd45', '#fde59a'] : ['#2f5a66', '#4a8a92', '#8cc4c4'];
    t.oval(10, 15.5, 8, 7.5, dark); t.oval(9.4, 15, 7, 6.6, main); t.oval(6.5, 12.5, 2, 3, light);
    t.rect(5, 7, 10, 3, dark); t.rect(5, 7, 10, 1, main);
    // cloth over the mouth, tied with cord
    const [cloth, fold] = gilded ? ['#d5533f', '#9c3a35'] : ['#f1e4c6', '#c9b694'];
    t.rect(5, 3, 10, 4, cloth); t.rect(4, 6, 2, 2, cloth); t.rect(14, 6, 2, 2, cloth); t.rect(5, 5, 10, 1, fold); t.rect(6, 2, 8, 1, cloth);
    t.rect(5, 8, 10, 1, '#8c6428');
    // the bee
    const band = gilded ? '#fff7d6' : '#f1e4c6';
    t.rect(3, 13, 14, 7, band);
    t.oval(10, 16.5, 3.2, 2.4, '#e3b23f'); t.rect(9, 14, 1, 5, INK); t.rect(11, 14, 1, 5, INK); t.set(7, 16, INK);
    t.oval(8.6, 13.8, 1.6, 1.3, '#ffffff'); t.oval(12, 13.8, 1.6, 1.3, '#dff1ff');
    if (gilded) for (const [x, y] of [[16, 9], [3, 21]]) { t.set(x, y, '#ffffff'); t.set(x - 1, y, '#fff7d6'); t.set(x + 1, y, '#fff7d6'); t.set(x, y - 1, '#fff7d6'); t.set(x, y + 1, '#fff7d6'); }
    t.outline(INK);
    return t;
  }

  /** A string of paper lanterns to hang along the beam. */
  function lanterns(gilded, width = 236) {
    const t = image(width, 26);
    const sag = (x) => 2 + Math.round(5 * Math.sin((Math.PI * ((x % 59) + 0.5)) / 59));
    for (let x = 0; x < width; x++) t.set(x, sag(x), '#5c3a2c');
    const colours = gilded
      ? [['#a86c1f', '#f0bd45', '#fde59a'], ['#b07a24', '#ffd66b', '#fff3bd']]
      : [['#9c3a35', '#d5533f', '#f08a52'], ['#2c3f6b', '#43639a', '#6b91c9'], ['#b07a24', '#f0bd45', '#fde59a']];
    for (let x = 15, i = 0; x < width - 8; x += 29, i++) {
      const [dark, main, light] = colours[i % colours.length], y = sag(x) + 7;
      t.rect(x, y - 6, 1, 3, INK);
      t.oval(x + 0.5, y, 4.4, 5, dark); t.oval(x, y - 0.5, 3.4, 4, main); t.oval(x - 1, y - 2, 1.2, 1.8, light);
      for (const rib of [-2, 2]) t.rect(x + rib, y - 3, 1, 7, dark);
      t.rect(x - 2, y - 5, 5, 1, gilded ? '#d5533f' : INK); t.rect(x - 2, y + 5, 5, 1, gilded ? '#d5533f' : INK);
      t.rect(x, y + 6, 1, 4, gilded ? '#d5533f' : '#e3b23f');
    }
    t.outline(INK);
    return t;
  }

  /** Two frames side by side: plain, then gilded. */
  const pair = (draw) => {
    const plain = draw(false), gilded = draw(true);
    const sheet = image(plain.w * 2, plain.h);
    sheet.paste(plain, 0, 0);
    sheet.paste(gilded, plain.w, 0);
    return sheet;
  };
  return { 'keepsake-supper': pair(wreath), 'keepsake-honey': pair(jar), 'keepsake-lantern': pair(lanterns) };
}
