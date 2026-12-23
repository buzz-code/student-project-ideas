// Worlds mode: an atlas of the night sky. Each content world is a glowing body with its own
// color and emblem; arcs between worlds are weighted by how many ideas of one world are close
// in meaning to ideas of another. The reader travels between worlds through the bridges of an
// idea, a comet flies the route, and the trail keeps the path (on the map and in the panel).
import { h } from '../demo.js';
import { DOMAINS, LEVELS, SIZES, label } from '../labels.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, v);
  for (const k of kids.flat()) if (k) el.append(k);
  return el;
};
const txt = (attrs, s) => { const t = svg('text', attrs); t.textContent = s; return t; };

/* Each world: an accent color (readable on the night background) and an abstract emblem
   drawn on a 24x24 grid with strokes. */
const LOOK = {
  home: { c: '#ffa463', icon: 'M4 11.5 12 4.5l8 7M6 10v9.5h12V10M10 19.5v-5h4v5' },
  money: { c: '#ffd166', icon: 'M12 3.5v17M7 20.5h10M4.5 7.5h15M4.5 7.5 2 13.5h5zM19.5 7.5 17 13.5h5z' },
  care: { c: '#ff8aa6', icon: 'M2.5 12.5h4l2-4.5 3.5 9 2.5-6 1.5 1.5h5.5' },
  community: { c: '#f2a0ec', icon: 'M12 7.5 6.5 16.5h11zM12 7.5m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M6.5 16.5m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M17.5 16.5m-2.6 0a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0' },
  learning: { c: '#7cc0ff', icon: 'M12 6.5C9.5 4.8 6.5 4.6 3 5.5v13c3.5-.9 6.5-.7 9 1 2.5-1.7 5.5-1.9 9-1v-13c-3.5-.9-6.5-.7-9 1zM12 6.5v13' },
  culture: { c: '#b9a4ff', icon: 'M12 12m-1.6 0a1.6 1.6 0 1 1 3.2 0a3.6 3.6 0 1 1-7.2 0a5.6 5.6 0 1 1 11.2 0a7.6 7.6 0 1 1-15.2 0' },
  outdoors: { c: '#a8e36f', icon: 'M2.5 19.5 9 9.5l4 6 2.8-3.8 5.7 7.8zM17 6.5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
  work: { c: '#5ddbb0', icon: 'M3.5 8.5h17v11h-17zM9 8.5v-3h6v3M3.5 13.5h17M10.5 13.5v2h3v-2' },
  tech: { c: '#5fe1ec', icon: 'M7.5 7.5h9v9h-9zM10 2.5v5M14 2.5v5M10 16.5v5M14 16.5v5M2.5 10h5M2.5 14h5M16.5 10h5M16.5 14h5M10.5 10.5h3v3h-3z' },
};
const FALLBACK = { c: '#cfd8ea', icon: 'M12 3l2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z' };
const look = (k) => LOOK[k] || FALLBACK;

/* Two layouts: a wide atlas and a tall one for phones. Positions are hand placed so the
   sky reads as a constellation, not a clock face. */
const LAYOUTS = {
  wide: {
    W: 1000, H: 720, rMin: 28, rMax: 50, font: 19, sub: 13.5, lineGap: 21, link: 1,
    pos: { home: [190, 150], money: [500, 105], care: [810, 160], learning: [150, 395], community: [395, 330],
      culture: [645, 345], tech: [855, 410], outdoors: [270, 585], work: [650, 590] },
  },
  tall: {
    W: 360, H: 450, rMin: 15, rMax: 25, font: 13, sub: 10.5, lineGap: 14, link: 0.55,
    pos: { home: [62, 60], money: [180, 44], care: [298, 60], learning: [62, 205], community: [180, 188],
      culture: [298, 205], outdoors: [62, 352], work: [180, 336], tech: [298, 352] },
  },
};

/** A world name on one or two lines: at the first comma, or before the first "ו" word. */
function lines(name) {
  if (name.length <= 13) return [name];
  const c = name.indexOf(',');
  if (c > 0) return [name.slice(0, c), name.slice(c + 1).trim()];
  const v = name.indexOf(' ו');
  return v > 0 ? [name.slice(0, v), name.slice(v + 1)] : [name];
}

function rng(seed) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => n.toLocaleString('he-IL');

function emblem(key, size, attrs = {}) {
  return h('span', { class: 'wx-emblem', 'aria-hidden': 'true', style: `--wc:${look(key).c};--sz:${size}px`, ...attrs },
    (() => { const s = svg('svg', { viewBox: '0 0 24 24', width: size * 0.56, height: size * 0.56 }, svg('path', { d: look(key).icon })); return s; })());
}

function ensureStyles() {
  if (document.querySelector('link[data-ux-css="worlds"], link[href$="css/ux-worlds.css"]')) return;
  document.head.append(h('link', { rel: 'stylesheet', href: 'css/ux-worlds.css', 'data-ux-css': 'worlds' }));
}

export function mount(root, core) {
  ensureStyles();
  const worlds = core.worlds;
  const keys = worlds.map((w) => w.key);
  const byKey = new Map(worlds.map((w) => [w.key, w]));
  let current = keys[0];
  let openId = null;
  let domain = null;
  let painOnly = false;      // "רעיונות מהשטח": only ideas born from real complaints
  let q = '';
  let shown = 30;
  let trail = [];            // [{world, id}]
  let links = null;          // matrix from stats.json
  let busy = false;          // a comet is flying
  let zoomed = false;

  const totals = new Map(keys.map((k) => [k, 0]));
  for (const i of core.ideas) totals.set(i.w, (totals.get(i.w) || 0) + 1);
  const maxTotal = Math.max(1, ...totals.values());

  const counts = () => {
    const list = q ? core.search(q) : core.ideas;
    const m = new Map(keys.map((k) => [k, 0]));
    for (const i of list) m.set(i.w, (m.get(i.w) || 0) + 1);
    return { m, list };
  };
  const weight = (a, b) => {
    if (!links) return 0;
    const r = keys.indexOf(a); const c = keys.indexOf(b);
    return r < 0 || c < 0 ? 0 : (links[r][c] || 0) + (links[c][r] || 0);
  };
  const neighbours = (k) => keys.filter((x) => x !== k).map((x) => [x, weight(k, x)]).sort((a, b) => b[1] - a[1]);

  /* ------------------------------------------------------------ DOM skeleton */
  const mapBox = h('div', { class: 'wx-map' });
  const caption = h('div', { class: 'wx-caption', 'aria-live': 'polite' });
  const zoomBtn = h('button', { type: 'button', class: 'wx-tool', 'aria-pressed': 'false' });
  const fitBtn = h('button', { type: 'button', class: 'wx-tool', text: 'מבט כולל' });
  const dock = h('ul', { class: 'wx-dock', 'aria-label': 'כל העולמות' });
  const stage = h('section', { class: 'wx-stage', 'aria-label': 'מפת העולמות' },
    h('div', { class: 'wx-stage-head' },
      h('div', {},
        h('p', { class: 'wx-eyebrow', text: 'אטלס העולמות' }),
        h('p', { class: 'wx-stage-title', text: `${worlds.length} עולמות, ${fmt(core.ideas.length)} רעיונות` })),
      h('div', { class: 'wx-tools', role: 'group', 'aria-label': 'תצוגת המפה' }, zoomBtn, fitBtn)),
    mapBox,
    h('div', { class: 'wx-legend', 'aria-hidden': 'true' },
      h('span', { class: 'wx-legend-line' }, h('i'), h('i'), h('i')),
      h('span', { text: 'עובי הקשת: כמה רעיונות קרובים בין שני עולמות' })),
    caption,
    dock);
  const panel = h('section', { class: 'wx-panel', 'aria-label': 'העולם הנבחר' });
  root.append(h('div', { class: 'wx' }, stage, panel));

  /* ------------------------------------------------------------ the map */
  const mq = window.matchMedia('(max-width: 760px)');
  let L; let pos; let radius; let S = {}; let cam; let camAnim = 0;

  function curve(a, b) {
    const pa = pos.get(a); const pb = pos.get(b);
    const mx = (pa.x + pb.x) / 2; const my = (pa.y + pb.y) / 2;
    const dx = pb.x - pa.x; const dy = pb.y - pa.y;
    // Bend every arc gently away from the middle of the sky.
    const cx0 = L.W / 2; const cy0 = L.H / 2;
    let nx = -dy; let ny = dx;
    if ((mx - cx0) * nx + (my - cy0) * ny < 0) { nx = -nx; ny = -ny; }
    const len = Math.hypot(nx, ny) || 1;
    const bend = 0.16 * Math.hypot(dx, dy);
    return `M${pa.x.toFixed(1)},${pa.y.toFixed(1)} Q${(mx + (nx / len) * bend).toFixed(1)},${(my + (ny / len) * bend).toFixed(1)} ${pb.x.toFixed(1)},${pb.y.toFixed(1)}`;
  }

  function buildMap() {
    L = mq.matches ? LAYOUTS.tall : LAYOUTS.wide;
    pos = new Map(keys.map((k, n) => {
      const p = L.pos[k];
      if (p) return [k, { x: p[0], y: p[1] }];
      const a = (Math.PI * 2 * n) / keys.length;
      return [k, { x: L.W / 2 + L.W * 0.35 * Math.cos(a), y: L.H / 2 + L.H * 0.35 * Math.sin(a) }];
    }));
    radius = new Map(keys.map((k) => [k, L.rMin + (L.rMax - L.rMin) * Math.sqrt((totals.get(k) || 0) / maxTotal)]));

    const defs = svg('defs');
    defs.append(svg('filter', { id: 'wx-blur', x: '-50%', y: '-50%', width: '200%', height: '200%' }, svg('feGaussianBlur', { stdDeviation: mq.matches ? 1.2 : 2.2 })));
    for (const k of keys) {
      const c = look(k).c;
      defs.append(
        svg('radialGradient', { id: `wx-halo-${k}` },
          svg('stop', { offset: '0', 'stop-color': c, 'stop-opacity': '.42' }),
          svg('stop', { offset: '.45', 'stop-color': c, 'stop-opacity': '.12' }),
          svg('stop', { offset: '1', 'stop-color': c, 'stop-opacity': '0' })),
        svg('radialGradient', { id: `wx-orb-${k}`, cx: '.35', cy: '.3', r: '.85' },
          svg('stop', { offset: '0', 'stop-color': c, 'stop-opacity': '.42' }),
          svg('stop', { offset: '.55', 'stop-color': '#101a36', 'stop-opacity': '1' }),
          svg('stop', { offset: '1', 'stop-color': '#0a1126', 'stop-opacity': '1' })),
        svg('radialGradient', { id: `wx-orb-on-${k}`, cx: '.35', cy: '.3', r: '.9' },
          svg('stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': '1' }),
          svg('stop', { offset: '.35', 'stop-color': c, 'stop-opacity': '1' }),
          svg('stop', { offset: '1', 'stop-color': c, 'stop-opacity': '.75' })));
    }
    defs.append(svg('radialGradient', { id: 'wx-comet' },
      svg('stop', { offset: '0', 'stop-color': '#ffffff' }),
      svg('stop', { offset: '.3', 'stop-color': '#fff6d8', 'stop-opacity': '.9' }),
      svg('stop', { offset: '1', 'stop-color': '#ffd166', 'stop-opacity': '0' })));

    // Sky: atlas rings and seeded stars.
    const sky = svg('g', { class: 'sky', 'aria-hidden': 'true' });
    const cx = L.W / 2; const cy = L.H / 2;
    for (const f of [0.22, 0.38, 0.56]) sky.append(svg('ellipse', { class: 'ring', cx, cy, rx: L.W * f, ry: L.H * f * 0.92 }));
    sky.append(svg('path', { class: 'ring', d: `M${cx},${L.H * 0.04} V${L.H * 0.96} M${L.W * 0.04},${cy} H${L.W * 0.96}` }));
    const rand = rng(9);
    const nStars = mq.matches ? 70 : 170;
    for (let n = 0; n < nStars; n += 1) {
      const r = rand() < 0.08 ? 1.3 + rand() * 0.8 : 0.35 + rand() * 0.8;
      sky.append(svg('circle', { class: `star${rand() < 0.22 ? ' tw' : ''}`, cx: (rand() * L.W).toFixed(1), cy: (rand() * L.H).toFixed(1), r: r.toFixed(2),
        style: `--d:${(rand() * 6).toFixed(2)}s;--o:${(0.25 + rand() * 0.6).toFixed(2)}` }));
    }

    const linkG = svg('g', { class: 'links' });
    const linkEls = [];
    for (let r = 0; r < keys.length; r += 1) {
      for (let c = r + 1; c < keys.length; c += 1) {
        const a = keys[r]; const b = keys[c];
        const pa = pos.get(a); const pb = pos.get(b);
        const gid = `wx-lg-${a}-${b}`;
        defs.append(svg('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: pa.x, y1: pa.y, x2: pb.x, y2: pb.y },
          svg('stop', { offset: '0', 'stop-color': look(a).c }), svg('stop', { offset: '1', 'stop-color': look(b).c })));
        const d = curve(a, b);
        const p = svg('path', { class: 'link', d, stroke: `url(#${gid})` });
        const flow = svg('path', { class: 'flow', d });
        linkG.append(p, flow);
        linkEls.push({ a, b, p, flow });
      }
    }
    const trailG = svg('g', { class: 'route', 'aria-hidden': 'true' });

    const nodeG = svg('g', { class: 'nodes' });
    const nodeEls = new Map();
    for (const w of worlds) {
      const { x, y } = pos.get(w.key);
      const r = radius.get(w.key);
      const sat = svg('g', { class: 'sat', 'aria-hidden': 'true' });
      // Domain stars around the body: a small constellation per world.
      const ds = w.domains || [];
      const pts = ds.map((d, n) => {
        const a = -Math.PI * 0.95 + (Math.PI * 0.9 * n) / Math.max(1, ds.length - 1) + (w.key.length % 3) * 0.2;
        const dist = r + (mq.matches ? 8 : 16) + (n % 2) * (mq.matches ? 5 : 10);
        return [x + dist * Math.cos(a), y + dist * Math.sin(a) * 0.9];
      });
      if (pts.length > 1) sat.append(svg('polyline', { points: pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ') }));
      pts.forEach(([px, py], n) => sat.append(svg('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: (mq.matches ? 1.1 : 1.8) + (n % 2) * (mq.matches ? 0.5 : 0.9) })));
      const em = mq.matches ? r * 1.05 : r * 0.95;
      const nm = lines(w.he);
      const ly = y + r + L.lineGap * 0.95;
      const badge = svg('g', { class: 'badge', transform: `translate(${(x + r * 0.78).toFixed(1)},${(y - r * 0.78).toFixed(1)})` },
        svg('rect', { x: mq.matches ? -11 : -17, y: mq.matches ? -8 : -12, width: mq.matches ? 22 : 34, height: mq.matches ? 16 : 24, rx: mq.matches ? 8 : 12 }),
        txt({ y: mq.matches ? 3.5 : 5 }, ''));
      const ring = svg('circle', { class: 'pulse', cx: x, cy: y, r: r + 4 });
      const node = svg('g', { class: 'node', tabindex: '0', role: 'button', 'data-k': w.key, style: `--wc:${look(w.key).c}` },
        svg('circle', { class: 'halo', cx: x, cy: y, r: r * 2.3, fill: `url(#wx-halo-${w.key})` }),
        sat, ring,
        svg('circle', { class: 'hit-area', cx: x, cy: y, r: r + 14 }),
        svg('circle', { class: 'orb', cx: x, cy: y, r, fill: `url(#wx-orb-${w.key})` }),
        svg('circle', { class: 'orb-on', cx: x, cy: y, r, fill: `url(#wx-orb-on-${w.key})` }),
        svg('svg', { class: 'icon', x: x - em / 2, y: y - em / 2, width: em, height: em, viewBox: '0 0 24 24', overflow: 'visible' }, svg('path', { d: look(w.key).icon })),
        ...nm.map((part, k) => txt({ class: 'name', x, y: ly + k * L.lineGap, 'font-size': L.font }, part)),
        txt({ class: 'n', x, y: ly + nm.length * L.lineGap - L.lineGap * 0.12, 'font-size': L.sub }, ''),
        badge);
      node.addEventListener('click', () => { if (!busy) select(w.key, null, { from: 'map' }); });
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!busy) select(w.key, null, { from: 'map' }); return; }
        const step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
        if (step) {
          e.preventDefault();
          const k = keys[(keys.indexOf(w.key) + step + keys.length) % keys.length];
          nodeEls.get(k).node.focus();
        }
      });
      node.addEventListener('pointerenter', () => peek(w.key));
      node.addEventListener('pointerleave', () => peek(null));
      node.addEventListener('focus', () => peek(w.key));
      node.addEventListener('blur', () => peek(null));
      nodeG.append(node);
      nodeEls.set(w.key, { node, badge, count: node.querySelector('.n'), badgeText: badge.querySelector('text') });
    }
    const cometG = svg('g', { class: 'comet-layer', 'aria-hidden': 'true' });

    const el = svg('svg', { viewBox: `0 0 ${L.W} ${L.H}`, role: 'group', 'aria-label': 'מפת עולמות התוכן', preserveAspectRatio: 'xMidYMid meet' },
      svg('title', {}, document.createTextNode('מפת עולמות התוכן. כל גוף מאיר הוא עולם, וקשת עבה מחברת עולמות שיש ביניהם הרבה רעיונות קרובים. מקש Enter בוחר עולם, והחצים עוברים בין העולמות.')),
      defs, sky, linkG, trailG, nodeG, cometG);
    mapBox.replaceChildren(el);
    S = { el, linkEls, nodeEls, trailG, cometG, layout: L };
    cam = focusBox(current, zoomed);
    el.setAttribute('viewBox', boxStr(cam));
  }

  function peek(k) {
    if (!S.el) return;
    S.el.classList.toggle('peeking', !!k);
    for (const l of S.linkEls) l.p.classList.toggle('peek', !!k && (l.a === k || l.b === k));
  }

  /* camera */
  const boxStr = (b) => `${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.w.toFixed(1)} ${b.h.toFixed(1)}`;
  /** The box around every body and its label: a focused view never cuts a world off. */
  function contentBox() {
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    for (const k of keys) {
      const p = pos.get(k); const r = radius.get(k);
      const half = Math.max(r * 1.6, L.font * 4.2);
      x0 = Math.min(x0, p.x - half); x1 = Math.max(x1, p.x + half);
      y0 = Math.min(y0, p.y - r * 1.5); y1 = Math.max(y1, p.y + r + L.lineGap * 3.1);
    }
    return { x0, y0, x1, y1 };
  }
  function focusBox(k, close) {
    const full = { x: 0, y: 0, w: L.W, h: L.H };
    if (!k || !pos.get(k)) return full;
    const p = pos.get(k);
    const c = contentBox();
    let w; let hh;
    if (close) { w = L.W * 0.52; hh = L.H * 0.52; } else {
      w = Math.max(c.x1 - c.x0, (c.y1 - c.y0) * (L.W / L.H)) * 1.02;
      hh = w * (L.H / L.W);
    }
    const lean = close ? 1 : 0.5;
    let x = L.W / 2 + (p.x - L.W / 2) * lean - w / 2;
    let y = L.H / 2 + (p.y - L.H / 2) * lean - hh / 2 + (close ? L.lineGap : 0);
    if (close) {
      x = Math.min(Math.max(x, 0), L.W - w);
      y = Math.min(Math.max(y, 0), L.H - hh);
    } else {
      x = Math.min(Math.max(x, c.x1 - w), c.x0);
      y = Math.min(Math.max(y, c.y1 - hh), c.y0);
    }
    return { x, y, w, h: hh };
  }
  function moveCamera(to, ms = 750) {
    cancelAnimationFrame(camAnim);
    if (!S.el) return;
    if (reduced() || ms === 0) { cam = to; S.el.setAttribute('viewBox', boxStr(cam)); return; }
    const from = { ...cam };
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = ease(t);
      cam = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e };
      S.el.setAttribute('viewBox', boxStr(cam));
      if (t < 1) camAnim = requestAnimationFrame(tick);
    };
    camAnim = requestAnimationFrame(tick);
  }

  function updateMap() {
    if (!S.el) return;
    const { m } = counts();
    const top = links ? Math.max(1, ...S.linkEls.map((l) => weight(l.a, l.b))) : 1;
    for (const l of S.linkEls) {
      const n = weight(l.a, l.b);
      const hot = l.a === current || l.b === current;
      const f = n / top;
      l.p.setAttribute('stroke-width', ((0.6 + f * 7.5) * L.link).toFixed(2));
      l.p.style.setProperty('--o', hot ? (0.45 + f * 0.5).toFixed(2) : (f < 0.42 ? 0.05 + f * 0.12 : 0.1 + f * 0.25).toFixed(2));
      l.p.classList.toggle('hot', hot && !!links);
      l.flow.classList.toggle('on', hot && !!links && f >= 0.35);
      if (hot) l.flow.setAttribute('d', l.a === current ? curve(l.a, l.b) : curve(l.b, l.a));
      l.flow.setAttribute('stroke-width', ((1 + f * 2) * L.link).toFixed(2));
    }
    const near = new Set(links ? neighbours(current).slice(0, 3).map((x) => x[0]) : []);
    for (const w of worlds) {
      const e = S.nodeEls.get(w.key);
      const n = m.get(w.key) || 0;
      const on = w.key === current;
      e.node.classList.toggle('on', on);
      e.node.classList.toggle('near', near.has(w.key));
      e.node.classList.toggle('none', !!q && !n);
      e.node.classList.toggle('hit', !!q && !!n);
      e.node.setAttribute('aria-pressed', String(on));
      e.node.setAttribute('aria-label', `${w.he}: ${q ? `${n} מתאימים לחיפוש` : `${n} רעיונות`}`);
      e.count.textContent = q ? `${fmt(n)} מתוך ${fmt(totals.get(w.key) || 0)}` : `${fmt(n)} רעיונות`;
      e.badgeText.textContent = n > 999 ? '999+' : String(n);
      e.badge.classList.toggle('show', !!q && !!n);
    }
    drawRoute();
  }

  function drawRoute() {
    const stops = [];
    for (const t of trail) if (stops[stops.length - 1] !== t.world) stops.push(t.world);
    const parts = [];
    for (let n = 1; n < stops.length; n += 1) {
      const a = stops[n - 1]; const b = stops[n];
      parts.push(svg('path', { class: 'leg', d: curve(a, b) }));
    }
    const dots = stops.map((k, n) => {
      const p = pos.get(k);
      return svg('g', { class: 'stop', transform: `translate(${(p.x - radius.get(k) * 0.78).toFixed(1)},${(p.y - radius.get(k) * 0.78).toFixed(1)})` },
        svg('circle', { r: mq.matches ? 5 : 8 }), txt({ y: mq.matches ? 2.6 : 3.8 }, String(n + 1)));
    });
    S.trailG.replaceChildren(...parts, ...(stops.length > 1 ? dots.slice(-8) : []));
  }

  /* A comet flies from one world to another along their arc. */
  function travel(from, to) {
    return new Promise((resolve) => {
      if (!S.el || from === to || reduced() || !pos.get(from) || !pos.get(to)) { resolve(); return; }
      busy = true;
      const path = svg('path', { d: curve(from, to), class: 'comet-path' });
      const tail = svg('path', { class: 'comet-tail' });
      const head = svg('circle', { r: mq.matches ? 5 : 9, class: 'comet', fill: 'url(#wx-comet)' });
      const core2 = svg('circle', { r: mq.matches ? 1.8 : 3, class: 'comet-core' });
      S.cometG.replaceChildren(path, tail, head, core2);
      const len = path.getTotalLength();
      const ms = 1000;
      const t0 = performance.now();
      moveCamera(focusBox(to, zoomed), ms + 200);
      const hist = [];
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / ms);
        const at = path.getPointAtLength(len * ease(t));
        hist.push(at); if (hist.length > 14) hist.shift();
        head.setAttribute('cx', at.x); head.setAttribute('cy', at.y);
        core2.setAttribute('cx', at.x); core2.setAttribute('cy', at.y);
        tail.setAttribute('d', hist.length > 1 ? `M${hist.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L')}` : '');
        path.style.strokeDashoffset = String(len * (1 - ease(t)));
        path.style.strokeDasharray = String(len);
        if (t < 1) requestAnimationFrame(tick);
        else {
          S.cometG.replaceChildren();
          busy = false;
          const e = S.nodeEls.get(to);
          if (e) { e.node.classList.remove('arrive'); void e.node.getBBox(); e.node.classList.add('arrive'); }
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });
  }

  /* ------------------------------------------------------------ selection */
  async function select(world, id, { push = true, from = 'panel' } = {}) {
    if (push && id) {
      if (!trail.length && current && current !== world) trail.push({ world: current, id: null });
      const last = trail[trail.length - 1];
      if (!last || last.id !== id) trail.push({ world, id });
    }
    if (trail.length > 12) trail = trail.slice(-12);
    const changed = world !== current;
    if (changed) { domain = null; shown = 30; }
    if (changed && from === 'bridge') await travel(current, world);
    current = world;
    openId = id;
    if (changed && from !== 'bridge') moveCamera(focusBox(current, zoomed));
    updateMap();
    drawDock();
    drawCaption();
    drawPanel();
    if (id) {
      const el = panel.querySelector(`[data-id="${CSS.escape(id)}"]`);
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
      }
    } else if (changed && from === 'dock' && mq.matches) {
      panel.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
    }
  }

  function drawCaption() {
    const w = byKey.get(current);
    if (!w) return;
    const { m } = counts();
    const go = h('button', { type: 'button', class: 'wx-caption-go', text: 'לרעיונות' });
    go.addEventListener('click', () => {
      panel.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
      panel.querySelector('h1')?.focus({ preventScroll: true });
    });
    caption.style.setProperty('--wc', look(current).c);
    caption.replaceChildren(h('span', { class: 'wx-caption-dot' }),
      h('span', {}, h('b', { text: w.he }), ` · ${fmt(m.get(current) || 0)} ${q ? 'מתאימים' : 'רעיונות'}`), go);
  }

  function drawDock() {
    const { m } = counts();
    dock.replaceChildren(...worlds.map((w) => {
      const n = m.get(w.key) || 0;
      const b = h('button', { type: 'button', class: 'wx-dock-btn', 'aria-pressed': String(w.key === current), style: `--wc:${look(w.key).c}`, title: w.he,
        'data-empty': q && !n ? 'true' : null },
      emblem(w.key, 30), h('span', { class: 'wx-dock-name', text: w.he }), h('span', { class: 'wx-dock-n', text: fmt(n) }));
      b.addEventListener('click', () => { if (!busy) select(w.key, null, { from: 'dock' }); });
      return h('li', {}, b);
    }));
    const on = dock.querySelector('[aria-pressed="true"]');
    if (on && mq.matches) {
      const li = on.parentElement;
      dock.scrollTo({ left: li.offsetLeft - (dock.clientWidth - li.offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' });
    }
  }

  /* ------------------------------------------------------------ the side panel */
  function bridgeButton(from, id) {
    const o = core.byId.get(id);
    if (!o) return null;
    const shared = (o.tags || []).filter((t) => (from.tags || []).includes(t)).slice(0, 3);
    const same = o.w === from.w;
    const b = h('button', { type: 'button', class: 'wx-bridge', style: `--wc:${look(o.w).c}` },
      emblem(o.w, 36),
      h('span', { class: 'wx-bridge-body' },
        h('span', { class: 'wx-bridge-to', text: same ? 'באותו עולם' : `גשר אל ${core.worldName[o.w]}` }),
        h('b', { text: o.title }),
        shared.length ? h('span', { class: 'wx-tags' }, h('span', { class: 'visually-hidden', text: 'במשותף: ' }), shared.map((t) => h('span', { text: t }))) : null),
      h('span', { class: 'wx-bridge-go', 'aria-hidden': 'true' }, svg('svg', { viewBox: '0 0 24 24', width: 20, height: 20 }, svg('path', { d: 'M19 12H5M11 6l-6 6 6 6' }))));
    b.addEventListener('click', () => { if (!busy) select(o.w, o.id, { from: 'bridge' }); });
    return b;
  }

  function trailNav() {
    if (!trail.length) return null;
    const items = trail.map((t, n) => {
      const o = t.id ? core.byId.get(t.id) : null;
      const isHere = t.world === current && t.id === openId;
      const b = h('button', { type: 'button', class: 'wx-crumb', style: `--wc:${look(t.world).c}`, 'aria-current': isHere ? 'step' : null,
        title: `${core.worldName[t.world]}${o ? ` · ${o.title}` : ''}` },
      h('span', { class: 'wx-crumb-dot', text: String(n + 1) }),
      h('span', { class: 'wx-crumb-text' }, h('small', { text: core.worldName[t.world] }), o ? h('span', { text: o.title }) : h('span', { text: 'נקודת היציאה' })));
      b.addEventListener('click', () => { if (!busy) select(t.world, t.id, { push: false, from: 'bridge' }); });
      return h('li', {}, b);
    });
    const clear = h('button', { type: 'button', class: 'wx-link', text: 'ניקוי המסלול' });
    clear.addEventListener('click', () => { trail = []; updateMap(); drawPanel(); });
    const list = h('ol', { class: 'wx-trail-list' }, items);
    requestAnimationFrame(() => { list.scrollLeft = -list.scrollWidth; });
    return h('nav', { class: 'wx-trail', 'aria-label': 'המסלול שלי בין העולמות' },
      h('div', { class: 'wx-section-head' }, h('h2', { text: 'המסלול שלך' }), clear),
      list);
  }

  function drawPanel() {
    const w = byKey.get(current);
    if (!w) return;
    const { list, m } = counts();
    const all = list.filter((i) => i.w === current);
    const pains = all.filter((i) => i.p).length;
    if (!pains) painOnly = false;
    let items = all.filter((i) => (!domain || i.domain === domain) && (!painOnly || i.p));
    // Real pains first, then the detailed ideas (or the search order).
    items = items.slice().sort((a, b) => !!b.p - !!a.p || (q ? 0 : b.d - a.d));
    const open = openId ? core.byId.get(openId) : null;
    let page = items.slice(0, shown);
    if (open && open.w === current && !page.includes(open)) page = [open, ...page];
    const n = m.get(current) || 0;
    const rich = all.filter((i) => i.d >= 60).length;
    const idx = keys.indexOf(current) + 1;

    panel.style.setProperty('--wa', look(current).c);
    const domCounts = new Map();
    for (const i of all) domCounts.set(i.domain, (domCounts.get(i.domain) || 0) + 1);
    const chips = h('div', { class: 'wx-chips', role: 'group', 'aria-label': 'תחומים בעולם הזה' },
      (() => {
        const b = h('button', { type: 'button', class: 'wx-chip', 'aria-pressed': String(!domain) }, 'הכול', h('span', { text: fmt(all.length) }));
        b.addEventListener('click', () => { domain = null; shown = 30; drawPanel(); });
        return b;
      })(),
      pains ? (() => {
        const b = h('button', { type: 'button', class: 'wx-chip wx-chip-pain', 'aria-pressed': String(painOnly), title: 'רק רעיונות שנולדו מתלונות אמיתיות' },
          h('i', { class: 'wx-pain-star', 'aria-hidden': 'true' }), 'רעיונות מהשטח', h('span', { text: fmt(pains) }));
        b.addEventListener('click', () => { painOnly = !painOnly; shown = 30; drawPanel(); });
        return b;
      })() : null,
      w.domains.map((d) => {
        const b = h('button', { type: 'button', class: 'wx-chip', 'aria-pressed': String(domain === d) }, label(DOMAINS, d), h('span', { text: fmt(domCounts.get(d) || 0) }));
        b.addEventListener('click', () => { domain = domain === d ? null : d; shown = 30; drawPanel(); });
        return b;
      }));

    const nb = links ? neighbours(current).slice(0, 3) : [];
    const topW = nb.length ? nb[0][1] : 1;
    const neighbourRow = nb.length ? h('div', { class: 'wx-near' },
      h('h2', { text: 'השכנים הקרובים' }),
      h('ul', {}, nb.map(([k, wt]) => {
        const b = h('button', { type: 'button', class: 'wx-near-btn', style: `--wc:${look(k).c};--f:${(wt / topW).toFixed(2)}` },
          emblem(k, 26), h('span', { class: 'wx-near-name', text: core.worldName[k] }),
          h('span', { class: 'wx-near-bar', 'aria-hidden': 'true' }, h('i')),
          h('span', { class: 'wx-near-n', text: `${fmt(wt)} קשרים` }));
        b.addEventListener('click', () => { if (!busy) select(k, null, { from: 'bridge' }); });
        return h('li', {}, b);
      }))) : null;

    const listEl = page.length ? h('ul', { class: 'wx-list' }, page.map((i) => {
      const isOpen = i.id === openId;
      const bridges = (i.b || []).length;
      const btn = h('button', { type: 'button', class: `wx-item${i.p ? ' is-pain' : ''}`, 'data-id': i.id, 'aria-expanded': String(isOpen) },
        h('span', { class: 'wx-depth', style: `--p:${Math.max(4, Math.min(100, i.d || 0))}`, title: `רמת פירוט ${i.d || 0}`, 'aria-hidden': 'true' }),
        h('span', { class: 'wx-item-main' },
          i.p ? h('span', { class: 'wx-pain', title: `${i.p.w} · עלה ב־${i.p.c} תלונות` }, h('i', { class: 'wx-pain-star', 'aria-hidden': 'true' }), 'מהשטח') : null,
          h('b', { text: i.title }),
          h('span', { class: 'wx-meta', text: [label(DOMAINS, i.domain), label(SIZES, i.size), i.level ? label(LEVELS, i.level) : null].filter(Boolean).join(' · ') })),
        bridges ? h('span', { class: 'wx-item-bridges', title: `${bridges} גשרים לעולמות אחרים` },
          svg('svg', { viewBox: '0 0 24 24', width: 14, height: 14, 'aria-hidden': 'true' }, svg('path', { d: 'M3 16c3-6 15-6 18 0M6 16v-3M18 16v-3M12 12V9' })),
          h('span', { text: String(bridges) }), h('span', { class: 'visually-hidden', text: ' גשרים' })) : null,
        h('span', { class: 'wx-chev', 'aria-hidden': 'true' }));
      btn.addEventListener('click', () => {
        if (busy) return;
        if (isOpen) { openId = null; drawPanel(); panel.querySelector(`[data-id="${CSS.escape(i.id)}"]`)?.focus({ preventScroll: true }); } else select(i.w, i.id);
      });
      const related = (i.r || []).slice(0, 3).map((id) => core.byId.get(id)).filter(Boolean);
      return h('li', { class: isOpen ? 'is-open' : null }, btn, isOpen ? h('div', { class: 'wx-open' },
        i.p ? h('p', { class: 'wx-pain-line' }, h('b', { text: 'מה עלה בשטח: ' }), i.p.s, h('small', { text: ` · ${i.p.w} · עלה ב־${fmt(i.p.c)} תלונות` })) : null,
        i.tagline ? h('p', { class: 'wx-tagline', text: i.tagline }) : null,
        (i.b || []).length ? h('h3', { text: 'גשרים לעולמות אחרים' }) : null,
        h('div', { class: 'wx-bridges' }, (i.b || []).map((id) => bridgeButton(i, id))),
        related.length ? h('h3', { text: 'קרובים ברוחם' }) : null,
        related.length ? h('ul', { class: 'wx-related' }, related.map((o) => h('li', { style: `--wc:${look(o.w).c}` },
          h('a', { href: `#/idea/${encodeURIComponent(o.id)}` }, h('span', { text: o.title }), h('small', { text: core.worldName[o.w] }))))) : null,
        h('div', { class: 'wx-open-foot' },
          h('a', { class: 'wx-cta', href: `#/idea/${encodeURIComponent(i.id)}`, text: 'לדף הרעיון המלא' }),
          (() => {
            const saved = core.shortlist?.has(i.id);
            const s = h('button', { type: 'button', class: 'wx-save', 'aria-pressed': String(!!saved), text: saved ? 'שמור ברשימה' : 'שמירה לרשימה' });
            s.addEventListener('click', () => { const on = core.shortlist.toggle(i.id); s.setAttribute('aria-pressed', String(on)); s.textContent = on ? 'שמור ברשימה' : 'שמירה לרשימה'; });
            return core.shortlist ? s : null;
          })())) : null);
    })) : h('div', { class: 'wx-empty' },
      h('div', { class: 'wx-empty-art', 'aria-hidden': 'true' }, svg('svg', { viewBox: '0 0 64 64', width: 64, height: 64 },
        svg('circle', { cx: 32, cy: 32, r: 14 }), svg('ellipse', { cx: 32, cy: 32, rx: 28, ry: 9 }), svg('circle', { cx: 52, cy: 14, r: 2 }), svg('circle', { cx: 10, cy: 50, r: 1.5 }))),
      h('p', { class: 'wx-empty-title', text: q ? 'אין כאן רעיונות שמתאימים לחיפוש' : 'אין רעיונות בתחום הזה' }),
      h('p', { class: 'wx-note', text: q ? 'העולמות המאירים במפה הם אלה שיש בהם תוצאות. נסו עולם אחר או מילה אחרת.' : 'בחרו תחום אחר או הציגו את הכול.' }));
    const more = items.length > shown ? h('button', { type: 'button', class: 'wx-more', text: `עוד ${Math.min(30, items.length - shown)} רעיונות · ${fmt(items.length - shown)} נותרו` }) : null;
    if (more) more.addEventListener('click', () => { shown += 30; drawPanel(); });

    panel.replaceChildren(
      h('header', { class: 'wx-head' },
        emblem(current, 64, { class: 'wx-emblem wx-emblem-lg' }),
        h('div', { class: 'wx-head-text' },
          h('p', { class: 'wx-eyebrow' }, `עולם ${idx} מתוך ${keys.length}`, h('span', { lang: 'en', dir: 'ltr', class: 'wx-en', text: w.en })),
          h('h1', { tabindex: '-1', text: w.he }))),
      h('dl', { class: 'wx-stats' },
        h('div', {}, h('dt', { text: q ? 'מתאימים לחיפוש' : 'רעיונות' }), h('dd', { text: fmt(n) })),
        h('div', {}, h('dt', { text: 'מפורטים במיוחד' }), h('dd', { text: fmt(rich) })),
        h('div', {}, h('dt', { text: 'תחומים' }), h('dd', { text: fmt(w.domains.length) }))),
      h('p', { class: 'wx-lead', role: 'status', text: q ? `${fmt(items.length)} רעיונות בעולם הזה מתאימים לחיפוש ״${q}״. המספרים במפה מראים כמה יש בכל עולם.`
        : 'פתחו רעיון כדי לראות לאילו עולמות הוא מוביל, ולחצו על גשר כדי לעבור לשם.' }),
      chips,
      ...[trailNav(), neighbourRow].filter(Boolean),
      h('div', { class: 'wx-section-head wx-list-head' }, h('h2', { text: q ? 'תוצאות בעולם הזה' : 'הרעיונות, המפורטים קודם' }), h('span', { class: 'wx-note', text: `${fmt(Math.min(page.length, items.length))} מתוך ${fmt(items.length)}` })),
      listEl,
      ...(more ? [more] : []));
  }

  /* ------------------------------------------------------------ wiring */
  function syncTop() {
    const hd = document.querySelector('.site-header');
    root.style.setProperty('--wx-top', `${hd ? Math.round(hd.getBoundingClientRect().height) : 64}px`);
  }
  function syncZoomBtn() {
    zoomBtn.textContent = zoomed ? 'התרחקות' : 'התקרבות';
    zoomBtn.setAttribute('aria-pressed', String(zoomed));
  }
  zoomBtn.addEventListener('click', () => { zoomed = !zoomed; syncZoomBtn(); moveCamera(focusBox(current, zoomed)); });
  fitBtn.addEventListener('click', () => { zoomed = false; syncZoomBtn(); moveCamera({ x: 0, y: 0, w: L.W, h: L.H }); });
  mq.addEventListener('change', () => { buildMap(); updateMap(); drawDock(); });
  window.addEventListener('resize', syncTop, { passive: true });

  function fromRest(rest) {
    const k = (rest || '').replace(/^\/?/, '').split(/[?/]/)[0];
    return k && byKey.has(k) ? k : null;
  }

  core.stats.then((s) => { links = s.world_links; updateMap(); drawPanel(); }).catch(() => {});
  core.events.addEventListener('semantic', () => { if (q && !root.hidden) { updateMap(); drawDock(); drawCaption(); drawPanel(); } });
  core.events.addEventListener('shortlist', () => {
    if (root.hidden || !openId) return;
    const s = panel.querySelector('.wx-save');
    if (s) { const on = core.shortlist.has(openId); s.setAttribute('aria-pressed', String(on)); s.textContent = on ? 'שמור ברשימה' : 'שמירה לרשימה'; }
  });

  syncZoomBtn();
  buildMap();
  updateMap();
  drawDock();
  drawCaption();
  drawPanel();
  return {
    show(rest) {
      syncTop();
      const k = fromRest(rest);
      if (k && k !== current) { current = k; openId = null; domain = null; shown = 30; moveCamera(focusBox(current, zoomed), 0); }
      updateMap();
      drawDock();
      drawCaption();
      drawPanel();
    },
    query(text) {
      q = text;
      shown = 30;
      if (q) {
        const { m } = counts();
        const best = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
        if (best && best[1] && !(m.get(current) > 0)) { current = best[0]; openId = null; domain = null; moveCamera(focusBox(current, zoomed)); }
      }
      updateMap();
      drawDock();
      drawCaption();
      drawPanel();
    },
  };
}
