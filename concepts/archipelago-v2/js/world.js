// Builds the chart: island shapes, where the islands lie, where each idea settles
// on its island, the grid, and the sea routes. Everything is in world units and
// depends only on the data and on the chart's orientation (wide or tall), so an
// idea keeps its place and its grid square on every visit.

import { INKS, COLS, placeFor } from './places.js';

export const CELL = 95;        // land per idea, in world units
export const GRID = 620;       // one grid square of the chart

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
const TAU = Math.PI * 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/* ------------------------------------------------------------ island shape */

// An island is a star-shaped outline r(t). The harmonics give each island its own
// coast: some are long, some have a deep bay, some are a ragged round.
function makeShape(isl) {
  const r = seeded(`coast-${isl.d}`);
  isl.shape = {
    rot: r() * TAU,
    e: 0.08 + r() * 0.26,                       // elongation
    h: [[3, r() * 0.09, r() * TAU], [4, r() * 0.06, r() * TAU], [5, r() * 0.05, r() * TAU],
      [7, r() * 0.035, r() * TAU], [11, r() * 0.022, r() * TAU], [17, 0.012, r() * TAU]],
    bay: r() < 0.62 ? { at: r() * TAU, depth: 0.18 + r() * 0.2, width: 0.22 + r() * 0.18 } : null,
  };
}
export function radiusAt(isl, t) {
  const s = isl.shape;
  let f = 1 + s.e * Math.cos(2 * (t - s.rot));
  for (const [k, a, p] of s.h) f += a * Math.sin(k * t + p);
  if (s.bay) { const d = angDiff(t, s.bay.at); f -= s.bay.depth * Math.exp(-(d * d) / (2 * s.bay.width * s.bay.width)); }
  return isl.R * Math.max(0.5, f);
}
export function outline(isl, grow = 0, K = 120) {
  const pts = [];
  for (let k = 0; k < K; k++) {
    const t = (k / K) * TAU;
    const r = radiusAt(isl, t) + grow;
    pts.push([isl.x + Math.cos(t) * r, isl.y + Math.sin(t) * r]);
  }
  return pts;
}
export function smoothPath(pts) {
  const p = new Path2D();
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
function inside(isl, x, y, margin) {
  const dx = x - isl.x, dy = y - isl.y;
  const t = Math.atan2(dy, dx);
  return Math.hypot(dx, dy) <= radiusAt(isl, t) * 0.9 - margin;
}

/* ------------------------------------------------------------ relief marks */

// Marks printed on the land, in the island's deep ink: one Path2D per island.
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
  const area = Math.PI * isl.R * isl.R;
  switch (isl.place.relief) {
    case 'hills': {
      // Contour rings around a few summits.
      const n = Math.max(1, Math.round(area / 260000));
      for (let k = 0; k < n; k++) {
        const c = spot(isl.R * 0.3); if (!c) continue;
        const rr = 40 + r() * 50;
        for (let ring = 1; ring <= 3; ring++) {
          const R = rr * ring * 0.62;
          p.moveTo(c[0] + R, c[1]);
          p.ellipse(c[0], c[1], R, R * (0.65 + r() * 0.15), r() * 0.6, 0, TAU);
        }
      }
      break;
    }
    case 'peaks': {
      // Hachured peaks.
      const n = Math.max(2, Math.round(area / 90000));
      for (let k = 0; k < n; k++) {
        const c = spot(40); if (!c) continue;
        const w = 22 + r() * 16, hgt = w * (0.8 + r() * 0.4);
        p.moveTo(c[0] - w, c[1]); p.lineTo(c[0], c[1] - hgt); p.lineTo(c[0] + w, c[1]);
        for (let j = 1; j < 4; j++) { const x = c[0] - w + (w * j) / 4; p.moveTo(x, c[1] - (hgt * j) / 4); p.lineTo(x + 6, c[1]); }
      }
      break;
    }
    case 'forest': {
      const n = Math.round(area / 9000);
      for (let k = 0; k < n; k++) {
        const c = spot(14); if (!c) continue;
        const R = 5 + r() * 4;
        p.moveTo(c[0] + R, c[1]); p.arc(c[0], c[1], R, 0, TAU);
        p.moveTo(c[0], c[1] + R); p.lineTo(c[0], c[1] + R + 5);
      }
      break;
    }
    case 'fields': {
      // Parcels: short parallel strokes in small blocks.
      const n = Math.round(area / 30000);
      for (let k = 0; k < n; k++) {
        const c = spot(30); if (!c) continue;
        const a = r() * Math.PI, ca = Math.cos(a), sa = Math.sin(a), L = 22 + r() * 14;
        for (let j = -2; j <= 2; j++) {
          const ox = -sa * j * 7, oy = ca * j * 7;
          p.moveTo(c[0] + ox - ca * L, c[1] + oy - sa * L); p.lineTo(c[0] + ox + ca * L, c[1] + oy + sa * L);
        }
      }
      break;
    }
    case 'dunes': {
      const n = Math.round(area / 16000);
      for (let k = 0; k < n; k++) {
        const c = spot(24); if (!c) continue;
        p.moveTo(c[0] - 18, c[1]); p.quadraticCurveTo(c[0] - 9, c[1] - 9, c[0], c[1]); p.quadraticCurveTo(c[0] + 9, c[1] + 9, c[0] + 18, c[1]);
      }
      break;
    }
    case 'marsh': {
      const n = Math.round(area / 9000);
      for (let k = 0; k < n; k++) {
        const c = spot(14); if (!c) continue;
        const L = 6 + r() * 8;
        p.moveTo(c[0] - L, c[1]); p.lineTo(c[0] + L, c[1]);
        p.moveTo(c[0] - L * 0.4, c[1] - 5); p.lineTo(c[0] + L * 0.4, c[1] - 5);
      }
      break;
    }
    default: {
      const n = Math.round(area / 2200);
      for (let k = 0; k < n; k++) {
        const c = spot(6); if (!c) continue;
        p.moveTo(c[0] + 1.6, c[1]); p.arc(c[0], c[1], 1.6, 0, TAU);
      }
    }
  }
  return p;
}

/* ------------------------------------------------------------ build */

export function buildWorld(ideas, labelOf, wide) {
  const byId = new Map(ideas.map((i) => [i.id, i]));
  const groups = new Map();
  for (const i of ideas) (groups.get(i.domain) || groups.set(i.domain, []).get(i.domain)).push(i);

  const islands = [...groups].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).map(([d, list], n) => {
    const isl = { d, list, n, label: labelOf(d) };
    isl.place = placeFor(d, isl.label, hashOf(d));
    isl.name = isl.place.name;
    isl.R = Math.max(170, Math.sqrt((list.length * CELL * CELL) / Math.PI) * 1.18);
    makeShape(isl);
    let ext = 0;
    for (let k = 0; k < 72; k++) ext = Math.max(ext, radiusAt(isl, (k / 72) * TAU));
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

  /* Islands settle by a small force layout: tied islands pull together, all
     islands keep a strait between them, and the whole group is pulled into
     the chart's shape (wide or tall). */
  const rand = seeded('archipelago-v2');
  const A = wide ? 1.75 : 0.5;
  const ax = Math.sqrt(A), ay = 1 / ax;
  const GAP = 230;
  islands.forEach((isl, n) => {
    const ang = n * 2.39996, rad = 260 * Math.sqrt(n);
    isl.x = Math.cos(ang) * rad * ax; isl.y = Math.sin(ang) * rad * ay;
  });
  const tieList = [...ties].map(([k, w]) => { const [a, b] = k.split('|'); return [islOf.get(a), islOf.get(b), w]; });
  const maxTie = Math.max(1, ...tieList.map((t) => t[2]));
  for (let it = 0; it < 900; it++) {
    const cool = 1 - it / 900;
    for (const isl of islands) { isl.fx = -isl.x * 0.012 / (ax * ax); isl.fy = -isl.y * 0.012 / (ay * ay); }
    if (it < 650) {
      for (const [a, b, w] of tieList) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        const want = a.ext + b.ext + GAP;
        const f = (d - want) * 0.004 * (w / maxTie);
        a.fx += (dx / d) * f; a.fy += (dy / d) * f; b.fx -= (dx / d) * f; b.fy -= (dy / d) * f;
      }
    }
    for (let i = 0; i < islands.length; i++) for (let j = i + 1; j < islands.length; j++) {
      const a = islands[i], b = islands[j];
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < 1) { dx = rand() - 0.5; dy = rand() - 0.5; d = 1; }
      const want = a.ext + b.ext + GAP;
      if (d < want) {
        const f = (want - d) * 0.5;
        const wa = b.ext / (a.ext + b.ext), wb = 1 - wa;
        a.fx -= (dx / d) * f * wa; a.fy -= (dy / d) * f * wa; b.fx += (dx / d) * f * wb; b.fy += (dy / d) * f * wb;
      }
    }
    for (const isl of islands) {
      isl.x += isl.fx * (it < 650 ? Math.max(0.2, cool) : 1);
      isl.y += isl.fy * (it < 650 ? Math.max(0.2, cool) : 1);
    }
  }

  const M = 520;
  const minX = Math.min(...islands.map((i) => i.x - i.ext)) - M;
  const minY = Math.min(...islands.map((i) => i.y - i.ext)) - M;
  for (const isl of islands) { isl.x -= minX; isl.y -= minY; }
  const W = Math.max(...islands.map((i) => i.x + i.ext)) + M;
  const H = Math.max(...islands.map((i) => i.y + i.ext)) + M;

  // Inks: neighbouring islands never share an ink.
  const inkNames = Object.keys(INKS);
  const placed = [];
  for (const isl of islands) {
    const near = placed.map((p) => [p, Math.hypot(p.x - isl.x, p.y - isl.y) - p.ext - isl.ext]).sort((a, b) => a[1] - b[1]).slice(0, 6);
    const cost = new Map(inkNames.map((k) => [k, 0]));
    near.forEach(([p], n) => cost.set(p.ink, cost.get(p.ink) + (10 - n)));
    for (const p of placed) cost.set(p.ink, cost.get(p.ink) + 0.3);
    isl.ink = [...cost].sort((a, b) => a[1] - b[1] || inkNames.indexOf(a[0]) - inkNames.indexOf(b[0]))[0][0];
    [isl.wash, isl.deep] = INKS[isl.ink];
    placed.push(isl);
  }

  /* Settlements. Ideas that link to each other settle close, so a cluster on an
     island is a real neighbourhood. Towns (L) need a bit more room than villages (M). */
  for (const isl of islands) {
    const r = seeded(`settle-${isl.d}`);
    const inIsl = new Set(isl.list.map((i) => i.id));
    const local = (i) => i.nb.filter(([o]) => inIsl.has(o)).length;
    const order = isl.list.slice().sort((a, b) => (b.size === 'L') - (a.size === 'L') || local(b) - local(a) || (a.id < b.id ? -1 : 1));
    // The landmark keeps a spot near the coast, facing away from the name.
    const lmT = Math.PI / 2 + (r() - 0.5) * 1.6;
    const lmR = radiusAt(isl, lmT) * 0.72;
    isl.lm = [isl.x + Math.cos(lmT) * lmR, isl.y + Math.sin(lmT) * lmR];
    const pts = [{ x: isl.lm[0], y: isl.lm[1], gap: 60 }];
    for (const idea of order) {
      const gap = idea.size === 'L' ? 82 : 70;
      const anchor = pts.find((p) => p.idea && idea.nb.some(([o]) => o === p.idea.id));
      let best = null;
      for (let tries = 0, g = gap; tries < 4000 && !best; tries++) {
        if (tries && tries % 800 === 0) g *= 0.88;
        let x, y;
        if (anchor && tries < 300) {
          const t = r() * TAU, d = g * (1.02 + r() * 0.7);
          x = anchor.x + Math.cos(t) * d; y = anchor.y + Math.sin(t) * d;
        } else {
          const t = r() * TAU, d = Math.sqrt(r()) * isl.R * 1.4;
          x = isl.x + Math.cos(t) * d; y = isl.y + Math.sin(t) * d;
        }
        if (!inside(isl, x, y, 22)) continue;
        if (pts.every((p) => Math.hypot(p.x - x, p.y - y) >= Math.max(g, p.gap * (g / gap)))) best = { x, y };
      }
      if (!best) {
        const t = r() * TAU, d = r() * isl.R * 0.5;
        best = { x: isl.x + Math.cos(t) * d, y: isl.y + Math.sin(t) * d };
      }
      pts.push({ x: best.x, y: best.y, gap, idea });
      idea.x = best.x; idea.y = best.y; idea.island = isl;
    }
  }

  // Paths, built once.
  for (const isl of islands) {
    isl.land = smoothPath(outline(isl));
    isl.shallow = smoothPath(outline(isl, 70, 90));
    isl.contours = [34, 110, 200].map((g) => smoothPath(outline(isl, g, 90)));
    isl.relief = reliefPath(isl);
    isl.top = isl.y - radiusAt(isl, -Math.PI / 2);
  }

  // Grid squares: Hebrew letters from the right edge, numbers from the top.
  const cols = Math.ceil(W / GRID), rows = Math.ceil(H / GRID);
  const gridRef = (x, y) => {
    const c = Math.min(cols - 1, Math.max(0, Math.floor((W - x) / GRID)));
    const r = Math.min(rows - 1, Math.max(0, Math.floor(y / GRID)));
    return `${COLS[c % COLS.length]}${c >= COLS.length ? '׳' : ''}${r + 1}`;
  };
  for (const i of ideas) i.ref = gridRef(i.x, i.y);

  // Sea routes between islands: each island keeps its two strongest ties.
  const routeSet = new Map();
  for (const isl of islands) {
    tieList.filter((t) => t[0] === isl || t[1] === isl).sort((a, b) => b[2] - a[2]).slice(0, 2)
      .forEach((t) => routeSet.set(tieKey(t[0].d, t[1].d), t));
  }
  const routes = [...routeSet.values()].map(([a, b, w]) => {
    const ta = Math.atan2(b.y - a.y, b.x - a.x), tb = ta + Math.PI;
    const p0 = [a.x + Math.cos(ta) * (radiusAt(a, ta) + 40), a.y + Math.sin(ta) * (radiusAt(a, ta) + 40)];
    const p1 = [b.x + Math.cos(tb) * (radiusAt(b, tb) + 40), b.y + Math.sin(tb) * (radiusAt(b, tb) + 40)];
    const bend = (hashOf(a.d + b.d) % 2 ? 1 : -1) * 0.14;
    const c = [(p0[0] + p1[0]) / 2 - (p1[1] - p0[1]) * bend, (p0[1] + p1[1]) / 2 + (p1[0] - p0[0]) * bend];
    return { a, b, w, p0, p1, c };
  });
  const maxW = Math.max(1, ...routes.map((r) => r.w));
  routes.forEach((r) => { r.k = r.w / maxW; });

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

  return { islands, routes, links, W, H, cols, rows, gridRef };
}
