import { mountDemo, renderThumb } from './demo.js';
import { DOMAINS, SIZES, LEVELS, TEAMS, label } from './labels.js';

// One world, two views. In the cloud the ideas float loose above their islands
// (each node keeps a screen size of its own); in the map they sit on their island
// and scale with the camera. Moving between the two only changes each node's
// position and scale, so the cloud is the same world seen from far away.

const INKS = ['#ff4f8b', '#ffd23f', '#2ee59d', '#ff7a2f', '#7fdcff', '#c6f432'];
const CARD_W = 190, CARD_H = 178, GAP = 170;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s) => document.querySelector(s);
const SVGNS = 'http://www.w3.org/2000/svg';
const body = document.body;
const viewport = $('#viewport'), world = $('#world'), sea = $('#sea');
const labelsLayer = $('#labels'), nodesLayer = $('#nodes'), links = $('#links');

function seeded(text) {
  let a = 2166136261;
  for (const ch of text) a = Math.imul(a ^ ch.codePointAt(0), 16777619);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  kids.forEach((k) => k && el.append(k));
  return el;
};
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const hits = (a, b, m) => a[0] < b[0] + b[2] + m && b[0] < a[0] + a[2] + m && a[1] < b[1] + b[3] + m && b[1] < a[1] + a[3] + m;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let ideas = [], byId = new Map(), islands = [], worldBox = null;
let vw = innerWidth, vh = innerHeight, mobile = vw < 700;
const cam = { x: 0, y: 0, s: 1 };
let cloudCam = null, mapMin = 0.2;
let mode = 'cloud';
let hot = null, openIdea = null, player = null;

/* ------------------------------------------------------------------ layout */

function landmarkFor(domain) {
  if (/environment|agriculture|food/.test(domain)) return 'windmill';
  if (/education|writing|history|language|kids|math/.test(domain)) return 'dome';
  if (/developer|cyber|ai-tools|communication|data-journalism|government/.test(domain)) return 'antenna';
  if (/transport|logistics|travel|maps|emergency/.test(domain)) return 'lighthouse';
  if (/business|retail|real-estate|workplace|finance|legal/.test(domain)) return 'towers';
  if (/science|games/.test(domain)) return 'observatory';
  return 'tree';
}

function layout() {
  const rand = seeded('archipelago-HEfcTuyMvug');
  const groups = new Map();
  for (const i of ideas) (groups.get(i.domain) || groups.set(i.domain, []).get(i.domain)).push(i);
  const hasStat = (i) => (i.demo.screens || []).some((sc) => (sc.components || []).some((c) => c.k === 'stat' || c.k === 'chart' || c.k === 'map'));
  islands = [...groups].sort((a, b) => b[1].length - a[1].length).map(([d, list]) => {
    // A few "hero" ideas per island are drawn larger, so an island is never a grid of equals.
    const heroes = list.length >= 12 ? 3 : list.length >= 5 ? 2 : 1;
    list = list.slice().sort((a, b) => hasStat(b) - hasStat(a));
    list.forEach((i, n) => { i.big = n < heroes; i.msc = i.big ? 1.3 : 0.86; });
    const area = list.reduce((s, i) => s + (CARD_W * i.msc) * (CARD_H * i.msc), 0) * 2.6 + 420 * 420;
    const aspect = 1.35;
    const h = Math.sqrt((area * 4) / Math.PI / aspect);
    return { d, list, w: h * aspect, h };
  });
  const A = clamp(vw / vh, 0.5, 2.2);
  const ax = Math.sqrt(A), ay = 1 / ax;
  const placed = [];
  islands.forEach((isl, i) => {
    if (i === 0) { isl.x = 0; isl.y = 0; } else {
      const ang = i * 2.39996 + rand() * 0.6;
      for (let r = 0; ; r += 24) {
        const x = Math.cos(ang) * r * ax, y = Math.sin(ang) * r * ay;
        if (!placed.some((p) => Math.abs(p.x - x) < (p.w + isl.w) / 2 + GAP && Math.abs(p.y - y) < (p.h + isl.h) / 2 + GAP)) {
          isl.x = x; isl.y = y; break;
        }
      }
    }
    // Neighbouring islands take different inks.
    const near = placed.slice().sort((p, q) => Math.hypot(p.x - isl.x, p.y - isl.y) - Math.hypot(q.x - isl.x, q.y - isl.y)).slice(0, 4);
    const used = new Map(INKS.map((c) => [c, 0]));
    near.forEach((p, n) => used.set(p.ink, used.get(p.ink) + (4 - n)));
    for (const p of placed) used.set(p.ink, used.get(p.ink) + 0.1);
    isl.ink = [...used].sort((a, b) => a[1] - b[1])[0][0];
    placed.push(isl);
  });
  const M = 420;
  const minX = Math.min(...islands.map((i) => i.x - i.w / 2)) - M;
  const minY = Math.min(...islands.map((i) => i.y - i.h / 2)) - M;
  for (const isl of islands) { isl.x -= minX; isl.y -= minY; }
  worldBox = {
    w: Math.max(...islands.map((i) => i.x + i.w / 2)) + M,
    h: Math.max(...islands.map((i) => i.y + i.h / 2)) + M,
  };

  for (const isl of islands) {
    // Ideas are scattered over the island, around a landmark in the middle.
    const placed = [[isl.x - 230, isl.y - 330, 460, 470]];
    for (const idea of isl.list) {
      const w = CARD_W * idea.msc, hh = CARD_H * idea.msc;
      const rx = isl.w / 2 - w / 2 - 50, ry = isl.h / 2 - hh / 2 - 50;
      let best = null;
      for (let tries = 0; tries < 900; tries++) {
        const t = rand() * Math.PI * 2, r = Math.sqrt(rand());
        const x = isl.x + Math.cos(t) * r * rx, y = isl.y + Math.sin(t) * r * ry;
        const box = [x - w / 2, y - hh / 2, w, hh];
        const margin = tries < 600 ? 30 : 4;
        if (placed.every((p) => !hits(p, box, margin))) { best = box; break; }
      }
      if (!best) { const t = rand() * 6.28; best = [isl.x + Math.cos(t) * rx - w / 2, isl.y + Math.sin(t) * ry - hh / 2, w, hh]; }
      placed.push(best);
      idea.hx = best[0] + w / 2; idea.hy = best[1] + hh / 2;
      idea.tilt = (rand() - 0.5) * 7;
      idea.island = isl;
    }
  }
}

function blobPath(isl, rand, grow = 0) {
  const a = isl.w / 2 + grow, b = isl.h / 2 + grow, n = 2.4, K = 64;
  const ph = [rand() * 6, rand() * 6, rand() * 6];
  const pts = [];
  for (let k = 0; k < K; k++) {
    const t = (k / K) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    const r = Math.pow(Math.pow(Math.abs(c) / a, n) + Math.pow(Math.abs(s) / b, n), -1 / n);
    const wob = 1 + 0.06 * Math.sin(2 * t + ph[0]) + 0.045 * Math.sin(5 * t + ph[1]) + 0.02 * Math.sin(11 * t + ph[2]) + 0.06;
    pts.push([isl.x + c * r * wob, isl.y + s * r * wob]);
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let k = 0; k < K; k++) {
    const p0 = pts[(k - 1 + K) % K], p1 = pts[k], p2 = pts[(k + 1) % K], p3 = pts[(k + 2) % K];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
}

// Landmarks: flat shapes in the ink of the island, drawn from a base point (0,0) upwards.
const INK = '#0d1440';
function landmark(type, ink) {
  const g = svg('g', { class: `lm lm-${type}` });
  const add = (tag, a) => g.append(svg(tag, a));
  switch (type) {
    case 'lighthouse':
      add('path', { d: 'M-70,-170 L-260,-230 L-260,-110 Z', fill: '#fff', opacity: '.35', class: 'beam' });
      add('path', { d: 'M-34,0 L-22,-150 L22,-150 L34,0 Z', fill: '#fff', stroke: INK, 'stroke-width': 6 });
      add('path', { d: 'M-30,-40 L30,-40 L28,-70 L-28,-70 Z M-25,-100 L25,-100 L24,-125 L-24,-125Z', fill: ink });
      add('rect', { x: -26, y: -190, width: 52, height: 40, fill: '#ffe97a', stroke: INK, 'stroke-width': 6 });
      add('path', { d: 'M-34,-190 L0,-222 L34,-190 Z', fill: INK });
      break;
    case 'dome':
      add('rect', { x: -80, y: -60, width: 160, height: 60, fill: '#fff', stroke: INK, 'stroke-width': 6 });
      add('path', { d: 'M-70,-60 A70,70 0 0 1 70,-60 Z', fill: ink, stroke: INK, 'stroke-width': 6 });
      add('path', { d: 'M0,-130 L0,-170', stroke: INK, 'stroke-width': 6 });
      add('circle', { cx: 0, cy: -176, r: 9, fill: INK });
      for (let k = -2; k <= 2; k++) add('rect', { x: k * 30 - 7, y: -48, width: 14, height: 48, fill: INK });
      break;
    case 'windmill':
      add('path', { d: 'M-32,0 L-18,-120 L18,-120 L32,0 Z', fill: '#fff', stroke: INK, 'stroke-width': 6 });
      add('rect', { x: -10, y: -40, width: 20, height: 40, fill: INK });
      {
        const blades = svg('g', { class: 'spin', transform: 'translate(0,-124)' });
        for (let k = 0; k < 4; k++) blades.append(svg('path', { d: 'M0,0 L-14,-88 L14,-88 Z', fill: ink, stroke: INK, 'stroke-width': 5, transform: `rotate(${k * 90})` }));
        blades.append(svg('circle', { r: 10, fill: INK }));
        g.append(blades);
      }
      break;
    case 'antenna':
      add('path', { d: 'M-50,0 L0,-170 L50,0 M-35,-50 L35,-50 M-20,-105 L20,-105', fill: 'none', stroke: INK, 'stroke-width': 7, 'stroke-linejoin': 'round' });
      add('circle', { cx: 0, cy: -178, r: 14, fill: ink, stroke: INK, 'stroke-width': 6 });
      for (let k = 1; k <= 2; k++) add('path', { d: `M${-30 * k - 10},${-178 - 30 * k} A${40 * k},${40 * k} 0 0 1 ${30 * k + 10},${-178 - 30 * k}`, fill: 'none', stroke: '#fff', 'stroke-width': 7, 'stroke-linecap': 'round', class: `wave wave${k}` });
      break;
    case 'towers':
      [[-80, 100], [-20, 170], [44, 130]].forEach(([x, hgt], n) => {
        add('rect', { x, y: -hgt, width: 56, height: hgt, fill: n === 1 ? ink : '#fff', stroke: INK, 'stroke-width': 6 });
        for (let y = -hgt + 18; y < -14; y += 26) add('rect', { x: x + 14, y, width: 28, height: 10, fill: INK, class: 'win' });
      });
      break;
    case 'observatory':
      add('rect', { x: -60, y: -70, width: 120, height: 70, fill: '#fff', stroke: INK, 'stroke-width': 6 });
      add('path', { d: 'M-60,-70 A60,60 0 0 1 60,-70 Z', fill: ink, stroke: INK, 'stroke-width': 6 });
      add('path', { d: 'M-8,-120 L60,-178 L72,-162 L8,-108 Z', fill: INK });
      add('circle', { cx: 120, cy: -210, r: 8, fill: '#ffe97a', class: 'twinkle' });
      add('circle', { cx: 90, cy: -250, r: 5, fill: '#fff', class: 'twinkle' });
      break;
    default:
      add('rect', { x: -9, y: -70, width: 18, height: 70, fill: INK });
      add('circle', { cx: 0, cy: -110, r: 62, fill: ink, stroke: INK, 'stroke-width': 6 });
      add('circle', { cx: -60, cy: -60, r: 36, fill: ink, stroke: INK, 'stroke-width': 6 });
      add('circle', { cx: 18, cy: -126, r: 12, fill: '#fff' });
  }
  return g;
}

function drawWorld() {
  const rand = seeded('shore');
  sea.setAttribute('width', worldBox.w);
  sea.setAttribute('height', worldBox.h);
  sea.setAttribute('viewBox', `0 0 ${worldBox.w} ${worldBox.h}`);
  sea.replaceChildren();
  const waves = svg('g', { class: 'waves' });
  for (let k = 0; k < 220; k++) {
    const x = rand() * worldBox.w, y = rand() * worldBox.h;
    if (islands.some((i) => Math.abs(i.x - x) < i.w / 2 + 70 && Math.abs(i.y - y) < i.h / 2 + 70)) continue;
    waves.append(svg('path', { d: `M${x},${y} q18,-14 36,0 t36,0`, fill: 'none' }));
  }
  sea.append(waves);
  labelsLayer.replaceChildren();
  for (const isl of islands) {
    const g = svg('g', { class: 'island', 'data-d': isl.d });
    g.append(svg('path', { d: blobPath(isl, seeded(isl.d), 70), class: 'shallow' }));
    g.append(svg('path', { d: blobPath(isl, seeded(isl.d)), class: 'shadow', transform: 'translate(22,26)' }));
    g.append(svg('path', { d: blobPath(isl, seeded(isl.d)), fill: isl.ink, class: 'land' }));
    const lm = landmark(landmarkFor(isl.d), isl.ink);
    lm.setAttribute('transform', `translate(${isl.x},${isl.y - 40}) scale(1.35)`);
    g.append(lm);
    sea.append(g);
    const lab = el('div', 'isl-label');
    lab.style.setProperty('--x', isl.x);
    lab.style.setProperty('--y', isl.y + 4);
    lab.append(el('span', 'isl-name', label(DOMAINS, isl.d)), el('span', 'isl-count', `${isl.list.length} רעיונות`));
    labelsLayer.append(lab);
    isl.label = lab;
  }
}

/* ------------------------------------------------------------------ nodes */

function buildNodes() {
  nodesLayer.replaceChildren();
  for (const idea of ideas) {
    const b = el('button', 'node');
    b.type = 'button';
    b.setAttribute('aria-label', `${idea.title}: ${idea.tagline}`);
    b.style.setProperty('--ink', idea.island.ink);
    const drift = el('span', 'drift');
    drift.style.setProperty('--dur', `${7 + Math.random() * 7}s`);
    drift.style.setProperty('--del', `${-Math.random() * 14}s`);
    drift.style.setProperty('--dx', `${(Math.random() - 0.5) * 26}px`);
    drift.style.setProperty('--dy', `${(Math.random() - 0.5) * 22}px`);
    const card = el('span', 'card');
    const glimpse = el('span', 'glimpse');
    card.append(glimpse, el('span', 't', idea.title));
    drift.append(el('span', 'dot'), card);
    b.append(drift);
    b.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); return; } onNodeClick(idea); });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setHot(idea); });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && hot === idea) setHot(null); });
    b.addEventListener('focus', () => setHot(idea));
    b.addEventListener('blur', () => { if (hot === idea) setHot(null); });
    nodesLayer.append(b);
    idea.node = b; idea.glimpse = glimpse; idea.screen = 0; idea.thumbed = false;
  }
}

function ensureGlimpse(idea) {
  if (idea.thumbed || !idea.demo || !idea.demo.screens || !idea.demo.screens.length) return;
  idea.thumbed = true;
  idea.gs = el('span', 'gs');
  idea.glimpse.dataset.frame = idea.demo.frame;
  idea.glimpse.append(idea.gs);
  renderThumb(idea.gs, { frame: idea.demo.frame, screen: idea.demo.screens[0] });
}
function nextScreen(idea) {
  const sc = idea.demo && idea.demo.screens;
  if (!sc || sc.length < 2) return;
  idea.screen = (idea.screen + 1) % sc.length;
  idea.glimpse.classList.add('swap');
  setTimeout(() => {
    renderThumb(idea.gs, { frame: idea.demo.frame, screen: sc[idea.screen] });
    idea.glimpse.classList.remove('swap');
  }, 220);
}

function neighbours(idea) {
  if (idea.nb) return idea.nb;
  const tags = new Set(idea.tags || []), areas = new Set(idea.se_areas), tech = new Set(idea.tech.map((t) => t.toLowerCase()));
  idea.nb = ideas.filter((o) => o !== idea).map((o) => {
    let sc = (o.domain === idea.domain ? 1.2 : 0);
    for (const t of o.tags || []) if (tags.has(t)) sc += 2;
    for (const a of o.se_areas) if (areas.has(a)) sc += 1;
    for (const t of o.tech) if (tech.has(t.toLowerCase())) sc += 0.5;
    return [o, sc + Math.random() * 0.01];
  }).sort((a, b) => b[1] - a[1]).slice(0, 5).map((x) => x[0]);
  return idea.nb;
}

// In the cloud a neighbour that is only a point grows into a title while it is linked.
function liftBacks() {
  if (mode !== 'cloud') return;
  const keep = new Set([...(hot ? neighbours(hot) : []), ...(openIdea ? neighbours(openIdea) : [])]);
  const boxes = ideas.filter((o) => o.depth !== 'back').map((o) => boxOf(o, o.depth, o.depth === 'front' ? o.k : 0.92));
  for (const i of ideas) {
    let want = i.depth === 'back' && keep.has(i);
    if (want) {
      const b = boxOf(i, 'mid', 0.92);
      // A neighbour that would cover another card stays a point (it is still highlighted).
      if (boxes.some((o) => hits(o, b, 4))) want = false; else boxes.push(b);
    }
    if (!!i.lift !== want) { i.lift = want; i.node.classList.toggle('lift', want); placeNode(i); }
  }
}
let hotTimer = 0;
function setHot(idea) {
  if (hot === idea) return;
  if (hot) { hot.node.classList.remove('hot'); neighbours(hot).forEach((n) => { if (!openIdea || !neighbours(openIdea).includes(n)) n.node.classList.remove('nb'); }); }
  clearInterval(hotTimer);
  hot = idea;
  body.classList.toggle('focusing', !!idea);
  if (idea) {
    idea.node.classList.add('hot');
    neighbours(idea).forEach((n) => n.node.classList.add('nb'));
    liftBacks();
    if (!reduce.matches && idea.thumbed) hotTimer = setInterval(() => nextScreen(idea), 1500);
  }
  if (!idea) liftBacks();
  drawLinks();
}

function centreOf(node) {
  const r = node.querySelector(getComputedStyle(node.querySelector('.card')).display === 'none' ? '.dot' : '.card').getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}
function drawLinks() {
  links.replaceChildren();
  const focus = hot || openIdea;
  if (!focus) return;
  const [x0, y0] = centreOf(focus.node);
  for (const n of neighbours(focus)) {
    const [x1, y1] = centreOf(n.node);
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.18, my = (y0 + y1) / 2 - (x1 - x0) * 0.18;
    links.append(svg('path', { d: `M${x0},${y0} Q${mx},${my} ${x1},${y1}` }));
  }
}

/* ------------------------------------------------------------------ the cloud */

const DEPTH = { front: 1, mid: 0.55, back: 0.2 };
function cloudScale(idea) {
  const k = idea.depth === 'front' ? idea.k : idea.depth === 'mid' || idea.lift ? (mobile ? 0.82 : 0.92) : 0.5;
  return k / cloudCam.s;
}

// The cloud is the whole world seen from far away: each idea floats above its
// island, but the picture is stretched to fill the screen and loosened with noise.
function computeCloudCam() {
  const topBar = mobile ? 170 : 150, dock = mobile ? 112 : 104;
  const s = Math.min(vw / worldBox.w, vh / worldBox.h);
  cloudCam = { x: worldBox.w / 2, y: worldBox.h / 2, s };
  const rand = seeded('cloud');
  const xs = ideas.map((i) => i.hx), ys = ideas.map((i) => i.hy);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const L = 30, R = vw - 30, T = topBar - 40, B = vh - dock + 10;
  for (const i of ideas) {
    const g = () => (rand() + rand() - 1);
    const sx = clamp(L + ((i.hx - x0) / (x1 - x0)) * (R - L) + g() * (mobile ? 60 : 120), L, R);
    const sy = clamp(T + ((i.hy - y0) / (y1 - y0)) * (B - T) + g() * (mobile ? 70 : 90), T, B);
    i.sx = sx; i.sy = sy;
    i.cx = cloudCam.x + (sx - vw / 2) / s;
    i.cy = cloudCam.y + (sy - vh / 2) / s;
  }
}

function toScreen(x, y, c = cam) { return [vw / 2 + (x - c.x) * c.s, vh / 2 + (y - c.y) * c.s]; }

// Screen box of a card at a given depth, to keep cloud cards from covering each other.
function boxOf(i, depth, k = 1) {
  if (depth === 'front') { const w = 210 * k, h = 172 * k; return [i.sx - w / 2, i.sy - h / 2, w, h]; }
  const w = Math.min(210, i.title.length * 8.6 + 34) * k, h = 40 * k;
  return [i.sx - w / 2, i.sy - h / 2, w, h];
}

function assignDepths() {
  const placed = [];
  const nFront = mobile ? 6 : 13, nMid = mobile ? 24 : 42;
  const top = mobile ? 175 : 150, bottom = vh - (mobile ? 120 : 110);
  const pool = ideas.slice().sort(() => Math.random() - 0.5);
  let nf = 0, nm = 0;
  for (const i of pool) {
    i.depth = 'back';
    i.k = mobile ? 0.66 + Math.random() * 0.16 : 0.82 + Math.random() * 0.3;
    const b = boxOf(i, 'front', i.k);
    if (nf < nFront && b[0] > 8 && b[0] + b[2] < vw - 8 && b[1] > top && b[1] + b[3] < bottom && placed.every((p) => !hits(p, b, mobile ? 14 : 26))) {
      i.depth = 'front'; placed.push(b); nf++;
    }
  }
  for (const i of pool) {
    if (i.depth !== 'back' || nm >= nMid) continue;
    const b = boxOf(i, 'mid', mobile ? 0.82 : 0.92);
    if (b[0] > 6 && b[0] + b[2] < vw - 6 && b[1] > top - 10 && b[1] + b[3] < bottom && placed.every((p) => !hits(p, b, 6))) {
      i.depth = 'mid'; placed.push(b); nm++;
    }
  }
}

function placeNode(idea) {
  const n = idea.node;
  n.classList.remove('front', 'mid', 'back');
  if (mode === 'cloud') {
    n.classList.add(idea.depth);
    n.style.setProperty('--x', idea.cx);
    n.style.setProperty('--y', idea.cy);
    n.style.setProperty('--sc', cloudScale(idea));
    n.style.setProperty('--d', DEPTH[idea.depth] / cloudCam.s);
    n.style.setProperty('--rot', idea.depth === 'front' ? `${idea.tilt * 0.8}deg` : '0deg');
    n.style.zIndex = idea.depth === 'front' ? 3 : idea.depth === 'mid' ? 2 : 1;
    if (idea.depth === 'front') ensureGlimpse(idea);
  } else {
    n.style.setProperty('--x', idea.hx);
    n.style.setProperty('--y', idea.hy);
    n.style.setProperty('--sc', idea.msc);
    n.style.setProperty('--d', 0);
    n.classList.toggle('big', idea.big);
    n.style.setProperty('--rot', `${idea.tilt}deg`);
    n.style.zIndex = '';
  }
}

// The cloud breathes: titles surface and sink, front glimpses flip to their next screen.
let lifeTimer = 0;
function startLife() {
  clearInterval(lifeTimer);
  if (reduce.matches) return;
  let tick = 0;
  lifeTimer = setInterval(() => {
    if (mode !== 'cloud' || document.hidden) return;
    tick++;
    const fronts = ideas.filter((i) => i.depth === 'front' && i !== hot);
    if (fronts.length) nextScreen(fronts[Math.floor(Math.random() * fronts.length)]);
    if (tick % 2) {
      const mids = ideas.filter((i) => i.depth === 'mid' && i !== hot && !i.node.classList.contains('nb'));
      const backs = ideas.filter((i) => i.depth === 'back' && i.sx > 80 && i.sx < vw - 80 && i.sy > 170 && i.sy < vh - 140);
      if (mids.length && backs.length) {
        const out = mids[Math.floor(Math.random() * mids.length)];
        const others = ideas.filter((o) => o !== out && o.depth !== 'back').map((o) => boxOf(o, o.depth, o.depth === 'front' ? o.k : 0.92));
        const cand = backs.filter((b) => others.every((o) => !hits(o, boxOf(b, 'mid', 0.92), 6)));
        if (cand.length) {
          const inn = cand[Math.floor(Math.random() * cand.length)];
          out.depth = 'back'; inn.depth = 'mid';
          placeNode(out); placeNode(inn);
        }
      }
    }
  }, 1400);
}

/* ------------------------------------------------------------------ camera */

let settleTimer = 0;
function applyCam() {
  world.style.transform = `translate(${vw / 2 - cam.x * cam.s}px, ${vh / 2 - cam.y * cam.s}px) scale(${cam.s})`;
  world.style.setProperty('--ls', Math.max(1, 0.45 / cam.s));
  if (mode === 'map') {
    const lod = cam.s < 0.26 ? 'far' : cam.s < 0.5 ? 'mid' : 'near';
    if (!body.classList.contains(`lod-${lod}`)) {
      body.classList.remove('lod-far', 'lod-mid', 'lod-near');
      body.classList.add(`lod-${lod}`);
    }
  }
  if (hot || openIdea) drawLinks();
  clearTimeout(settleTimer);
  settleTimer = setTimeout(onSettle, 140);
}
function onSettle() {
  if (mode !== 'map' || cam.s < 0.5) return;
  for (const i of ideas) {
    const [x, y] = toScreen(i.hx, i.hy);
    if (x > -200 && x < vw + 200 && y > -200 && y < vh + 200) ensureGlimpse(i);
  }
}

function clampMap() {
  cam.s = clamp(cam.s, mapMin, 2.4);
  cam.x = clamp(cam.x, 0, worldBox.w);
  cam.y = clamp(cam.y, 0, worldBox.h);
}

let flight = 0;
function flyTo(target, dur = 1100, then) {
  const from = { ...cam }, id = ++flight;
  if (reduce.matches) { Object.assign(cam, target); applyCam(); then && then(); return; }
  const dist = Math.hypot(target.x - from.x, target.y - from.y);
  const dip = Math.min(0.9, (dist * Math.min(from.s, target.s)) / Math.max(vw, vh) * 0.6);
  const t0 = performance.now();
  const step = (now) => {
    if (id !== flight) return;
    const t = Math.min(1, (now - t0) / dur), e = ease(t);
    cam.x = from.x + (target.x - from.x) * e;
    cam.y = from.y + (target.y - from.y) * e;
    cam.s = Math.exp(Math.log(from.s) + (Math.log(target.s) - Math.log(from.s)) * e - dip * Math.sin(Math.PI * t));
    applyCam();
    if (t < 1) requestAnimationFrame(step); else if (then) then();
  };
  requestAnimationFrame(step);
}

function morph(on) {
  if (reduce.matches) return;
  body.classList.add('morphing');
  clearTimeout(morph.t);
  morph.t = setTimeout(() => body.classList.remove('morphing'), 1300);
}

function toMap(target, then) {
  if (mode === 'map') { if (target) flyTo(target, 1000, then); return; }
  mode = 'map';
  setPar(0, 0);
  body.classList.replace('mode-cloud', 'mode-map');
  body.classList.add('lod-near');
  morph(true);
  ideas.forEach(placeNode);
  const big = islands[0];
  flyTo(target || { x: big.x, y: big.y - 40, s: clamp(mobile ? 0.62 : 0.78, mapMin, 1) }, 1300, () => { onSettle(); if (then) then(); });
  $('#explore').textContent = 'חזרה לענן';
}
function toCloud() {
  if (mode === 'cloud') return;
  closePanel();
  mode = 'cloud';
  body.classList.remove('lod-far', 'lod-mid', 'lod-near');
  body.classList.replace('mode-map', 'mode-cloud');
  morph(true);
  ideas.forEach(placeNode);
  flyTo(cloudCam, 1200);
  $('#explore').textContent = 'צאו לחקור את האיים';
}

/* ------------------------------------------------------------------ parallax + gestures */

let parT = [0, 0], par = [0, 0], parRaf = 0;
function setPar(x, y) {
  parT = [x, y];
  if (reduce.matches) return;
  if (!parRaf) parRaf = requestAnimationFrame(parStep);
}
function parStep() {
  par[0] += (parT[0] - par[0]) * 0.08;
  par[1] += (parT[1] - par[1]) * 0.08;
  nodesLayer.style.setProperty('--px', par[0].toFixed(2));
  nodesLayer.style.setProperty('--py', par[1].toFixed(2));
  if (hot || openIdea) drawLinks();
  parRaf = Math.abs(parT[0] - par[0]) + Math.abs(parT[1] - par[1]) > 0.05 ? requestAnimationFrame(parStep) : 0;
}

const pointers = new Map();
let dragged = false, pinch0 = null, wheelAcc = 0, wheelT = 0;

viewport.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
  dragged = false;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), s: cam.s };
  }
  flight++;
});
addEventListener('pointermove', (e) => {
  if (mode === 'cloud' && e.pointerType === 'mouse') setPar(-(e.clientX / vw - 0.5) * 60, -(e.clientY / vh - 0.5) * 50);
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (!dragged && pointers.size === 1 && Math.hypot(p.x - p.sx, p.y - p.sy) < 6) return;
  dragged = true;
  if (pointers.size === 2 && pinch0) {
    const [a, b] = [...pointers.values()];
    const ratio = Math.hypot(a.x - b.x, a.y - b.y) / pinch0.d;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    if (mode === 'cloud') {
      if (ratio > 1.3) { pinch0 = null; diveAt(mx, my); }
      return;
    }
    zoomAt(mx, my, (pinch0.s * ratio) / cam.s);
    if (ratio < 0.6 && cam.s <= mapMin * 1.01) { pinch0 = null; toCloud(); }
    return;
  }
  if (mode === 'map') {
    cam.x -= dx / cam.s; cam.y -= dy / cam.s;
    clampMap(); applyCam();
  } else if (e.pointerType !== 'mouse') {
    setPar(par[0] + dx * 0.5, par[1] + dy * 0.5);
  }
});
const endPointer = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch0 = null; };
addEventListener('pointerup', endPointer);
addEventListener('pointercancel', endPointer);

function zoomAt(px, py, f) {
  const wx = cam.x + (px - vw / 2) / cam.s, wy = cam.y + (py - vh / 2) / cam.s;
  cam.s = clamp(cam.s * f, mapMin, 2.4);
  cam.x = wx - (px - vw / 2) / cam.s; cam.y = wy - (py - vh / 2) / cam.s;
  clampMap(); applyCam();
}
function diveAt(px, py) {
  const wx = cloudCam.x + (px - vw / 2) / cloudCam.s, wy = cloudCam.y + (py - vh / 2) / cloudCam.s;
  toMap({ x: wx, y: wy, s: mobile ? 0.62 : 0.78 });
}

viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  const now = performance.now();
  if (now - wheelT > 300) wheelAcc = 0;
  wheelT = now;
  if (mode === 'cloud') {
    wheelAcc += e.deltaY;
    if (wheelAcc < -80) { wheelAcc = 0; diveAt(e.clientX, e.clientY); }
    return;
  }
  flight++;
  if (cam.s <= mapMin * 1.01 && e.deltaY > 0) {
    wheelAcc += e.deltaY;
    if (wheelAcc > 220) { wheelAcc = 0; toCloud(); }
    return;
  }
  zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0018));
}, { passive: false });

/* ------------------------------------------------------------------ panel */

const panel = $('#panel');
function panelOffset(s) {
  if (mobile) return { dx: 0, dy: (vh * 0.36) / s };
  return { dx: -(Math.min(480, vw * 0.4) / 2) / s, dy: 0 };
}
function focusIdea(idea, then) {
  const s = Math.max(cam.s, mobile ? 0.9 : 1.15);
  const off = panelOffset(s);
  toMap({ x: idea.hx + off.dx, y: idea.hy + off.dy, s }, then);
}
function onNodeClick(idea) {
  if (mode === 'map') focusIdea(idea);
  openPanel(idea);
}

function markNeighbours() {
  const keep = new Set([...(hot ? neighbours(hot) : []), ...(openIdea ? neighbours(openIdea) : [])]);
  for (const i of ideas) i.node.classList.toggle('nb', keep.has(i));
  liftBacks();
}
function openPanel(idea) {
  if (openIdea) openIdea.node.classList.remove('open');
  openIdea = idea;
  idea.node.classList.add('open');
  markNeighbours();
  panel.style.setProperty('--ink', idea.island.ink);
  $('#p-island').textContent = `האי: ${label(DOMAINS, idea.domain)}`;
  $('#p-title').textContent = idea.title;
  $('#p-tagline').textContent = idea.tagline;
  $('#p-wow').replaceChildren(el('span', '', idea.wow));
  $('#p-problem').textContent = idea.problem;
  const facts = $('#p-facts');
  facts.replaceChildren();
  [['משך', label(SIZES, idea.size)], ['רמה', label(LEVELS, idea.level)], ['צוות', label(TEAMS, idea.team)]].forEach(([k, v]) => {
    const d = el('div');
    d.append(el('dt', '', k), el('dd', '', v));
    facts.append(d);
  });
  $('#p-mvp').replaceChildren(...idea.mvp.slice(0, 4).map((m) => el('li', '', m)));
  $('#p-tech').textContent = idea.tech.join(' · ');
  const nb = $('#p-nb');
  nb.replaceChildren(...neighbours(idea).map((o) => {
    const b = el('button', 'nb-btn');
    b.type = 'button';
    b.style.setProperty('--ink', o.island.ink);
    b.append(el('span', 'nb-t', o.title), el('span', 'nb-d', label(DOMAINS, o.domain)));
    b.addEventListener('click', () => { if (mode === 'map') focusIdea(o); openPanel(o); });
    return b;
  }));
  $('#p-locate').hidden = mode === 'map';
  if (player) player.destroy();
  panel.hidden = false;
  panel.querySelector('.p-scroll').scrollTop = 0;
  requestAnimationFrame(() => body.classList.add('panel-open'));
  player = mountDemo($('#p-demo'), idea.demo);
  if (!reduce.matches) setTimeout(() => { const p = $('#p-demo .demo-play'); if (p && openIdea === idea && !p.hidden) p.click(); }, 500);
  drawLinks();
  $('#p-close').focus({ preventScroll: true });
}
function closePanel() {
  if (!openIdea) return;
  openIdea.node.classList.remove('open');
  openIdea = null;
  markNeighbours();
  body.classList.remove('panel-open');
  if (player) { player.destroy(); player = null; }
  panel.hidden = true;
  drawLinks();
}
$('#p-close').addEventListener('click', closePanel);
$('#p-locate').addEventListener('click', () => { const i = openIdea; $('#p-locate').hidden = true; focusIdea(i); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

/* ------------------------------------------------------------------ dock + search */

$('#explore').addEventListener('click', () => (mode === 'cloud' ? toMap() : toCloud()));
$('#zin').addEventListener('click', () => { flight++; zoomAt(vw / 2, vh / 2, 1.5); });
$('#zout').addEventListener('click', () => {
  flight++;
  if (cam.s <= mapMin * 1.01) toCloud(); else zoomAt(vw / 2, vh / 2, 1 / 1.5);
});
$('#random').addEventListener('click', () => {
  const pool = body.classList.contains('searching') ? ideas.filter((i) => !i.node.classList.contains('dim')) : ideas;
  const idea = pool[Math.floor(Math.random() * pool.length)];
  closePanel();
  focusIdea(idea, () => openPanel(idea));
});

const norm = (s) => String(s).toLowerCase().replace(/[֑-ׇ"'״׳]/g, '');
$('#q').addEventListener('input', () => {
  const q = norm($('#q').value.trim());
  body.classList.toggle('searching', !!q);
  let n = 0;
  for (const i of ideas) {
    const hit = !q || norm(`${i.title} ${i.tagline} ${(i.tags || []).join(' ')} ${i.tech.join(' ')} ${label(DOMAINS, i.domain)}`).includes(q);
    i.node.classList.toggle('dim', !hit);
    if (hit && q) {
      n++;
      if (mode === 'cloud' && i.depth === 'back') { i.depth = 'mid'; placeNode(i); }
    }
  }
  $('#found').textContent = q ? (n ? `${n} נמצאו` : 'לא נמצא. נסו מילה אחרת') : '';
});
$('#search').addEventListener('submit', (e) => {
  e.preventDefault();
  const first = ideas.find((i) => body.classList.contains('searching') && !i.node.classList.contains('dim'));
  if (first) { $('#q').blur(); focusIdea(first, () => openPanel(first)); }
});

/* ------------------------------------------------------------------ start */

function build() {
  vw = innerWidth; vh = innerHeight; mobile = vw < 700;
  layout();
  drawWorld();
  buildNodes();
  computeCloudCam();
  mapMin = Math.min(vw / worldBox.w, vh / worldBox.h) * 0.95;
  assignDepths();
  mode = 'cloud';
  body.className = 'mode-cloud';
  ideas.forEach(placeNode);
  Object.assign(cam, cloudCam);
  applyCam();
  startLife();
}

let lastW = innerWidth;
addEventListener('resize', () => {
  clearTimeout(build.t);
  build.t = setTimeout(() => {
    // Phones fire resize when the address bar moves; rebuild only for a real width change.
    if (Math.abs(innerWidth - lastW) < 60) { vh = innerHeight; vw = innerWidth; applyCam(); return; }
    lastW = innerWidth;
    closePanel(); build();
  }, 250);
});
reduce.addEventListener('change', startLife);

fetch('data/ideas.json').then((r) => r.json()).then((data) => {
  ideas = data.ideas;
  ideas.forEach((i) => byId.set(i.id, i));
  $('#count').textContent = ideas.length;
  build();
  const want = new URLSearchParams(location.search).get('idea');
  if (want && byId.get(want)) openPanel(byId.get(want));
});
