'use strict';
// ---------------------------------------------------------------------------
// Winter. In December and January it snows: a white blanket lies on the
// grass, the trees, roofs and fences wear little caps of snow, and Lina (her
// bike, the cat and everyone walking about) leaves tracks that the falling
// snow slowly covers up again. On the 1st of February it has melted by
// itself, and next December it comes back. Open the game with ?season=winter
// or ?season=summer to see either one on any day.
// ---------------------------------------------------------------------------

function isWinter(d = new Date()) {
  const q = new URLSearchParams(location.search).get('season');
  if (q === 'winter') return true;
  if (q === 'summer') return false;
  const m = d.getMonth();
  return m === 11 || m === 0;
}
const WINTER = isWinter();
// A home screen app can stay open for days: when it comes back to the front
// in another season, start it afresh.
document.addEventListener('visibilitychange', () => { if (!document.hidden && isWinter() !== WINTER) location.reload(); });

const SNOW_COLS = ['#f8fafd', '#f1f5fa', '#e7edf5', '#dce5f0'];
const PRINT = '#a6b5cc', PRINT_DK = '#8d9eba';

// The snow blanket of an outdoor scene, built from its ground: grass gets
// covered completely, sand and earth nearly, the pavements lie under packed
// snow with a few swept patches, and the cobbled streets have been cleared
// down to a few flakes. sc.snowCover overrides how much of each kind gets
// covered (the market square is snowy), sc.noSnow(x, y) keeps places clear
// (the ice rink, the railway). Where the snow lies thick (sc.snowMask) it
// crunches underfoot and keeps tracks.
function buildSnow(sc) {
  const W = sc.w, H = sc.h;
  const src = sc.ground.getContext('2d').getImageData(0, 0, W, H).data;
  const kind = new Uint8Array(W * H); // 0 none, 1 grass, 2 sand/earth, 3 light paving, 4 dark paving
  for (let i = 0, p = 0; i < W * H; i++, p += 4) {
    const r = src[p], g = src[p + 1], b = src[p + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (g > r + 6 && g > b + 8) kind[i] = 1;
    else if (r > b + 20 && r >= g - 4 && mx - mn > 42) kind[i] = 2;
    else if (mx - mn <= 42 && Math.abs(r - b) < 40) kind[i] = mx > 150 ? 3 : mx > 60 ? 4 : 0;
  }
  // flowers and blades of grass in the lawn get covered too
  const k2 = kind.slice();
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (kind[i] === 1) continue;
    const n = (kind[i - 1] === 1) + (kind[i + 1] === 1) + (kind[i - W] === 1) + (kind[i + W] === 1)
      + (kind[i - W - 1] === 1) + (kind[i - W + 1] === 1) + (kind[i + W - 1] === 1) + (kind[i + W + 1] === 1);
    if (n >= 5) k2[i] = 1;
  }
  const [c, g] = makeCanvas(W, H);
  const im = g.createImageData(W, H), d = im.data, mask = new Uint8Array(W * H);
  const rnd = rng(W * 7 + H);
  const cover = sc.snowCover || [0, 1, 0.9, 0.8, 0.08];
  const RGB = SNOW_COLS.map(hexRgb), WHITE_RGB = [255, 255, 255];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, k = k2[i];
    if (!k || (sc.noSnow && sc.noSnow(x, y))) continue;
    let p = cover[k];
    // paving: packed snow, swept clear here and there
    const swept = 0.5 + 0.5 * Math.sin(x / 9 + Math.sin(y / 7) * 2) * Math.sin(y / 8 + x / 21);
    if (k > 2) p = p >= 0.5 ? (swept > 1 - p ? 0.97 : 0.12) : p * swept * 1.6;
    // a softer edge where the lawn meets the path
    if (k === 1 && x > 0 && x < W - 1 && y > 0 && y < H - 1 && (k2[i - 1] !== 1 || k2[i + 1] !== 1 || k2[i - W] !== 1 || k2[i + W] !== 1)) p = 0.55;
    if (rnd() >= p) continue;
    // gentle drifts: a slow wave of lighter and bluer snow
    const wave = Math.sin(x / 23 + Math.sin(y / 31) * 2) + Math.sin(y / 17 - x / 41);
    let ci = wave > 0.9 ? 0 : wave > -0.3 ? 1 : wave > -1.2 ? 2 : 3;
    if (k > 1) ci = Math.min(3, ci + (rnd() < 0.3 ? 2 : 1)); // trodden snow is a little greyer
    const [cr, cg, cb] = rnd() < 0.004 ? WHITE_RGB : RGB[ci], q = i * 4;
    const thick = k <= 2 || cover[k] >= 0.5;
    d[q] = cr; d[q + 1] = cg; d[q + 2] = cb; d[q + 3] = thick ? 255 : 215;
    if (thick) mask[i] = 1;
  }
  // a hill keeps its shape under the snow: its shady slopes go a little blue
  if (sc.groundShade) for (let i = 0; i < W * H; i++) {
    const f = Math.min(1, 1 - (1 - sc.groundShade[i]) * 0.55), q = i * 4;
    if (f < 1 && d[q + 3]) { d[q] *= f * f; d[q + 1] *= f ** 1.4; d[q + 2] *= f ** 0.8; }
  }
  g.putImageData(im, 0, 0);
  const [fresh, fg] = makeCanvas(W, H);
  fg.drawImage(c, 0, 0);
  sc.snow = c; sc.snowG = g; sc.snowFresh = fresh; sc.snowMask = mask; sc.snowT = 0;
}

// Where the feet of someone standing at (x, y) touch the snow: higher up on a hill.
const snowY = (sc, x, y) => sc.heightAt ? y - sc.heightAt(x, y) : y;

function snowAt(sc, x, y) {
  if (!sc.snowMask) return false;
  y = Math.round(snowY(sc, x, y)); x = Math.round(x);
  return x >= 0 && y >= 0 && x < sc.w && y < sc.h && sc.snowMask[y * sc.w + x] === 1;
}

// Pressing something into the snow: only where snow lies (source-atop).
function snowStamp(sc, fn) {
  if (!sc.snow) return;
  const g = sc.snowG;
  g.globalCompositeOperation = 'source-atop';
  fn(g);
  g.globalCompositeOperation = 'source-over';
}
// One footprint at a walker's feet; side -1 / 1 is the left or right foot.
function snowStep(sc, x, y, dir, side, big = false) {
  snowStamp(sc, g => {
    y = Math.round(snowY(sc, x, y)); x = Math.round(x);
    const across = dir === 'left' || dir === 'right';
    const fx = across ? x : x + side * 2, fy = across ? y + (side > 0 ? 0 : -2) : y - 1;
    if (across) { R(g, fx - 1, fy, big ? 4 : 3, 2, PRINT); R(g, dir === 'right' ? fx + (big ? 2 : 1) : fx - 1, fy, 1, 2, PRINT_DK); }
    else { R(g, fx, fy - 1, 2, big ? 4 : 3, PRINT); R(g, fx, dir === 'down' ? fy + (big ? 2 : 1) : fy - 1, 2, 1, PRINT_DK); }
  });
}
// A bike tyre rolling from (x0, y0) to (x1, y1).
function snowTrack(sc, x0, y0, x1, y1) {
  y0 = snowY(sc, x0, y0); y1 = snowY(sc, x1, y1);
  snowStamp(sc, g => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))), across = Math.abs(x1 - x0) > Math.abs(y1 - y0);
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
      if (across) { R(g, x, y - 1, 1, 2, PRINT); P(g, x, y, PRINT_DK); }
      else { R(g, x - 1, y, 2, 1, PRINT); P(g, x, y, PRINT_DK); }
    }
  });
}
// A cat's paw: just a dot.
function snowPaw(sc, x, y) { snowStamp(sc, g => P(g, Math.round(x), Math.round(snowY(sc, x, y)), PRINT)); }
// Someone rolling down a hill flattens a wide strip of snow.
function snowRoll(sc, x, y0, y1) {
  snowStamp(sc, g => {
    x = Math.round(x);
    for (let y = Math.round(Math.min(y0, y1)); y <= Math.max(y0, y1); y++) {
      const sy = Math.round(snowY(sc, x, y));
      R(g, x - 9, sy, 18, 1, (y & 3) ? '#e6edf5' : '#dbe4ef'); P(g, x - 10, sy, PRINT); P(g, x + 9, sy, PRINT);
    }
  });
}

// Falling snow fills old tracks in again, over a couple of minutes.
function updateSnow(dt) {
  for (const sc of Object.values(G.scenes)) {
    if (!sc.snow) continue;
    sc.snowT += dt;
    if (sc.snowT < 3) continue;
    sc.snowT = 0;
    const g = sc.snowG;
    g.globalAlpha = 0.07; g.drawImage(sc.snowFresh, 0, 0); g.globalAlpha = 1;
  }
}

// Snow caps on a sprite: every surface that faces up gets a couple of rows
// of snow just inside its outline. Cached, so shared sprites stay shared.
const _snowCapped = new Map();
function snowCapped(s) {
  let out = _snowCapped.get(s);
  if (out) return out;
  const w = s.c.width, h = s.c.height;
  const [c, g] = makeCanvas(w, h);
  g.drawImage(s.c, 0, 0);
  const im = g.getImageData(0, 0, w, h), d = im.data;
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
  const isLine = (x, y) => { const q = (y * w + x) * 4; return d[q] < 70 && d[q + 1] < 55 && d[q + 2] < 55 && d[q + 3] > 200; };
  const solid = (x, y) => A(x, y) > 200 && !isLine(x, y);
  const depth = h > 30 ? 3 : 2, put = [];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    if (A(x, y) < 200 || A(x, y - 1) > 20) continue;
    let yy = isLine(x, y) ? y + 1 : y;
    // the snow is thicker in the middle of a ledge than at its ends
    const n = depth - (A(x - 1, y) < 20 || A(x + 1, y) < 20 ? 1 : 0) - ((x * 7 + y * 3) % 5 === 0 ? 1 : 0);
    for (let k = 0; k < Math.max(1, n) && solid(x, yy); k++, yy++) put.push([x, yy, k]);
  }
  for (const [x, y, k] of put) {
    const [r, gg, b] = hexRgb(k === 0 ? '#ffffff' : k === 1 ? '#eef3f9' : '#dbe4ef'), q = (y * w + x) * 4;
    d[q] = r; d[q + 1] = gg; d[q + 2] = b;
  }
  g.putImageData(im, 0, 0);
  // keep whatever else the sprite carries (the Kita's door and bell)
  out = Object.assign({}, s, { c });
  _snowCapped.set(s, out);
  return out;
}

// A tiled roof under snow, rows y0..y1: white with a blue shadow under each
// row of tiles, and here and there a tile peeking out at the lower edge.
function snowRoof(g, r, x0, y0, w, y1, tile) {
  for (let y = y0; y < y1; y += 5) {
    const h = Math.min(5, y1 - y);
    R(g, x0, y, w, h, '#eef3f9'); R(g, x0, y, w, 1, '#fbfdff');
    if (h === 5) R(g, x0, y + 4, w, 1, '#d3dcea');
    for (let i = 0; i < w / 16; i++) if (r() < 0.6) R(g, x0 + (r() * w | 0), y + h - 2, 2 + (r() * 3 | 0), 1, shade(tile, -0.1));
    for (let i = 0; i < w / 40; i++) P(g, x0 + (r() * w | 0), y + 1 + (r() * 3 | 0), '#ffffff');
  }
}

// Make every outdoor scene wintry (called once the scenes are built).
function makeWinter() {
  if (!WINTER) return;
  for (const sc of Object.values(G.scenes)) {
    if (!sc.outdoor) continue;
    buildSnow(sc);
    for (const o of sc.objects) if (o.spr && o.spr.c && !o.noSnow) o.spr = snowCapped(o.spr);
  }
}

// ---- falling snow ---------------------------------------------------------
// Flakes live in screen space; near ones are bigger, fall faster and move
// more with the camera, so the snowfall has some depth.
const flakes = [];
for (let i = 0; i < 170; i++) flakes.push({ x: Math.random() * 2000, y: Math.random() * 2000, z: 0.35 + Math.random() * Math.random() * 1.1, ph: Math.random() * 7 });

function updateSnowfall(dt) {
  for (const f of flakes) {
    f.y += (9 + f.z * 16) * dt;
    f.x += (Math.sin(G.t * 0.7 + f.ph) * 7 - 3) * f.z * dt;
  }
}
function drawSnowfall(ctx, cx, cy) {
  const mod = (v, m) => ((v % m) + m) % m;
  for (const f of flakes) {
    const x = Math.round(mod(f.x - cx * f.z, VW + 4)) - 2, y = Math.round(mod(f.y - cy * f.z, VH + 4)) - 2;
    ctx.globalAlpha = Math.min(1, 0.45 + f.z * 0.5);
    ctx.fillStyle = '#ffffff';
    if (f.z > 1) { ctx.fillRect(x, y, 2, 2); }
    else ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
}
