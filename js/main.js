'use strict';
// ---------------------------------------------------------------------------
// LINA — main loop, player, bike, camera, rendering.
// ---------------------------------------------------------------------------

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let VW = 400, VH = 225, SCALE = 3, vignette = null;

const G = {
  t: 0, started: false, scene: null, scenes: {}, cam: { x: 0, y: 0 },
  particles: [], trans: null, target: null, night: 0, shake: 0, camOff: { x: 0, y: -14 },
};
const Pl = { x: 0, y: 0, dir: 'down', vx: 0, vy: 0, riding: null, dist: 0, frame: 0, kick: 0, moving: false,
  swing: null, slide: null, climb: null, sleep: null, sit: null, ride: null, blink: 0, blinkT: 2.5, jump: 0, earsT: 0, treat: null,
  heart: null, foam: 0, roll: null, dizzy: 0 };
// Things Lina can ride. Pl.riding is the one she is on (or null); a parked
// one stays where she got off. The scooter lives in the Kita's porch and may
// go wherever bikes may, and through the Kita's hallway into its garden.
const bike = { kind: 'bike', scene: 'out', x: 0, y: 0, face: 'right', max: 135, push: 2.8, coast: 1.8, halfW: 9, shadow: 15 };
const scooter = { kind: 'scooter', scene: 'kitaVor', x: 72, y: 70, face: 'right', max: 100, push: 2.2, coast: 0.9, halfW: 8, shadow: 10 };
const VEHICLES = [bike, scooter];
const canRide = (room, v) => room.bikes || (v === scooter && room.scooters);
const cat = { x: 600, y: 520, tx: 600, ty: 520, state: 'sit', t: 2, face: 'right', dist: 0, follow: 0 };
const butterflies = [];
const DIRV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };

// ---------------------------------------------------------------- setup ----
function resize() {
  // The canvas runs at full device resolution; one game pixel = WS device pixels.
  // It fills the screen via CSS and we measure it, rather than trusting
  // innerHeight, which iOS reports too small at launch and after rotating.
  // iOS home screen apps start scrolled up under the status bar; undo that.
  if (scrollX || scrollY) scrollTo(0, 0);
  const dpr = window.devicePixelRatio || 1;
  const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
  // Fit about 235 game pixels vertically, but keep phones in portrait wide enough.
  SCALE = Math.max(2, Math.round(Math.min(h / 235, w / 300)));
  WS = Math.max(2, Math.round(SCALE * dpr));
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if (cv.width === cw && cv.height === ch && vignette) return;
  cv.width = cw; cv.height = ch;
  VW = cv.width / WS; VH = cv.height / WS;
  ctx.imageSmoothingEnabled = false;
  const [c, g] = makeCanvas(Math.ceil(VW), Math.ceil(VH));
  const grd = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
  grd.addColorStop(0, 'rgba(20,10,25,0)'); grd.addColorStop(1, 'rgba(20,10,25,0.55)');
  g.fillStyle = grd; g.fillRect(0, 0, VW, VH);
  vignette = c;
}

let cloudTex = null;
function makeClouds() {
  const [c, g] = makeCanvas(512, 512);
  const r = rng(77);
  for (let i = 0; i < 7; i++) {
    const x = r() * 512, y = r() * 512, rad = 60 + r() * 70;
    for (const [ox, oy] of [[0, 0], [512, 0], [0, 512], [512, 512], [-512, 0], [0, -512], [-512, -512], [512, -512], [-512, 512]]) {
      const grd = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      grd.addColorStop(0, 'rgba(30,20,50,0.16)'); grd.addColorStop(1, 'rgba(30,20,50,0)');
      g.fillStyle = grd; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  cloudTex = c;
}

function init() {
  resize();
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 300));
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
  makeClouds();
  G.scenes.out = buildOutdoor();
  Object.assign(G.scenes, buildInteriors(), buildKita(), buildWiesn(), buildXmas());
  makeWinter();
  G.scene = G.scenes.out;
  const home = OUT.houses[0];
  Pl.x = home.doorWorldX; Pl.y = OUT.sw1 + 14; Pl.dir = 'down';
  bike.x = home.doorWorldX + 34; bike.y = OUT.sw1 + 18; bike.face = 'right';
  const r = rng(9);
  for (let i = 0; i < 7; i++) {
    const [fx, fy] = pick(r, G.scenes.out.flowerSpots);
    butterflies.push({ x: fx, y: fy - 10, hx: fx, hy: fy, t: r() * 10, col: pick(r, ['#ffffff', '#ffd35a', '#7ab8ff', '#f28bb0', '#ff9a4a']), tx: fx, ty: fy });
  }
  snapCamera();
  addEventListener('pointerdown', () => { Input.markAny(); });
  // iOS only lets audio start inside a real touch/click handler, and suspends
  // it again when the app goes to the background.
  for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, () => { if (G.started) Sound.init(); });
  requestAnimationFrame(loop);
}

function startGame() {
  G.started = true;
  Sound.init();
  document.getElementById('title').classList.add('hidden');
  const help = document.getElementById('help');
  help.style.opacity = 1;
  setTimeout(() => { help.style.opacity = 0; }, 12000);
}

// ------------------------------------------------------------ collision ----
function blocked(sc, x, y, hw = 5) {
  const b = sc.bounds;
  if (x - hw < b.x0 || x + hw > b.x1 || y - 4 < b.y0 || y > b.y1) return true;
  const hb = { x: x - hw, y: y - 4, w: hw * 2, h: 4 };
  for (const s of sc.solids) if (overlap(hb, s)) return true;
  return false;
}

// Moves in small steps, one axis at a time. With `slide`, bumping into the
// corner of something nudges the actor sideways around it instead of sticking.
function moveActor(a, dx, dy, hw, slide = false) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  const sx = dx / steps, sy = dy / steps;
  let hitX = false, hitY = false;
  const nudge = (axis, d) => {
    for (let n = 1; n <= 4; n++) for (const sg of [-1, 1]) {
      const ox = axis === 'x' ? 0 : sg * n, oy = axis === 'x' ? sg * n : 0;
      const tx = a.x + ox + (axis === 'x' ? d : 0), ty = a.y + oy + (axis === 'y' ? d : 0);
      if (!blocked(G.scene, tx, ty, hw) && !blocked(G.scene, a.x + Math.sign(ox) * 0.5, a.y + Math.sign(oy) * 0.5, hw)) {
        a.x += Math.sign(ox) * 0.5; a.y += Math.sign(oy) * 0.5; return true;
      }
    }
    return false;
  };
  for (let i = 0; i < steps; i++) {
    if (!hitX && sx) {
      if (!blocked(G.scene, a.x + sx, a.y, hw)) a.x += sx;
      else if (!(slide && !sy && nudge('x', sx))) hitX = true;
    }
    if (!hitY && sy) {
      if (!blocked(G.scene, a.x, a.y + sy, hw)) a.y += sy;
      else if (!(slide && !sx && nudge('y', sy))) hitY = true;
    }
  }
  return { hitX, hitY };
}

function surfaceAt(x, y) {
  if (snowAt(G.scene, x, y)) return 'snow';
  if (G.scene.surfaceAt) return G.scene.surfaceAt(x, y);
  if (!G.scene.outdoor) return G.scene.surface || 'wood';
  return inGravel(x, y) ? 'gravel' : 'soft';
}

// -------------------------------------------------------------- effects ----
function burst(x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    const p = { x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 25,
      g: 0, life: 1.2 + Math.random() * 0.6, kind, col: null };
    p.max = p.life;
    if (kind === 'heart' || kind === 'star' || kind === 'note' || kind === 'z') { p.vy = -18 - Math.random() * 12; p.vx *= 0.6; }
    if (kind === 'note') p.spr = pick(Math.random, SPR.icon.notes);
    if (kind === 'confetti') { p.col = pick(Math.random, ['#e5484d', '#ffd35a', '#4fb35a', '#4a8ad0', '#f28bb0', '#c86ad8']); p.vy = -50 - Math.random() * 40; p.vx *= 2.5; p.g = 90; }
    if (kind === 'crumb') { p.col = pick(Math.random, ['#c6863f', '#e2a95c', '#f0d09a']); p.g = 120; p.vy = -40; p.life = p.max = 0.9; }
    if (kind === 'spark') { p.col = pick(Math.random, ['#ffd24a', '#ff9a3c', '#fff0a0']); p.vy = -30 - Math.random() * 30; p.life = p.max = 0.8; }
    if (kind === 'leaf') { p.col = pick(Math.random, ['#55873d', '#76a54a', '#3c6934']); p.g = 40; p.vy = -35; p.vx *= 1.8; }
    if (kind === 'debris') { p.col = pick(Math.random, ['#9a9698', '#bdb19c', '#7d5c3e', '#c4bfb6']); p.g = 160; p.vy = -35 - Math.random() * 25; p.vx *= 1.4; p.life = p.max = 0.6; }
    if (kind === 'drop') { p.col = pick(Math.random, ['#8fc4ff', '#bfe3ff', '#5f9fd8']); p.g = 150; p.vy = -30 - Math.random() * 25; p.life = p.max = 0.6; }
    if (kind === 'sand') { p.col = pick(Math.random, ['#dcc48f', '#c7ad78', '#ead6a8']); p.g = 130; p.vy = -35 - Math.random() * 20; p.vx *= 1.4; p.life = p.max = 0.7; }
    if (kind === 'dust') { p.col = 'rgba(220,205,180,0.8)'; p.vy = -6 - Math.random() * 6; p.vx *= 0.4; p.life = p.max = 0.5; }
    if (kind === 'z') { p.vx = 6 + Math.random() * 6; p.life = p.max = 2.2; }
    G.particles.push(p);
  }
}

function updateParticles(dt) {
  for (const p of G.particles) {
    p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'heart' || p.kind === 'note' || p.kind === 'z' || p.kind === 'fallleaf') p.x += Math.sin(p.life * 5) * 0.3;
    if (p.kind === 'fallleaf' && p.y > p.floor) { p.vy = 0; p.vx = 0; p.g = 0; }
  }
  G.particles = G.particles.filter(p => p.life > 0);
}

function drawParticles() {
  for (const p of G.particles) {
    const a = Math.min(1, p.life / Math.min(0.5, p.max * 0.5));
    ctx.globalAlpha = a;
    if (p.kind === 'heart') drawSprite(ctx, SPR.icon.heart, p.x, p.y);
    else if (p.kind === 'star') drawSprite(ctx, SPR.icon.star, p.x, p.y);
    else if (p.kind === 'note') drawSprite(ctx, p.spr, p.x, p.y);
    else if (p.kind === 'z') drawSprite(ctx, SPR.icon.z, p.x, p.y);
    else if (p.draw) p.draw(ctx, p);
    else { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.kind === 'confetti' || p.kind === 'fallleaf' ? 2 : 1, 1); }
  }
  ctx.globalAlpha = 1;
}

// --------------------------------------------------------------- treats -----
// Something to eat in Lina's hand: an ice cream, a bag of chestnuts, a
// chocolate fruit skewer, chips. draw(ctx, x, y, left) draws it standing on
// her hand at (x, y) with `left` bites still to go; every `every` seconds
// she takes one, with `sound`.
function giveTreat(draw, bites, every, sound = 'yum') {
  Pl.treat = { draw, left: bites, every, t: every, sound };
}
function updateTreat(dt) {
  const tr = Pl.treat;
  if (!tr || (tr.t -= dt) > 0) return;
  tr.t = tr.every;
  if (--tr.left <= 0) { Pl.treat = null; Sound.yum(); burst(Pl.x, Pl.y - 20, 'heart', 2); return; }
  Sound[tr.sound](); if (tr.sound === 'crunch') burst(Pl.x, Pl.y - 22, 'crumb', 3);
}
// An ice cream with its scoops (bottom first), eaten one scoop at a time.
function giveIce(scoops, sec) {
  giveTreat((ctx, x, y, left) => drawIceCone(ctx, x, y, scoops.slice(0, left)), scoops.length, sec / scoops.length);
}

// ---------------------------------------------------------------- bike -----
function mount(v) {
  Pl.riding = v; Pl.x = v.x; Pl.y = v.y; Pl.dir = v.face; Pl.vx = Pl.vy = 0;
  v.scene = null; Sound.pop();
}
function dismount() {
  const v = Pl.riding;
  Pl.riding = null;
  v.scene = G.scene.id; v.x = Pl.x; v.y = Pl.y;
  v.face = Pl.dir === 'left' ? 'left' : 'right';
  for (const [dx, dy] of [[0, 10], [0, -10], [14, 0], [-14, 0], [0, 16]]) {
    if (!blocked(G.scene, Pl.x + dx, Pl.y + dy)) { Pl.x += dx; Pl.y += dy; break; }
  }
  Pl.vx = Pl.vy = 0; Pl.dir = 'down';
  Sound.pop();
}

// ---------------------------------------------------------------- swing ----
function startSwing(o) {
  Pl.swing = { obj: o, timer: 0 }; o.rider = true; o.amp = Math.max(o.amp, 0.2);
  Sound.boing();
}
function leaveSwing() {
  const o = Pl.swing.obj; o.rider = false; Pl.swing = null;
  Pl.x = o.seatX; Pl.y = o.y + 10; Pl.dir = 'down';
}

// ---------------------------------------------------------------- slide ----
// Climb the ladder, sit down on top, whoosh down the chute, hop off.
function startSlide(o) {
  Pl.slide = { obj: o, t: 0, z: 0, spr: SPR.lina.up[0], step: 0 };
  Pl.x = o.x + 5; Pl.y = o.y + 1; Pl.dir = 'up'; Pl.vx = Pl.vy = 0;
}
function updateSlide(dt) {
  const s = Pl.slide, o = s.obj, L = o.slide, T = L.T, t0 = s.t;
  s.t += dt;
  if (s.t < T.climb) {
    const f = Math.floor(s.t * 8) % 4;
    if (f !== s.step && f % 2) Sound.step('wood');
    s.step = f; s.spr = SPR.lina.up[f]; s.z = -L.top[1] * s.t / T.climb;
  } else if (s.t < T.sit) {
    Pl.x = o.x + L.top[0] - 4; s.z = -L.top[1]; s.spr = SPR.slideSit;
  } else if (s.t < T.ride) {
    if (t0 < T.sit) Sound.wheee();
    const x0 = L.top[0] - 2, k = (s.t - T.sit) / (T.ride - T.sit), lx = x0 + (L.out[0] - x0) * k * k;
    Pl.x = o.x + lx; s.z = -slideSurface(L, lx);
  } else {
    Pl.slide = null;
    Pl.x = o.x + L.out[0] + 8; Pl.y = o.y + 3; Pl.dir = 'right';
    if (blocked(G.scene, Pl.x, Pl.y)) Pl.y += 8;
    Pl.jump = 0.42; Sound.boing();
    burst(Pl.x, Pl.y, 'dust', 4); burst(Pl.x, Pl.y - 30, 'star', 3);
  }
}

// --------------------------------------------------------------- rolling ---
// Lying down on a hill and rolling down it like a log, head to the left.
// The slope speeds the roll up, the grass at the bottom slows it down, and
// after a moment lying still on her back the roller is done (rollStep
// returns true). Lina and the children in the Kita garden roll the same way.
function startRolling(dir) { return { vy: dir * 30, dist: 0, rest: 0, t: 0 }; }
function rollStep(a, r, dt) {
  r.t += dt;
  if (r.rest > 0) return (r.rest -= dt) <= 0;
  const h = G.scene.heightAt || (() => 0), z = h(a.x, a.y);
  const fall = (h(a.x, a.y - 1) - h(a.x, a.y + 1)) / 2; // > 0 where the ground drops towards the front
  r.vy += fall * 200 * dt;
  const drag = (z > 0 ? 35 : 120) * dt;
  if ((Math.abs(r.vy) <= drag && Math.abs(fall) < 0.08) || r.t > 8) { r.vy = 0; r.rest = 0.6; return false; }
  r.vy = Math.max(-120, Math.min(120, r.vy - Math.sign(r.vy) * drag));
  const oy = a.y, hit = moveActor(a, 0, r.vy * dt, 6);
  if (hit.hitY) { r.vy = 0; r.rest = 0.6; }
  r.dist += a.y - oy;
  snowRoll(G.scene, a.x, oy, a.y);
  return false;
}
// The rolling body: lying on her back, on her side, on her tummy, on the
// other side, in turn (walk sprites, turned a quarter to the left).
const _lying = new Map();
function lyingSprite(s) {
  let out = _lying.get(s);
  if (out) return out;
  const w = s.c.width, h = s.c.height, [c, g] = makeCanvas(h, w);
  g.translate(0, w); g.rotate(-Math.PI / 2); g.drawImage(s.c, 0, 0);
  // anchor at the middle of the body and the bottom of what is drawn, so every turn rests on the ground
  const d = g.getImageData(0, 0, h, w).data;
  let x0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < w; y++) for (let x = 0; x < h; x++) if (d[(y * h + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  out = { c, ax: Math.round((x0 + x1) / 2), ay: y1 };
  _lying.set(s, out);
  return out;
}
function rollSprite(set, r) {
  const turns = [set.down[0], set.left[0], set.up[0], set.right[0]];
  return lyingSprite(r.rest > 0 ? turns[0] : turns[((Math.floor(r.dist / 5) % 4) + 4) % 4]);
}
// A few little stars going round the head of someone who has just rolled.
function drawDizzy(ctx, x, y) {
  for (let i = 0; i < 3; i++) {
    const a = G.t * 5 + i * 2.1, sx = Math.round(x + Math.cos(a) * 7), sy = Math.round(y + Math.sin(a) * 2);
    ctx.fillStyle = Math.sin(a) > 0 ? '#ffd35a' : '#fff0a0';
    ctx.fillRect(sx, sy - 1, 1, 3); ctx.fillRect(sx - 1, sy, 3, 1);
  }
}
// Up at the top Lina lies down along the crest and rolls towards the house;
// behind the crest (and the tap up there) she rolls down the back.
function startRoll(hill) {
  let dir = 1;
  if (Pl.y < hill.cy - 12) dir = -1;
  else if (hill.heightAt(Pl.x, Pl.y) > hill.top * 0.75) Pl.y = Math.max(Pl.y, hill.cy);
  else if (Pl.y < hill.cy) dir = -1;
  Pl.roll = startRolling(dir); Pl.vx = Pl.vy = 0;
  Sound.wheee();
}
function updateRoll(dt) {
  const r = Pl.roll, turn = Math.floor(r.dist / 10);
  if (rollStep(Pl, r, dt)) {
    Pl.roll = null; Pl.dir = 'down'; Pl.dizzy = 1.6;
    Sound.giggle(1.15); burst(Pl.x, Pl.y - liftAt(Pl.x, Pl.y) - 34, 'star', 3);
    return;
  }
  if (Math.floor(r.dist / 10) !== turn) Sound.step(surfaceAt(Pl.x, Pl.y));
}

// How high the ground lies under (x, y) in this scene (on a hill), in whole pixels.
function liftAt(x, y) { return G.scene && G.scene.heightAt ? Math.round(G.scene.heightAt(x, y)) : 0; }

// -------------------------------------------------------------- climbing ---
// On the jungle gym Lina moves over the front face: u is sideways from its
// middle, z the height of her feet. Up on top she stands and cheers. Climb
// down to the ground to step off, or press a button to jump down.
function startClimb(o) {
  Pl.climb = { obj: o, u: Math.max(-15, Math.min(15, Pl.x - o.x)), z: 2, dist: 0, top: false, step: 0 };
  Pl.y = o.y + 2; Pl.dir = 'up'; Pl.vx = Pl.vy = 0;
  Sound.step('wood');
}
function leaveClimb(jump) {
  const c = Pl.climb, o = c.obj;
  Pl.climb = null;
  Pl.x = o.x + c.u; Pl.y = o.y + 8; Pl.dir = 'down';
  if (blocked(G.scene, Pl.x, Pl.y)) Pl.y += 8;
  if (jump) { Pl.jump = 0.42; Sound.boing(); burst(Pl.x, Pl.y, 'dust', 4); }
}
function updateClimb(dt, mv, mag) {
  const c = Pl.climb, o = c.obj, H = CLIMB.h;
  if (Input.pressed('interact') || Input.pressed('bell')) { leaveClimb(true); return; }
  if (c.z <= 0 && mv.y > 0.5) { leaveClimb(false); return; }
  const ou = c.u, oz = c.z;
  c.u = Math.max(-15, Math.min(15, c.u + mv.x * 28 * dt));
  c.z = Math.max(0, Math.min(H, c.z - mv.y * 26 * dt));
  const moved = Math.hypot(c.u - ou, c.z - oz);
  c.dist += moved;
  const f = Math.floor(c.dist / 5) % 4;
  if (moved > 0 && f !== c.step && f % 2) Sound.step('wood');
  c.step = f;
  const top = c.z >= H;
  if (top && !c.top) { Sound.yay(); burst(o.x + c.u, o.y - H - 26, 'star', 5); burst(o.x + c.u, o.y - H - 26, 'confetti', 14); }
  c.top = top;
  Pl.x = o.x + c.u;
  if (!moved) c.step = 0;
}

// ---------------------------------------------------------------- sleep ----
function startSleep(bed) {
  Pl.sleep = { bed, t: 0, z: 0.6, song: 0 };
  Pl.vx = Pl.vy = 0;
  Sound.hold(true);
  Sound.sparkle();
}
function wake() {
  const b = Pl.sleep.bed;
  Pl.sleep = null;
  Pl.x = b.x + 22; Pl.y = b.y - 8; Pl.dir = 'down';
  if (blocked(G.scene, Pl.x, Pl.y)) { Pl.x = b.x; Pl.y = b.y + 10; }
  Sound.hold(false);
  Sound.chirp();
  burst(Pl.x, Pl.y - 26, 'star', 5);
}
function updateSleep(dt, mag) {
  const s = Pl.sleep;
  s.t += dt; s.z -= dt; s.song -= dt;
  if (s.song <= 0 && s.t > 0.8) s.song = Sound.lullaby() + 2.5;
  if (s.z <= 0) { s.z = 1.1; burst(s.bed.x + 4, s.bed.y - 34, 'z', 1); }
  if (s.t > 1.5 && (mag > 0.5 || Input.pressed('interact') || Input.pressed('bell'))) wake();
}
// Lina tucked in: head on the pillow, blanket pulled up, hands on top.
// Other children sleep the same way, with their own head and blanket.
const PINK_BLANKET = ['#ec94b2', '#f19cb9', '#f7bfd2', '#d97a9e', '#e38aab', '#c96d8f'];
function drawSleeper(b, who = { head: SPR.sleepHead, skin: LC.skin, blanket: PINK_BLANKET, phase: 0 }) {
  const bx = Math.round(b.x) - 14, by = Math.round(b.y) - 41;
  const breathe = Math.sin(G.t * 1.6 + who.phase) > 0 ? 0 : 1;
  const [bl, blBump, blHi, blSide, blFold, blHem] = who.blanket;
  drawSprite(ctx, who.head, b.x, by + 18);
  const R2 = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx + x, by + y, w, h); };
  R2(2, 19, 24, 17, bl);
  R2(7, 22 - breathe, 14, 11 + breathe, blBump); R2(7, 22 - breathe, 14, 1, blHi);
  R2(6, 23 - breathe, 1, 10, blSide); R2(21, 23 - breathe, 1, 10, blSide);
  R2(2, 18, 24, 3, blHi); R2(2, 20, 24, 1, blFold); R2(2, 34, 24, 2, blHem);
  for (const [x, y] of [[4, 25], [23, 27], [13, 29]]) { R2(x, y, 1, 1, '#fff'); R2(x + 2, y, 1, 1, '#fff'); R2(x, y + 1, 3, 1, '#fff'); R2(x + 1, y + 2, 1, 1, '#fff'); }
  R2(8, 18, 2, 2, who.skin); R2(18, 18, 2, 2, who.skin);
}

// ---------------------------------------------------------------- bench ----
// Sitting down on a bench (the kindergarten cloakroom, a beer table). The
// bench draws Lina itself; get up by walking away or pressing a button.
// A bench can seat her itself (sitAt), give Ⓐ something to do while she
// sits (sitAct), and say where she stands up (standY, onStand).
function startSit(o) {
  Pl.sit = { obj: o, t: 0 };
  if (o.sitAt) o.sitAt(Pl);
  else { const [a, b] = o.seat || [0, 0]; Pl.x = o.x + Math.max(a, Math.min(b, Pl.x - o.x)); Pl.y = o.y + 1; }
  Pl.dir = 'down'; Pl.vx = Pl.vy = 0;
  Sound.step('wood');
}
function updateSit(dt, mag) {
  const s = Pl.sit, o = s.obj;
  s.t += dt;
  if (s.t > 0.4 && o.sitAct && Input.pressed('interact')) { o.sitAct(); return; }
  if (s.t > 0.4 && (mag > 0.5 || Input.pressed('interact') || Input.pressed('bell'))) {
    Pl.sit = null;
    Pl.y = o.standY ?? o.y + 9;
    if (blocked(G.scene, Pl.x, Pl.y)) Pl.y = o.standY !== undefined ? o.y + 8 : Pl.y + 6;
    if (o.onStand) o.onStand();
    Sound.step('wood');
  }
}

// ---------------------------------------------------------------- rides ----
// On a fairground ride (the carousel, the Ferris wheel) the ride draws Lina,
// moves her along, tells the camera where to look and lets her off again.
function updateRide(dt, mv, mag) { if (Pl.ride.obj.rideUpdate) Pl.ride.obj.rideUpdate(dt, mv, mag); }

// -------------------------------------------------------------- targets ----
function findTarget() {
  if (Pl.riding || Pl.swing || Pl.slide || Pl.climb || Pl.sleep || Pl.sit || Pl.ride || Pl.roll || G.trans) return null;
  const [dx, dy] = DIRV[Pl.dir];
  const fx = Pl.x + dx * 10, fy = Pl.y - 3 + dy * 8;
  let best = null, bd = 24;
  const consider = (o, ix, iy) => { const d = Math.hypot(ix - fx, iy - fy); if (d < bd) { bd = d; best = o; } };
  for (const o of G.scene.objects) if (o.interact) consider(o, o.ix ?? o.x, o.iy ?? o.y);
  for (const t of VEHICLE_TARGETS) if (t.v.scene === G.scene.id) consider(t, t.v.x, t.v.y - 2);
  if (G.scene === G.scenes.out) consider(CAT_TARGET, cat.x, cat.y);
  return best;
}
const VEHICLE_TARGETS = VEHICLES.map(v => ({ v, interact: () => mount(v), get x() { return v.x; }, get top() { return v.y - 22; } }));
const CAT_TARGET = {
  interact() { Sound.meow(); burst(cat.x, cat.y - 12, 'heart', 3); cat.state = 'sit'; cat.t = 1.2; cat.follow = 14; cat.face = Pl.x < cat.x ? 'left' : 'right'; },
  get x() { return cat.x; }, get top() { return cat.y - 14; },
};
function targetTop(o) {
  if (o.top !== undefined) return o.top;
  return o.y - (o.spr ? o.spr.ay : 20);
}

// ------------------------------------------------------------ scenes -------
function goTo(sceneId, x, y, dir, sound = 'door') {
  if (G.trans) return;
  Sound[sound]();
  G.trans = { t: 0, dur: 0.35, stage: 'out', cb: () => {
    G.scene = G.scenes[sceneId]; Pl.x = x; Pl.y = y; Pl.dir = dir; Pl.vx = Pl.vy = 0;
    G.particles = [];
    Sound.setMood(G.scene.mood || (G.scene.outdoor ? 'out' : 'in'));
    snapCamera();
  } };
}

// A door leads to d.to, arriving at d.at (or the room's entrance). Doors
// with `when` only open while it says so (the kindergarten wants a ring).
function checkDoors(mv) {
  const hb = { x: Pl.x - 5, y: Pl.y - 4, w: 10, h: 4 };
  for (const d of G.scene.doors) {
    if (!overlap(hb, d)) continue;
    if ((d.need === 'up' && mv.y < -0.3) || (d.need === 'down' && mv.y > 0.3)) {
      if (d.when && !d.when()) { if (d.locked) d.locked(); continue; }
      const room = G.scenes[d.to];
      const at = d.at || { x: room.entry.x, y: room.entry.y, dir: 'up' };
      if (Pl.riding && !canRide(room, Pl.riding)) dismount();
      if (d.onUse) d.onUse();
      goTo(d.to, at.x, at.y, at.dir, d.sound);
      return;
    }
  }
}

// -------------------------------------------------------------- player -----
function updatePlayer(dt) {
  const mv = Input.move();
  const mag = Math.hypot(mv.x, mv.y);

  if (Pl.sleep) { updateSleep(dt, mag); return; }
  if (Pl.ride) { updateRide(dt, mv, mag); return; }
  if (Pl.sit) { updateSit(dt, mag); return; }
  if (Pl.slide) { updateSlide(dt); return; }
  if (Pl.dizzy > 0) Pl.dizzy -= dt;
  if (Pl.roll) { updateRoll(dt); return; }
  if (Pl.climb) { updateClimb(dt, mv, mag); return; }
  if (Pl.swing) {
    Pl.swing.timer += dt;
    const o = Pl.swing.obj;
    o.amp = Math.min(0.9, o.amp + dt * 0.25);
    if (Input.pressed('interact') || Input.pressed('bell') || (Pl.swing.timer > 0.8 && mag > 0.5)) leaveSwing();
    return;
  }

  if (Input.pressed('bell')) {
    if (Pl.riding === bike) { Sound.bell(); burst(Pl.x, Pl.y - 40, 'note', 2); }
    else if (Pl.riding) { Sound.squeak(); burst(Pl.x, Pl.y - 38, 'star', 2); }
    else if (Pl.jump <= 0) { Pl.jump = 0.42; Sound.boing(); }
  }
  if (Input.pressed('interact')) {
    if (Pl.riding) dismount();
    else if (G.target) G.target.interact(G.target);
  }

  let speed;
  if (Pl.riding) {
    // the scooter only speeds up while she kicks, and rolls out longer
    const v = Pl.riding, tx = mv.x * v.max, ty = mv.y * v.max;
    const k = mag > 0.1 ? v.push : v.coast;
    Pl.vx += (tx - Pl.vx) * Math.min(1, k * dt);
    Pl.vy += (ty - Pl.vy) * Math.min(1, k * dt);
    if (Math.hypot(Pl.vx, Pl.vy) < 2 && mag < 0.1) Pl.vx = Pl.vy = 0;
  } else if (surfaceAt(Pl.x, Pl.y) === 'ice') {
    // on the ice she glides: slow to get going, slow to stop
    const k = Math.min(1, 1.3 * dt);
    Pl.vx += (mv.x * 72 - Pl.vx) * k; Pl.vy += (mv.y * 72 - Pl.vy) * k;
    if (Math.hypot(Pl.vx, Pl.vy) < 1.5 && mag < 0.1) Pl.vx = Pl.vy = 0;
  } else {
    Pl.vx = mv.x * 60; Pl.vy = mv.y * 60;
    // up a hill she walks slower, down it a little quicker
    if (G.scene.heightAt && mag > 0.1) {
      const ux = mv.x / mag, uy = mv.y / mag, h = G.scene.heightAt;
      const up = (h(Pl.x + ux, Pl.y + uy) - h(Pl.x - ux, Pl.y - uy)) / 2;
      const k = up > 0 ? 1 / (1 + up * 0.9) : 1 - up * 0.2;
      Pl.vx *= k; Pl.vy *= k;
    }
  }
  speed = Math.hypot(Pl.vx, Pl.vy);

  // facing
  const fx = Pl.riding ? Pl.vx : mv.x, fy = Pl.riding ? Pl.vy : mv.y;
  if (Math.hypot(fx, fy) > (Pl.riding ? 8 : 0.2)) {
    if (Math.abs(fx) > Math.abs(fy) * 1.15) Pl.dir = fx > 0 ? 'right' : 'left';
    else if (Math.abs(fy) > Math.abs(fx) * 1.15) Pl.dir = fy > 0 ? 'down' : 'up';
  }

  const ox = Pl.x, oy = Pl.y;
  const hit = moveActor(Pl, Pl.vx * dt, Pl.vy * dt, Pl.riding && (Pl.dir === 'left' || Pl.dir === 'right') ? Pl.riding.halfW : 5, !Pl.riding);
  if (Pl.riding) { if (hit.hitX) Pl.vx *= -0.2; if (hit.hitY) Pl.vy *= -0.2; }
  const onIce = !Pl.riding && surfaceAt(Pl.x, Pl.y) === 'ice';
  if (onIce) { if (hit.hitX) Pl.vx = 0; if (hit.hitY) Pl.vy = 0; }
  const moved = Math.hypot(Pl.x - ox, Pl.y - oy);
  Pl.dist += moved;
  Pl.moving = moved > 0.05;

  const prev = Pl.frame;
  if (Pl.riding === bike) Pl.frame = Math.floor(Pl.dist / 6) % 4;
  else if (Pl.riding) {
    // kick off while she pushes the stick and isn't at full speed yet, else stand and roll
    Pl.kick = mag > 0.1 && speed < scooter.max * 0.92 ? Pl.kick + dt * 5.5 : 0;
    Pl.frame = Math.floor(Pl.kick) % 4;
    if (prev !== Pl.frame && Pl.frame === 1) Sound.step(surfaceAt(Pl.x, Pl.y));
  }
  else if (onIce) Pl.frame = Pl.moving && mag > 0.2 ? [0, 1, 0, 3][Math.floor(Pl.dist / 12) % 4] : 0;
  else Pl.frame = Pl.moving ? Math.floor(Pl.dist / 7) % 4 : 0;
  if (!Pl.riding && Pl.moving && prev !== Pl.frame) {
    const surf = surfaceAt(Pl.x, Pl.y);
    if (Pl.frame === 1 || Pl.frame === 3) Sound.step(surf);
    if (surf === 'snow') snowStep(G.scene, Pl.x, Pl.y, Pl.dir, Pl.frame % 2 ? -1 : 1);
  }
  // the bike and the scooter leave a tyre track in the snow
  if (Pl.riding && moved > 0) snowTrack(G.scene, ox, oy, Pl.x, Pl.y);
  if (Pl.riding === bike && speed > 90 && Math.random() < dt * 10 && G.scene.outdoor) {
    burst(Pl.x - Math.sign(Pl.vx) * 10, Pl.y - 1, 'dust', 1);
  }

  // too loud here: hands over her ears (not while holding the handlebars)
  const loud = !Pl.riding && G.scene.loudAt && G.scene.loudAt(Pl.x, Pl.y);
  Pl.earsT = loud ? 0.25 : Math.max(0, Pl.earsT - dt);

  // eating whatever she has in her hand, one bite after the other
  updateTreat(dt);

  if (Pl.jump > 0) Pl.jump -= dt;
  Pl.blinkT -= dt;
  if (Pl.blinkT < 0) { Pl.blink = 0.13; Pl.blinkT = 2.2 + Math.random() * 2.5; }
  if (Pl.blink > 0) Pl.blink -= dt;

  checkDoors(mv);
}

// ----------------------------------------------------------- world life ----
function updateCat(dt) {
  const sc = G.scenes.out;
  cat.t -= dt;
  if (cat.follow > 0) cat.follow -= dt;
  const following = cat.follow > 0 && G.scene === sc;
  if (following) {
    const side = Pl.dir === 'left' ? 16 : -16;
    cat.tx = Pl.x + side; cat.ty = Pl.y + 4;
    if (cat.t <= 0) cat.state = 'walk';
  }
  if (cat.state === 'sit') {
    if (cat.t <= 0 && !following) {
      cat.state = 'walk';
      cat.tx = Math.max(60, Math.min(OUT.junction - 90, cat.x + (Math.random() - 0.5) * 220));
      cat.ty = Math.max(OUT.sw2B + 20, Math.min(OUT.H - 60, cat.y + (Math.random() - 0.5) * 140));
      cat.t = 8;
    }
    return;
  }
  const dx = cat.tx - cat.x, dy = cat.ty - cat.y, d = Math.hypot(dx, dy);
  const stopDist = following ? 10 : 2;
  if (d < stopDist || cat.t <= 0) {
    if (!following) { cat.state = 'sit'; cat.t = 2 + Math.random() * 5; }
    else cat.state = 'sit';
    return;
  }
  const sp = following ? Math.min(90, 30 + d * 1.5) : 22;
  const ox = cat.x, oy = cat.y;
  const saved = G.scene; G.scene = sc;
  moveActor(cat, dx / d * sp * dt, dy / d * sp * dt, 4);
  G.scene = saved;
  const moved = Math.hypot(cat.x - ox, cat.y - oy);
  if (Math.floor((cat.dist + moved) / 3) !== Math.floor(cat.dist / 3) && snowAt(sc, cat.x, cat.y)) snowPaw(sc, cat.x + (Math.floor(cat.dist / 3) % 2 ? 1 : -1), cat.y);
  cat.dist += moved;
  if (moved < 0.01 && !following) { cat.state = 'sit'; cat.t = 1 + Math.random() * 2; }
  if (Math.abs(dx) > 1) cat.face = dx > 0 ? 'right' : 'left';
}

function updateButterflies(dt) {
  if (WINTER) return; // no butterflies in the snow
  for (const b of butterflies) {
    b.t += dt;
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
    if (d < 4 || Math.random() < dt * 0.2) {
      b.tx = b.hx + (Math.random() - 0.5) * 80; b.ty = b.hy - 10 + (Math.random() - 0.5) * 50;
    }
    if (d > 0.1) { b.x += dx / d * 18 * dt; b.y += dy / d * 18 * dt; }
    b.x += Math.sin(b.t * 7) * 0.3; b.y += Math.cos(b.t * 9) * 0.35;
    // flee from Lina a little
    const pd = Math.hypot(b.x - Pl.x, b.y - (Pl.y - 12));
    if (pd < 20 && G.scene === G.scenes.out) { b.ty -= 30; b.tx += (b.x - Pl.x) * 2; }
  }
}

function spawnLeaves(dt) {
  if (WINTER || !G.scene.outdoor || Math.random() > dt * 1.6) return;
  const trees = G.scene.objects.filter(o => o.tree && o.x > G.cam.x - 20 && o.x < G.cam.x + VW + 20 && o.y > G.cam.y && o.y < G.cam.y + VH + 60);
  if (!trees.length) return;
  const t = pick(Math.random, trees);
  G.particles.push({ kind: 'fallleaf', x: t.x + (Math.random() - 0.5) * 30, y: t.y - 40 - Math.random() * 10, vx: 4 + Math.random() * 6, vy: 10,
    g: 0, life: 4, max: 4, floor: t.y + Math.random() * 20, col: pick(Math.random, ['#e0a14a', '#c07234', '#9cc35e', '#f2c46a']) });
}

function updateWorld(dt) {
  G.t += dt;
  updateCat(dt);
  updateButterflies(dt);
  spawnLeaves(dt);
  if (WINTER) { updateSnow(dt); updateSnowfall(dt); }
  updateParticles(dt);
  G.scenes.out.update(dt);
  for (const o of G.scene.objects) {
    if (o.hop > 0) o.hop -= dt;
    if (o.update) o.update(dt);
    if (o.amp !== undefined) {
      o.phase += dt * 3.2;
      if (!o.rider) o.amp = Math.max(0, o.amp - dt * 0.35);
    }
  }
  if (Pl.foam > 0) Pl.foam -= dt;
  G.night += ((Pl.sleep ? 0.62 : 0) - G.night) * Math.min(1, dt * 1.5);
  if (G.shake > 0) G.shake -= dt;
  if (G.trans) {
    G.trans.t += dt;
    if (G.trans.t >= G.trans.dur) {
      if (G.trans.stage === 'out') { G.trans.cb(); G.trans.stage = 'in'; G.trans.t = 0; }
      else G.trans = null;
    }
  }
}

// -------------------------------------------------------------- camera -----
// The camera follows Lina's exact position plus a smoothed offset (snapped
// to device pixels), so she stays perfectly still on screen while the world
// glides underneath her in sub-pixel steps, in every direction.
function camFocusOffset() {
  let fx, fy;
  if (Pl.swing) { fx = Pl.swing.obj.x; fy = Pl.swing.obj.y - 20; }
  else if (Pl.sleep) { fx = Pl.sleep.bed.x + 20; fy = Pl.sleep.bed.y - 20; }
  else if (Pl.ride && Pl.ride.obj.focus) [fx, fy] = Pl.ride.obj.focus();
  else { fx = Pl.x + (Pl.riding ? Pl.vx * 0.35 : 0); fy = Pl.y - 14 - liftAt(Pl.x, Pl.y) + (Pl.riding ? Pl.vy * 0.3 : 0); }
  return [fx - Pl.x, fy - Pl.y];
}
function updateCamera(dt, snap = false) {
  const sc = G.scene, [ox, oy] = camFocusOffset();
  if (snap) { G.camOff.x = ox; G.camOff.y = oy; }
  else { const k = 1 - Math.exp(-dt * 4); G.camOff.x += (ox - G.camOff.x) * k; G.camOff.y += (oy - G.camOff.y) * k; }
  const halfW = Math.floor(cv.width / 2) / WS, halfH = Math.floor(cv.height / 2) / WS;
  let x = Pl.x + snapPx(G.camOff.x) - halfW;
  let y = Pl.y + snapPx(G.camOff.y) - halfH;
  x = sc.w <= VW ? snapPx((sc.w - VW) / 2) : Math.max(0, Math.min(sc.w - VW, x));
  y = sc.h <= VH ? snapPx((sc.h - VH) / 2) : Math.max(0, Math.min(sc.h - VH, y));
  G.cam.x = x; G.cam.y = y;
}
function snapCamera() { updateCamera(0, true); }

// -------------------------------------------------------------- render -----
// The gingerbread heart round Lina's neck and a beer foam moustache, drawn
// over her sprites. (bx, by) is where pixel (0, 0) of her front or side view
// lands; side views get the heart edge on, sx is its left column there.
function drawHeartFront(ctx, bx, by) {
  if (!Pl.heart) return;
  ctx.fillStyle = '#e5484d'; ctx.fillRect(bx + 6, by + 13, 1, 1); ctx.fillRect(bx + 12, by + 13, 1, 1);
  lebHeart(ctx, bx + 5, by + 14, Pl.heart.col);
}
function drawHeartSide(ctx, sx, by, iceLeft) {
  if (!Pl.heart) return;
  ctx.fillStyle = '#9a5a2e'; ctx.fillRect(sx, by + 14, 2, 7);
  ctx.fillStyle = Pl.heart.col; ctx.fillRect(sx + (iceLeft ? 0 : 1), by + 14, 1, 7);
}
function drawFoam(ctx, bx, by) {
  if (Pl.foam <= 0) return;
  ctx.fillStyle = '#fffaf0'; ctx.fillRect(bx + 8, by + 10, 4, 1); ctx.fillRect(bx + 8, by + 11, 1, 1); ctx.fillRect(bx + 11, by + 11, 1, 1);
}
// Lina sitting (on a swing, a bench, at a beer table), front view.
function drawLinaSit(ctx, x, y) {
  drawSprite(ctx, SPR.linaSit, x, y);
  const bx = snapPx(x) - 10, by = snapPx(y) - 22;
  drawHeartFront(ctx, bx, by); drawFoam(ctx, bx, by);
}

function drawPlayer() {
  if (Pl.swing || Pl.sleep || Pl.sit || Pl.ride) return;
  if (Pl.slide) { drawSprite(ctx, Pl.slide.spr, Pl.x, Pl.y - 1 - Pl.slide.z); return; }
  if (Pl.roll) { drawSprite(ctx, rollSprite(SPR.lina, Pl.roll), Pl.x, Pl.y); return; }
  if (Pl.climb) {
    const c = Pl.climb, o = c.obj;
    if (c.top) drawSprite(ctx, SPR.lina.down[Math.sin(G.t * 8) > 0 ? 1 : 3], Pl.x, o.y - CLIMB.h - 3 - (Math.sin(G.t * 8) > 0 ? 1 : 0));
    else drawSprite(ctx, SPR.lina.up[c.step], Pl.x, o.y - 1 - c.z);
    return;
  }
  const z = Pl.jump > 0 ? Math.sin(Math.PI * (1 - Pl.jump / 0.42)) * 7 : 0;
  let s;
  if (Pl.riding === bike) s = SPR.rider[Pl.dir][Pl.frame];
  else if (Pl.riding) s = SPR.scooterRider[Pl.dir][Pl.frame];
  else if (Pl.earsT > 0) s = SPR.ears[Pl.dir][Pl.frame];
  else if (Pl.blink > 0 && !Pl.moving) s = SPR.blink[Pl.dir];
  else s = SPR.lina[Pl.dir][Pl.frame];
  drawSprite(ctx, s, Pl.x, Pl.y - z);
  const X = snapPx(Pl.x), Y = snapPx(Pl.y - z);
  if (Pl.riding === scooter) {
    if (Pl.dir === 'down') drawHeartFront(ctx, X - 10, Y - 33);
    else if (Pl.dir === 'right') drawHeartSide(ctx, X + 1, Y - 34, false);
    else if (Pl.dir === 'left') drawHeartSide(ctx, X - 3, Y - 34, true);
  } else if (Pl.riding) {
    if (Pl.dir === 'down') drawHeartFront(ctx, X - 10, Y - 36);
    else if (Pl.dir === 'right') drawHeartSide(ctx, X - 2, Y - 38, false);
    else if (Pl.dir === 'left') drawHeartSide(ctx, X, Y - 38, true);
  } else {
    const by = Y - 28 + Pl.frame % 2;
    if (Pl.dir === 'down') { drawHeartFront(ctx, X - 10, by); if (Pl.earsT <= 0) drawFoam(ctx, X - 10, by); }
    else if (Pl.dir === 'right') drawHeartSide(ctx, X + 3, by, false);
    else if (Pl.dir === 'left') drawHeartSide(ctx, X - 5, by, true);
  }
  // the ice cream (or whatever) in her hand (the hand from the sprite, in sprite pixels)
  if (Pl.treat && !Pl.riding && Pl.earsT <= 0 && Pl.dir !== 'up') {
    const bob = Pl.frame % 2, hx = { down: 16, right: 10, left: 9 }[Pl.dir];
    Pl.treat.draw(ctx, Math.round(Pl.x - 10 + hx), Math.round(Pl.y - 28 + 21 + bob - z), Pl.treat.left);
  }
  if (Pl.dizzy > 0) drawDizzy(ctx, Pl.x, Pl.y - z - 33);
}

function drawCat() {
  let s;
  if (cat.state === 'sit') s = cat.face === 'left' ? SPR.catSitLeft : SPR.cat.sit;
  else s = SPR.cat[cat.face][Math.floor(cat.dist / 4) % 4];
  drawSprite(ctx, s, cat.x, cat.y);
}

function render() {
  const sc = G.scene;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120d12'; ctx.fillRect(0, 0, cv.width, cv.height);
  let cx = G.cam.x, cy = G.cam.y;
  if (G.shake > 0) { cx += Math.round((Math.random() - 0.5) * 4); cy += Math.round((Math.random() - 0.5) * 3); }
  ctx.setTransform(WS, 0, 0, WS, -Math.round(cx * WS), -Math.round(cy * WS));
  ctx.drawImage(sc.ground, 0, 0);
  if (sc.snow) ctx.drawImage(sc.snow, 0, 0);

  // drawables
  const list = [];
  for (const o of sc.objects) list.push(o);
  for (const v of VEHICLES) if (v.scene === sc.id) list.push({ y: v.y, shadow: [v.shadow - 1, v === bike ? 2 : 1], x: v.x, draw() { drawSprite(ctx, SPR[v.kind][v.face], v.x, v.y); } });
  if (!Pl.swing && !Pl.sleep && !Pl.sit && !Pl.ride) list.push({ y: Pl.y, x: Pl.x, shadow: Pl.riding ? (Pl.dir === 'left' || Pl.dir === 'right' ? [Pl.riding.shadow, 2] : [6, 2]) : Pl.roll ? [11, 2] : [6, 2], draw: drawPlayer });
  if (sc === G.scenes.out) list.push({ y: cat.y, x: cat.x, shadow: [6, 1], draw: drawCat });

  // things lying flat on the floor (mats, puddles), then shadows; whoever
  // stands on a hill is drawn (with their shadow) as high as the ground there
  const lift = o => o.x === undefined ? 0 : liftAt(o.x, o.y);
  for (const o of list) if (o.floor) {
    const l = lift(o);
    if (l) ctx.translate(0, -l);
    o.floor(ctx);
    if (l) ctx.translate(0, l);
  }
  for (const o of list) {
    const l = lift(o);
    if (l) ctx.translate(0, -l);
    if (o.shadowFn) o.shadowFn(ctx);
    else if (o.shadow) drawShadow(ctx, o.x, o.y, o.shadow[0], o.shadow[1]);
    if (l) ctx.translate(0, l);
  }
  list.sort((a, b) => a.y - b.y);
  for (const o of list) {
    const l = lift(o);
    if (l) ctx.translate(0, -l);
    if (o.draw) o.draw(ctx, G.t);
    else if (o.spr) {
      const hop = o.hop > 0 ? Math.round(Math.sin(Math.PI * o.hop / 0.4) * 4) : 0;
      drawSprite(ctx, o.spr, o.x, o.y - hop);
    }
    if (l) ctx.translate(0, l);
  }

  // butterflies
  if (sc === G.scenes.out && !WINTER) for (const b of butterflies) {
    const f = Math.sin(b.t * 22) > 0;
    const x = Math.round(b.x), y = Math.round(b.y);
    ctx.fillStyle = 'rgba(34,22,38,0.25)'; ctx.fillRect(x - 1, y + 14, 3, 1);
    ctx.fillStyle = '#2a1c18'; ctx.fillRect(x, y, 1, 2);
    ctx.fillStyle = b.col;
    if (f) { ctx.fillRect(x - 2, y - 1, 2, 2); ctx.fillRect(x + 1, y - 1, 2, 2); }
    else { ctx.fillRect(x - 1, y, 1, 2); ctx.fillRect(x + 1, y, 1, 2); }
  }

  drawParticles();

  // dusk: the Christmas market is lit up for the evening
  if (sc.dusk) { ctx.fillStyle = `rgba(18,22,64,${sc.dusk})`; ctx.fillRect(cx - 2, cy - 2, VW + 4, VH + 4); }

  // light
  ctx.globalCompositeOperation = 'lighter';
  for (const o of sc.objects) if (o.glow) glow(o.x, o.y + o.glow.dy, o.glow.r, '255,200,120', 0.16);
  for (const o of sc.objects) if (o.glowFn) o.glowFn();
  for (const gl of sc.glows || []) glow(gl.x, gl.y, gl.r * (gl.flicker ? 1 + Math.sin(G.t * 13) * 0.05 + Math.sin(G.t * 7.3) * 0.04 : 1), gl.col, 0.28);
  if (!sc.outdoor) for (const wx of sc.windows) {
    ctx.fillStyle = 'rgba(255,240,200,0.07)';
    ctx.beginPath(); ctx.moveTo(wx + 2, 29); ctx.lineTo(wx + 22, 29); ctx.lineTo(wx + 62, sc.h - 20); ctx.lineTo(wx + 22, sc.h - 20); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const k = (G.t * 0.05 + i * 0.17) % 1, x = wx + 10 + k * 40 + Math.sin(G.t + i) * 5, y = 32 + k * (sc.h - 60);
      ctx.fillStyle = 'rgba(255,245,210,0.5)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  // drifting cloud shadows
  if (sc.outdoor && cloudTex) {
    const ox = ((G.t * 6) % 512), oy = ((G.t * 2.5) % 512);
    for (let x = -512 + ox; x < sc.w; x += 512) for (let y = -512 + oy; y < sc.h; y += 512) {
      if (x + 512 < cx || x > cx + VW || y + 512 < cy || y > cy + VH) continue;
      ctx.drawImage(cloudTex, Math.round(x), Math.round(y));
    }
  }

  // interaction prompt
  if (G.target && G.started) {
    const t = G.target, bob = Math.round(Math.sin(G.t * 5) * 1.5);
    drawSprite(ctx, Input.device === 'keyboard' ? SPR.icon.key : SPR.icon.pad, t.ix ?? t.x, targetTop(t) - 4 + bob);
  }

  // colour grading, vignette, fades (screen space, in game pixels)
  ctx.setTransform(WS, 0, 0, WS, 0, 0);
  if (WINTER && sc.outdoor) drawSnowfall(ctx, cx, cy);
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = sc.outdoor ? (WINTER ? 'rgba(255,214,180,0.32)' : 'rgba(255,196,140,0.45)') : 'rgba(255,170,110,0.5)';
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(vignette, 0, 0, VW, VH);
  if (G.night > 0.01) {
    ctx.fillStyle = `rgba(16,18,58,${G.night})`; ctx.fillRect(0, 0, VW, VH);
    if (Pl.sleep) { // a soft moonbeam on the bed
      ctx.globalCompositeOperation = 'lighter';
      drawGlow(Pl.sleep.bed.x - cx, Pl.sleep.bed.y - 26 - cy, 44, '120,140,255', 0.18 * G.night);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (G.trans) {
    const k = G.trans.stage === 'out' ? G.trans.t / G.trans.dur : 1 - G.trans.t / G.trans.dur;
    const px = Pl.x - cx, py = Pl.y - 14 - cy;
    const rad = (1 - Math.min(1, k)) * Math.hypot(VW, VH);
    ctx.fillStyle = '#120d12';
    ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.arc(px, py, Math.max(0, rad), 0, Math.PI * 2, true); ctx.fill();
  }
}

// Radial light blobs are pre-rendered once per colour and scaled on draw.
const _glowCache = {};
function drawGlow(x, y, r, rgb, a) {
  let c = _glowCache[rgb];
  if (!c) {
    const [cc, g] = makeCanvas(64, 64);
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    c = _glowCache[rgb] = cc;
  }
  ctx.globalAlpha = a;
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}
const glow = drawGlow;

// ---------------------------------------------------------------- loop -----
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  tick(dt);
  requestAnimationFrame(loop);
}

let resetHold = 0;

function tick(dt) {
  Input.update();
  // hold Menu for a second to restart, so a stray press doesn't reset the game
  resetHold = Input.held('reset') ? resetHold + dt : 0;
  if (resetHold >= 1) { location.reload(); return; }
  if (!G.started) {
    if (Input.any) startGame();
  } else {
    if (Input.pressed('music')) document.body.classList.toggle('muted', !Sound.toggleMusic());
    if (Input.pressed('help')) { const h = document.getElementById('help'); h.style.opacity = h.style.opacity === '1' ? 0 : 1; }
    if (!G.trans) updatePlayer(dt);
  }
  updateWorld(dt);
  G.target = G.started ? findTarget() : null;
  updateCamera(dt);
  render();
  Input.endFrame();
}

init();
