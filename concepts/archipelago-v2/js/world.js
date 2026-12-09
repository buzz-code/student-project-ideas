// Builds the chart: island coasts, where the islands lie, where each idea settles
// on its island, the grid, soundings, rocks and the sea routes. Everything is in
// world units and depends only on the data and on the chart's shape (its aspect),
// so an idea keeps its place on every visit to the same screen.

import { INKS, placeFor } from './places.js';

export const CELL = 95;        // land per idea, in world units
export const GRID = 620;       // one grid square of the chart
const TAU = Math.PI * 2;
const SAMPLES = 720;           // the coast is kept as a radius table, read by interpolation

export function seeded(text) {
  let a = 2166136261;
  for (const ch of String(text)) a = Math.imul(a ^ ch.codePointAt(0), 16777619);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hashOf = (text) => Math.floor(seeded(text)() * 1e9);
/* The seas: groups of related domains that lie together on the chart. Seeds are
   where each sea starts, as fractions of the sheet, for a wide and a tall screen. */
const SEAS = ['ים השווקים', 'ים המחברות', 'ים הכיכרות', 'לגונת הבית', 'מצר המכונות'];
const SEA_LISTS = [
  ['small-business', 'retail-ecommerce', 'workplace-hr', 'logistics-supply', 'personal-finance', 'real-estate-housing', 'events-scheduling', 'productivity', 'transport-mobility', 'travel-tourism', 'food-cooking'],
  ['education', 'kids-learning', 'games-puzzles-educational', 'math', 'science-lab', 'language-linguistics', 'writing-reading', 'history-heritage', 'art-design-crafts'],
  ['legal-civic', 'government-data', 'nonprofit-volunteering', 'community-neighborhood', 'accessibility', 'elderly-care', 'emergency-preparedness', 'data-journalism', 'maps-geo'],
  ['family-home', 'health-habits', 'pets-animals', 'agriculture-gardening', 'environment-energy'],
  ['developer-tools', 'ai-tools', 'cybersecurity', 'communication'],
];
const SEA_OF = Object.fromEntries(SEA_LISTS.flatMap((l, k) => l.map((d) => [d, k])));
const SEEDS_WIDE = [[0.52, 0.45], [0.15, 0.36], [0.3, 0.76], [0.8, 0.55], [0.56, 0.12]];
const SEEDS_TALL = [[0.5, 0.45], [0.3, 0.14], [0.32, 0.8], [0.76, 0.7], [0.75, 0.2]];
// Coast types: steep cliffs, sandy bights, reefs off the shore, or plain.
const COAST_TYPES = ['cliff', 'sand', 'reef', 'plain', 'sand', 'cliff'];

const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v * (1 - k) + y[i] * k).toString(16).padStart(2, '0')).join('')}`;
};

/* ------------------------------------------------------------ coast */

/* A coast is a radius for every bearing. Its archetype sets the big form (long,
   crescent, twin, ragged, compact); capes, spits and inlets are narrow bumps and
   cuts on top; many small harmonics make the line irregular. */
const ARCHETYPES = ['long', 'crescent', 'twin', 'ragged', 'compact', 'long', 'ragged'];
function makeCoast(seedText, archetype) {
  const r = seeded(seedText);
  const rot = r() * TAU;
  const feats = [];
  let e = 0.1 + r() * 0.15, noise = 1;
  const add = (n, amp, w) => { for (let k = 0; k < n; k++) feats.push([r() * TAU, amp[0] + r() * (amp[1] - amp[0]), w[0] + r() * (w[1] - w[0])]); };
  switch (archetype) {
    case 'long': e = 0.42 + r() * 0.16; add(2, [0.15, 0.3], [0.1, 0.16]); add(2, [-0.3, -0.18], [0.05, 0.1]); break;
    case 'crescent': feats.push([rot + Math.PI / 2, -0.62, 0.5]); add(2, [0.2, 0.35], [0.06, 0.1]); break;
    case 'twin': e = 0.38; feats.push([rot + Math.PI / 2, -0.42, 0.28], [rot - Math.PI / 2, -0.32, 0.24]); add(1, [0.2, 0.3], [0.08, 0.12]); break;
    case 'ragged': noise = 1.25; add(3, [-0.3, -0.16], [0.06, 0.1]); add(2, [0.14, 0.24], [0.08, 0.12]); break;
    default: add(1, [0.28, 0.4], [0.1, 0.14]); add(2, [0.18, 0.3], [0.08, 0.12]); add(1, [-0.3, -0.2], [0.06, 0.09]);
  }
  const harm = [];
  for (let k = 3; k <= 42; k++) harm.push([k, (0.085 * noise * (0.6 + r() * 0.8)) / Math.pow(k, k > 12 ? 1.35 : 1.05), r() * TAU]);
  const table = new Float32Array(SAMPLES);
  for (let i = 0; i < SAMPLES; i++) {
    const t = (i / SAMPLES) * TAU;
    let f = 1 + e * Math.cos(2 * (t - rot));
    for (const [k, a, p] of harm) f += a * Math.sin(k * t + p);
    for (const [at, amp, w] of feats) { const d = angDiff(t, at); f += amp * Math.exp(-(d * d) / (2 * w * w)); }
    table[i] = Math.max(0.3, f);
  }
  return { rot, table };
}
function coastAt(coast, t) {
  let u = ((t / TAU) % 1 + 1) % 1 * SAMPLES;
  const i = Math.floor(u) % SAMPLES, j = (i + 1) % SAMPLES;
  u -= Math.floor(u);
  return coast.table[i] * (1 - u) + coast.table[j] * u;
}
export function radiusAt(isl, t) { return isl.R * coastAt(isl.coast, t); }
function areaOf(coast) {
  let a = 0;
  for (let i = 0; i < SAMPLES; i++) a += coast.table[i] * coast.table[i];
  return (a / SAMPLES) * Math.PI;    // area for R = 1
}
function outlineOf(cx, cy, R, coast, grow = 0, K = 220) {
  const pts = [];
  for (let k = 0; k < K; k++) {
    const t = (k / K) * TAU;
    const r = R * coastAt(coast, t) + grow;
    pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
  }
  return pts;
}
export function smoothPath(pts, p = new Path2D()) {
  const K = pts.length;
  p.moveTo(pts[0][0], pts[0][1]);
  for (let k = 0; k < K; k++) {
    const p0 = pts[(k - 1 + K) % K], p1 = pts[k], p2 = pts[(k + 1) % K], p3 = pts[(k + 2) % K];
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  p.closePath();
  return p;
}
export function onLand(isl, x, y, margin = 0) {
  const dx = x - isl.x, dy = y - isl.y;
  return Math.hypot(dx, dy) <= radiusAt(isl, Math.atan2(dy, dx)) - margin;
}
function inside(isl, x, y, margin) {
  const dx = x - isl.x, dy = y - isl.y;
  return Math.hypot(dx, dy) <= radiusAt(isl, Math.atan2(dy, dx)) * 0.9 - margin;
}

/* ------------------------------------------------------------ relief marks */

// Marks printed on the land, in the island's ink: one Path2D per island.
function reliefPath(isl) {
  const r = seeded(`relief-${isl.d}`);
  const p = new Path2D();
  const spot = (margin) => {
    for (let k = 0; k < 60; k++) {
      const t = r() * TAU, d = Math.sqrt(r()) * isl.R;
      const x = isl.x + Math.cos(t) * d, y = isl.y + Math.sin(t) * d;
      if (inside(isl, x, y, margin)) return [x, y];
    }
    return null;
  };
  const area = isl.area;
  // Form lines: broken lines that follow the coast inland. Every island has them.
  for (const inset of [0.72, 0.5]) {
    if (isl.R * inset < 60) continue;
    const K = 160;
    let on = false;
    for (let k = 0; k <= K; k++) {
      const t = (k / K) * TAU;
      const rr = radiusAt(isl, t) * inset;
      const x = isl.x + Math.cos(t) * rr, y = isl.y + Math.sin(t) * rr;
      const draw = (Math.floor(k / 7) + Math.floor(inset * 10)) % 3 !== 0;
      if (draw && on) p.lineTo(x, y); else p.moveTo(x, y);
      on = draw;
    }
  }
  switch (isl.place.relief) {
    case 'hills': case 'stipple': {
      // Contour rings around a few summits.
      const n = Math.max(1, Math.round(area / 240000));
      for (let k = 0; k < n; k++) {
        const c = spot(isl.R * 0.3); if (!c) continue;
        const rr = 34 + r() * 40;
        for (let ring = 1; ring <= 3; ring++) {
          const R = rr * ring * 0.6;
          p.moveTo(c[0] + R, c[1]);
          p.ellipse(c[0], c[1], R, R * (0.62 + r() * 0.15), r() * 0.6, 0, TAU);
        }
      }
      break;
    }
    case 'peaks': {
      // Hachures: short strokes that run down from each ridge.
      const n = Math.max(2, Math.round(area / 80000));
      for (let k = 0; k < n; k++) {
        const c = spot(40); if (!c) continue;
        const w = 26 + r() * 18;
        for (let j = -6; j <= 6; j++) {
          const x = c[0] + (j / 6) * w, top = c[1] - (1 - Math.abs(j / 6)) * w * 0.55;
          p.moveTo(x, top); p.lineTo(x + j * 0.9, top + 10 + (1 - Math.abs(j / 6)) * 8);
        }
      }
      break;
    }
    case 'forest': {
      const n = Math.round(area / 12000);
      for (let k = 0; k < n; k++) {
        const c = spot(14); if (!c) continue;
        const R = 4 + r() * 3;
        p.moveTo(c[0] + R, c[1]); p.arc(c[0], c[1], R, 0, TAU);
      }
      break;
    }
    case 'fields': {
      const n = Math.round(area / 32000);
      for (let k = 0; k < n; k++) {
        const c = spot(30); if (!c) continue;
        const a = r() * Math.PI, ca = Math.cos(a), sa = Math.sin(a), L = 20 + r() * 12;
        for (let j = -2; j <= 2; j++) {
          const ox = -sa * j * 6, oy = ca * j * 6;
          p.moveTo(c[0] + ox - ca * L, c[1] + oy - sa * L); p.lineTo(c[0] + ox + ca * L, c[1] + oy + sa * L);
        }
      }
      break;
    }
    case 'dunes': {
      const n = Math.round(area / 18000);
      for (let k = 0; k < n; k++) {
        const c = spot(24); if (!c) continue;
        p.moveTo(c[0] - 16, c[1]); p.quadraticCurveTo(c[0] - 8, c[1] - 8, c[0], c[1]); p.quadraticCurveTo(c[0] + 8, c[1] + 8, c[0] + 16, c[1]);
      }
      break;
    }
    default: { // marsh
      const n = Math.round(area / 11000);
      for (let k = 0; k < n; k++) {
        const c = spot(14); if (!c) continue;
        const L = 6 + r() * 7;
        p.moveTo(c[0] - L, c[1]); p.lineTo(c[0] + L, c[1]);
        p.moveTo(c[0] - L * 0.4, c[1] - 5); p.lineTo(c[0] + L * 0.4, c[1] - 5);
      }
    }
  }
  return p;
}

/* ------------------------------------------------------------ build */

export function buildWorld(ideas, labelOf, aspect, reserve) {
  const byId = new Map(ideas.map((i) => [i.id, i]));
  const groups = new Map();
  for (const i of ideas) (groups.get(i.domain) || groups.set(i.domain, []).get(i.domain)).push(i);

  const islands = [...groups].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).map(([d, list], n) => {
    const isl = { d, list, n, label: labelOf(d) };
    const h = hashOf(d);
    isl.place = placeFor(d, isl.label, h);
    isl.name = isl.place.name;
    isl.archetype = isl.place.shape || ARCHETYPES[h % ARCHETYPES.length];
    isl.coast = makeCoast(`coast-${d}`, isl.archetype);
    // Land in proportion to the ideas, with room to spare: small islands stay small.
    const need = list.length * CELL * CELL * 1.5 * Math.max(1, Math.pow(list.length / 10, 0.75)) + 9000;   // from atolls to two main landmasses
    isl.R = Math.max(70, Math.sqrt(need / areaOf(isl.coast)));
    isl.area = areaOf(isl.coast) * isl.R * isl.R;
    let ext = 0;
    for (let k = 0; k < 90; k++) ext = Math.max(ext, radiusAt(isl, (k / 90) * TAU));
    isl.ext = ext;
    isl.nL = list.filter((i) => i.size === 'L').length;
    isl.nM = list.length - isl.nL;
    return isl;
  });
  const islOf = new Map(islands.map((i) => [i.d, i]));

  // How strongly two islands are tied: the related-idea links between them.
  const ties = new Map();
  const tieKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  for (const i of ideas) for (const [o] of i.nb) {
    const j = byId.get(o);
    if (!j || j.domain === i.domain) continue;
    const k = tieKey(i.domain, j.domain);
    ties.set(k, (ties.get(k) || 0) + 1);
  }

  /* Islands gather in a few seas of related domains. Each sea starts from a seed
     point on the sheet; inside a sea the straits are narrow, between seas the
     water is open. The sheet is the home view's own shape, and the rects in
     `reserve` (the title and the legend, as fractions of the sheet) stay open sea. */
  const rand = seeded('archipelago-v3');
  const tieList = [...ties].map(([k, w]) => { const [a, b] = k.split('|'); return [islOf.get(a), islOf.get(b), w]; });
  const maxTie = Math.max(1, ...tieList.map((t) => t[2]));
  for (const isl of islands) {
    isl.sea = SEA_OF[isl.d];
    if (isl.sea === undefined) {
      // A domain outside the list joins the sea it has most ties with.
      const score = SEAS.map(() => 0);
      for (const [a, b, w] of tieList) { const o = a === isl ? b : b === isl ? a : null; if (o && SEA_OF[o.d] !== undefined) score[SEA_OF[o.d]] += w; }
      isl.sea = score.indexOf(Math.max(...score));
    }
  }
  const land = islands.reduce((s, i) => s + i.area, 0);
  const H0 = Math.sqrt(land / 0.21 / aspect), W0 = H0 * aspect;
  const seeds = (aspect >= 1 ? SEEDS_WIDE : SEEDS_TALL).map(([fx, fy]) => [fx * W0, fy * H0]);
  const walls = (reserve || []).map(([x, y, w, h]) => [x * W0, y * H0, (x + w) * W0, (y + h) * H0]);
  islands.forEach((isl) => {
    const [sx, sy] = seeds[isl.sea];
    isl.x = sx + (rand() - 0.5) * 300; isl.y = sy + (rand() - 0.5) * 300;
  });
  const reach = (a, b) => {           // the distance at which two coasts touch, along the line between them
    const t = Math.atan2(b.y - a.y, b.x - a.x);
    let ra = 0, rb = 0;
    for (const o of [-0.45, -0.22, 0, 0.22, 0.45]) { ra = Math.max(ra, radiusAt(a, t + o) * Math.cos(o)); rb = Math.max(rb, radiusAt(b, t + Math.PI + o) * Math.cos(o)); }
    return ra + rb;
  };
  const STRAIT = 70, OPEN = 330, IT = 1800;
  for (let it = 0; it < IT; it++) {
    const cool = Math.max(0.3, 1 - it / IT);
    for (const isl of islands) {
      const [sx, sy] = seeds[isl.sea];
      const g = it < IT - 500 ? 0.006 : 0;     // the last rounds only settle overlaps
      isl.fx = (sx - isl.x) * g; isl.fy = (sy - isl.y) * g;
    }
    for (const [a, b, w] of it < IT - 500 ? tieList : []) {
      if (a.sea !== b.sea) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const f = (d - reach(a, b) - STRAIT) * 0.01 * (w / maxTie);
      a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
    }
    for (let i = 0; i < islands.length; i++) for (let j = i + 1; j < islands.length; j++) {
      const a = islands[i], b = islands[j];
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < 1) { dx = rand() - 0.5; dy = rand() - 0.5; d = 1; }
      const want = reach(a, b) + (a.sea === b.sea ? STRAIT : OPEN);
      if (d < want) {
        const f = (want - d) * 0.5, wa = b.area / (a.area + b.area), wb = 1 - wa;
        a.fx -= (dx / d) * f * wa; a.fy -= (dy / d) * f * wa; b.fx += (dx / d) * f * wb; b.fy += (dy / d) * f * wb;
      }
    }
    for (const isl of islands) {
      isl.x += isl.fx * cool; isl.y += isl.fy * cool;
      const e = isl.ext * 0.92;
      isl.x = Math.max(e, Math.min(W0 - e, isl.x)); isl.y = Math.max(e, Math.min(H0 - e, isl.y));
      // Out of the reserved corners, along the shortest way.
      for (const [x0, y0, x1, y1] of walls) {
        const m = e + 40;
        if (isl.x > x0 - m && isl.x < x1 + m && isl.y > y0 - m && isl.y < y1 + m) {
          const opts = [[x0 - m - isl.x, 0], [x1 + m - isl.x, 0], [0, y0 - m - isl.y], [0, y1 + m - isl.y]]
            .filter(([dx, dy]) => isl.x + dx > e && isl.x + dx < W0 - e && isl.y + dy > e && isl.y + dy < H0 - e)
            .sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
          if (opts[0]) { isl.x += opts[0][0] * 0.5; isl.y += opts[0][1] * 0.5; }
        }
      }
    }
  }

  const M = 260;
  for (const isl of islands) { isl.x += M; isl.y += M; }
  const W = W0 + M * 2, H = H0 + M * 2;
  // A name for the open water of each sea, set where its islands are not.
  const seaAreas = SEAS.map((name, k) => {
    const mine = islands.filter((i) => i.sea === k);
    if (!mine.length) return null;
    const cx = mine.reduce((s, i) => s + i.x * i.area, 0) / mine.reduce((s, i) => s + i.area, 0);
    const cy = mine.reduce((s, i) => s + i.y * i.area, 0) / mine.reduce((s, i) => s + i.area, 0);
    return { name, x: cx, y: cy, list: mine };
  }).filter(Boolean);

  // Inks: neighbouring islands never share a pigment.
  const inkNames = Object.keys(INKS);
  const placed = [];
  for (const isl of islands) {
    const near = placed.map((p) => [p, Math.hypot(p.x - isl.x, p.y - isl.y) - p.ext - isl.ext]).sort((a, b) => a[1] - b[1]).slice(0, 6);
    const cost = new Map(inkNames.map((k) => [k, 0]));
    near.forEach(([p], n) => cost.set(p.ink, cost.get(p.ink) + (10 - n)));
    for (const p of placed) cost.set(p.ink, cost.get(p.ink) + 0.3);
    isl.ink = [...cost].sort((a, b) => a[1] - b[1] || inkNames.indexOf(a[0]) - inkNames.indexOf(b[0]))[0][0];
    isl.deep = INKS[isl.ink];
    isl.wash = mix(isl.deep, '#f2ead7', 0.62);
    placed.push(isl);
  }

  /* Settlements. Ideas that link to each other settle close, so a cluster on an
     island is a real neighbourhood. Towns (L) need a bit more room than villages (M). */
  for (const isl of islands) {
    const r = seeded(`settle-${isl.d}`);
    const inIsl = new Set(isl.list.map((i) => i.id));
    const local = (i) => i.nb.filter(([o]) => inIsl.has(o)).length;
    const order = isl.list.slice().sort((a, b) => (b.size === 'L') - (a.size === 'L') || local(b) - local(a) || (a.id < b.id ? -1 : 1));
    // The landmark keeps a spot near the coast.
    let lmT = Math.PI / 2 + (r() - 0.5) * 1.6;
    const lmR = radiusAt(isl, lmT) * 0.7;
    isl.lm = [isl.x + Math.cos(lmT) * lmR, isl.y + Math.sin(lmT) * lmR];
    const pts = [{ x: isl.lm[0], y: isl.lm[1], gap: 56 }];
    for (const idea of order) {
      const gap = idea.size === 'L' ? 80 : 68;
      const anchor = pts.find((p) => p.idea && idea.nb.some(([o]) => o === p.idea.id));
      let best = null;
      for (let tries = 0, g = gap; tries < 5000 && !best; tries++) {
        if (tries && tries % 800 === 0) g *= 0.88;
        let x, y;
        if (anchor && tries < 300) {
          const t = r() * TAU, d = g * (1.02 + r() * 0.7);
          x = anchor.x + Math.cos(t) * d; y = anchor.y + Math.sin(t) * d;
        } else {
          const t = r() * TAU, d = Math.sqrt(r()) * isl.ext;
          x = isl.x + Math.cos(t) * d; y = isl.y + Math.sin(t) * d;
        }
        if (!inside(isl, x, y, 18)) continue;
        if (pts.every((p) => Math.hypot(p.x - x, p.y - y) >= Math.max(g, p.gap * (g / gap)))) best = { x, y };
      }
      if (!best) {
        const t = r() * TAU, d = r() * isl.R * 0.4;
        best = { x: isl.x + Math.cos(t) * d, y: isl.y + Math.sin(t) * d };
      }
      pts.push({ x: best.x, y: best.y, gap, idea });
      idea.x = best.x; idea.y = best.y; idea.island = isl;
    }
  }

  // Islets and rocks off the coast, soundings in the shallows. They carry no ideas.
  const all = islands;
  const freeSea = (x, y, pad) => all.every((o) => Math.hypot(x - o.x, y - o.y) > o.ext + pad || !onLand(o, x, y, -pad));
  for (const isl of islands) {
    const r = seeded(`sea-${isl.d}`);
    isl.islets = new Path2D();
    isl.isletList = [];
    const nIslets = Math.floor(r() * 4.2);
    for (let k = 0; k < nIslets; k++) {
      const t = r() * TAU, rr = 14 + r() * 34;
      const d = radiusAt(isl, t) + rr + 20 + r() * 90;
      const x = isl.x + Math.cos(t) * d, y = isl.y + Math.sin(t) * d;
      if (!all.every((o) => o === isl || Math.hypot(x - o.x, y - o.y) > o.ext + rr + 60)) continue;
      const c = makeCoast(`islet-${isl.d}-${k}`, r() < 0.5 ? 'ragged' : 'long');
      isl.isletList.push({ x, y, R: rr });
      smoothPath(outlineOf(x, y, rr, c, 0, 60), isl.islets);
    }
    isl.rocks = [];
    const nRocks = 2 + Math.floor(r() * 6);
    for (let k = 0; k < nRocks; k++) {
      const t = r() * TAU, d = radiusAt(isl, t) + 18 + r() * 60;
      const x = isl.x + Math.cos(t) * d, y = isl.y + Math.sin(t) * d;
      if (freeSea(x, y, 10)) isl.rocks.push([x, y]);
    }
    isl.soundings = [];
    for (let k = 0; k < 9; k++) {
      const t = r() * TAU, off = 26 + r() * 190;
      const d = radiusAt(isl, t) + off;
      const x = isl.x + Math.cos(t) * d, y = isl.y + Math.sin(t) * d;
      if (freeSea(x, y, 24)) isl.soundings.push([x, y, String(Math.round(2 + off * (0.05 + r() * 0.08)))]);
    }
    // The coast's character sets the shallows: cliffs drop fast, sand shoals far out.
    isl.coastType = COAST_TYPES[hashOf(`ct-${isl.d}`) % COAST_TYPES.length];
    const bank = { cliff: 8 + r() * 10, sand: 70 + r() * 50, reef: 40 + r() * 30, plain: 26 + r() * 30 }[isl.coastType];
    isl.bank = bank;
    isl.land = smoothPath(outlineOf(isl.x, isl.y, isl.R, isl.coast));
    isl.shallow = smoothPath(outlineOf(isl.x, isl.y, isl.R, isl.coast, bank, 120));
    isl.contours = [smoothPath(outlineOf(isl.x, isl.y, isl.R, isl.coast, bank * 1.5 + 50, 120))];
    // A stretch of the coast where the line is marked, on about half the islands.
    const K = 240, from = r() * TAU, len = 0.25 + r() * 0.3;
    const pt = (k, grow) => { const t = (k / K) * TAU; const rr = radiusAt(isl, t) + grow; return [isl.x + Math.cos(t) * rr, isl.y + Math.sin(t) * rr]; };
    const inStretch = (k) => { const t = (k / K) * TAU; return ((t - from) % TAU + TAU) % TAU < len * TAU; };
    isl.marks = new Path2D();
    if (isl.coastType === 'cliff') {
      for (let k = 0; k < K; k += 1) if (inStretch(k) || k % 3 === 0) {
        const [x0, y0] = pt(k, 0), [x1, y1] = pt(k, -(inStretch(k) ? 16 : 9));
        isl.marks.moveTo(x0, y0); isl.marks.lineTo(x1, y1);
      }
    } else if (isl.coastType === 'sand') {
      for (let k = 0; k < K * 2; k++) if (inStretch(k / 2)) { const [x, y] = pt(k / 2, 10 + (k % 3) * 7); isl.marks.moveTo(x + 2.4, y); isl.marks.arc(x, y, 2.4, 0, TAU); }
    } else if (isl.coastType === 'reef') {
      for (let k = 0; k < K; k += 2) {
        const [x, y] = pt(k, bank * 0.75);
        if (k % 4) { isl.marks.moveTo(x - 6, y); isl.marks.lineTo(x + 6, y); isl.marks.moveTo(x, y - 6); isl.marks.lineTo(x, y + 6); }
      }
    }
    // Half-surveyed: on some islands a stretch of coast is only dotted in.
    isl.survey = null;
    if (r() < 0.4) {
      const at = r() * TAU, n = Math.floor(K * (0.12 + r() * 0.12)), k0 = Math.floor((at / TAU) * K);
      const solid = new Path2D(), dash = new Path2D();
      const P = (k) => pt(((k % K) + K) % K, 0);
      solid.moveTo(...P(k0 + n)); for (let k = k0 + n + 1; k <= k0 + K; k++) solid.lineTo(...P(k));
      dash.moveTo(...P(k0)); for (let k = k0 + 1; k <= k0 + n; k++) dash.lineTo(...P(k));
      isl.survey = { solid, dash };
    }
    isl.relief = reliefPath(isl);
    isl.top = isl.y - radiusAt(isl, -Math.PI / 2);
    // The axis along which the name is set: the island's long side, kept readable.
    let ax = isl.coast.rot;
    ax = ((ax + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2;
    isl.axis = Math.max(-0.45, Math.min(0.45, ax)) * (isl.archetype === 'long' || isl.archetype === 'twin' ? 1 : 0.5);
  }

  // Grid squares: Hebrew letters from the right edge, numbers from the top.
  const cols = Math.ceil(W / GRID), rows = Math.ceil(H / GRID);
  const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת';
  const gridRef = (x, y) => {
    const c = Math.min(cols - 1, Math.max(0, Math.floor((W - x) / GRID)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor(y / GRID)));
    return `${LETTERS[c % LETTERS.length]}${c >= LETTERS.length ? '׳' : ''}${r + 1}`;
  };
  for (const i of ideas) i.ref = gridRef(i.x, i.y);

  // Sea routes between islands, as curved sailing lines from coast to coast.
  const routes = tieList.map(([a, b, w]) => {
    const ta = Math.atan2(b.y - a.y, b.x - a.x), tb = ta + Math.PI;
    const p0 = [a.x + Math.cos(ta) * (radiusAt(a, ta) + 30), a.y + Math.sin(ta) * (radiusAt(a, ta) + 30)];
    const p1 = [b.x + Math.cos(tb) * (radiusAt(b, tb) + 30), b.y + Math.sin(tb) * (radiusAt(b, tb) + 30)];
    const bend = (hashOf(a.d + b.d) % 2 ? 1 : -1) * 0.18;
    const c = [(p0[0] + p1[0]) / 2 - (p1[1] - p0[1]) * bend, (p0[1] + p1[1]) / 2 + (p1[0] - p0[0]) * bend];
    return { a, b, w, p0, p1, c };
  });
  const maxW = Math.max(1, ...routes.map((r) => r.w));
  routes.forEach((r) => { r.k = r.w / maxW; });
  for (const isl of islands) isl.routes = routes.filter((r) => r.a === isl || r.b === isl).sort((x, y) => y.w - x.w);

  // Idea-to-idea links, each pair once.
  const links = [];
  const seen = new Set();
  for (const i of ideas) for (const [o, why] of i.nb) {
    const j = byId.get(o);
    if (!j) continue;
    const k = i.id < j.id ? `${i.id}|${j.id}` : `${j.id}|${i.id}`;
    if (seen.has(k)) continue;
    seen.add(k);
    links.push({ a: i, b: j, why });
  }

  return { islands, routes, links, W, H, cols, rows, gridRef, aspect, seaAreas };
}
