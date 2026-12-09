'use strict';
// ---------------------------------------------------------------------------
// The Christmas market (Weihnachtsmarkt) at the bottom of the side street,
// through a gate with WEIHNACHTSMARKT on it. It's evening there and the
// lights are on. Buy roasted chestnuts, a chocolate fruit skewer or chips at
// the huts, a gingerbread heart at the Lebkuchen stand, ride the carousel
// or go round twice on the little train, and watch the children skate on
// the ice rink (or glide about on it yourself). Grown-ups in winter coats
// stroll from hut to hut, and the big Christmas tree twinkles in the middle.
// The market stays all year; only the snow comes and goes (see snow.js).
// ---------------------------------------------------------------------------

const XMAS = { W: 640, H: 560 };
const BULB_COLS = ['#ffe08a', '#ff6f6f', '#8fd8ff', '#a8f08a'];

Object.assign(FONT, {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
});

// A puff of smoke or steam rising from (x, y).
function puff(x, y, col = '#ecebf2', size = 3) {
  G.particles.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: -10 - Math.random() * 5, g: 0, life: 1.6, max: 1.6, kind: 'puff',
    draw: (ctx, p) => { const r = Math.round(1 + (1 - p.life / p.max) * size); oval(ctx, Math.round(p.x), Math.round(p.y), r, r, col); } });
}

// ---- things to eat ---------------------------------------------------------------
// Each draws itself standing on Lina's hand at (x, y), `left` bites to go.
const OUTLINE = '#2a1c18';
function drawMaroni(ctx, x, y, left) {
  const F = (c, px, py, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, w, h); };
  // a paper cone, chestnuts heaped on top
  F(OUTLINE, -3, -6, 7, 3); F(OUTLINE, -2, -3, 5, 2); F(OUTLINE, -1, -1, 3, 2);
  F('#efe6d0', -2, -5, 5, 2); F('#efe6d0', -1, -3, 3, 2); F('#efe6d0', 0, -1, 1, 1); F('#c9bca6', -2, -4, 5, 1);
  [[-2, -8], [1, -8], [-1, -10]].slice(0, left).forEach(([px, py]) => F(OUTLINE, px - 1, py - 1, 4, 4));
  [[-2, -8], [1, -8], [-1, -10]].slice(0, left).forEach(([px, py]) => { F('#7a3e1e', px, py, 2, 2); F('#c87a3a', px, py, 1, 1); F('#f0d09a', px + 1, py + 1, 1, 1); });
  // still steaming hot
  const alpha = ctx.globalAlpha, k = (G.t * 5) % 4;
  ctx.globalAlpha = alpha * 0.55;
  F('#ffffff', Math.round(Math.sin(G.t * 3)), -12 - Math.floor(k), 1, 1);
  F('#ffffff', 1 + Math.round(Math.sin(G.t * 3 + 2)), -14 - Math.floor((k + 2) % 4), 1, 1);
  ctx.globalAlpha = alpha;
}
function drawSchoko(ctx, x, y, left) {
  const F = (c, px, py, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, w, h); };
  // a wooden skewer: banana, a grape and a strawberry, half dipped in chocolate
  F(OUTLINE, -1, -5, 3, 6); F('#e8d0a0', 0, -4, 1, 5);
  const fruit = [['#fff0b8', '#ffffff'], ['#8cc84b', '#b8e07a'], ['#e5484d', '#ff8a8a']].slice(0, left);
  fruit.forEach((_, i) => F(OUTLINE, -2, -9 - i * 4, 5, 5));
  fruit.forEach(([col, hi], i) => {
    const b = -8 - i * 4;
    F(col, -1, b, 3, 3); P(ctx, x - 1, y + b, hi);
    F('#5a3020', -1, b + 1, 3, 2); P(ctx, x + 1, y + b + 1, '#7a4428');
  });
  if (left === 3) { F('#4fb35a', 0, -18, 1, 2); P(ctx, x - 1, y - 17, '#4fb35a'); P(ctx, x + 1, y - 17, '#4fb35a'); }
}
function drawPommes(ctx, x, y, left) {
  const F = (c, px, py, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + px, y + py, w, h); };
  const fries = [[-2, 6], [-1, 8], [0, 7], [1, 9], [2, 6], [-3, 5], [3, 5]].slice(0, left * 2 + 1);
  for (const [fx, h] of fries) F(OUTLINE, fx - 1, -6 - h, 3, h + 1);
  for (const [fx, h] of fries) { F('#f5c84a', fx, -5 - h, 1, h); P(ctx, x + fx, y - 5 - h, '#ffe28a'); }
  // a red and white paper bag, ketchup and mayo on top ("rot-weiß")
  if (left > 1) { F('#e5484d', -2, -9, 2, 2); F('#ffffff', 1, -9, 2, 2); }
  F(OUTLINE, -4, -7, 9, 8);
  for (let i = -3; i <= 3; i++) F(i & 1 ? '#fbf6ee' : '#e5484d', i, -6, 1, 6);
}

// ---- grown-ups in winter coats ------------------------------------------------------
// Long coats, scarves and woolly hats with a bobble, drawn like the grown-ups
// at the Wiesn (and with their faces).
const WINTER_LOOKS = [
  { kind: 'man', hair: '#5a3422', skin: '#f0c8a8', coat: '#7a2e2e', scarf: '#f4f1ea', beanie: '#3b72b8', pom: '#fbf6ee', pants: '#3a3a48', boot: '#4a3020', beard: true },
  { kind: 'woman', hair: '#d9b060', skin: '#f7d4b6', coat: '#e8dcc8', scarf: '#e5484d', beanie: '#e5484d', pom: '#fbf6ee', pants: '#3a3540', boot: '#6b4430', hairdo: 'braids', ribbon: '#e5484d' },
  { kind: 'man', hair: '#1d1418', skin: '#a8704a', coat: '#2f5f46', scarf: '#ffd35a', pants: '#2b2b30', boot: '#27242b' },
  { kind: 'woman', hair: '#7a3a22', skin: '#f0c8a8', coat: '#4a6aa0', scarf: '#f7b6cf', beanie: '#f7b6cf', pom: '#fbf6ee', pants: '#2b2b30', boot: '#27242b' },
  { kind: 'man', hair: '#c89048', skin: '#f7d4b6', coat: '#5a4a3a', scarf: '#c0392b', beanie: '#c0392b', pom: '#fbf6ee', pants: '#3a3a48', boot: '#3a2a22' },
  { kind: 'woman', hair: '#1d1418', skin: '#8a5a3c', coat: '#8a2b3a', scarf: '#fbf6ee', pants: '#2b2b30', boot: '#27242b', hairdo: 'bun' },
  { kind: 'man', hair: '#9a948e', skin: '#f0c8a8', coat: '#3a3a48', scarf: '#4fb35a', beanie: '#4fb35a', pom: '#fbf6ee', pants: '#5e3f28', boot: '#27242b', beard: true },
  { kind: 'woman', hair: '#b0502a', skin: '#f7d4b6', coat: '#3c7a4a', scarf: '#ffd35a', beanie: '#ffd35a', pom: '#e5484d', pants: '#3a3540', boot: '#5a3422', hairdo: 'braids', ribbon: '#ffd35a' },
];

function winterBeanie(g, c, o, side) {
  if (!c.beanie) return;
  const cuff = shade(c.beanie, 0.2), dk = shade(c.beanie, -0.25);
  if (side) { R(g, 5, 1 + o, 9, 4, c.beanie); R(g, 4, 4 + o, 11, 2, cuff); R(g, 7, 0 + o, 2, 2, c.pom); }
  else {
    R(g, 5, 1 + o, 10, 4, c.beanie); R(g, 4, 4 + o, 12, 2, cuff); R(g, 4, 5 + o, 12, 1, dk);
    for (let x = 6; x < 15; x += 2) P(g, x, 2 + o, dk);
    R(g, 9, 0 + o, 2, 2, c.pom); P(g, 8, 1 + o, c.pom); P(g, 11, 1 + o, c.pom);
  }
}

function winterBody(g, c, dir, f, blink) {
  const s = [0, 1, 0, -1][f], o = s ? 1 : 0, dk = c.coatDk, hi = c.coatHi, mit = c.scarf;
  if (dir === 'right') {
    for (const [x, back] of [[8 - 2 * s, true], [8 + 2 * s, false]]) {
      R(g, x, 34, 3, 8, back ? shade(c.pants, -0.2) : c.pants);
      R(g, x, 42, 4, 4, back ? shade(c.boot, -0.3) : c.boot);
    }
    R(g, 6, 15 + o, 8, 20 - o, c.coat); R(g, 5, 29 + o, 10, 6 - o, c.coat);
    R(g, 13, 16 + o, 1, 19 - o, dk); R(g, 5, 34, 10, 1, dk); R(g, 6, 15 + o, 1, 14, hi);
    R(g, 9 - s, 16 + o, 3, 10, dk); R(g, 9 - s, 26 + o, 3, 2, mit);
    R(g, 7, 14 + o, 7, 3, c.scarf); R(g, 6, 16 + o, 2, 5, c.scarf); P(g, 6, 21 + o, shade(c.scarf, -0.2));
    adultHead(g, c, o, blink, 'right');
    winterBeanie(g, c, o, true);
    return;
  }
  const front = dir === 'down', lift = [s > 0 ? 1 : 0, s < 0 ? 1 : 0], a = front ? s : -s;
  [6, 11].forEach((x, i) => {
    const l = lift[i];
    R(g, x, 34, 3, 8 - l, c.pants); R(g, x + 2, 34, 1, 8 - l, shade(c.pants, -0.2));
    R(g, x, 42 - l, 3, 4, c.boot); R(g, x, 42 - l, 3, 1, shade(c.boot, 0.25));
  });
  R(g, 4, 15 + o, 12, 20 - o, c.coat); R(g, 3, 29 + o, 14, 6 - o, c.coat);
  R(g, 15, 15 + o, 1, 20 - o, dk); R(g, 16, 29 + o, 1, 6 - o, dk); R(g, 4, 15 + o, 1, 14, hi); R(g, 3, 34, 14, 1, dk);
  if (front) { R(g, 10, 17 + o, 1, 18 - o, dk); for (const y of [19, 23, 27, 31]) P(g, 9, y + o, '#e8c65a'); R(g, 5, 26 + o, 3, 1, dk); R(g, 12, 26 + o, 3, 1, dk); }
  else R(g, 7, 25 + o, 6, 1, dk);
  for (const [x, ext] of [[2, a < 0 ? 1 : 0], [16, a > 0 ? 1 : 0]]) { R(g, x, 16 + o, 2, 10 + ext, dk); R(g, x, 26 + o + ext, 2, 2, mit); }
  R(g, 6, 14 + o, 8, 3, c.scarf); R(g, 6, 16 + o, 8, 1, shade(c.scarf, -0.2));
  if (front) { R(g, 11, 17 + o, 2, 6, c.scarf); R(g, 11, 23 + o, 2, 1, shade(c.scarf, -0.25)); }
  else R(g, 7, 17 + o, 2, 5, c.scarf);
  adultHead(g, c, o, blink, front ? 'down' : 'up');
  winterBeanie(g, c, o, false);
}

const _winterCache = new Map();
function winterAdultSprites(look) {
  let S = _winterCache.get(look);
  if (S) return S;
  const c = Object.assign({ eye: '#1d130f', mouth: '#b85a52' }, look, {
    hairHi: shade(look.hair, 0.3), hairDk: shade(look.hair, -0.35), skinSh: shade(look.skin, -0.12), blush: shade(look.skin, -0.14),
    coatDk: shade(look.coat, -0.25), coatHi: shade(look.coat, 0.18),
  });
  const frame = (dir, f, blink) => sprite(20, 46, 10, 45, g => winterBody(g, c, dir, f, blink));
  S = { walk: {}, blink: {}, pitch: look.kind === 'man' ? 0.8 : 1.25 };
  for (const dir of ['down', 'up', 'right']) S.walk[dir] = [0, 1, 2, 3].map(f => frame(dir, f, false));
  S.walk.left = S.walk.right.map(mirrorSprite);
  S.blink.down = frame('down', 0, true); S.blink.right = frame('right', 0, true);
  S.blink.left = mirrorSprite(S.blink.right); S.blink.up = S.walk.up[0];
  _winterCache.set(look, S);
  return S;
}
function makeWinterAdult(look, x, y, o = {}) {
  return makePerson(winterAdultSprites(look), x, y, Object.assign({ h: 46, greet: p => Sound.hello(p.S.pitch) }, o));
}

// ---- the gate at the bottom of the side street -------------------------------------
// Candy cane posts, a fir garland with lights and a star, and the banner.
function candyPole(g, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) P(g, x, y, ((y + x * 2) >> 2) & 1 ? '#d8343c' : '#fbf6ee');
  R(g, x0 + w - 1, y0, 1, h, 'rgba(80,20,30,0.2)');
}
function starPx(g, cx, cy, col, hi) {
  for (const [x, y] of [[0, -3], [0, -2], [-1, -1], [0, -1], [1, -1], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [-1, 2], [1, 2], [2, 2], [-2, 3], [2, 3]]) P(g, cx + x, cy + y, col);
  P(g, cx - 1, cy - 1, hi); P(g, cx, cy - 2, hi);
}
function garland(g, x0, x1, yAt) {
  for (let x = x0; x < x1; x++) R(g, x, yAt(x), 1, 3, x % 3 ? '#2f5a3a' : '#4f8a4a');
  for (let x = x0 + 5; x < x1; x += 11) { P(g, x, yAt(x) + 1, '#e5484d'); P(g, x + 1, yAt(x) + 2, '#c0392b'); }
}
function makeXmasGate() {
  const W = 150, H = 82, label = 'WEIHNACHTSMARKT';
  return sprite(W, H, W / 2, H - 1, g => {
    candyPole(g, 4, 10, 5, H - 10); candyPole(g, W - 9, 10, 5, H - 10);
    R(g, 2, 16, W - 4, 22, '#6b4430'); R(g, 2, 16, W - 4, 1, '#8a5a38'); R(g, 2, 37, W - 4, 1, '#4e3423');
    R(g, 7, 19, W - 14, 16, '#fbf0d8'); R(g, 7, 34, W - 14, 1, '#d8cbb0');
    lettering(g, label, (W - textWidth(label, 2)) >> 1, 22, '#b8232f', 2);
    const arch = x => 13 - Math.round(Math.sin((x - 4) / (W - 8) * Math.PI) * 8);
    garland(g, 4, W - 4, arch);
    starPx(g, W / 2, 3, '#ffd35a', '#fff6c0');
    // red bows at the corners, and holly
    for (const x of [6, W - 7]) { R(g, x - 2, 15, 5, 2, '#d8343c'); P(g, x - 1, 17, '#d8343c'); P(g, x + 1, 17, '#d8343c'); }
    for (const x of [14, W - 15]) { R(g, x - 3, 39, 7, 2, '#2f5a3a'); P(g, x, 38, '#e5484d'); P(g, x - 1, 38, '#e5484d'); }
  });
}
function buildXmasGate(sc, add) {
  const J = OUT.junction, y = OUT.H - 24, s = makeXmasGate();
  const bulbs = [];
  for (let x = 8; x < 144; x += 7) bulbs.push([x - 75, 13 - Math.round(Math.sin((x - 4) / 142 * Math.PI) * 8) - 81]);
  add(obj(J, y, s, {
    shadowFn: ctx => { drawShadow(ctx, J - 68, y, 5, 1); drawShadow(ctx, J + 69, y, 5, 1); },
    draw(ctx) {
      drawSprite(ctx, this.spr, this.x, this.y);
      bulbs.forEach(([bx, by], i) => { ctx.fillStyle = BULB_COLS[(i + Math.floor(G.t * 2.5)) % 4]; ctx.fillRect(this.x + bx, this.y + by, 1, 1); });
    },
    glowFn() { for (let i = 0; i < bulbs.length; i += 2) glow(this.x + bulbs[i][0], this.y + bulbs[i][1], 9, '255,210,140', 0.16); glow(this.x, this.y - 78, 12, '255,230,150', 0.2); },
  }));
  sc.doors.push({ x: J - 64, y: OUT.H - 42, w: 128, h: 16, to: 'xmas', need: 'down', at: { x: XMAS.W / 2, y: 94, dir: 'down' } });
}

// ---- the huts -----------------------------------------------------------------------
// A wooden hut with a gable roof, a sign and a string of lights under the
// eaves. Drawn in two layers so the seller can stand at the counter.
// o: label, roof colour, back(g) and front(g) paint the goods.
function makeHut(layer, o) {
  const W = 72, H = 72;
  if (layer === 'back') {
    return sprite(W, H, W / 2, H - 1, g => {
      R(g, 6, 24, 60, 26, '#3a2418'); R(g, 6, 24, 60, 2, '#2a1a12'); R(g, 8, 35, 56, 1, '#5a3a2a');
      if (o.back) o.back(g);
    }, { noOutline: true });
  }
  return sprite(W, H, W / 2, H - 1, g => {
    const wood = '#8a5a38', woodL = '#b07a4a', woodD = '#5e3820', r = rng(o.label.length * 31);
    // the gable: a shingled roof round a planked triangle with the sign on it
    poly(g, [[0, 25], [36, 1], [71, 25]], o.roof);
    for (let y = 4; y < 25; y += 3) for (let x = ((y / 3) & 1) * 2; x < W; x += 4) if (Math.abs(x - 36) < (y - 2) * 1.45) P(g, x, y, shade(o.roof, -0.25));
    poly(g, [[9, 25], [36, 8], [62, 25]], woodL);
    for (let x = 12; x < 62; x += 5) R(g, x, 8, 1, 17, wood);
    R(g, 19, 13, 34, 10, woodD); R(g, 20, 14, 32, 8, '#fbf0d8');
    lettering(g, o.label, 36 - (textWidth(o.label) >> 1), 16, o.ink || '#9a2a2a');
    R(g, 0, 23, W, 3, woodD);
    garland(g, 0, W, x => 25 + (x % 7 === 0 ? 1 : 0));
    // posts, the counter and the front with a wreath
    R(g, 2, 26, 5, H - 26, woodL); R(g, 5, 26, 2, H - 26, wood); R(g, W - 7, 26, 5, H - 26, wood);
    R(g, 4, 48, W - 8, 3, '#d0a878'); R(g, 4, 48, W - 8, 1, '#e4c296'); R(g, 4, 51, W - 8, 1, wood);
    R(g, 6, 52, W - 12, H - 52, '#7a4a2c');
    for (let x = 6; x < W - 6; x += 6) R(g, x, 52, 1, H - 52, woodD);
    for (let i = 0; i < 40; i++) P(g, 7 + (r() * (W - 14) | 0), 53 + (r() * (H - 54) | 0), '#8a5a38');
    disc(g, 36, 61, 5, '#2f5a3a'); disc(g, 36, 61, 3, '#7a4a2c');
    for (const [x, y] of [[32, 58], [40, 59], [35, 65], [39, 64]]) P(g, x, y, '#e5484d');
    R(g, 34, 66, 5, 2, '#d8343c'); P(g, 33, 68, '#d8343c'); P(g, 39, 68, '#d8343c');
    if (o.front) o.front(g);
  });
}

// A hut that sells something to eat: Ⓐ, the seller hands it over, it flies
// to Lina and she eats it bite by bite. o.smoke: where smoke rises from.
function hutStall(x, y, o) {
  const back = makeHut('back', o), seller = winterAdultSprites(o.seller);
  const bulbs = [];
  for (let bx = 3; bx < 70; bx += 5) bulbs.push(bx - 36);
  return obj(x, y, makeHut('front', o), {
    shadowFn: ctx => { ctx.fillStyle = 'rgba(34,22,38,0.22)'; ctx.fillRect(x - 35, y - 1, 72, 4); },
    solid: { x: x - 36, y: y - 16, w: 72, h: 16 }, iy: y + 4, top: y - 30, fly: null, hopT: 0, smokeT: 0,
    update(dt) {
      if (this.hopT > 0) this.hopT -= dt;
      if (o.smoke && (this.smokeT -= dt) <= 0) { this.smokeT = 0.45 + Math.random() * 0.4; puff(x + o.smoke[0], y + o.smoke[1], '#d8d6e0', 3); }
      const f = this.fly;
      if (!f) return;
      f.t += dt;
      const k = Math.min(1, f.t / 0.8), sx = this.x, sy = this.y - 30, tx = Pl.x, ty = Pl.y - 12;
      f.p.x = sx + (tx - sx) * k; f.p.y = sy + (ty - sy) * k - Math.sin(Math.PI * k) * 26;
      if (k >= 1) {
        f.p.life = 0; this.fly = null;
        giveTreat(o.item, o.bites, o.every, o.sound);
        Sound.yay(); burst(Pl.x, Pl.y - 22, 'heart', 4); burst(Pl.x, Pl.y - 22, 'star', 3);
      }
    },
    draw(ctx) {
      drawSprite(ctx, back, this.x, this.y);
      const blink = Math.sin(G.t * 0.9 + x) > 0.97;
      drawSprite(ctx, blink ? seller.blink.down : seller.walk.down[0], this.x - 2, this.y - 2 - (this.hopT > 0 ? 2 : 0));
      drawSprite(ctx, this.spr, this.x, this.y);
      bulbs.forEach((bx, i) => { ctx.fillStyle = BULB_COLS[(i + Math.floor(G.t * 2)) % 4]; ctx.fillRect(this.x + bx, this.y - 44 + (i & 1), 1, 1); });
    },
    glowFn() {
      glow(this.x, this.y - 34, 24, '255,190,110', 0.2);
      for (let i = 1; i < bulbs.length; i += 3) glow(this.x + bulbs[i], this.y - 44, 7, '255,220,150', 0.14);
    },
    interact: me => {
      if (me.fly) return;
      const p = { x: me.x, y: me.y - 30, vx: 0, vy: 0, g: 0, life: 9, max: 9, kind: 'food', draw: (ctx, q) => o.item(ctx, Math.round(q.x), Math.round(q.y) + 6, o.bites) };
      G.particles.push(p);
      me.fly = { t: 0, p }; me.hopT = 0.3;
      Sound.coin();
    },
  });
}

const HUTS = {
  maroni: {
    label: 'MARONI', roof: '#7a3a2a', seller: WINTER_LOOKS[0], item: drawMaroni, bites: 3, every: 5, sound: 'crunch', smoke: [-17, -38],
    back(g) { for (const x of [10, 48]) { R(g, x, 37, 12, 11, '#c9a66b'); R(g, x, 37, 12, 1, '#a88a52'); for (let i = 0; i < 5; i++) P(g, x + 2 + i * 2, 38, '#7a3e1e'); } },
    front(g) {
      // the roaster on its coals, and paper cones ready to fill
      R(g, 9, 41, 20, 2, '#4a4a52'); R(g, 10, 43, 18, 5, '#2b2b30'); R(g, 12, 46, 14, 1, '#ff9a3c'); P(g, 15, 46, '#ffd35a'); P(g, 21, 46, '#ffd35a');
      for (let i = 0; i < 8; i++) { P(g, 11 + i * 2, 40, '#7a3e1e'); P(g, 12 + i * 2, 40, '#a0582a'); }
      for (const cx of [46, 53, 60]) { poly(g, [[cx - 3, 41], [cx + 3, 41], [cx, 48]], '#efe6d0'); R(g, cx - 2, 40, 2, 1, '#7a3e1e'); R(g, cx + 1, 40, 1, 1, '#a0582a'); }
    },
  },
  schoko: {
    label: 'SCHOKO', roof: '#3c6934', ink: '#5a3020', seller: WINTER_LOOKS[3], item: drawSchoko, bites: 3, every: 5, sound: 'yum',
    back(g) { R(g, 31, 30, 10, 2, '#7a4428'); R(g, 34, 32, 4, 6, '#5a3020'); R(g, 28, 38, 16, 2, '#7a4428'); R(g, 30, 40, 12, 8, '#6b3a22'); P(g, 33, 34, '#7a4428'); },
    front(g) {
      R(g, 12, 44, 48, 4, '#b07a4a'); R(g, 12, 44, 48, 1, '#d0a878');
      for (let i = 0; i < 11; i++) {
        const x = 14 + i * 4, col = ['#e5484d', '#fff0b8', '#8cc84b'][i % 3];
        R(g, x, 39, 1, 5, '#e8d0a0'); R(g, x - 1, 35, 3, 3, col); R(g, x - 1, 37, 3, 2, '#5a3020');
        if (col === '#e5484d') P(g, x, 34, '#4fb35a');
      }
    },
  },
  pommes: {
    label: 'POMMES', roof: '#b8232f', seller: WINTER_LOOKS[4], item: drawPommes, bites: 3, every: 4, sound: 'crunch', smoke: [-16, -36],
    back(g) { R(g, 14, 27, 22, 12, '#2b2b30'); R(g, 14, 27, 22, 1, '#5a3a2a'); for (const y of [30, 33, 36]) R(g, 16, y, 10 + (y % 4), 1, '#e8e4dc'); R(g, 44, 38, 14, 10, '#c0c4ca'); },
    front(g) {
      R(g, 10, 40, 18, 8, '#c0c4ca'); R(g, 10, 40, 18, 1, '#e8ecf0'); R(g, 12, 41, 14, 2, '#d8a838'); R(g, 18, 36, 1, 4, '#6c727a'); R(g, 16, 36, 5, 1, '#6c727a');
      for (const cx of [40, 47]) {
        R(g, cx - 3, 42, 7, 6, '#e5484d'); for (let i = -2; i <= 2; i += 2) R(g, cx + i, 42, 1, 6, '#fbf6ee');
        for (let i = -2; i <= 2; i++) R(g, cx + i, 38 + (i & 1), 1, 4 - (i & 1), '#f5c84a');
      }
      R(g, 55, 39, 3, 9, '#e5484d'); R(g, 55, 38, 3, 1, '#fbf6ee'); R(g, 60, 40, 3, 8, '#fbf6ee'); R(g, 60, 39, 3, 1, '#e5484d');
    },
  },
};

// ---- the Christmas tree ---------------------------------------------------------------
const BIG_TREE = { W: 86, H: 128 };
function makeBigTree() {
  const { W, H } = BIG_TREE, cx = W >> 1;
  return sprite(W, H, cx, H - 1, g => {
    const r = rng(2412), cols = ['#1d3a2a', '#28503a', '#36684a'];
    R(g, cx - 4, H - 22, 8, 16, '#5e412c'); R(g, cx + 1, H - 22, 3, 16, '#46301f');
    R(g, cx - 11, H - 10, 22, 10, '#c0392b'); R(g, cx - 11, H - 10, 22, 2, '#e05a4a'); R(g, cx - 11, H - 6, 22, 1, '#e8c65a');
    for (let i = 0; i < 6; i++) {
      const y = 10 + i * 17, w = 9 + i * 6.4, hgt = 26;
      for (let k = 0; k <= hgt; k++) {
        const hw = Math.round(w * k / hgt);
        R(g, cx - hw, y + k, hw * 2 + 1, 1, cols[0]);
        if (hw > 1) R(g, cx - hw + 1, y + k, hw, 1, cols[1]);
        if (hw > 4 && k % 4 === 0) R(g, cx - hw + 2, y + k, Math.max(1, hw - 4), 1, cols[2]);
      }
    }
    // baubles, and a gold tinsel swag on each tier
    for (let i = 1; i < 6; i++) {
      const y = 10 + i * 17 + 20, w = 9 + i * 6.4;
      for (let x = -w + 4; x < w - 4; x++) P(g, cx + Math.round(x), y + Math.round(Math.cos(x / w * 3.2) * 3), '#e8c65a');
    }
    for (let i = 0; i < 26; i++) {
      const tier = 1 + (r() * 5 | 0), w = (9 + tier * 6.4) * 0.8, y = 10 + tier * 17 + 8 + (r() * 14 | 0);
      const x = cx + Math.round((r() * 2 - 1) * w * (y - 10 - tier * 17) / 26);
      const col = pick(r, ['#e5484d', '#e8c65a', '#4a8ad0', '#e5e8f0', '#c86ad8']);
      R(g, x - 1, y - 1, 3, 3, col); P(g, x - 1, y - 1, shade(col, 0.5)); P(g, x + 1, y + 1, shade(col, -0.3));
    }
    starPx(g, cx, 5, '#ffd35a', '#fff6c0');
  });
}
// The tree twinkles; Ⓐ: all its lights shine out in turn and the star sparkles.
function christmasTree(x, y) {
  const { W, H } = BIG_TREE, cx = W >> 1, r = rng(1224), bulbs = [];
  for (let i = 0; i < 46; i++) {
    const tier = r() * 6 | 0, w = 9 + tier * 6.4, k = 4 + (r() * 21 | 0);
    bulbs.push([Math.round((r() * 2 - 1) * w * k / 26 * 0.9), 10 + tier * 17 + k - H, r() * 6]);
  }
  return obj(x, y, makeBigTree(), {
    shadow: [24, 4], solid: { x: x - 12, y: y - 8, w: 24, h: 8 }, top: y - H + 4, show: 0,
    update(dt) { if (this.show > 0) this.show -= dt; },
    draw(ctx) {
      drawSprite(ctx, this.spr, this.x, this.y);
      for (const [bx, by, ph] of bulbs) {
        const on = this.show > 0 ? Math.floor(G.t * 8 + ph) % 3 : Math.sin(G.t * 1.6 + ph * 3) > -0.4;
        if (!on && this.show <= 0) continue;
        ctx.fillStyle = this.show > 0 ? BULB_COLS[(Math.floor(G.t * 8 + ph)) % 4] : '#fff0b0';
        ctx.fillRect(this.x + bx, this.y + by, 1, 1);
      }
    },
    glowFn() {
      glow(this.x, this.y - H + 7, this.show > 0 ? 22 : 14, '255,230,140', 0.3);
      glow(this.x, this.y - 60, 46, '255,200,120', this.show > 0 ? 0.22 : 0.12);
      for (let i = 0; i < bulbs.length; i += 5) glow(this.x + bulbs[i][0], this.y + bulbs[i][1], 6, '255,220,150', 0.16);
    },
    interact(o) {
      o.show = 2.5; Sound.sparkle(); Sound.bell();
      burst(o.x, o.y - H + 6, 'star', 6); burst(o.x, o.y - H + 6, 'confetti', 12);
    },
  });
}

// A snowman (only while there's snow, of course).
function makeSnowman() {
  return sprite(30, 46, 15, 45, g => {
    const w = '#f4f6fb', sh = '#d4dceb';
    disc(g, 15, 35, 10, w); disc(g, 15, 20, 7, w); disc(g, 15, 9, 5, w);
    for (const [cy, rr] of [[35, 10], [20, 7], [9, 5]]) for (let a = 0.2; a < 1.4; a += 0.08) P(g, Math.round(15 + Math.cos(a) * (rr - 1)), Math.round(cy + Math.sin(a) * (rr - 1)), sh);
    // hat, face, buttons, scarf, arms
    R(g, 9, 4, 12, 1, '#2b2b30'); R(g, 11, -1, 8, 5, '#2b2b30'); R(g, 11, 2, 8, 1, '#c0392b');
    P(g, 13, 8, '#2b2b30'); P(g, 17, 8, '#2b2b30');
    R(g, 15, 10, 4, 1, '#ff8a2a'); P(g, 19, 10, '#e5701a');
    for (const x of [12, 14, 16, 18]) P(g, x, 12 + (x === 14 || x === 16 ? 1 : 0), '#2b2b30');
    R(g, 9, 14, 13, 3, '#e5484d'); R(g, 17, 16, 3, 7, '#e5484d'); R(g, 17, 22, 3, 1, '#ffd35a');
    for (const y of [20, 25, 31, 37]) disc(g, 15, y, 1, '#2b2b30');
    line(g, 8, 20, 1, 15, '#6b4a33'); line(g, 3, 16, 1, 13, '#6b4a33'); line(g, 22, 20, 28, 14, '#6b4a33'); line(g, 26, 16, 28, 18, '#6b4a33');
  });
}

// ---- the ice rink -------------------------------------------------------------------
// Low boards round a sheet of ice with a gap at the top to get in. Children
// skate round and round; now and then one does a twirl or sits down with a
// bump. Lina can step onto the ice and glide about too.
function makeRinkBoard(len) {
  return sprite(len, 9, 0, 8, g => {
    R(g, 0, 0, len, 2, '#c0392b'); R(g, 0, 0, len, 1, '#e05a4a');
    R(g, 0, 2, len, 6, '#fbf6ee'); R(g, 0, 7, len, 1, '#c9c2b8');
    for (let x = 6; x < len - 4; x += 20) { R(g, x, 3, 10, 3, ['#4a8ad0', '#3c7a4a', '#e8c65a'][(x / 20 | 0) % 3]); }
  });
}
function iceRink(sc, add, rk) {
  const { x0, y0, x1, y1, gap } = rk;
  const top1 = makeRinkBoard(gap[0] - x0), top2 = makeRinkBoard(x1 - gap[1]), bottom = makeRinkBoard(x1 - x0);
  const side = sprite(4, y1 - y0 + 8, 0, y1 - y0 + 7, g => { R(g, 0, 0, 4, y1 - y0 + 8, '#fbf6ee'); R(g, 0, 0, 1, y1 - y0 + 8, '#c0392b'); });
  // the back boards and the sides lie under the skaters
  add({ x: x0, y: y0, noSnow: true,
    draw(ctx) {
      drawSprite(ctx, side, x0 - 3, y1); drawSprite(ctx, side, x1 - 1, y1);
      drawSprite(ctx, top1, x0, y0); drawSprite(ctx, top2, gap[1], y0);
    } });
  add(obj(x0, y1, bottom, { noSnow: true }));
  sc.solids.push({ x: x0 - 3, y: y0 - 4, w: gap[0] - x0 + 3, h: 5 }, { x: gap[1], y: y0 - 4, w: x1 - gap[1] + 3, h: 5 },
    { x: x0 - 3, y: y1 - 3, w: x1 - x0 + 6, h: 5 }, { x: x0 - 3, y: y0 - 4, w: 4, h: y1 - y0 + 6 }, { x: x1 - 1, y: y0 - 4, w: 4, h: y1 - y0 + 6 });
}
function skater(look, rk, k, speed, a0) {
  const S = kidSprites(look), cx = (rk.x0 + rk.x1) / 2, cy = (rk.y0 + rk.y1) / 2 + 4, rx = (rk.x1 - rk.x0) / 2 - 26, ry = (rk.y1 - rk.y0) / 2 - 18;
  const at = a => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  const [x, y] = at(a0);
  return {
    x, y, a: a0, dir: 'right', t: Math.random() * 4, fall: 0, spin: 0, happy: 0, shadow: [6, 2],
    get top() { return this.y - 32; },
    update(dt) {
      this.t += dt;
      if (this.happy > 0) this.happy -= dt;
      if (this.fall > 0) { this.fall -= dt; if (this.fall <= 0) { this.dir = 'down'; } return; }
      if (Math.random() < dt * 0.015) {
        this.fall = 1.8; burst(this.x, this.y - 10, 'star', 3);
        if (G.scene.id === 'xmas' && Math.hypot(Pl.x - this.x, Pl.y - this.y) < 120) Sound.giggle(1.1);
        return;
      }
      if (this.spin <= 0 && Math.random() < dt * 0.03) this.spin = 1.1;
      const ox = this.x, oy = this.y, v = speed * (1 + Math.sin(this.t * 0.6 + a0) * 0.25);
      this.a += v * dt * (this.spin > 0 ? 0.4 : 1);
      [this.x, this.y] = at(this.a);
      const dx = this.x - ox, dy = this.y - oy;
      if (this.spin > 0) { this.spin -= dt; this.dir = ['down', 'right', 'up', 'left'][Math.floor(this.t * 11) % 4]; }
      else if (Math.abs(dx) > Math.abs(dy) * 0.7) this.dir = dx > 0 ? 'right' : 'left';
      else this.dir = dy > 0 ? 'down' : 'up';
    },
    draw(ctx) {
      if (this.fall > 0) { drawSprite(ctx, S.sit, this.x, this.y - 6); return; }
      const f = this.spin > 0 ? 0 : [0, 1, 0, 3][Math.floor(this.t * 2.2 + a0 * 3) % 4];
      drawSprite(ctx, S.walk[this.dir][f], this.x, this.y - (this.happy > 0 ? Math.round(Math.sin(this.happy * 8)) + 1 : 0));
    },
    interact(p) { p.happy = 1; Sound.giggle(0.9 + Math.random() * 0.3); burst(p.x, p.top, 'heart', 3); },
  };
}

// ---- the little train ----------------------------------------------------------------
// An engine and three open carriages go round an oval track. The train
// waits at the station, then goes round once (twice with Lina on board).
// Ⓐ on the platform: Lina gets into the yellow carriage; Ⓐ on board: toot!
function makeLoco(view) {
  const red = '#c0392b', redL = '#e05a4a', redD = '#7a1f1f', blk = '#2b2b30', gold = '#e8c65a', grn = '#2f6b3f', win = '#ffe9b0';
  if (view === 'side') return sprite(28, 22, 14, 21, g => {
    R(g, 1, 1, 12, 2, redD); R(g, 2, 3, 10, 11, red); R(g, 2, 3, 10, 1, redL); R(g, 4, 5, 6, 4, win); R(g, 4, 5, 6, 1, '#fff6d8');
    R(g, 12, 7, 12, 7, grn); R(g, 12, 7, 12, 1, '#4f8a5a'); R(g, 12, 13, 12, 1, '#1f4a2b'); R(g, 15, 7, 1, 7, gold); R(g, 20, 7, 1, 7, gold);
    R(g, 24, 8, 2, 6, blk); R(g, 25, 5, 2, 2, '#ffe08a');
    R(g, 18, 2, 4, 5, blk); R(g, 17, 0, 6, 2, blk); R(g, 18, 4, 4, 1, gold); R(g, 13, 5, 3, 2, gold);
    R(g, 1, 14, 25, 3, blk); R(g, 0, 15, 1, 1, gold);
    poly(g, [[24, 14], [27, 20], [24, 20]], red);
    for (const [wx, rr] of [[6, 3], [13, 3], [20, 2]]) { disc(g, wx, 18, rr, red); P(g, wx, 18, gold); }
  });
  if (view === 'front') return sprite(18, 24, 9, 23, g => {
    R(g, 1, 0, 16, 3, redD); R(g, 2, 3, 14, 10, red); R(g, 3, 4, 12, 4, win);
    R(g, 7, 2, 4, 5, blk); R(g, 6, 1, 6, 1, blk);
    disc(g, 9, 13, 6, grn); disc(g, 9, 13, 4, '#2f5a3a'); disc(g, 9, 13, 2, blk); P(g, 9, 13, '#ffe08a'); R(g, 7, 17, 5, 1, '#d8343c');
    R(g, 1, 19, 16, 3, red); R(g, 1, 19, 16, 1, redL); P(g, 2, 20, blk); P(g, 15, 20, blk);
    R(g, 0, 18, 2, 6, blk); R(g, 16, 18, 2, 6, blk);
  });
  return sprite(18, 22, 9, 21, g => {
    R(g, 1, 0, 16, 3, redD); R(g, 2, 3, 14, 14, red); R(g, 2, 3, 14, 1, redL); R(g, 5, 5, 8, 4, win);
    R(g, 3, 11, 12, 5, blk); for (let x = 4; x < 14; x += 2) P(g, x, 11, '#4a4a52');
    R(g, 1, 17, 16, 2, blk); R(g, 0, 16, 2, 6, blk); R(g, 16, 16, 2, 6, blk);
  });
}
function makeWagon(col, view) {
  const trim = '#e8c65a', blk = '#2b2b30';
  if (view === 'side') return sprite(22, 12, 11, 11, g => {
    R(g, 1, 2, 20, 7, col); R(g, 1, 2, 20, 1, trim); R(g, 1, 8, 20, 1, shade(col, -0.3));
    for (const x of [6, 11, 16]) R(g, x, 3, 1, 5, shade(col, -0.15));
    R(g, 0, 7, 1, 1, blk); R(g, 21, 7, 1, 1, blk);
    for (const wx of [5, 16]) { disc(g, wx, 9, 2, blk); P(g, wx, 9, trim); }
  });
  return sprite(16, 11, 8, 10, g => {
    R(g, 1, 2, 14, 6, col); R(g, 1, 2, 14, 1, trim); R(g, 1, 7, 14, 1, shade(col, -0.3));
    R(g, 1, 8, 3, 3, blk); R(g, 12, 8, 3, 3, blk);
  });
}

function kidTrain(sc, add, cx, cy, rx, ry, riders) {
  const N = 720, pts = [], cum = [0];
  for (let i = 0; i <= N; i++) {
    const a = i / N * TAU;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const L = cum[N];
  const at = s => {
    s = ((s % L) + L) % L;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const k = (s - cum[lo]) / (cum[hi] - cum[lo] || 1), [x0, y0] = pts[lo], [x1, y1] = pts[hi];
    return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, tx: x1 - x0, ty: y1 - y0 };
  };
  const GAP = 24, SEAT = 2, STATION = L / 4, STOP = STATION + SEAT * GAP, VMAX = 44;
  const loco = { side: makeLoco('side'), front: makeLoco('front'), back: makeLoco('back') };
  loco.sideL = mirrorSprite(loco.side);
  const wagons = ['#3b72b8', '#e8c65a', '#3c7a4a'].map(c => { const s = makeWagon(c, 'side'); return { side: s, sideL: mirrorSprite(s), end: makeWagon(c, 'end') }; });
  const platY = cy + ry + 16;

  const train = {
    x: cx, y: platY - 6, s: STOP, v: 0, state: 'wait', t: 3, target: STOP, queued: false, lina: false, chuffT: 0, steamT: 0,
    ix: cx, iy: platY, top: platY - 26, cars: [],
    near() { return this.lina ? 0 : Math.hypot(Pl.x - this.cars[0].x, Pl.y - this.cars[0].y); },
    depart() {
      this.state = 'run'; this.target = this.s + (this.lina ? 2 : 1) * L;
      if (G.scene === sc && this.near() < 260) Sound.whistle();
    },
    board() {
      this.lina = true; this.queued = false; Pl.ride = { obj: this }; Pl.vx = Pl.vy = 0;
      this.t = Math.min(this.t, 1.2);
      Sound.step('wood'); Sound.pop(); burst(this.cars[SEAT].x, this.cars[SEAT].y - 24, 'star', 3);
    },
    getOff() {
      this.lina = false; Pl.ride = null;
      Pl.x = cx; Pl.y = platY + 2; Pl.dir = 'down';
      Pl.jump = 0.42; Sound.boing(); burst(Pl.x, Pl.y - 30, 'star', 4);
    },
    update(dt) {
      if (this.state === 'wait') {
        if (this.queued && !Pl.ride && !Pl.sit && !Pl.riding && Math.hypot(Pl.x - cx, Pl.y - platY) < 50) this.board();
        if ((this.t -= dt) <= 0) this.depart();
      } else {
        const d = this.target - this.s;
        this.v = Math.min(VMAX, this.v + 22 * dt, Math.sqrt(2 * 26 * Math.max(0, d)) + 2);
        this.s += Math.min(d, this.v * dt);
        if (d - this.v * dt <= 0.01) {
          this.s = this.target; this.v = 0; this.state = 'wait'; this.t = 6;
          if (this.lina) this.getOff();
        }
        // chuff chuff, and puffs of steam from the chimney
        const here = G.scene === sc, dist = this.near();
        if ((this.chuffT -= dt) <= 0) { this.chuffT = 0.32; if (here && dist < 240) Sound.chuff(0.05 * (1 - dist / 240)); }
        if ((this.steamT -= dt) <= 0) { this.steamT = 0.4; if (here) { const c = this.cars[0]; puff(c.x + (c.view === 'side' ? (c.face === 'right' ? 6 : -6) : 0), c.y - 24, '#f2f2f8', 3); } }
      }
      for (const c of this.cars) c.place(at(this.s - c.i * GAP));
    },
    interact: o => {
      if (o.state === 'wait') o.board();
      else { o.queued = true; Sound.pop(); burst(cx, platY - 30, 'note', 2); }
    },
    rideUpdate() {
      if (Input.pressed('interact') || Input.pressed('bell')) { Sound.whistle(); burst(this.cars[SEAT].x, this.cars[SEAT].y - 26, 'heart', 2); }
    },
    focus() { const c = this.cars[SEAT]; return [c.x, c.y - 16]; },
  };
  // each car is its own drawable, so it goes behind or in front of the tree
  // in the middle as it comes round
  for (let i = 0; i < 4; i++) {
    const car = {
      i, x: cx, y: cy, view: 'side', face: 'left', noSnow: true,
      shadow: i ? [9, 2] : [12, 2],
      place(p) {
        this.x = p.x; this.y = p.y + 2;
        if (Math.abs(p.tx) >= Math.abs(p.ty) * 0.7) { this.view = 'side'; this.face = p.tx > 0 ? 'right' : 'left'; }
        else this.view = p.ty > 0 ? 'front' : 'back';
      },
      draw(ctx) {
        const X = Math.round(this.x), Y = Math.round(this.y);
        if (i === 0) {
          drawSprite(ctx, this.view === 'side' ? (this.face === 'right' ? loco.side : loco.sideL) : loco[this.view], X, Y);
          return;
        }
        const w = wagons[i - 1], body = this.view === 'side' ? (this.face === 'right' ? w.side : w.sideL) : w.end;
        const seatY = Y + (this.view === 'side' ? 3 : 2);
        if (i === SEAT && train.lina) {
          drawSpriteRows(ctx, SPR.linaSit, X, seatY, 0, 18);
          drawHeartFront(ctx, snapPx(X) - 10, snapPx(seatY) - 22);
        } else if (riders[i]) drawSpriteRows(ctx, riders[i].sit, X, seatY, 0, 18);
        drawSprite(ctx, body, X, Y);
      },
    };
    train.cars.push(car);
    add(car);
  }
  train.update(0);
  add(train);

  // the platform sign
  add(obj(cx + 62, platY + 4, sprite(34, 26, 17, 25, g => {
    R(g, 3, 10, 2, 16, '#5e412c'); R(g, 29, 10, 2, 16, '#5e412c');
    R(g, 0, 0, 34, 11, '#3b72b8'); R(g, 1, 1, 32, 9, '#fbf6ee');
    lettering(g, 'BAHNHOF', 17 - (textWidth('BAHNHOF') >> 1), 3, '#3b72b8');
  }), { shadow: [8, 1], solid: { x: cx + 46, y: platY + 1, w: 34, h: 3 } }));
  sc.solids.push({ x: cx - rx - 10, y: cy - ry - 8, w: (rx + 10) * 2, h: (ry + 8) * 2 + 2 });
  return train;
}

// ---- the market square ---------------------------------------------------------------
function paintXmasGround(rink, rail) {
  const { W, H } = XMAS, ex = W / 2;
  const [c, g] = makeCanvas(W, H);
  const r = rng(2412);
  paintLawn(g, W, H, r, 50, 20);
  // the cobbled square, and the lane in from the street at the top
  paintCobbles(g, r, 24, 118, W - 24, H - 18, false);
  paintCobbles(g, r, ex - 32, 0, ex + 32, 120, true);
  R(g, ex - 34, 0, 2, 118, '#d8d1c4'); R(g, ex + 32, 0, 2, 118, '#d8d1c4');
  R(g, 24, 116, ex - 58, 2, '#d8d1c4'); R(g, ex + 34, 116, W - 58 - ex, 2, '#d8d1c4');
  // the ice: pale blue, scratched by the skates
  const { x0, y0, x1, y1 } = rink;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) P(g, x, y, r() < 0.85 ? '#cfe6f3' : pick(r, ['#d9eef9', '#c3ddee', '#e4f3fb']));
  for (let i = 0; i < 40; i++) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 4, k = 0.35 + r() * 0.6, a = r() * TAU, len = 0.3 + r() * 0.8;
    for (let t = 0; t < len; t += 0.01) P(g, Math.round(cx + Math.cos(a + t) * ((x1 - x0) / 2 - 20) * k), Math.round(cy + Math.sin(a + t) * ((y1 - y0) / 2 - 14) * k), '#eef8ff');
  }
  // the railway: lawn in the middle, then ballast, sleepers and two rails
  const { cx, cy, rx, ry } = rail;
  const inE = (x, y, ax, ay) => ((x - cx) / ax) ** 2 + ((y - cy) / ay) ** 2 <= 1;
  for (let y = cy - ry - 10; y <= cy + ry + 10; y++) for (let x = cx - rx - 12; x <= cx + rx + 12; x++) {
    if (inE(x, y, rx - 9, ry - 7)) P(g, x, y, r() < 0.6 ? '#6e9444' : pick(r, ['#5a7d37', '#83a94f']));
    else if (inE(x, y, rx + 9, ry + 7)) P(g, x, y, pick(r, ['#8a8480', '#9a9698', '#7f7c80', '#a5a1a0']));
  }
  for (let a = 0; a < TAU; a += 0.055) {
    const c0 = Math.cos(a), s0 = Math.sin(a);
    line(g, cx + c0 * (rx - 6), cy + s0 * (ry - 5), cx + c0 * (rx + 6), cy + s0 * (ry + 5), '#6b4430', 2);
  }
  for (let a = 0; a < TAU; a += 0.002) for (const [drx, dry, col] of [[-3, -2, '#b8b4b0'], [3, 2, '#b8b4b0'], [-3, -1, '#6c727a'], [3, 3, '#6c727a']]) {
    P(g, Math.round(cx + Math.cos(a) * (rx + drx)), Math.round(cy + Math.sin(a) * (ry + dry)), col);
  }
  // the station platform
  R(g, cx - 56, cy + ry + 9, 112, 16, '#8a5a38');
  for (let y = cy + ry + 9; y < cy + ry + 25; y += 4) R(g, cx - 56, y, 112, 1, '#6f4a2a');
  R(g, cx - 56, cy + ry + 9, 112, 1, '#e8c65a');
  return c;
}

function buildXmas() {
  const { W, H } = XMAS, ex = W / 2;
  const rink = { x0: 36, y0: 356, x1: 290, y1: 488, gap: [150, 180] };
  const rail = { cx: 488, cy: 410, rx: 104, ry: 38 };
  const inRail = (x, y, k) => ((x - rail.cx) / (rail.rx + k)) ** 2 + ((y - rail.cy) / (rail.ry + k * 0.8)) ** 2 <= 1;
  const sc = {
    id: 'xmas', w: W, h: H, outdoor: true, bikes: true, mood: 'xmas', dusk: 0.3, objects: [], solids: [], doors: [],
    snowCover: [0, 1, 0.9, 0.85, 0.85],
    bounds: { x0: 26, y0: 72, x1: W - 26, y1: H - 14 },
    ground: paintXmasGround(rink, rail),
    surfaceAt: (x, y) => (x > rink.x0 && x < rink.x1 && y > rink.y0 && y < rink.y1 ? 'ice' : 'gravel'),
    noSnow: (x, y) => (x >= rink.x0 && x < rink.x1 && y >= rink.y0 && y < rink.y1) || (inRail(x, y, 10) && !inRail(x, y, -10)) || (Math.abs(x - rail.cx) < 57 && y > rail.cy + rail.ry + 8 && y < rail.cy + rail.ry + 26),
  };
  sc.entry = { x: ex, y: 94 };
  sc.doors.push({ x: ex - 32, y: 66, w: 64, h: 10, need: 'up', to: 'out', at: { x: OUT.junction, y: OUT.H - 48, dir: 'up' } });
  const add = o => { sc.objects.push(o); if (o.solid) sc.solids.push(o.solid); return o; };
  const r = rng(2413);

  // firs (and a few oaks) all round, and the woods behind the huts
  const pines = [0, 1, 2].map(i => makePine(430 + i)), oaks = [0, 1].map(i => makeTree(440 + i, 'green'));
  const tree = (x, y) => add(obj(x, y, r() < 0.75 ? pick(r, pines) : pick(r, oaks), { shadow: [12, 3], tree: true }));
  for (let x = 8; x < W; x += 20 + r() * 10) if (Math.abs(x - ex) > 46) tree(x, 40 + r() * 14);
  for (let x = 16; x < W; x += 24 + r() * 12) if (Math.abs(x - ex) > 50) tree(x, 78 + r() * 14);
  for (let y = 130; y < H; y += 24 + r() * 8) { tree(8 + r() * 6, y); tree(W - 8 - r() * 6, y); }
  for (let x = 30; x < W - 20; x += 22 + r() * 10) tree(x, H + 2 + r() * 6);
  sc.solids.push({ x: 0, y: 0, w: ex - 32, h: 156 }, { x: ex + 32, y: 0, w: W - ex - 32, h: 156 });

  // lamps
  const lamp = makeLamp();
  for (const [x, y] of [[ex - 40, 126], [ex + 40, 126], [232, 300], [408, 300], [320, 470], [606, 200], [34, 200]]) {
    add(obj(x, y, lamp, { shadow: [4, 1], solid: { x: x - 2, y: y - 3, w: 4, h: 3 }, glow: { dy: -38, r: 30 } }));
  }

  // the huts along the top, and the gingerbread stand
  add(hutStall(78, 172, HUTS.maroni));
  add(hutStall(172, 172, HUTS.schoko));
  add(hutStall(468, 172, HUTS.pommes));
  add(heartStand(564, 172));

  // the Christmas tree in the middle, the carousel, the rink and the train
  add(christmasTree(ex, 276));
  add(carousel(132, 296, [kidSprites(KID_LOOKS[1]), null, null, kidSprites(KID_LOOKS[6]), null, null],
    { roof: [['#c0392b', '#fbf6ee'], ['#3c7a4a', '#e8c65a']], tune: () => Sound.tannenbaum() }));
  iceRink(sc, add, rink);
  [[0, 0.95, 0.55, 0], [3, 0.7, 0.7, 1.7], [4, 0.85, 0.6, 3.1], [7, 0.55, 0.8, 4.4], [5, 1, 0.5, 5.4]]
    .forEach(([look, k, sp, a]) => add(skater(KID_LOOKS[look], rink, k, sp, a)));
  add(obj(rail.cx, rail.cy + 4, makePine(450), { shadow: [9, 3], tree: true }));
  kidTrain(sc, add, rail.cx, rail.cy, rail.rx, rail.ry, [null, kidSprites(KID_LOOKS[2]), null, kidSprites(KID_LOOKS[5])]);

  // benches, and a snowman while there's snow
  const bench = makeBench();
  for (const [x, y] of [[ex + 120, 260], [ex + 12, 388]]) add(obj(x, y, bench, { shadow: [15, 2], solid: { x: x - 16, y: y - 6, w: 32, h: 6 } }));
  if (WINTER) {
    add(obj(560, 300, makeSnowman(), {
      shadow: [11, 3], solid: { x: 550, y: 296, w: 20, h: 4 }, top: 254,
      interact: o => { o.hop = 0.4; Sound.chirp(); burst(o.x, o.y - 48, 'heart', 3); burst(o.x, o.y - 30, 'star', 2); },
    }));
  }

  // grown-ups strolling from hut to hut, children with balloons
  const area = { x0: 40, y0: 190, x1: 600, y1: 340 };
  for (const [i, x, y] of [[0, 250, 220], [1, 400, 210], [2, 300, 330], [3, 520, 230], [5, 220, 250], [6, 380, 330]]) {
    add(makeWinterAdult(WINTER_LOOKS[i], x, y, { mode: 'wander', area }));
  }
  add(makeWinterAdult(WINTER_LOOKS[7], 254, 196, { dir: 'up', looks: ['up', 'up', 'left'] }));
  add(makeKid(KID_LOOKS[0], 280, 200, { dir: 'up', looks: ['up', 'up', 'right'], play: true, extra: balloon('#e5484d') }));
  add(makeKid(KID_LOOKS[3], 430, 250, { mode: 'wander', area, extra: balloon('#ffd35a') }));
  add(makeKid(KID_LOOKS[6], 200, 330, { mode: 'wander', area }));
  return { xmas: sc };
}
