// Renders the `demo` object of an idea (docs/CONTRACT.md) inside a phone,
// desktop or terminal frame, and plays it as an animated walkthrough.

const SVG_NS = 'http://www.w3.org/2000/svg';

// Categorical order is fixed: a slice keeps its color whatever the other slices are.
const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

const FRAME_SIZE = {
  phone: { w: 320, h: 620 },
  desktop: { w: 760, h: 500 },
  terminal: { w: 720, h: 440 },
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c);
  }
  return el;
}

function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v !== null && v !== undefined) el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c) el.append(c);
  return el;
}

const str = (v) => (v === null || v === undefined ? '' : String(v));
const arr = (v) => (Array.isArray(v) ? v : []);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const fmt = (n) => (Math.abs(n) >= 1000 ? n.toLocaleString('he-IL') : String(Math.round(n * 100) / 100));

// Small seeded generator, so the same map always gets the same streets.
function seeded(seedText) {
  let a = 2166136261;
  for (const ch of seedText) a = Math.imul(a ^ ch.codePointAt(0), 16777619);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ components
   Each builder returns { el, prep, play }.
   prep() puts the element in its "before" state. play(ctx) animates it to the
   final state. Without prep/play the element already shows the final state. */

function fade(el) {
  return {
    el,
    prep() { el.classList.add('d-pre'); },
    async play(ctx) { el.classList.remove('d-pre'); await ctx.wait(240); },
  };
}

function stagger(el, items, gap) {
  return {
    el,
    prep() { items.forEach((i) => i.classList.add('d-pre')); },
    async play(ctx) {
      for (const item of items) {
        item.classList.remove('d-pre');
        ctx.reveal(item);
        await ctx.wait(gap);
      }
      await ctx.wait(160);
    },
  };
}

async function typeInto(node, text, ctx, budget = 1500) {
  const chars = Array.from(text);
  const delay = Math.max(18, Math.min(70, budget / Math.max(chars.length, 1)));
  node.textContent = '';
  for (const ch of chars) {
    node.textContent += ch;
    await ctx.wait(delay);
  }
}

let graphCount = 0;

const builders = {
  header: (c) => fade(h('h3', { class: 'd-header', text: str(c.t) })),

  text: (c) => fade(h('p', { class: 'd-text', text: str(c.t) })),

  input(c) {
    const value = h('span', { class: 'd-input-value', text: str(c.v) });
    const caret = h('span', { class: 'd-caret', 'aria-hidden': 'true' });
    const el = h('div', { class: 'd-input' },
      h('span', { class: 'd-input-label', text: str(c.p) }),
      h('div', { class: 'd-input-box' }, value, caret));
    return {
      el,
      prep() { el.classList.add('d-pre'); value.textContent = ''; },
      async play(ctx) {
        el.classList.remove('d-pre');
        await ctx.wait(260);
        el.classList.add('d-typing');
        await typeInto(value, str(c.v), ctx);
        await ctx.wait(260);
        el.classList.remove('d-typing');
      },
    };
  },

  button: (c) => fade(h('div', { class: 'd-button', 'data-demo-button': '', text: str(c.t) })),

  list(c) {
    const items = arr(c.items).map((t) => h('li', { text: str(t) }));
    return stagger(h('ul', { class: 'd-list' }, items), items, 110);
  },

  card: (c) => fade(h('div', { class: 'd-card' },
    h('div', { class: 'd-card-title', text: str(c.t) }),
    c.s ? h('div', { class: 'd-card-sub', text: str(c.s) }) : null)),

  stat: (c) => fade(h('div', { class: 'd-stat' },
    h('div', { class: 'd-stat-value', text: str(c.v) }),
    h('div', { class: 'd-stat-label', text: str(c.l) }))),

  chart(c) {
    const labels = arr(c.labels).map(str);
    const data = arr(c.data).map(num);
    const n = Math.min(labels.length, data.length);
    let el;
    if (c.kind === 'pie') el = pieChart(labels.slice(0, n), data.slice(0, n));
    else if (c.kind === 'line') el = lineChart(labels.slice(0, n), data.slice(0, n));
    else el = barChart(labels.slice(0, n), data.slice(0, n));
    return {
      el,
      prep() { el.classList.add('d-chart-pre'); },
      async play(ctx) {
        await ctx.wait(60);
        el.classList.remove('d-chart-pre');
        await ctx.wait(1000);
      },
    };
  },

  table(c) {
    const rows = arr(c.rows).map((r) => h('tr', {}, arr(r).map((cell) => h('td', { text: str(cell) }))));
    const el = h('div', { class: 'd-table-wrap' },
      h('table', { class: 'd-table' },
        h('thead', {}, h('tr', {}, arr(c.cols).map((t) => h('th', { text: str(t) })))),
        h('tbody', {}, rows)));
    return stagger(el, rows, 120);
  },

  chat(c) {
    const msgs = arr(c.msgs).map((m) => h('div', {
      class: `d-msg d-msg-${m.from === 'user' ? 'user' : 'bot'}`, text: str(m.t),
    }));
    const el = h('div', { class: 'd-chat' }, msgs);
    return {
      el,
      prep() { msgs.forEach((m) => m.classList.add('d-pre')); },
      async play(ctx) {
        for (const m of msgs) {
          const text = m.textContent;
          if (m.classList.contains('d-msg-bot')) {
            // The bot "thinks" first: three dots, then the answer.
            m.textContent = '···';
            m.classList.add('d-msg-wait');
            m.classList.remove('d-pre');
            ctx.reveal(m);
            await ctx.wait(520);
            m.classList.remove('d-msg-wait');
            m.textContent = text;
          } else {
            m.classList.remove('d-pre');
          }
          ctx.reveal(m);
          await ctx.wait(620);
        }
      },
    };
  },

  code(c) {
    const lines = arr(c.lines).map((t, i) => h('div', { class: 'd-code-line' },
      h('span', { class: 'd-code-no', 'aria-hidden': 'true', text: String(i + 1) }),
      h('span', { class: 'd-code-text', text: str(t) || ' ' })));
    const el = h('div', { class: 'd-code', dir: 'ltr' },
      c.lang ? h('div', { class: 'd-code-lang', text: str(c.lang) }) : null,
      h('div', { class: 'd-code-body' }, lines));
    return stagger(el, lines, 90);
  },

  term(c) {
    const texts = arr(c.lines).map(str);
    const lines = texts.map((t) => h('div', {
      class: `d-term-line${t.startsWith('$') ? ' d-term-cmd' : ''}`, text: t || ' ',
    }));
    const el = h('div', { class: 'd-term' }, lines);
    return {
      el,
      prep() { lines.forEach((l) => l.classList.add('d-pre')); },
      async play(ctx) {
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          ctx.reveal(line);
          if (texts[i].startsWith('$')) {
            line.textContent = '$ ';
            line.classList.remove('d-pre');
            line.classList.add('d-term-typing');
            const typed = document.createTextNode('');
            line.append(typed);
            const chars = Array.from(texts[i].slice(1).trimStart());
            const delay = Math.max(16, Math.min(55, 1300 / Math.max(chars.length, 1)));
            for (const ch of chars) { typed.data += ch; await ctx.wait(delay); }
            await ctx.wait(320);
            line.classList.remove('d-term-typing');
          } else {
            line.classList.remove('d-pre');
            await ctx.wait(190);
          }
        }
        await ctx.wait(200);
      },
    };
  },

  progress(c) {
    const v = Math.max(0, Math.min(100, num(c.v)));
    const fill = h('div', { class: 'd-progress-fill', style: `width:${v}%` });
    const el = h('div', { class: 'd-progress' },
      h('div', { class: 'd-progress-top' },
        h('span', { text: str(c.l) }),
        h('span', { class: 'd-progress-num', text: `${v}%` })),
      h('div', { class: 'd-progress-track', role: 'img', 'aria-label': `${str(c.l)}: ${v}%` }, fill));
    return {
      el,
      prep() { el.classList.add('d-pre'); fill.style.width = '0%'; },
      async play(ctx) {
        el.classList.remove('d-pre');
        await ctx.wait(200);
        fill.style.width = `${v}%`;
        await ctx.wait(800);
      },
    };
  },

  timeline(c) {
    const items = arr(c.items).map((i) => h('li', {},
      h('span', { class: 'd-tl-title', text: str(i && i.t) }),
      i && i.s ? h('span', { class: 'd-tl-sub', text: str(i.s) }) : null));
    return stagger(h('ol', { class: 'd-timeline' }, items), items, 260);
  },

  kanban(c) {
    const cards = [];
    const cols = arr(c.cols).map((col) => {
      const items = arr(col && col.items).map((t) => h('div', { class: 'd-kb-card', text: str(t) }));
      cards.push(...items);
      return h('div', { class: 'd-kb-col' },
        h('div', { class: 'd-kb-title' },
          h('span', { text: str(col && col.t) }),
          h('span', { class: 'd-kb-count', text: String(items.length) })),
        items);
    });
    return stagger(h('div', { class: 'd-kanban' }, cols), cards, 150);
  },

  map(c) {
    const pins = arr(c.pins).filter((p) => p && typeof p === 'object');
    const W = 300, H = 170;
    const rand = seeded(pins.map((p) => str(p.l)).join('|') || 'map');
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'd-map-svg', role: 'img',
      'aria-label': `מפה עם ${pins.length} נקודות: ${pins.map((p) => str(p.l)).filter(Boolean).join(', ')}` });
    svg.append(s('rect', { width: W, height: H, class: 'd-map-land' }));
    // One park, one stream and a loose street grid make it read as a map.
    const px = 30 + rand() * 180, py = 20 + rand() * 90;
    svg.append(s('rect', { x: px, y: py, width: 50 + rand() * 40, height: 34 + rand() * 26, rx: 8, class: 'd-map-park' }));
    const wy = 20 + rand() * 130;
    svg.append(s('path', { class: 'd-map-water',
      d: `M0 ${wy} C ${W * 0.3} ${wy - 26 + rand() * 52}, ${W * 0.6} ${wy - 26 + rand() * 52}, ${W} ${wy - 16 + rand() * 32}` }));
    for (let i = 0; i < 4; i++) {
      const y = 18 + i * 42 + rand() * 16;
      svg.append(s('path', { class: 'd-map-road', d: `M0 ${y} L${W} ${y + (rand() - 0.5) * 30}` }));
    }
    for (let i = 0; i < 5; i++) {
      const x = 22 + i * 62 + rand() * 20;
      svg.append(s('path', { class: 'd-map-road', d: `M${x} 0 L${x + (rand() - 0.5) * 36} ${H}` }));
    }
    const pinEls = pins.map((p) => {
      const x = 12 + (Math.max(0, Math.min(100, num(p.x))) / 100) * (W - 24);
      const y = 22 + (Math.max(0, Math.min(100, num(p.y))) / 100) * (H - 44);
      const label = str(p.l);
      const g = s('g', { class: 'd-map-pin', transform: `translate(${x} ${y})` });
      const inner = s('g', { class: 'd-map-pin-in' },
        s('path', { d: 'M0 0 C -9 -11 -8 -20 0 -20 C 8 -20 9 -11 0 0 Z', class: 'd-map-pin-shape' }),
        s('circle', { cx: 0, cy: -13, r: 2.6, class: 'd-map-pin-dot' }));
      if (label) {
        const tx = Math.max(-x + 44, Math.min(W - x - 44, 0));
        const t = s('text', { x: tx, y: 12, 'text-anchor': 'middle', class: 'd-map-label', direction: 'rtl' });
        t.textContent = label;
        inner.append(t);
      }
      g.append(inner);
      return g;
    });
    svg.append(...pinEls);
    return stagger(h('div', { class: 'd-map' }, svg), pinEls, 260);
  },

  graph(c) {
    const nodes = arr(c.nodes).map(str);
    const n = nodes.length;
    const W = 340, H = n > 4 ? 210 : 150;
    const pos = nodes.map((label, i) => {
      const hw = Math.min(64, Math.max(24, Array.from(label).length * 3.4 + 12));
      if (n === 1) return { x: W / 2, y: H / 2, hw };
      const ang = -Math.PI / 2 - (2 * Math.PI * i) / n;   // counter-clockwise suits RTL reading
      return { x: W / 2 + (W / 2 - 68) * Math.cos(ang), y: H / 2 + (H / 2 - 22) * Math.sin(ang), hw };
    });
    const hh = 12;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'd-graph-svg', role: 'img',
      'aria-label': `גרף: ${nodes.join(', ')}` });
    // Each graph owns its marker: a marker inside a hidden view would not draw.
    const arrowId = `d-arrow-${++graphCount}`;
    svg.append(s('defs', {}, s('marker', { id: arrowId, viewBox: '0 0 10 10', refX: 9, refY: 5,
      markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
      s('path', { d: 'M0 1 L9 5 L0 9 Z', class: 'd-graph-arrow' }))));
    const edgeEls = [];
    for (const e of arr(c.edges)) {
      const a = pos[e && e[0]], b = pos[e && e[1]];
      if (!a || !b || a === b) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      // Stop the line at each node's box edge, so the arrow head stays visible.
      const cut = (p) => Math.min(Math.abs(dx) > 0.01 ? (p.hw + 3) / (Math.abs(dx) / len) : Infinity,
        Math.abs(dy) > 0.01 ? (hh + 3) / (Math.abs(dy) / len) : Infinity);
      const ca = cut(a), cb = cut(b);
      if (ca + cb >= len) continue;
      const line = s('line', {
        x1: a.x + (dx / len) * ca, y1: a.y + (dy / len) * ca,
        x2: b.x - (dx / len) * cb, y2: b.y - (dy / len) * cb,
        class: 'd-graph-edge', 'marker-end': `url(#${arrowId})`,
      });
      edgeEls.push(line);
      svg.append(line);
    }
    const nodeEls = nodes.map((label, i) => {
      const p = pos[i];
      const t = s('text', { x: p.x, y: p.y + 3.5, 'text-anchor': 'middle', class: 'd-graph-label', direction: 'rtl' });
      t.textContent = label;
      const g = s('g', { class: 'd-graph-node' },
        s('rect', { x: p.x - p.hw, y: p.y - hh, width: p.hw * 2, height: hh * 2, rx: hh }), t);
      svg.append(g);
      return g;
    });
    return stagger(h('div', { class: 'd-graph' }, svg), [...nodeEls, ...edgeEls], 150);
  },

  grid(c) {
    const w = Math.max(1, Math.min(40, Math.floor(num(c.w)) || 1));
    const hgt = Math.max(1, Math.min(40, Math.floor(num(c.h)) || 1));
    const cells = str(c.cells).padEnd(w * hgt, '.').slice(0, w * hgt);
    const names = { '.': 'empty', '#': 'full', o: 'o', x: 'x' };
    const rows = [];
    for (let y = 0; y < hgt; y++) {
      const row = h('div', { class: 'd-grid-row' });
      for (let x = 0; x < w; x++) {
        row.append(h('span', { class: `d-cell d-cell-${names[cells[y * w + x]] || 'empty'}` }));
      }
      rows.push(row);
    }
    // The grid is a picture of a board, so it is not mirrored in RTL.
    const el = h('div', { class: 'd-grid', dir: 'ltr', role: 'img', 'aria-label': `לוח ${w} על ${hgt}`,
      style: `--w:${w}` }, rows);
    return stagger(el, rows, Math.max(30, Math.min(90, 600 / hgt)));
  },

  tags(c) {
    const items = arr(c.items).map((t) => h('span', { class: 'd-tag', text: str(t) }));
    return stagger(h('div', { class: 'd-tags' }, items), items, 90);
  },
};

/* ------------------------------------------------------------------ charts */

function chartLabels(labels) {
  return h('div', { class: 'd-chart-labels', dir: 'ltr', style: `--n:${labels.length}` },
    labels.map((l) => h('span', { text: l, title: l })));
}

function barChart(labels, data) {
  const W = 300, H = 120, top = 16;
  const n = data.length || 1;
  const max = Math.max(...data, 0) || 1;
  const step = W / n;
  const bw = Math.min(step - 2, 40);          // keeps a 2px gap between neighbors
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'd-chart-svg', role: 'img',
    'aria-label': `תרשים עמודות: ${labels.map((l, i) => `${l} ${fmt(data[i])}`).join(', ')}` });
  const labelAll = n <= 6;
  const iMax = data.indexOf(Math.max(...data));
  data.forEach((v, i) => {
    const bh = Math.max(1, (Math.max(v, 0) / max) * (H - top - 1));
    const cx = (i + 0.5) * step;              // values run left to right, as charts do in Hebrew too
    const r = Math.min(4, bw / 2, bh);
    const x0 = cx - bw / 2, y0 = H - 1 - bh;
    const bar = s('path', { class: 'd-bar',
      d: `M${x0} ${H - 1} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0} H${x0 + bw - r} Q${x0 + bw} ${y0} ${x0 + bw} ${y0 + r} V${H - 1} Z` });
    const tip = s('title', {});
    tip.textContent = `${labels[i]}: ${fmt(v)}`;
    bar.append(tip);
    svg.append(bar);
    if (labelAll || i === iMax) {
      const t = s('text', { x: cx, y: y0 - 4, 'text-anchor': 'middle', class: 'd-chart-value' });
      t.textContent = fmt(v);
      svg.append(t);
    }
  });
  svg.append(s('line', { x1: 0, x2: W, y1: H - 0.5, y2: H - 0.5, class: 'd-axis' }));
  return h('div', { class: 'd-chart d-chart-bar' }, svg, chartLabels(labels));
}

function lineChart(labels, data) {
  const W = 300, H = 120, top = 18, bottom = 6;
  const n = data.length || 1;
  const max = Math.max(...data), min = Math.min(...data, 0);
  const span = max - min || 1;
  const step = W / n;
  const pts = data.map((v, i) => [(i + 0.5) * step, top + (1 - (v - min) / span) * (H - top - bottom)]);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'd-chart-svg', role: 'img',
    'aria-label': `תרשים קו: ${labels.map((l, i) => `${l} ${fmt(data[i])}`).join(', ')}` });
  for (let g = 0; g < 3; g++) {
    const y = top + (g / 2) * (H - top - bottom);
    svg.append(s('line', { x1: 0, x2: W, y1: y, y2: y, class: 'd-gridline' }));
  }
  svg.append(s('polyline', { points: pts.map((p) => p.join(',')).join(' '), class: 'd-line', pathLength: 1 }));
  pts.forEach((p, i) => {
    const dot = s('circle', { cx: p[0], cy: p[1], r: 4, class: 'd-dot' });
    const tip = s('title', {});
    tip.textContent = `${labels[i]}: ${fmt(data[i])}`;
    dot.append(tip);
    svg.append(dot);
  });
  if (pts.length) {
    const last = pts[pts.length - 1];
    const t = s('text', { x: Math.min(last[0], W - 14), y: last[1] - 8, 'text-anchor': 'middle', class: 'd-chart-value' });
    t.textContent = fmt(data[data.length - 1]);
    svg.append(t);
  }
  return h('div', { class: 'd-chart d-chart-line' }, svg, chartLabels(labels));
}

function pieChart(labels, data) {
  let slices = labels.map((l, i) => ({ l, v: Math.max(0, data[i]) }));
  if (slices.length > SERIES.length) {
    // More slices than colors: the smallest ones become one "other" slice.
    const sorted = [...slices].sort((a, b) => b.v - a.v);
    const keep = new Set(sorted.slice(0, SERIES.length - 1));
    const rest = slices.filter((x) => !keep.has(x)).reduce((sum, x) => sum + x.v, 0);
    slices = [...slices.filter((x) => keep.has(x)), { l: 'אחר', v: rest }];
  }
  const total = slices.reduce((sum, x) => sum + x.v, 0) || 1;
  const R = 50, C = 54;
  const svg = s('svg', { viewBox: '0 0 108 108', class: 'd-pie-svg', role: 'img',
    'aria-label': `תרשים עוגה: ${slices.map((x) => `${x.l} ${Math.round((x.v / total) * 100)}%`).join(', ')}` });
  let a0 = -Math.PI / 2;
  slices.forEach((x, i) => {
    const frac = x.v / total;
    const a1 = a0 + frac * 2 * Math.PI;
    let shape;
    if (frac > 0.999) shape = s('circle', { cx: C, cy: C, r: R });
    else {
      shape = s('path', { d: `M${C} ${C} L${C + R * Math.cos(a0)} ${C + R * Math.sin(a0)} A${R} ${R} 0 ${frac > 0.5 ? 1 : 0} 1 ${C + R * Math.cos(a1)} ${C + R * Math.sin(a1)} Z` });
    }
    shape.setAttribute('class', 'd-slice');
    shape.setAttribute('fill', SERIES[i]);
    shape.style.setProperty('--i', i);
    const tip = s('title', {});
    tip.textContent = `${x.l}: ${fmt(x.v)} (${Math.round(frac * 100)}%)`;
    shape.append(tip);
    svg.append(shape);
    a0 = a1;
  });
  const legend = h('ul', { class: 'd-legend' }, slices.map((x, i) => h('li', {},
    h('span', { class: 'd-swatch', style: `background:${SERIES[i]}` }),
    h('span', { class: 'd-legend-label', text: x.l }),
    h('span', { class: 'd-legend-value', text: `${Math.round((x.v / total) * 100)}%` }))));
  return h('div', { class: 'd-chart d-chart-pie' }, svg, legend);
}

/* ------------------------------------------------------------------ frames */

function buildScreen(screen) {
  const parts = [];
  for (const c of arr(screen && screen.components)) {
    const make = c && builders[c.k];
    if (!make) continue;                       // unknown kinds are skipped, never fatal
    try { parts.push(make(c)); } catch { /* one bad component must not hide the rest */ }
  }
  return parts;
}

function buildFrame(frameName) {
  const kind = FRAME_SIZE[frameName] ? frameName : 'phone';
  const title = h('span', { class: 'frame-title' });
  const content = h('div', { class: 'frame-content' });
  const viewport = h('div', { class: 'frame-viewport' }, content);
  let chrome;
  if (kind === 'phone') {
    chrome = [
      h('div', { class: 'frame-status', 'aria-hidden': 'true' },
        h('span', { text: '9:41' }), h('span', { class: 'frame-notch' }), h('span', { class: 'frame-battery' })),
      h('div', { class: 'frame-appbar' }, title),
    ];
  } else {
    chrome = [h('div', { class: 'frame-bar' },
      h('span', { class: 'frame-dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), title)];
  }
  const el = h('div', { class: `frame frame-${kind}` }, chrome, viewport);
  const size = FRAME_SIZE[kind];
  el.style.width = `${size.w}px`;
  el.style.height = `${size.h}px`;
  return { el, kind, size, title, viewport, content };
}

// A frame has a fixed logical size and is scaled to its stage, so a demo looks
// the same in a card thumbnail, on a phone and on a wide screen.
const stages = new WeakMap();
const resizer = new ResizeObserver((entries) => {
  for (const e of entries) {
    const fit = stages.get(e.target);
    if (fit) fit();
  }
});

function fitStage(stage, frame, mode) {
  const fit = () => {
    const sw = stage.clientWidth;
    if (!sw) return;
    let scale, left, topPx = 0;
    if (mode === 'thumb') {
      // Card thumbnails show the top of the frame and crop the rest.
      // A wide frame is enlarged and cropped to the corner where its text starts.
      scale = frame.kind === 'phone' ? (sw * 0.56) / frame.size.w : (sw - 12) / (frame.size.w * 0.66);
      topPx = 10;
      if (frame.kind !== 'phone') {
        left = frame.kind === 'terminal' ? 12 : sw - 12 - frame.size.w * scale;
        frame.el.style.transform = `translate(${left}px, ${topPx}px) scale(${scale})`;
        return;
      }
    } else if (mode === 'cover') {
      // Fills the stage and crops; anchored at the top and at the start (right) edge, where RTL content begins.
      const sh = stage.clientHeight;
      if (!sh) return;
      scale = Math.max(sw / frame.size.w, sh / frame.size.h);
      left = sw - frame.size.w * scale;
      frame.el.style.transform = `translate(${left}px, 0px) scale(${scale})`;
      return;
    } else if (mode === 'contain') {
      // Wall tiles: the frame keeps its full size and fits inside the stage box.
      const sh = stage.clientHeight;
      if (!sh) return;
      scale = Math.min(sw / frame.size.w, sh / frame.size.h);
      left = (sw - frame.size.w * scale) / 2;
      topPx = (sh - frame.size.h * scale) / 2;
      frame.el.style.transform = `translate(${left}px, ${topPx}px) scale(${scale})`;
      return;
    } else {
      // On a narrow stage a wide frame gets a smaller logical size, so its text stays readable.
      const compact = frame.kind !== 'phone' && sw < 600;
      const w = compact ? 440 : frame.size.w;
      const hgt = compact ? 430 : frame.size.h;
      frame.el.style.width = `${w}px`;
      frame.el.style.height = `${hgt}px`;
      frame.el.classList.toggle('frame-compact', compact);
      scale = Math.min(1, sw / w);
      stage.style.height = `${Math.round(hgt * scale)}px`;
      left = (sw - w * scale) / 2;
      frame.el.style.transform = `translate(${left}px, 0px) scale(${scale})`;
      return;
    }
    left = (sw - frame.size.w * scale) / 2;
    frame.el.style.transform = `translate(${left}px, ${topPx}px) scale(${scale})`;
  };
  stages.set(stage, fit);
  resizer.observe(stage);
  fit();
}

/** Draw a static, non-interactive picture of one screen (used on catalog cards). */
export function renderThumb(stage, thumb) {
  const frame = buildFrame(thumb && thumb.frame);
  const screen = (thumb && thumb.screen) || {};
  frame.title.textContent = str(screen.title);
  frame.content.append(...buildScreen(screen).map((p) => p.el));
  stage.classList.add('demo-stage', 'demo-stage-thumb');
  stage.setAttribute('aria-hidden', 'true');
  stage.replaceChildren(frame.el);
  fitStage(stage, frame, 'thumb');
}

const CANCELLED = Symbol('cancelled');

/** Mount the demo player in `root`. Returns { destroy }. */
export function mountDemo(root, demo, opts = {}) {
  const screens = arr(demo && demo.screens);
  const frame = buildFrame(demo && demo.frame);
  const stage = h('div', { class: 'demo-stage' }, frame.el);
  const cursor = h('span', { class: 'd-cursor', 'aria-hidden': 'true' });

  const playBtn = h('button', { type: 'button', class: 'btn btn-accent demo-play' });
  const prevBtn = h('button', { type: 'button', class: 'btn demo-step', text: 'הקודם' });
  const nextBtn = h('button', { type: 'button', class: 'btn demo-step', text: 'הבא' });
  const dots = h('div', { class: 'demo-dots' });
  const caption = h('p', { class: 'demo-caption', 'aria-live': 'polite' });
  const controls = h('div', { class: 'demo-controls' }, playBtn, prevBtn, dots, nextBtn);
  const dotBtns = screens.map((sc, i) => {
    const b = h('button', { type: 'button', class: 'demo-dot', 'aria-label': `מסך ${i + 1}: ${str(sc && sc.title)}` });
    b.addEventListener('click', () => { stop(); show(i); });
    dots.append(b);
    return b;
  });
  root.replaceChildren(stage, controls, caption);
  root.classList.add('demo');

  let current = 0;
  let runId = 0;
  let playing = false;
  let parts = [];

  function show(i) {
    current = Math.max(0, Math.min(screens.length - 1, i));
    const screen = screens[current] || {};
    parts = buildScreen(screen);
    frame.title.textContent = str(screen.title);
    cursor.classList.remove('d-cursor-on', 'd-cursor-down');
    frame.content.replaceChildren(...parts.map((p) => p.el), cursor);
    frame.viewport.scrollTop = 0;
    dotBtns.forEach((b, n) => {
      b.classList.toggle('is-current', n === current);
      if (n === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current >= screens.length - 1;
    caption.textContent = screens.length
      ? `מסך ${current + 1} מתוך ${screens.length}: ${str(screen.title)}` : '';
  }

  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? 'עצירה' : (current >= screens.length - 1 && screens.length > 1 ? 'ניגון מההתחלה' : 'ניגון ההדגמה');
    playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    root.classList.toggle('is-playing', on);
  }

  function stop() {
    if (!playing) return;
    runId++;
    setPlaying(false);
    show(current);                              // redraw the screen in its final state
  }

  // Scroll inside the frame only; the page itself must not jump while a demo plays.
  function reveal(el) {
    const vp = frame.viewport;
    let top = 0;
    for (let n = el; n && n !== frame.content; n = n.offsetParent) top += n.offsetTop;
    const bottom = top + el.offsetHeight + 14;
    if (bottom > vp.scrollTop + vp.clientHeight) vp.scrollTo({ top: bottom - vp.clientHeight, behavior: 'smooth' });
  }

  async function clickButton(ctx) {
    const buttons = frame.content.querySelectorAll('[data-demo-button]');
    const target = buttons[buttons.length - 1];
    if (!target) return;
    reveal(target);
    await ctx.wait(250);
    const vp = frame.viewport;
    const startX = frame.content.clientWidth * 0.3;
    const startY = vp.scrollTop + vp.clientHeight * 0.55;
    cursor.style.transition = 'none';
    cursor.style.transform = `translate(${startX}px, ${startY}px)`;
    cursor.getBoundingClientRect();             // commit the start point before the move
    cursor.style.transition = '';
    cursor.classList.add('d-cursor-on');
    await ctx.wait(60);
    const x = target.offsetLeft + target.offsetWidth / 2;
    const y = target.offsetTop + target.offsetHeight / 2;
    cursor.style.transform = `translate(${x}px, ${y}px)`;
    await ctx.wait(720);
    cursor.classList.add('d-cursor-down');
    target.classList.add('d-pressed');
    await ctx.wait(260);
    cursor.classList.remove('d-cursor-down');
    target.classList.remove('d-pressed');
    await ctx.wait(420);
  }

  async function play() {
    if (reduceMotion.matches || !screens.length) return;
    const id = ++runId;
    const ctx = {
      wait: (ms) => new Promise((resolve, reject) => {
        setTimeout(() => (id === runId ? resolve() : reject(CANCELLED)), ms);
      }),
      reveal,
    };
    const from = current >= screens.length - 1 ? 0 : current;
    setPlaying(true);
    try {
      for (let i = from; i < screens.length; i++) {
        show(i);
        parts.forEach((p) => p.prep && p.prep());
        await ctx.wait(350);
        for (const p of parts) {
          reveal(p.el);
          if (p.play) await p.play(ctx);
        }
        await clickButton(ctx);
        await ctx.wait(i < screens.length - 1 ? 700 : 300);
      }
      setPlaying(false);
    } catch (e) {
      if (e !== CANCELLED) throw e;
    }
  }

  playBtn.addEventListener('click', () => (playing ? stop() : play()));
  prevBtn.addEventListener('click', () => { stop(); show(current - 1); setPlaying(false); });
  nextBtn.addEventListener('click', () => { stop(); show(current + 1); setPlaying(false); });
  dotBtns.forEach((b) => b.addEventListener('click', () => setPlaying(false)));

  // With reduced motion there is no playback: the reader steps through the screens.
  const applyMotion = () => {
    if (reduceMotion.matches) stop();
    playBtn.hidden = reduceMotion.matches;
  };
  reduceMotion.addEventListener('change', applyMotion);

  show(0);
  setPlaying(false);
  applyMotion();
  fitStage(stage, frame, opts.fit || 'player');

  return {
    destroy() {
      runId++;
      reduceMotion.removeEventListener('change', applyMotion);
      resizer.unobserve(stage);
    },
  };
}
