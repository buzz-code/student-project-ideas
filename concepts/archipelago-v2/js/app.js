import { mountDemo, renderThumb } from './demo.js';
import { DOMAINS, LEVELS, TEAMS, PLATFORMS, AREAS, label } from './labels.js';
import { buildWorld, GRID } from './world.js';
import { COLS } from './places.js';

/* The chart is drawn on one canvas, in three levels of detail:
   far  - islands, their names and counts, the sea routes between islands;
   mid  - every town and village, and as many idea titles as fit without overlap;
   near - paper cards with a still of the idea's demo, placed so that no two cover each other.
   The camera is clamped (zoom range and position), so the chart can never be lost. */

const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

const PAPER = '#f2ead7', INK = '#1d3452', INK2 = '#4b5d73', RED = '#c23b22', SEA = '#c3d6d3', DEPTH = '#7aa0a6';
const SERIF = '"Frank Ruhl Libre", "David Libre", Georgia, serif';
const SANS = '"IBM Plex Sans Hebrew", "Assistant", system-ui, sans-serif';
const FAR = 0.36, NEAR = 1.25;
const SIZE_WORD = { L: 'עיירה', M: 'כפר' };
const SIZE_TIME = { L: '2 עד 4 שבועות', M: 'כשבוע' };
const WHY = { i: 'נושא', a: 'תחום הנדסי', t: 'טכנולוגיה' };

const chart = $('#chart'), canvas = $('#sea'), ctx = canvas.getContext('2d');
const cardsLayer = $('#cards'), tip = $('#tip'), panel = $('#panel');

let ideas = [], byId = new Map(), W = null;
let vw = innerWidth, vh = innerHeight, mobile = vw < 700, dpr = 1;
const cam = { x: 0, y: 0, s: 0.2 }, tgt = { x: 0, y: 0, s: 0.2 };
let sMin = 0.1, sMax = 2.6, homeCam = null;
let flight = null, dirty = true, introT0 = 0;
let hover = null, open = null, player = null;
const sizes = { L: true, M: true };
let query = '', hits = null;          // hits: Set of ideas that match the search, or null
let boat = null;
let labelHits = [], edgeHits = [];
let pointerKind = 'mouse';

const shown = (i) => sizes[i.size] && (!hits || hits.has(i));
const active = (i) => sizes[i.size];

/* ------------------------------------------------------------ camera */

function fitCam(x0, y0, x1, y1, pad = 1) {
  const top = mobile ? 70 : 30, bottom = mobile ? 84 : 76, side = mobile ? 14 : 40;
  const aw = vw - side * 2, ah = vh - top - bottom;
  const s = Math.min(aw / (x1 - x0), ah / (y1 - y0)) * pad;
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - ((top - bottom) / 2) / s, s };
}
function clampCam(c) {
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || !Number.isFinite(c.s) || c.s <= 0) Object.assign(c, homeCam);
  c.s = clamp(c.s, sMin, sMax);
  // The view may run past the chart's edge by at most half a screen, never further.
  // At the widest zoom the chart stays centred; closer in, the slack grows to half a screen.
  const k = 0.5 * clamp((c.s / sMin - 1) / 1.5, 0, 1);
  const hw = vw / 2 / c.s, hh = vh / 2 / c.s;
  c.x = hw * (1 - k) > W.W - hw * (1 - k) ? W.W / 2 : clamp(c.x, hw * (1 - k), W.W - hw * (1 - k));
  c.y = hh * (1 - k) > W.H - hh * (1 - k) ? W.H / 2 : clamp(c.y, hh * (1 - k), W.H - hh * (1 - k));
  return c;
}
const toScreen = (x, y) => [vw / 2 + (x - cam.x) * cam.s, vh / 2 + (y - cam.y) * cam.s];
const toWorld = (px, py, c = cam) => [c.x + (px - vw / 2) / c.s, c.y + (py - vh / 2) / c.s];

function zoomAt(px, py, f, now = false) {
  const base = now ? cam : tgt;
  const [wx, wy] = toWorld(px, py, base);
  const s = clamp(base.s * f, sMin, sMax);
  const c = clampCam({ x: wx - (px - vw / 2) / s, y: wy - (py - vh / 2) / s, s });
  Object.assign(tgt, c);
  if (now) Object.assign(cam, c);
  flight = null;
  kick();
}
function panBy(dx, dy, now = true) {
  flight = null;
  const c = clampCam({ x: (now ? cam.x : tgt.x) - dx / cam.s, y: (now ? cam.y : tgt.y) - dy / cam.s, s: now ? cam.s : tgt.s });
  Object.assign(tgt, c);
  if (now) Object.assign(cam, c);
  kick();
}

// A flight zooms out a little on long trips, so the reader sees where they are going.
function flyTo(target, dur = 1100, then, onStep) {
  target = clampCam({ ...target });
  if (reduce.matches) { Object.assign(cam, target); Object.assign(tgt, target); flight = null; kick(); then && then(); return; }
  const from = { ...cam };
  const dist = Math.hypot(target.x - from.x, target.y - from.y) * Math.min(from.s, target.s);
  const dip = clamp(dist / Math.max(vw, vh) * 0.55, 0, 1.1);
  flight = { from, target, dur, t0: performance.now(), dip, then, onStep };
  kick();
}
function stepFlight(now) {
  const f = flight;
  const t = Math.min(1, (now - f.t0) / f.dur), e = ease(t);
  cam.x = f.from.x + (f.target.x - f.from.x) * e;
  cam.y = f.from.y + (f.target.y - f.from.y) * e;
  cam.s = clamp(Math.exp(Math.log(f.from.s) + (Math.log(f.target.s) - Math.log(f.from.s)) * e - f.dip * Math.sin(Math.PI * t)), sMin, sMax);
  if (f.onStep) f.onStep(e, t);
  Object.assign(tgt, cam);
  if (t >= 1) { flight = null; f.then && f.then(); }
}

const panelW = () => clamp(vw * 0.42, 360, 470);
function panelShift(s) {
  if (!open) return [0, 0];
  if (mobile) return [0, (vh * 0.3) / s];
  return [-(panelW() / 2) / s, 0];
}
function camFor(idea, s) {
  const [dx, dy] = panelShift(s);
  return { x: idea.x + dx, y: idea.y + dy, s };
}

/* ------------------------------------------------------------ loop */

let raf = 0;
function kick() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0;
  let more = false;
  if (flight) { stepFlight(now); more = true; }
  else if (!dragging) {
    const ds = Math.log(tgt.s / cam.s), dx = (tgt.x - cam.x) * cam.s, dy = (tgt.y - cam.y) * cam.s;
    if (Math.abs(ds) > 0.002 || Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
      const k = reduce.matches ? 1 : 0.3;
      cam.s = Math.exp(Math.log(cam.s) + ds * k);
      cam.x += (tgt.x - cam.x) * k; cam.y += (tgt.y - cam.y) * k;
      more = true;
    } else Object.assign(cam, tgt);
  }
  const introLeft = introT0 && !reduce.matches && now - introT0 < 2200;
  const boatLeft = boat && (now - boat.until < 0 || boat.moving);
  if (introLeft || boatLeft) more = true;
  if (boat && !boatLeft) boat = null;
  draw(now);
  if (more) raf = requestAnimationFrame(frame);
}

/* ------------------------------------------------------------ text helpers */

const wrapCache = new Map();
function wrap(text, font, maxW, maxLines = 2) {
  const key = `${font}|${maxW}|${text}`;
  if (wrapCache.has(key)) return wrapCache.get(key);
  ctx.font = font;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxW && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '));
    lines[maxLines - 1] = `${last}…`;
  }
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const out = { lines, width };
  wrapCache.set(key, out);
  return out;
}
function haloText(text, x, y, fill, halo = PAPER, hw = 3.2) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = halo; ctx.lineWidth = hw;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
const hitsRect = (a, b, m = 0) => a[0] < b[0] + b[2] + m && b[0] < a[0] + a[2] + m && a[1] < b[1] + b[3] + m && b[1] < a[1] + a[3] + m;

/* ------------------------------------------------------------ glyphs */

function glyphSize(s) { return clamp(2.6 + 5.4 * s, 3.2, 13); }
function drawTown(x, y, u, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x - 0.95 * u, y - 0.15 * u, 0.6 * u, 0.6 * u);
  ctx.fillRect(x - 0.28 * u, y - 0.75 * u, 0.56 * u, 1.2 * u);
  ctx.fillRect(x + 0.4 * u, y + 0.02 * u, 0.5 * u, 0.43 * u);
}
function drawVillage(x, y, u, stroke) {
  ctx.beginPath(); ctx.arc(x, y, 0.42 * u, 0, Math.PI * 2);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = Math.max(1.1, u * 0.17); ctx.strokeStyle = stroke; ctx.stroke();
}

// Chart symbols, drawn upwards from a base point, about 26 units tall.
function drawLandmark(type, x, y, k, deep, wash) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.fillStyle = deep; ctx.lineJoin = 'round';
  const P = (d) => { const p = new Path2D(d); ctx.fill(p); ctx.stroke(p); };
  const S = (d) => ctx.stroke(new Path2D(d));
  switch (type) {
    case 'lighthouse':
      ctx.fillStyle = PAPER; P('M-5 0 L-3 -20 L3 -20 L5 0 Z');
      ctx.fillStyle = deep; P('M-4.2 -7 L4.2 -7 L3.7 -12 L-3.7 -12 Z');
      ctx.fillStyle = '#f2c94c'; P('M-3.5 -20 L3.5 -20 L3.5 -25 L-3.5 -25 Z');
      S('M-6 -24 L-13 -27 M6 -24 L13 -27 M-6 -21 L-13 -20 M6 -21 L13 -20');
      break;
    case 'windmill':
      ctx.fillStyle = PAPER; P('M-5 0 L-3 -16 L3 -16 L5 0 Z');
      S('M0 -16 L-9 -25 M0 -16 L9 -25 M0 -16 L-9 -7 M0 -16 L9 -7');
      ctx.beginPath(); ctx.arc(0, -16, 1.8, 0, 7); ctx.fillStyle = INK; ctx.fill();
      break;
    case 'tower':
      ctx.fillStyle = PAPER; P('M-5 0 L-5 -18 L5 -18 L5 0 Z');
      ctx.fillStyle = deep; P('M-6.5 -18 L0 -25 L6.5 -18 Z');
      S('M0 -11 L0 -6');
      break;
    case 'anchor':
      S('M0 -22 L0 0 M-7 -16 L7 -16 M-9 -6 Q-8 1 0 1 Q8 1 9 -6');
      ctx.beginPath(); ctx.arc(0, -24.5, 2.6, 0, 7); ctx.stroke();
      break;
    case 'crane':
      S('M-3 0 L-3 -24 M-3 -24 L13 -24 M-3 -20 L1 -24 M-3 -24 L-8 -24 M10 -24 L10 -15');
      ctx.fillStyle = deep; P('M7 -15 L13 -15 L13 -11 L7 -11 Z');
      ctx.fillStyle = PAPER; P('M-7 0 L1 0 L1 -3 L-7 -3 Z');
      break;
    case 'observatory':
      ctx.fillStyle = PAPER; P('M-7 0 L-7 -9 L7 -9 L7 0 Z');
      ctx.fillStyle = deep; P('M-7 -9 A7 7 0 0 1 7 -9 Z');
      S('M1 -13 L9 -20');
      break;
    default: // beacon: a channel buoy with its top mark
      ctx.fillStyle = deep; P('M-6 -2 L0 -17 L6 -2 Z');
      ctx.fillStyle = PAPER; P('M-4.4 -6 L4.4 -6 L3.2 -9 L-3.2 -9 Z');
      S('M0 -17 L0 -22 M-3 -22 L3 -22 M-10 1 Q-5 -3 0 1 Q5 5 10 1');
  }
  ctx.restore();
}

function drawBoat(x, y, ang, k) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.lineJoin = 'round'; ctx.lineWidth = 1.6; ctx.strokeStyle = INK;
  const flip = Math.cos(ang) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  ctx.fillStyle = INK; ctx.fill(new Path2D('M-13 2 L13 2 L9 8 L-9 8 Z'));
  ctx.fillStyle = PAPER; const sail = new Path2D('M0 -18 L11 0 L0 0 Z M-1 -14 L-9 0 L-1 0 Z'); ctx.fill(sail); ctx.stroke(sail);
  ctx.fillStyle = RED; ctx.fill(new Path2D('M0 -18 L0 -23 L6 -20.5 Z'));
  ctx.restore();
}

/* ------------------------------------------------------------ draw */

// Room that the page's own controls take on the screen: no card or title goes under them.
const UI = ['.title', '.legend', '.sail', '.zoom', '.compass', '#open-index', '#open-legend', '#index', '#panel'];
function uiRects() {
  const out = [];
  for (const q of UI) {
    const e = document.querySelector(q);
    if (!e || e.hidden) continue;
    const r = e.getBoundingClientRect();
    if (r.width && r.height && getComputedStyle(e).visibility !== 'hidden') out.push([r.left - 4, r.top - 4, r.width + 8, r.height + 8]);
  }
  return out;
}

let cardRects = [];
function draw(now) {
  if (!W) return;
  dirty = false;
  const s = cam.s;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);
  ctx.direction = 'rtl';
  const view = [cam.x - vw / 2 / s, cam.y - vh / 2 / s, vw / s, vh / s];
  const intro = introT0 && !reduce.matches ? now - introT0 : 1e9;
  const farA = 1 - smooth(FAR - 0.07, FAR + 0.04, s);
  const midA = smooth(FAR - 0.05, FAR + 0.07, s);
  const center = [W.W / 2, W.H / 2], maxD = Math.hypot(W.W, W.H) / 2;
  const islA = (isl) => clamp((intro - (Math.hypot(isl.x - center[0], isl.y - center[1]) / maxD) * 900) / 600, 0, 1);

  /* ---- world space */
  ctx.save();
  ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (vw / 2 - cam.x * s), dpr * (vh / 2 - cam.y * s));

  // Grid of the chart.
  ctx.strokeStyle = 'rgba(29,52,82,.09)'; ctx.lineWidth = 1 / s;
  ctx.beginPath();
  for (let x = W.W; x >= 0; x -= GRID) { ctx.moveTo(x, 0); ctx.lineTo(x, W.H); }
  for (let y = 0; y <= W.H; y += GRID) { ctx.moveTo(0, y); ctx.lineTo(W.W, y); }
  ctx.stroke();

  const visIsl = W.islands.filter((i) => hitsRect([i.x - i.ext - 220, i.y - i.ext - 220, (i.ext + 220) * 2, (i.ext + 220) * 2], view));

  // Shallows and depth lines.
  for (const isl of visIsl) {
    ctx.globalAlpha = islA(isl);
    ctx.fillStyle = SEA; ctx.globalAlpha *= 0.75; ctx.fill(isl.shallow);
  }
  ctx.setLineDash([5 / s, 5 / s]); ctx.lineWidth = 0.9 / s; ctx.strokeStyle = DEPTH;
  for (const isl of visIsl) {
    ctx.globalAlpha = islA(isl) * 0.55;
    for (const c of isl.contours) ctx.stroke(c);
  }
  ctx.setLineDash([]);

  // Sea routes between islands (far), dashed like ferry lines.
  const routeA = Math.max(0.12, farA) * clamp((intro - 1300) / 700, 0, 1);
  if (routeA > 0) {
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (const r of W.routes) {
      ctx.globalAlpha = routeA * (0.25 + r.k * 0.45);
      ctx.lineWidth = (1 + r.k * 2.2) / Math.max(s, 0.12) * Math.min(1, s / 0.25);
      ctx.setLineDash([8 / s, 6 / s]);
      ctx.beginPath(); ctx.moveTo(...r.p0); ctx.quadraticCurveTo(...r.c, ...r.p1); ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Land.
  for (const isl of visIsl) {
    const a = islA(isl);
    if (!a) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = isl.wash; ctx.fill(isl.land);
    // A watercolour wash pools darker at its edge.
    ctx.save(); ctx.clip(isl.land);
    ctx.strokeStyle = isl.deep; ctx.globalAlpha = a * 0.2; ctx.lineWidth = 26; ctx.stroke(isl.land);
    ctx.globalAlpha = a * 0.12; ctx.lineWidth = 70; ctx.stroke(isl.land);
    const rA = smooth(0.3, 0.6, s);
    if (rA > 0) { ctx.globalAlpha = a * rA * 0.5; ctx.lineWidth = Math.min(1.3 / s, 2.4); ctx.strokeStyle = isl.deep; ctx.stroke(isl.relief); }
    ctx.restore();
    ctx.globalAlpha = a;
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4 / s; ctx.stroke(isl.land);
  }
  ctx.globalAlpha = 1;

  // Faint links between related ideas that are both in view.
  if (midA > 0) {
    ctx.strokeStyle = INK; ctx.lineWidth = 1 / s; ctx.globalAlpha = 0.13 * midA;
    ctx.setLineDash([2 / s, 4 / s]);
    ctx.beginPath();
    const pad = 80 / s;
    const v2 = [view[0] - pad, view[1] - pad, view[2] + pad * 2, view[3] + pad * 2];
    for (const l of W.links) {
      if (!shown(l.a) || !shown(l.b)) continue;
      const inA = l.a.x > v2[0] && l.a.x < v2[0] + v2[2] && l.a.y > v2[1] && l.a.y < v2[1] + v2[3];
      const inB = l.b.x > v2[0] && l.b.x < v2[0] + v2[2] && l.b.y > v2[1] && l.b.y < v2[1] + v2[3];
      if (!inA || !inB) continue;
      ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y);
    }
    ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  ctx.restore();

  /* ---- screen space */
  const u = glyphSize(s);
  const band = mobile ? 14 : 18;
  const ui = [...uiRects(), [0, 0, vw, band + 2], [vw - band - 2, 0, band + 2, vh], [0, vh - 8, vw, 8]];
  const rects = ui.slice();
  labelHits = []; edgeHits = [];

  // Landmarks.
  if (s > 0.26) {
    const k = clamp(s * 1.1, 0.55, 1.5) * smooth(0.26, 0.34, s);
    for (const isl of visIsl) {
      const [x, y] = toScreen(isl.lm[0], isl.lm[1]);
      ctx.globalAlpha = islA(isl);
      drawLandmark(isl.place.landmark, x, y, k, isl.deep, isl.wash);
    }
    ctx.globalAlpha = 1;
  }

  // Focus routes: the open or hovered idea and its related ideas, in red.
  const focus = open || hover;
  const nbs = focus ? focus.nb.map(([id, why]) => [byId.get(id), why]).filter(([o]) => o) : [];
  const nbSet = new Set(nbs.map(([o]) => o));
  let inset = [0, 0, vw, vh];
  if (focus) {
    const [fx, fy] = toScreen(focus.x, focus.y);
    inset = [16, mobile ? 70 : 24, vw - 32, vh - (mobile ? 70 : 24) - (mobile && open ? vh * 0.6 : 84)];
    const panelL = !mobile && open ? panelW() + 10 : 0;
    inset[0] += panelL; inset[2] -= panelL;
    ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.lineCap = 'round';
    for (const [o, why] of nbs) {
      let [x, y] = toScreen(o.x, o.y);
      const off = x < inset[0] || x > inset[0] + inset[2] || y < inset[1] || y > inset[1] + inset[3];
      let ex = x, ey = y;
      if (off) {
        // Cut the line where it leaves the visible part of the chart.
        let t = 1;
        const dx = x - fx, dy = y - fy;
        if (dx) { t = Math.min(t, ((dx > 0 ? inset[0] + inset[2] : inset[0]) - fx) / dx); }
        if (dy) { t = Math.min(t, ((dy > 0 ? inset[1] + inset[3] : inset[1]) - fy) / dy); }
        t = clamp(t, 0, 1);
        ex = fx + dx * t; ey = fy + dy * t;
      }
      const mx = (fx + ex) / 2 - (ey - fy) * 0.12, my = (fy + ey) / 2 + (ex - fx) * 0.12;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
      o._route = { off, ex, ey, mx, my, why };
    }
    ctx.setLineDash([]);
  }

  // Settlements.
  const pad = 40;
  for (const i of ideas) [i.sx, i.sy] = toScreen(i.x, i.y);
  const vis = ideas.filter((i) => islA(i.island) >= 0.3 && i.sx > -pad && i.sx < vw + pad && i.sy > -pad && i.sy < vh + pad);
  for (const i of vis) {
    const on = shown(i);
    const isNb = nbSet.has(i);
    ctx.globalAlpha = (on ? 1 : active(i) ? 0.22 : 0.12) * islA(i.island);
    const col = INK;
    if (i.size === 'L') drawTown(i.sx, i.sy, u, col); else drawVillage(i.sx, i.sy, u, col);
    if ((hits && hits.has(i)) || isNb || i === focus) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = RED; ctx.lineWidth = i === focus ? 2.4 : 1.8;
      ctx.beginPath(); ctx.arc(i.sx, i.sy, u * 0.95 + (i === focus ? 5 : 3), 0, Math.PI * 2); ctx.stroke();
      if (i === open) { ctx.beginPath(); ctx.arc(i.sx, i.sy, u * 0.95 + 10, 0, Math.PI * 2); ctx.lineWidth = 1.2; ctx.stroke(); }
    }
  }
  ctx.globalAlpha = 1;

  // Island names: big over the land when far, on the north coast when close.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const names = W.islands.map((isl) => {
    const n = isl.list.filter(active).length;
    const h = hits ? isl.list.filter(shown).length : 0;
    return { isl, n, h };
  }).sort((a, b) => b.isl.list.length - a.isl.list.length);
  for (const { isl, n, h } of names) {
    const a = islA(isl) * clamp((intro - 300) / 500, 0, 1) * (hits && !h ? 0.45 : 1);
    if (!a) continue;
    if (farA > 0.02) {
      const [x, y] = toScreen(isl.x, isl.y);
      const fs = clamp(isl.ext * s * 0.3, 13, mobile ? 19 : 26);
      ctx.font = `900 ${fs}px ${SERIF}`;
      const w = ctx.measureText(isl.name).width;
      const box = [x - w / 2 - 4, y - fs * 0.7, w + 8, fs * 1.45 + 16];
      if (box[0] + box[2] < 0 || box[0] > vw || box[1] > vh || box[1] + box[3] < 0) continue;
      if (rects.some((r) => hitsRect(r, box, 2))) continue;
      rects.push(box);
      ctx.globalAlpha = a * farA;
      haloText(isl.name, x, y, isl.deep, PAPER, 4);
      ctx.font = `500 ${mobile ? 11 : 12}px ${SANS}`;
      haloText(n === isl.list.length ? `${n} רעיונות` : `${n} מתוך ${isl.list.length}`, x, y + fs * 0.62 + 7, INK2, PAPER, 3);
      if (h) {
        const t = h === 1 ? 'תוצאה אחת' : `${h} תוצאות`;
        ctx.font = `600 12px ${SANS}`;
        const tw = ctx.measureText(t).width + 14;
        ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - fs - 22, tw, 19, 9.5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillText(t, x, y - fs - 12.5);
      }
    }
    if (midA > 0.02) {
      const [x, y] = toScreen(isl.x, isl.top - 30);
      ctx.font = `900 ${mobile ? 17 : 19}px ${SERIF}`;
      const w = ctx.measureText(isl.name).width;
      const box = [x - w / 2 - 6, y - 14, w + 12, 40];
      if (box[0] + box[2] < 0 || box[0] > vw || box[1] > vh || box[1] + box[3] < 0) continue;
      if (rects.some((r) => hitsRect(r, box, 2))) continue;
      rects.push(box);
      ctx.globalAlpha = a * midA;
      haloText(isl.name, x, y, isl.deep, PAPER, 4);
      ctx.font = `500 12px ${SANS}`;
      haloText(isl.label, x, y + 19, INK2, PAPER, 3);
    }
  }
  ctx.globalAlpha = 1;

  // Cards (near) take their room first, then titles fill what is left.
  cardRects = s >= NEAR ? layoutCards(vis, rects, focus, nbSet) : [];
  syncCards();
  for (const c of cardRects) {
    // A thin leader from the card to its settlement.
    ctx.strokeStyle = INK; ctx.globalAlpha = 0.55; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(c.idea.sx, c.idea.sy); ctx.lineTo(clamp(c.idea.sx, c.r[0], c.r[0] + c.r[2]), clamp(c.idea.sy, c.r[1], c.r[1] + c.r[3])); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (const c of cardRects) rects.push(c.r);
  // Reasons on the red routes.
  if (focus && midA > 0.5) {
    ctx.font = `500 12px ${SANS}`; ctx.textBaseline = 'middle';
    for (const [o] of nbs) {
      const r = o._route;
      if (!r) continue;
      const why = r.why.map(([k, v]) => (k === 'a' ? label(AREAS, v) : v)).join(' · ');
      const lx = r.off ? r.ex : r.mx, ly = r.off ? r.ey : r.my;
      const text = r.off ? `${o.title}` : why;
      const tw = Math.min(ctx.measureText(text).width, 200) + 16;
      let bx = clamp(lx - tw / 2, Math.max(10, inset[0] + 4), Math.min(vw - band - 8, inset[0] + inset[2] + 12) - tw), by = clamp(ly - 11, band + 8, vh - 32);
      let box = [bx, by, tw, 22];
      if (r.off) {
        // A chip at the edge slides along it until it is clear of the page's controls and other chips.
        for (let k = 1; k < 12 && rects.some((q) => hitsRect(q, box, 2)); k++) {
          by = clamp(ly - 11 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 28, band + 8, vh - 32);
          box = [bx, by, tw, 22];
        }
      }
      if (rects.some((q) => hitsRect(q, box, 1))) continue;
      rects.push(box);
      ctx.fillStyle = r.off ? RED : PAPER; ctx.strokeStyle = RED; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(bx, by, tw, 22, 11); ctx.fill(); ctx.stroke();
      ctx.fillStyle = r.off ? '#fff' : RED; ctx.textAlign = 'center';
      ctx.save(); ctx.beginPath(); ctx.rect(bx + 6, by, tw - 12, 22); ctx.clip();
      ctx.fillText(text, bx + tw / 2, by + 11.5);
      ctx.restore();
      if (r.off) edgeHits.push({ r: box, idea: o });
    }
  }

  // Idea titles.
  if (midA > 0.02) {
    const carded = new Set(cardRects.map((c) => c.idea));
    const cand = vis.filter((i) => active(i) && !carded.has(i) && (shown(i) || nbSet.has(i) || i === focus));
    const pri = (i) => (i === focus ? -1e9 : 0) + (nbSet.has(i) ? -1e8 : 0) + (hits && hits.has(i) ? -1e7 : 0)
      + (i.size === 'L' ? -1e6 : 0) + Math.hypot(i.sx - vw / 2, i.sy - vh / 2);
    cand.sort((a, b) => pri(a) - pri(b));
    // Settlements count as taken room, so a title never covers a town or a village.
    const dots = vis.filter(active).map((i) => [i.sx - u, i.sy - u, u * 2, u * 2, i]);
    let budget = mobile ? 26 : 70;
    for (const i of cand) {
      if (budget <= 0) break;
      const big = i.size === 'L';
      const font = `${big ? 600 : 500} ${big ? 13 : 12}px ${SANS}`;
      const lh = big ? 15.5 : 14.5;
      const { lines, width } = wrap(i.title, font, big ? 150 : 132);
      const h = lines.length * lh;
      const opts = [
        [i.sx - width / 2, i.sy + u * 0.8 + 4, 'center'],
        [i.sx - width / 2, i.sy - u * 0.8 - 4 - h, 'center'],
        [i.sx + u + 6, i.sy - h / 2, 'left'],
        [i.sx - u - 6 - width, i.sy - h / 2, 'right'],
      ];
      for (const [bx, by, align] of opts) {
        const box = [bx - 2, by - 1, width + 4, h + 2];
        if (box[0] < 4 || box[0] + box[2] > vw - 4 || box[1] < 4 || box[1] + box[3] > vh - 4) continue;
        if (rects.some((r) => hitsRect(r, box, 3))) continue;
        if (dots.some((d) => d[4] !== i && hitsRect(d, box, 1))) continue;
        rects.push(box);
        budget--;
        const hot = i === focus || nbSet.has(i);
        ctx.globalAlpha = midA * (shown(i) || hot ? 1 : 0.5);
        ctx.font = font; ctx.textBaseline = 'top'; ctx.textAlign = align;
        const ax = align === 'center' ? bx + width / 2 : align === 'left' ? bx : bx + width;
        lines.forEach((l, n) => haloText(l, ax, by + n * lh, hot ? RED : INK, PAPER, 3.4));
        labelHits.push({ r: box, idea: i });
        break;
      }
    }
    ctx.globalAlpha = 1;
  }

  // The boat of the random trip, with its wake.
  if (boat) {
    const t = boat.t;
    const pt = (tt) => {
      const a = 1 - tt;
      return [a * a * boat.p0[0] + 2 * a * tt * boat.c[0] + tt * tt * boat.p1[0], a * a * boat.p0[1] + 2 * a * tt * boat.c[1] + tt * tt * boat.p1[1]];
    };
    ctx.strokeStyle = INK; ctx.globalAlpha = 0.6 * (boat.moving ? 1 : clamp((boat.until - now) / 1500, 0, 1)); ctx.lineWidth = 1.4; ctx.setLineDash([3, 5]);
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) { const [x, y] = toScreen(...pt((k / 40) * t)); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke(); ctx.setLineDash([]);
    const [bx, by] = toScreen(...pt(t));
    const [nx] = toScreen(...pt(Math.min(1, t + 0.02)));
    ctx.globalAlpha = boat.moving ? 1 : clamp((boat.until - now) / 1500, 0, 1);
    drawBoat(bx + (boat.moving ? 0 : 22), by - (boat.moving ? 0 : 4), Math.atan2(0, nx - bx || boat.dir), mobile ? 1 : 1.15);
    ctx.globalAlpha = 1;
  }

  drawFrame();
}

// The chart's neatline: a double rule with the grid letters and numbers.
function drawFrame() {
  const band = mobile ? 14 : 18, s = cam.s;
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, vw, band); ctx.fillRect(vw - band, 0, band, vh);
  ctx.fillRect(0, vh - 5, vw, 5); ctx.fillRect(0, 0, 5, vh);
  ctx.strokeStyle = INK; ctx.lineWidth = 1;
  ctx.strokeRect(band + 0.5, band + 0.5, vw - band * 2 - 1, vh - band - 5.5);
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, vw - 4, vh - 4);
  ctx.font = `600 ${mobile ? 10 : 11}px ${SANS}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.globalAlpha = 0.85;
  for (let c = 0; c < W.cols; c++) {
    const wx = W.W - (c + 0.5) * GRID;
    const [x] = toScreen(wx, 0);
    if (x > band * 2 && x < vw - band * 2) ctx.fillText(COLS[c % COLS.length] + (c >= COLS.length ? '׳' : ''), x, band / 2 + 1);
    const [xl] = toScreen(W.W - c * GRID, 0);
    if (xl > band && xl < vw - band) { ctx.fillRect(xl - 0.5, band - 5, 1, 5); }
  }
  for (let r = 0; r < W.rows; r++) {
    const [, y] = toScreen(0, (r + 0.5) * GRID);
    if (y > band * 2 && y < vh - 12) ctx.fillText(String(r + 1), vw - band / 2, y);
    const [, yl] = toScreen(0, r * GRID);
    if (yl > band && yl < vh) ctx.fillRect(vw - band, yl - 0.5, 5, 1);
  }
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------ near cards */

const cardCache = new Map();
let thumbBudget = 0;
function cardSize() { return mobile ? [150, 132] : [184, 150]; }
function layoutCards(vis, rects, focus, nbSet) {
  const [cw, ch] = cardSize();
  const u = glyphSize(cam.s);
  const budget = mobile ? 5 : 16;
  const top = mobile ? 66 : 22, bottom = vh - (mobile ? 76 : 70);
  const leftEdge = !mobile && open ? panelW() + 8 : 18;
  const bottomEdge = mobile && open ? vh * 0.4 : bottom;
  const cand = vis.filter((i) => shown(i) && i.sx > leftEdge && i.sx < vw - 20 && i.sy > top && i.sy < bottomEdge);
  const pri = (i) => (i === focus ? -1e9 : 0) + (nbSet.has(i) ? -1e8 : 0) + (cardCache.get(i.id)?.isConnected ? -1e5 : 0) + Math.hypot(i.sx - (vw + leftEdge) / 2, i.sy - vh / 2);
  cand.sort((a, b) => pri(a) - pri(b));
  const out = [];
  const taken = rects.slice();
  for (const i of cand) {
    if (out.length >= budget) break;
    const opts = [
      [i.sx - cw / 2, i.sy - u - 10 - ch, 0], [i.sx - cw / 2, i.sy + u + 10, 1],
      [i.sx + u + 12, i.sy - ch / 2, 2], [i.sx - u - 12 - cw, i.sy - ch / 2, 3],
    ];
    if (i.cardPos !== undefined) opts.unshift(opts.splice(i.cardPos, 1)[0]);
    for (const [x, y, k] of opts) {
      const r = [x, y, cw, ch];
      if (x < leftEdge || x + cw > vw - 22 || y < top || y + ch > bottomEdge) continue;
      if (taken.some((q) => hitsRect(q, r, 8))) continue;
      // A card may not hide another settlement that is on screen.
      if (vis.some((o) => o !== i && shown(o) && o.sx > x - 4 && o.sx < x + cw + 4 && o.sy > y - 4 && o.sy < y + ch + 4)) continue;
      taken.push(r);
      i.cardPos = k;
      out.push({ idea: i, r });
      break;
    }
  }
  return out;
}
function makeCard(idea) {
  const b = el('button', 'card');
  b.type = 'button';
  b.style.setProperty('--deep', idea.island.deep);
  b.style.setProperty('--wash', idea.island.wash);
  b.setAttribute('aria-label', `${idea.title}. ${SIZE_WORD[idea.size]}, ${SIZE_TIME[idea.size]}. ${idea.tagline}`);
  const th = el('span', 'c-thumb');
  const meta = el('span', 'c-meta');
  meta.append(el('i', `g g-${idea.size}`), el('span', '', `${SIZE_WORD[idea.size]} · ${SIZE_TIME[idea.size]}`));
  b.append(th, el('span', 'c-title', idea.title), meta);
  b.addEventListener('click', () => openIdea(idea));
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setHover(idea); });
  b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && hover === idea) setHover(null); });
  b.addEventListener('focus', () => { setHover(idea); });
  b.addEventListener('blur', () => { if (hover === idea) setHover(null); });
  b._thumb = th; b._done = false;
  return b;
}
function syncCards() {
  const want = new Set(cardRects.map((c) => c.idea.id));
  for (const c of [...cardsLayer.children]) if (!want.has(c.dataset.id)) c.remove();
  thumbBudget = 3;
  for (const { idea, r } of cardRects) {
    let c = cardCache.get(idea.id);
    if (!c) { c = makeCard(idea); c.dataset.id = idea.id; cardCache.set(idea.id, c); }
    c.style.transform = `translate(${Math.round(r[0])}px, ${Math.round(r[1])}px)`;
    c.style.width = `${r[2]}px`; c.style.height = `${r[3]}px`;
    c.classList.toggle('is-open', idea === open);
    if (!c.isConnected) cardsLayer.append(c);
    if (!c._done && thumbBudget > 0 && idea.demo && idea.demo.screens && idea.demo.screens.length) {
      thumbBudget--; c._done = true;
      renderThumb(c._thumb, { frame: idea.demo.frame, screen: idea.demo.screens[0] });
    } else if (!c._done) kick();
  }
}

/* ------------------------------------------------------------ input */

const pointers = new Map();
let dragging = false, moved = false, pinch = null, downAt = 0, lastTap = 0;

chart.addEventListener('pointerdown', (e) => {
  if (!W || e.target.closest('.card')) return;
  pointerKind = e.pointerType;
  try { chart.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
  moved = false; downAt = performance.now();
  flight = null; Object.assign(tgt, cam);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: cam.s };
  }
});
chart.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') onHoverMove(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (!moved && pointers.size === 1 && Math.hypot(p.x - p.sx, p.y - p.sy) < 6) return;
  moved = true; dragging = true;
  chart.classList.add('grabbing');
  hideTip();
  if (pointers.size >= 2 && pinch) {
    const [a, b] = [...pointers.values()];
    const ratio = Math.hypot(a.x - b.x, a.y - b.y) / pinch.d;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    zoomAt(mx, my, (pinch.s * ratio) / cam.s, true);
    if (e.pointerId === [...pointers.keys()][0]) panBy(dx / 2, dy / 2);
    return;
  }
  panBy(dx, dy);
});
const endPointer = (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (pointers.size === 0) {
    dragging = false;
    chart.classList.remove('grabbing');
    if (!moved && e.type === 'pointerup' && performance.now() - downAt < 600) onTap(e.clientX, e.clientY, e.pointerType);
    kick();
  }
};
chart.addEventListener('pointerup', endPointer);
chart.addEventListener('pointercancel', endPointer);
chart.addEventListener('lostpointercapture', endPointer);

chart.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!W) return;
  hideTip();
  let dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh : 1);
  if (e.ctrlKey) dy *= 8;                       // a trackpad pinch arrives as a small wheel delta with ctrl
  if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2) { panBy(-e.deltaX, 0, false); return; }
  zoomAt(e.clientX, e.clientY, Math.exp(clamp(-dy * 0.0016, -0.45, 0.45)));
}, { passive: false });
addEventListener('gesturestart', (e) => e.preventDefault());

function pick(px, py, touch) {
  if (!W) return null;
  for (const h of edgeHits) if (px >= h.r[0] && px <= h.r[0] + h.r[2] && py >= h.r[1] && py <= h.r[1] + h.r[3]) return { idea: h.idea };
  if (cam.s > 0.26) {
    let best = null, bd = (touch ? 24 : 14) + glyphSize(cam.s) * 0.5;
    for (const i of ideas) {
      if (!active(i) || i.sx === undefined) continue;
      const d = Math.hypot(i.sx - px, i.sy - py);
      if (d < bd) { bd = d; best = i; }
    }
    if (best) return { idea: best };
    for (const h of labelHits) if (px >= h.r[0] && px <= h.r[0] + h.r[2] && py >= h.r[1] && py <= h.r[1] + h.r[3]) return { idea: h.idea };
  }
  const [wx, wy] = toWorld(px, py);
  for (const isl of W.islands) {
    if (Math.hypot(wx - isl.x, wy - isl.y) > isl.ext + 60) continue;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ctx.isPointInPath(isl.shallow, wx, wy)) return { isl };
  }
  return null;
}
function onTap(px, py, kind) {
  const now = performance.now();
  const p = pick(px, py, kind !== 'mouse');
  if (p && p.idea) { openIdea(p.idea); return; }
  if (p && p.isl && cam.s < FAR + 0.05) { flyToIsland(p.isl); return; }
  if (kind !== 'mouse' && now - lastTap < 320) { zoomAt(px, py, 1.8); lastTap = 0; return; }
  lastTap = now;
}
chart.addEventListener('dblclick', (e) => { if (!pick(e.clientX, e.clientY, false)?.idea) zoomAt(e.clientX, e.clientY, 1.8); });

function onHoverMove(px, py) {
  const p = pick(px, py, false);
  const idea = p && p.idea || null;
  const isl = !idea && p && p.isl && cam.s < FAR ? p.isl : null;
  chart.classList.toggle('pointing', !!(idea || isl));
  setHover(idea);
  if (idea) showTip(px, py, idea.title, `${SIZE_WORD[idea.size]} · ${idea.island.name}`);
  else if (isl) showTip(px, py, isl.name, `${isl.label} · ${isl.list.length} רעיונות`);
  else hideTip();
}
chart.addEventListener('pointerleave', () => { if (!pointers.size) { setHover(null); hideTip(); } });
function showTip(px, py, t, s) {
  tip.replaceChildren(el('b', '', t), el('span', '', s));
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.transform = `translate(${clamp(px - w / 2, 8, vw - w - 8)}px, ${clamp(py - h - 18, 8, vh - h - 8)}px)`;
}
function hideTip() { tip.hidden = true; }
function setHover(i) { if (hover !== i) { hover = i; kick(); } }

chart.addEventListener('keydown', (e) => {
  if (!W) return;
  const step = 120;
  const keys = {
    ArrowLeft: () => panBy(step, 0, false), ArrowRight: () => panBy(-step, 0, false),
    ArrowUp: () => panBy(0, step, false), ArrowDown: () => panBy(0, -step, false),
    '+': () => zoomAt(vw / 2, vh / 2, 1.5), '=': () => zoomAt(vw / 2, vh / 2, 1.5),
    '-': () => zoomAt(vw / 2, vh / 2, 1 / 1.5), '0': () => goHome(), r: () => sailRandom(), R: () => sailRandom(),
  };
  if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
});

/* ------------------------------------------------------------ navigation */

function flyToIsland(isl, then) {
  const c = fitCam(isl.x - isl.ext - 60, isl.top - 90, isl.x + isl.ext + 60, isl.y + isl.ext + 40, 0.95);
  c.s = clamp(c.s, FAR + 0.12, 1.1);
  flyTo(c, 1000, then);
}
function goHome() { flyTo(homeCam, 900); }
$('#home').addEventListener('click', goHome);
$('#zin').addEventListener('click', () => zoomAt(vw / 2, vh / 2, 1.6));
$('#zout').addEventListener('click', () => zoomAt(vw / 2, vh / 2, 1 / 1.6));

function sailRandom() {
  const pool = ideas.filter((i) => shown(i) && i !== open);
  if (!pool.length) return;
  const idea = pool[Math.floor(Math.random() * pool.length)];
  closeSheets();
  const s = clamp(Math.max(cam.s, NEAR + 0.2), sMin, sMax);
  if (open) closePanel(false);
  const [sx, sy] = [cam.x, cam.y];
  const p1 = [idea.x + 16, idea.y + 10];
  const d = Math.hypot(p1[0] - sx, p1[1] - sy);
  const c = [(sx + p1[0]) / 2 - (p1[1] - sy) * 0.2, (sy + p1[1]) / 2 + (p1[0] - sx) * 0.2];
  boat = { p0: [sx, sy], p1, c, t: 0, moving: true, until: 0, dir: p1[0] - sx };
  open = idea;      // so the camera leaves room for the panel
  const target = camFor(idea, s);
  open = null;
  flyTo(target, clamp(900 + d * 0.25, 1100, 2200), () => {
    boat.moving = false; boat.t = 1; boat.until = performance.now() + 4000;
    openIdea(idea, false);
  }, (e) => { boat.t = e; });
}
$('#random').addEventListener('click', sailRandom);

/* ------------------------------------------------------------ panel */

function openIdea(idea, fly = true) {
  open = idea;
  hideTip();
  const isl = idea.island;
  panel.style.setProperty('--deep', isl.deep);
  panel.style.setProperty('--wash', isl.wash);
  $('#p-island').textContent = `${isl.name} · ${isl.label} · משבצת ${idea.ref}`;
  $('#p-title').textContent = idea.title;
  $('#p-tagline').textContent = idea.tagline;
  $('#p-problem').textContent = idea.problem;
  $('#p-solution').textContent = idea.solution;
  $('#p-wow').textContent = idea.wow;
  const facts = $('#p-facts');
  facts.replaceChildren();
  const g = el('i', `g g-${idea.size}`);
  [[SIZE_WORD[idea.size], SIZE_TIME[idea.size], g], ['רמה', label(LEVELS, idea.level)], ['צוות', label(TEAMS, idea.team)], ['פלטפורמה', label(PLATFORMS, idea.platform)]].forEach(([k, v, icon]) => {
    const d = el('div');
    const dt = el('dt', '', k);
    if (icon) dt.prepend(icon);
    d.append(dt, el('dd', '', v));
    facts.append(d);
  });
  $('#p-mvp').replaceChildren(...idea.mvp.slice(0, 5).map((m) => el('li', '', m)));
  $('#p-tech').replaceChildren(...idea.tech.map((t) => el('span', '', t)));
  $('#p-nb').replaceChildren(...idea.nb.map(([id, why]) => {
    const o = byId.get(id);
    if (!o) return '';
    const li = el('li');
    const b = el('button', 'nb');
    b.type = 'button';
    b.style.setProperty('--deep', o.island.deep);
    b.style.setProperty('--wash', o.island.wash);
    const where = el('span', 'nb-where');
    where.append(el('i', `g g-${o.size}`), el('span', '', o.island === idea.island ? 'באותו אי' : o.island.name));
    b.append(el('span', 'nb-t', o.title), where, el('span', 'nb-why', why.map(([k, v]) => `${WHY[k]}: ${k === 'a' ? label(AREAS, v) : v}`).join(' · ')));
    b.addEventListener('click', () => openIdea(o));
    li.append(b);
    return li;
  }));
  if (player) player.destroy();
  panel.hidden = false;
  document.body.classList.add('panel-open');
  panel.querySelector('.p-scroll').scrollTop = 0;
  player = mountDemo($('#p-demo'), idea.demo);
  if (!reduce.matches) setTimeout(() => { const p = $('#p-demo .demo-play'); if (open === idea && p && !p.hidden) p.click(); }, 600);
  if (fly) flyTo(camFor(idea, clamp(Math.max(cam.s, NEAR + 0.2), sMin, sMax)), 1000);
  try { history.replaceState(null, '', `#${idea.id}`); } catch { /* sandboxed */ }
  $('#p-close').focus({ preventScroll: true });
  kick();
}
function closePanel(refocus = true) {
  if (!open) return;
  open = null;
  panel.hidden = true;
  document.body.classList.remove('panel-open');
  if (player) { player.destroy(); player = null; }
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* sandboxed */ }
  if (refocus) chart.focus({ preventScroll: true });
  kick();
}
$('#p-close').addEventListener('click', () => closePanel());

// On a phone the panel is a sheet: a downward swipe on its grip closes it.
{
  let y0 = null;
  const grip = panel.querySelector('.p-grip');
  grip.addEventListener('pointerdown', (e) => { y0 = e.clientY; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', (e) => { if (y0 !== null) panel.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
  grip.addEventListener('pointerup', (e) => { const d = e.clientY - y0; y0 = null; panel.style.transform = ''; if (d > 80) closePanel(); });
}

/* ------------------------------------------------------------ search */

const norm = (s) => String(s).toLowerCase().replace(/[֑-ׇ"'״׳]/g, '');
const results = $('#results');
function runSearch() {
  query = norm($('#q').value.trim());
  if (!query) { hits = null; results.hidden = true; $('#found').textContent = ''; kick(); return; }
  hits = new Set(ideas.filter((i) => active(i) && i._text.includes(query)));
  $('#found').textContent = hits.size ? `${hits.size} רעיונות נמצאו` : 'לא נמצא. נסו מילה אחרת';
  const list = [...hits].sort((a, b) => norm(b.title).includes(query) - norm(a.title).includes(query)).slice(0, 7);
  results.replaceChildren(...list.map((i) => {
    const li = el('li');
    const b = el('button', 'res');
    b.type = 'button';
    b.style.setProperty('--deep', i.island.deep);
    b.append(el('i', `g g-${i.size}`), el('span', 'res-t', i.title), el('span', 'res-w', i.island.name));
    b.addEventListener('click', () => { results.hidden = true; openIdea(i); });
    li.append(b);
    return li;
  }));
  results.hidden = !list.length;
  kick();
}
$('#q').addEventListener('input', runSearch);
$('#q').addEventListener('focus', () => { if (hits && hits.size) results.hidden = false; });
$('#search').addEventListener('submit', (e) => {
  e.preventDefault();
  const first = results.querySelector('button');
  if (first) first.click();
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#search')) results.hidden = true; });

/* ------------------------------------------------------------ legend: the size filter */

function setSize(k, on) {
  sizes[k] = on;
  if (!sizes.L && !sizes.M) sizes[k === 'L' ? 'M' : 'L'] = true;
  document.querySelectorAll('.lg-size input').forEach((b) => { b.checked = sizes[b.dataset.size]; });
  document.querySelectorAll('.ix-idea').forEach((b) => { b.parentElement.hidden = !sizes[b.dataset.size]; });
  if (open && !sizes[open.size]) closePanel(false);
  runSearch();
  kick();
}
document.querySelectorAll('.lg-size input').forEach((b) => b.addEventListener('change', () => setSize(b.dataset.size, b.checked)));

/* ------------------------------------------------------------ sheets: index and legend */

function buildIndex() {
  const list = $('#ix-list');
  const sorted = W.islands.slice().sort((a, b) => a.name.localeCompare(b.name, 'he'));
  list.replaceChildren(...sorted.map((isl) => {
    const d = el('details', 'ix-isl');
    d.style.setProperty('--deep', isl.deep);
    d.style.setProperty('--wash', isl.wash);
    const sum = el('summary');
    sum.append(el('i', 'sw'), el('span', 'ix-name', isl.name), el('span', 'ix-dom', isl.label), el('span', 'ix-n', String(isl.list.length)));
    const ul = el('ul');
    for (const i of isl.list.slice().sort((a, b) => (a.size === b.size ? a.title.localeCompare(b.title, 'he') : a.size === 'L' ? -1 : 1))) {
      const li = el('li');
      const b = el('button', 'ix-idea');
      b.type = 'button'; b.dataset.size = i.size;
      b.append(el('i', `g g-${i.size}`), el('span', '', i.title));
      b.addEventListener('click', () => { if (mobile) closeSheets(); openIdea(i); });
      li.append(b); ul.append(li);
    }
    d.append(sum, ul);
    d.addEventListener('toggle', () => { if (d.open && !mobile) { closePanel(false); flyToIsland(isl); } });
    return d;
  }));
}
function toggleSheet(id, btn, on) {
  const s = $(id);
  on = on ?? s.hidden;
  s.hidden = !on;
  btn.setAttribute('aria-expanded', String(on));
  document.body.classList.toggle(`${s.id}-open`, on);
}
function closeSheets() {
  toggleSheet('#index', $('#open-index'), false);
  if (mobile) toggleSheet('#legend', $('#open-legend'), false);
}
$('#open-index').addEventListener('click', () => { const on = $('#index').hidden; if (on && mobile) closePanel(false); toggleSheet('#index', $('#open-index'), on); if (on) $('#close-index').focus(); });
$('#close-index').addEventListener('click', () => { toggleSheet('#index', $('#open-index'), false); $('#open-index').focus(); });
$('#open-legend').addEventListener('click', () => toggleSheet('#legend', $('#open-legend')));

addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!results.hidden) { results.hidden = true; return; }
  if (!$('#index').hidden) { toggleSheet('#index', $('#open-index'), false); $('#open-index').focus(); return; }
  if (open) closePanel();
});

/* ------------------------------------------------------------ start */

function layoutFor() {
  vw = innerWidth; vh = innerHeight; mobile = vw < 700;
  dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
  canvas.style.width = `${vw}px`; canvas.style.height = `${vh}px`;
  document.body.classList.toggle('mobile', mobile);
  if (!mobile) { $('#legend').hidden = false; document.body.classList.remove('legend-open'); }
  else if (!document.body.classList.contains('legend-open')) $('#legend').hidden = true;
}
function build() {
  const wide = innerWidth / innerHeight >= 1;
  if (!W || W.wide !== wide) {
    for (const i of ideas) { i.cardPos = undefined; }
    W = buildWorld(ideas, (d) => label(DOMAINS, d), wide);
    W.wide = wide;
    buildIndex();
    setSize('L', sizes.L);
  }
  homeCam = fitCam(0, 0, W.W, W.H, 1.02);
  sMin = homeCam.s * 0.9;
  sMax = 2;
}

let lastSize = [innerWidth, innerHeight];
addEventListener('resize', () => {
  clearTimeout(build.t);
  build.t = setTimeout(() => {
    const [w0, h0] = lastSize;
    lastSize = [innerWidth, innerHeight];
    const wasWide = w0 / h0 >= 1;
    layoutFor();
    if (!W) return;
    // Phones resize when the address bar moves; only a new orientation rebuilds the chart.
    if ((innerWidth / innerHeight >= 1) !== wasWide || Math.abs(innerWidth - w0) > 80) { build(); Object.assign(cam, homeCam); Object.assign(tgt, homeCam); }
    clampCam(cam); clampCam(tgt);
    kick();
  }, 200);
});

const fontsReady = Promise.race([
  Promise.all([document.fonts.load(`900 20px ${SERIF}`), document.fonts.load(`600 13px ${SANS}`), document.fonts.load(`500 12px ${SANS}`)]),
  new Promise((r) => setTimeout(r, 2500)),
]).catch(() => {});

Promise.all([fetch('data/ideas.json').then((r) => r.json()), fontsReady]).then(([data]) => {
  ideas = data.ideas;
  ideas.forEach((i) => {
    byId.set(i.id, i);
    i._text = norm([i.title, i.tagline, i.problem, ...i.interests, ...i.tech, label(DOMAINS, i.domain)].join(' '));
  });
  ideas.forEach((i) => { i.nb = i.nb.filter(([id]) => byId.has(id)); });
  layoutFor();
  build();
  for (const i of ideas) i._text += ` ${norm(i.island.name)}`;
  $('#count').textContent = ideas.length;
  $('#nisl').textContent = W.islands.length;
  $('#nL').textContent = `${ideas.filter((i) => i.size === 'L').length} רעיונות על המפה`;
  $('#nM').textContent = `${ideas.filter((i) => i.size === 'M').length} רעיונות על המפה`;
  $('#q').placeholder = mobile ? `חיפוש ב-${ideas.length} רעיונות` : 'חיפוש: שיבוץ, מפה, ארכיון';
  Object.assign(cam, homeCam); Object.assign(tgt, homeCam);
  introT0 = performance.now();
  document.body.classList.add('ready');
  // A link to one idea is the page's address with #<idea id>.
  const want = location.hash.slice(1) || new URLSearchParams(location.search).get('idea');
  if (want && byId.get(want)) openIdea(byId.get(want));
  addEventListener('hashchange', () => { const i = byId.get(location.hash.slice(1)); if (i && i !== open) openIdea(i); });
  kick();
}).catch((err) => {
  $('#found').textContent = 'המפה לא נטענה. נסו לרענן את הדף.';
  console.warn(err);
});
reduce.addEventListener('change', kick);
document.fonts.addEventListener?.('loadingdone', () => { wrapCache.clear(); kick(); });
