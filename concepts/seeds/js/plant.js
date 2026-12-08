// Draws the botanical plate of an idea as an SVG string.
// The plant is a diagram of the idea: one leaf per MVP feature, one budding
// branch per extension, one lateral root per integration. The domain fixes the
// family (leaf and flower form), so a drawer reads as one family; the id varies
// the specimen, so the same idea always gets the same plant.

export function hash(text) {
  let a = 2166136261;
  for (const ch of String(text)) a = Math.imul(a ^ ch.codePointAt(0), 16777619);
  return a >>> 0;
}

export function seeded(text) {
  let a = hash(text);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LEAVES = ['lance', 'ovate', 'lobed', 'pinnate', 'heart', 'blade'];
const HEADS = ['umbel', 'daisy', 'bell', 'spike', 'fruit', 'grain'];
const HEIGHT = { S: 84, M: 140, L: 196 };
const GROUND = 226;
const CX = 110;

const f = (n) => Math.round(n * 10) / 10;

/** Leaf half-width at x (0..1 along the leaf), as a share of the full width. */
function profile(type, x) {
  const base = Math.sin(Math.PI * Math.min(1, x));
  if (type === 'lance' || type === 'blade') return Math.pow(base, 1.1) * (1 - 0.35 * x);
  if (type === 'heart') return Math.pow(Math.sin(Math.PI * Math.pow(x, 0.7)), 0.9);
  if (type === 'lobed') return base * (0.62 + 0.38 * Math.abs(Math.sin(x * Math.PI * 4.5)));
  return Math.pow(base, 0.8) * (1 - 0.2 * x);
}

function leafOutline(type, L, W) {
  const n = 18;
  const top = [];
  const bot = [];
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    const w = W * profile(type, x);
    top.push([x * L, -w]);
    bot.push([x * L, w]);
  }
  const pts = top.concat(bot.reverse());
  return 'M' + pts.map((p) => `${f(p[0])},${f(p[1])}`).join('L') + 'Z';
}

/** One leaf at (x, y), pointing at angle a (radians). Returns [tint, ink]. */
function leaf(type, x, y, a, L, W, rnd) {
  const deg = f((a * 180) / Math.PI);
  const tr = `translate(${f(x)},${f(y)}) rotate(${deg})`;
  if (type === 'pinnate') {
    const k = 3 + Math.floor(rnd() * 2);
    let tint = '';
    let ink = `<path d="M0,0L${f(L)},0"/>`;
    for (let i = 1; i <= k; i++) {
      const px = (L * i) / (k + 0.6);
      const ll = W * 1.5 * (1 - i / (k + 2));
      for (const s of [-1, 1]) {
        const d = leafOutline('lance', ll, ll * 0.32);
        const r = s * 52;
        tint += `<path transform="translate(${f(px)},0) rotate(${r})" d="${d}"/>`;
        ink += `<path class="o" transform="translate(${f(px)},0) rotate(${r})" d="${d}"/>`;
      }
    }
    const d = leafOutline('lance', W * 1.2, W * 0.35);
    tint += `<path transform="translate(${f(L)},0)" d="${d}"/>`;
    ink += `<path class="o" transform="translate(${f(L)},0)" d="${d}"/>`;
    return ['', `<g transform="${tr}">${ink}</g>`];
  }
  const d = leafOutline(type, L, W);
  let veins = `<path d="M0,0L${f(L * 0.94)},0"/>`;
  const nv = type === 'blade' ? 0 : 4;
  for (let i = 1; i <= nv; i++) {
    const vx = (L * i) / (nv + 1.4);
    const w = W * profile(type, vx / L) * 0.78;
    veins += `<path class="v" d="M${f(vx)},0Q${f(vx + L * 0.06)},-${f(w * 0.5)} ${f(vx + L * 0.14)},-${f(w)}M${f(vx)},0Q${f(vx + L * 0.06)},${f(w * 0.5)} ${f(vx + L * 0.14)},${f(w)}"/>`;
  }
  // Engraver's shading: short strokes along the lower edge only.
  let hatch = '';
  const nh = Math.max(8, Math.round(L / 2.2));
  for (let i = 1; i < nh; i++) {
    const hx = (L * i) / nh;
    const w = W * profile(type, hx / L);
    if (w < 0.8) continue;
    hatch += `M${f(hx)},${f(w * 0.96)}L${f(hx + 1.4)},${f(w * 0.12)}`;
  }
  return [
    '',
    `<g transform="${tr}"><path class="o" d="${d}"/>${veins}<path class="h" d="${hatch}"/></g>`,
  ];
}

function bud(x, y, a, s) {
  const tr = `translate(${f(x)},${f(y)}) rotate(${f((a * 180) / Math.PI + 90)}) scale(${f(s)})`;
  const d = 'M0,0C-3.4,-3 -3.6,-8 0,-12C3.6,-8 3.4,-3 0,0Z';
  return [
    `<path transform="${tr}" d="${d}"/>`,
    `<g transform="${tr}"><path d="${d}"/><path class="v" d="M0,-1L0,-10M-2.6,-2L-1,-7M2.6,-2L1,-7"/></g>`,
  ];
}

function head(type, x, y, a, s, rnd) {
  let tint = '';
  let ink = '';
  const P = (px, py) => `${f(x + px)},${f(y + py)}`;
  if (type === 'umbel') {
    const n = 7 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) {
      const ang = (-160 + (140 * i) / (n - 1)) * (Math.PI / 180);
      const len = (17 + rnd() * 6) * s;
      const ex = Math.cos(ang) * len;
      const ey = Math.sin(ang) * len - 4 * s;
      ink += `<path d="M${P(0, 0)}Q${P(ex * 0.4, ey * 0.75)} ${P(ex, ey)}"/>`;
      tint += `<circle cx="${f(x + ex)}" cy="${f(y + ey)}" r="${f(3.6 * s)}"/>`;
      for (let j = 0; j < 3; j++) {
        const da = (j / 3) * Math.PI * 2 + i;
        ink += `<circle cx="${f(x + ex + Math.cos(da) * 2 * s)}" cy="${f(y + ey + Math.sin(da) * 2 * s)}" r="${f(1.1 * s)}"/>`;
      }
    }
  } else if (type === 'daisy') {
    const n = 11 + Math.floor(rnd() * 6);
    const cy = y - 9 * s;
    for (let i = 0; i < n; i++) {
      const r = (360 * i) / n;
      ink += `<ellipse transform="translate(${f(x)},${f(cy)}) rotate(${f(r)})" cx="${f(10 * s)}" cy="0" rx="${f(7 * s)}" ry="${f(2.3 * s)}"/>`;
    }
    tint += `<circle cx="${f(x)}" cy="${f(cy)}" r="${f(5.4 * s)}"/>`;
    ink += `<circle cx="${f(x)}" cy="${f(cy)}" r="${f(5.4 * s)}"/>`;
    for (let i = 0; i < 9; i++) {
      const da = i * 2.4;
      const rr = Math.sqrt(i / 9) * 4 * s;
      ink += `<circle class="dot" cx="${f(x + Math.cos(da) * rr)}" cy="${f(cy + Math.sin(da) * rr)}" r="${f(0.6 * s)}"/>`;
    }
    ink += `<path d="M${P(0, 0)}L${P(0, -4 * s)}"/>`;
  } else if (type === 'bell') {
    const side = rnd() < 0.5 ? -1 : 1;
    const ex = side * 26 * s;
    ink += `<path d="M${P(0, 0)}Q${P(side * 6 * s, -16 * s)} ${P(ex, -6 * s)}"/>`;
    const n = 3 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.6) / n;
      const bx = x + side * 26 * s * t;
      const by = y - 16 * s * 2 * t * (1 - t) - 6 * s * t * t;
      const d = `M${f(bx)},${f(by)}l0,${f(4 * s)}c${f(-4 * s)},0 ${f(-4.5 * s)},${f(5 * s)} ${f(-6 * s)},${f(10 * s)}l${f(12 * s)},0c${f(-1.5 * s)},${f(-5 * s)} ${f(-2 * s)},${f(-10 * s)} ${f(-6 * s)},${f(-10 * s)}z`;
      tint += `<path d="${d}"/>`;
      ink += `<path d="${d}"/><path class="v" d="M${f(bx)},${f(by + 6 * s)}L${f(bx)},${f(by + 13 * s)}"/>`;
    }
  } else if (type === 'spike') {
    const n = 9;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    ink += `<path d="M${P(0, 0)}L${P(dx * 44 * s, dy * 44 * s)}"/>`;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const px = x + dx * 44 * s * t;
      const py = y + dy * 44 * s * t;
      const sz = (1 - t * 0.55) * s;
      for (const side of [-1, 1]) {
        const r = (a * 180) / Math.PI + side * 38;
        const e = `<ellipse transform="translate(${f(px)},${f(py)}) rotate(${f(r)})" cx="${f(4 * sz)}" cy="0" rx="${f(4.2 * sz)}" ry="${f(2.2 * sz)}"/>`;
        tint += e;
        ink += e;
      }
    }
  } else if (type === 'fruit') {
    // Seed capsules, upright on short stalks, ribbed like a poppy head.
    const n = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 11 * s;
      const cx = x + off;
      const ry = (8.5 + rnd() * 2) * s;
      const rx = ry * 0.62;
      const cy = y - (i === Math.floor(n / 2) ? 14 : 8) * s;
      ink += `<path d="M${P(0, 0)}Q${f(cx)},${f(y - 1)} ${f(cx)},${f(cy + ry)}"/>`;
      const cap = `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}"/>`;
      tint += cap;
      ink += cap;
      ink += `<path class="v" d="M${f(cx)},${f(cy - ry)}L${f(cx)},${f(cy + ry)}M${f(cx - rx * 0.5)},${f(cy - ry * 0.85)}Q${f(cx - rx * 0.75)},${f(cy)} ${f(cx - rx * 0.5)},${f(cy + ry * 0.85)}M${f(cx + rx * 0.5)},${f(cy - ry * 0.85)}Q${f(cx + rx * 0.75)},${f(cy)} ${f(cx + rx * 0.5)},${f(cy + ry * 0.85)}"/>`;
      ink += `<path d="M${f(cx - rx * 0.8)},${f(cy - ry - 1.5 * s)}L${f(cx)},${f(cy - ry + 1)}L${f(cx + rx * 0.8)},${f(cy - ry - 1.5 * s)}"/>`;
    }
  } else {
    // An ear of grain: straight on from the stem, spikelets with long awns.
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const len = 34 * s;
    ink += `<path d="M${P(0, 0)}L${P(dx * len, dy * len)}"/>`;
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.7) / 8.5;
      const px = x + dx * len * t;
      const py = y + dy * len * t;
      for (const k of [-1, 1]) {
        const r = (a * 180) / Math.PI + k * 24;
        const e = `<ellipse transform="translate(${f(px)},${f(py)}) rotate(${f(r)})" cx="${f(3 * s)}" cy="0" rx="${f(3.4 * s)}" ry="${f(1.5 * s)}"/>`;
        tint += e;
        ink += e + `<path class="v" transform="translate(${f(px)},${f(py)}) rotate(${f(r - k * 8)})" d="M${f(6.2 * s)},0l${f(9 * s)},0"/>`;
      }
    }
  }
  return [tint, ink];
}

/**
 * Build the plant. Returns { svg, marks } where marks hold the points that the
 * plate's callouts point at: leaves (mvp), buds (extensions), root tips (integrations).
 */
export function drawPlant(idea, opts = {}) {
  const rnd = seeded(idea.id);
  const fam = seeded(idea.domain);
  // A family has two leaf forms; the specimen takes one of them.
  const leafType = opts.leafType || LEAVES[Math.floor(rnd() * LEAVES.length)];
  const headType = opts.headType || HEADS[Math.floor(rnd() * HEADS.length)];
  const H = HEIGHT[idea.size] || 150;
  const sc = idea.size === 'S' ? 0.82 : idea.size === 'L' ? 1.08 : 0.95;
  const mvp = idea.mvp || [];
  const ext = idea.extensions || [];
  const integ = idea.integrations || [];

  const sway1 = (rnd() - 0.5) * 48;
  const sway2 = (rnd() - 0.5) * 40;
  const P0 = [CX, GROUND];
  const P1 = [CX + sway1, GROUND - H * 0.55];
  const P2 = [CX + sway2, GROUND - H];
  const pt = (t) => [
    (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0],
    (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1],
  ];
  const ang = (t) => Math.atan2(
    2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]),
    2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]),
  );

  let tint = '';
  let tint2 = '';
  let ink = '';
  const marks = { leaves: [], buds: [], roots: [], stalks: [], top: null };
  const stems = [];
  // An engraved stem swells at the base and thins to the tip: drawn as a filled outline.
  const taper = (q, w0, w1) => {
    const L = [];
    const R = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const x = (1 - t) ** 2 * q[0][0] + 2 * (1 - t) * t * q[1][0] + t * t * q[2][0];
      const y = (1 - t) ** 2 * q[0][1] + 2 * (1 - t) * t * q[1][1] + t * t * q[2][1];
      const dx = 2 * (1 - t) * (q[1][0] - q[0][0]) + 2 * t * (q[2][0] - q[1][0]);
      const dy = 2 * (1 - t) * (q[1][1] - q[0][1]) + 2 * t * (q[2][1] - q[1][1]);
      const d = Math.hypot(dx, dy) || 1;
      const w = (w0 + (w1 - w0) * t) / 2;
      L.push(`${f(x - (dy / d) * w)},${f(y + (dx / d) * w)}`);
      R.unshift(`${f(x + (dy / d) * w)},${f(y - (dx / d) * w)}`);
    }
    return `<path class="taper" d="M${L.join('L')}L${R.join('L')}Z"/>`;
  };
  stems.push(taper([P0, P1, P2], 2.6, 0.7));

  // One stalk from the base per pair of hands: a team of 3 grows 3 stalks.
  const team = Math.max(1, Math.min(4, Number(idea.team) || 1));
  for (let k = 1; k < team; k++) {
    const side = k % 2 ? 1 : -1;
    const h = H * (0.55 - 0.08 * k) + rnd() * 8;
    const q = [[CX + side * 2, GROUND], [CX + side * (10 + 6 * k), GROUND - h * 0.5], [CX + side * (18 + 9 * k), GROUND - h]];
    stems.push(taper(q, 1.8, 0.5));
    const qa = Math.atan2(q[2][1] - q[1][1], q[2][0] - q[1][0]);
    for (const tt of [0.45, 0.75]) {
      const qx = (1 - tt) ** 2 * q[0][0] + 2 * (1 - tt) * tt * q[1][0] + tt * tt * q[2][0];
      const qy = (1 - tt) ** 2 * q[0][1] + 2 * (1 - tt) * tt * q[1][1] + tt * tt * q[2][1];
      const la = qa + (tt === 0.45 ? 1 : -1) * side * 1.0;
      stems.push(leaf(leafType === 'pinnate' ? 'lance' : leafType, qx, qy, la, 16 * sc, (leafType === 'blade' ? 3 : 5.5) * sc, rnd)[1]);
    }
    marks.stalks.push([q[1][0] + side * 2, q[1][1]]);
    const hh = head(headType, q[2][0], q[2][1], qa, sc * 0.62, rnd);
    tint2 += hh[0];
    stems.push(hh[1]);
  }
  ink += stems.join('');
  const add = (pair, second) => { if (second) tint2 += pair[0]; else tint += pair[0]; ink += pair[1]; };

  if (idea.size === 'S') {
    for (const s of [-1, 1]) add(leaf('ovate', CX + sway1 * 0.04, GROUND - 6, -Math.PI / 2 + s * 1.25, 13, 6, rnd));
  }

  const baseL = (leafType === 'blade' ? 46 : leafType === 'pinnate' ? 34 : 30) * sc;
  const baseW = (leafType === 'blade' ? 4.2 : leafType === 'lance' ? 7 : 10) * sc;
  const n = Math.max(1, mvp.length);
  // Some specimens carry their leaves in opposite pairs, the rest alternate.
  const paired = n > 3 && rnd() < 0.4;
  const steps = paired ? Math.ceil(n / 2) : n;
  for (let i = 0; i < n; i++) {
    const k = paired ? Math.floor(i / 2) : i;
    const t = 0.16 + (0.62 * k) / Math.max(1, steps - 1);
    const [x, y] = pt(t);
    const side = i % 2 ? 1 : -1;
    const a = ang(t) + side * (0.95 + rnd() * 0.35);
    const L = baseL * (1 - 0.3 * t) * (0.9 + rnd() * 0.2);
    const W = baseW * (0.9 + rnd() * 0.2);
    const px = x + Math.cos(a) * 4;
    const py = y + Math.sin(a) * 4;
    ink += `<path d="M${f(x)},${f(y)}L${f(px)},${f(py)}"/>`;
    add(leaf(leafType, px, py, a, L, W, rnd));
    marks.leaves.push([px + Math.cos(a) * L * 0.62, py + Math.sin(a) * L * 0.62]);
  }

  const m = ext.length;
  const branchLen = (idea.size === 'S' ? 30 : idea.size === 'M' ? 42 : 54);
  for (let i = 0; i < m; i++) {
    const t = 0.3 + (0.5 * (i + 0.5)) / Math.max(1, m);
    const [x, y] = pt(t);
    const side = i % 2 ? -1 : 1;
    const a0 = ang(t) + side * 0.62;
    const len = branchLen * (1 - 0.25 * t) * (0.9 + rnd() * 0.2);
    const cx = x + Math.cos(a0) * len * 0.6;
    const cy = y + Math.sin(a0) * len * 0.6;
    const ea = a0 - side * 0.35;
    const ex = cx + Math.cos(ea) * len * 0.45;
    const ey = cy + Math.sin(ea) * len * 0.45;
    ink += taper([[x, y], [cx, cy], [ex, ey]], 1.5, 0.5);
    const la = a0 + side * 0.9;
    add(leaf(leafType === 'pinnate' ? 'lance' : leafType, cx, cy, la, baseL * 0.45, baseW * 0.6, rnd));
    add(bud(ex, ey, ea, 0.85 * sc), true);
    marks.buds.push([ex + Math.cos(ea) * 9 * sc, ey + Math.sin(ea) * 9 * sc]);
  }

  const top = pt(1);
  marks.top = top;
  const [ht, hi] = head(headType, top[0], top[1], ang(1), sc, rnd);
  tint2 += ht;
  ink += hi;

  // Ground line, engraved as a rule with short ticks under it.
  let ground = `<path d="M${CX - 52},${GROUND}L${CX + 52},${GROUND}"/>`;
  let ticks = '';
  for (let x = CX - 48; x <= CX + 46; x += 6) ticks += `M${x},${GROUND + 2}l-3,4`;
  ground += `<path class="h" d="${ticks}"/>`;

  // Roots: a taproot, then one lateral root per integration.
  let roots = `<path d="M${CX},${GROUND}Q${CX + 2},${GROUND + 22} ${CX - 1},${GROUND + 44}"/>`;
  const k = integ.length;
  for (let i = 0; i < k; i++) {
    const side = i % 2 ? 1 : -1;
    const sy = GROUND + 6 + i * 6;
    const ex = CX + side * (26 + rnd() * 14 + i * 3);
    const ey = sy + 22 + rnd() * 14;
    roots += `<path d="M${CX},${sy}Q${f(CX + side * 12)},${f(sy + 2)} ${f(ex)},${f(ey)}"/>`;
    for (let j = 1; j <= 3; j++) {
      const tt = j / 4;
      const rx = CX + (ex - CX) * tt;
      const ry = sy + (ey - sy) * tt * tt + 2;
      roots += `<path class="v" d="M${f(rx)},${f(ry)}l${f(side * 3)},${f(5 + j)}"/>`;
    }
    marks.roots.push([ex, ey]);
  }

  const cls = opts.className ? ` class="${opts.className}"` : '';
  // Every thumbnail uses the same frame and ground line, so height compares
  // across a shelf: a one-week seedling stands short beside a one-month plant.
  const vb = opts.viewBox || '22 20 176 260';
  const svg = `<svg${cls} viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">`
    + `<g class="tint">${tint}</g><g class="tint2">${tint2}</g>`
    + `<g class="ink">${ink}${ground}<g class="root">${roots}</g></g>`
    + (opts.extra ? opts.extra(marks) : '')
    + '</svg>';
  return { svg, marks, leafType, headType };
}
