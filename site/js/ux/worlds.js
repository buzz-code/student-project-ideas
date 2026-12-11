// Worlds mode: a spatial map of the content worlds. Lines show how many ideas of one
// world are close in meaning to ideas of another. The reader travels between worlds
// through the bridges of an idea, and the trail keeps the path.
import { h } from '../demo.js';
import { DOMAINS, SIZES, label } from '../labels.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, v);
  for (const k of kids.flat()) if (k) el.append(k);
  return el;
};

/** A world name on one or two lines: at the first comma, or before the first "ו" word. */
function lines(name) {
  const c = name.indexOf(',');
  if (c > 0) return [name.slice(0, c), name.slice(c + 1).trim()];
  const v = name.indexOf(' ו');
  return v > 0 ? [name.slice(0, v), name.slice(v + 1)] : [name];
}

export function mount(root, core) {
  const W = 640;
  const C = W / 2;
  const R = 232;
  let current = core.worlds[0]?.key;
  let openId = null;
  let domain = null;
  let q = '';
  let shown = 30;
  const trail = [];
  let links = null;

  const pos = new Map(core.worlds.map((w, n) => {
    const a = (Math.PI * 2 * n) / core.worlds.length - Math.PI / 2;
    return [w.key, { x: C + R * Math.cos(a), y: C + R * Math.sin(a) }];
  }));
  const counts = () => {
    const list = q ? core.search(q) : core.ideas;
    const m = new Map(core.worlds.map((w) => [w.key, 0]));
    for (const i of list) m.set(i.w, (m.get(i.w) || 0) + 1);
    return { m, list };
  };

  const mapBox = h('div', { class: 'worlds-map' });
  const side = h('div', { class: 'worlds-side' });
  root.append(h('div', { class: 'ux-worlds' }, mapBox, side));

  function drawMap() {
    const { m } = counts();
    const max = Math.max(1, ...m.values());
    const g = svg('g');
    if (links) {
      const keys = core.worlds.map((w) => w.key);
      const pairs = [];
      keys.forEach((a, r) => keys.forEach((b, c) => { if (c > r) pairs.push([a, b, links[r][c] + links[c][r]]); }));
      const top = Math.max(...pairs.map((p) => p[2]));
      for (const [a, b, n] of pairs.sort((x, y) => x[2] - y[2])) {
        const hot = a === current || b === current;
        if (!hot && n < top * 0.45) continue;
        const pa = pos.get(a);
        const pb = pos.get(b);
        g.append(svg('path', { class: `link${hot ? ' hot' : ''}`, d: `M${pa.x},${pa.y} Q${C},${C} ${pb.x},${pb.y}`,
          fill: 'none', 'stroke-width': (1 + (n / top) * 7).toFixed(1), opacity: hot ? 0.9 : 0.35 }));
      }
    }
    for (const w of core.worlds) {
      const p = pos.get(w.key);
      const n = m.get(w.key) || 0;
      const r = 34 + 30 * Math.sqrt(n / max);
      const node = svg('g', { class: `node${w.key === current ? ' on' : ''}${q && n ? ' hit' : ''}`, tabindex: '0', role: 'button',
        'aria-pressed': String(w.key === current), 'aria-label': `${w.he}: ${n} רעיונות` },
      svg('circle', { cx: p.x, cy: p.y, r }),
      ...lines(w.he).map((part, k, arr) => {
        const t = svg('text', { x: p.x, y: p.y + (k - (arr.length - 1) / 2) * 17 - 4 });
        t.textContent = part;
        return t;
      }),
      (() => { const t = svg('text', { x: p.x, y: p.y + 22, class: 'n' }); t.textContent = `${n}`; return t; })());
      const go = () => { select(w.key, null); };
      node.addEventListener('click', go);
      node.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      g.append(node);
    }
    mapBox.replaceChildren(svg('svg', { viewBox: `0 0 ${W} ${W}`, role: 'group', 'aria-label': 'מפת עולמות התוכן' },
      svg('title', {}, document.createTextNode('מפת עולמות התוכן. כל עיגול הוא עולם, וקו עבה מחבר עולמות שיש ביניהם הרבה רעיונות קרובים.')), g));
  }

  function select(world, id, { push = true } = {}) {
    if (push && id) trail.push({ world, id });
    if (trail.length > 12) trail.shift();
    if (world !== current) { domain = null; shown = 30; }
    current = world;
    openId = id;
    drawMap();
    drawSide();
    if (id) {
      const el = side.querySelector(`[data-id="${CSS.escape(id)}"]`);
      if (el) { el.scrollIntoView({ block: 'nearest' }); el.focus({ preventScroll: true }); }
    }
  }

  function bridgeButton(from, id) {
    const o = core.byId.get(id);
    if (!o) return null;
    const shared = (o.tags || []).filter((t) => (from.tags || []).includes(t)).slice(0, 2);
    const b = h('button', { type: 'button', class: 'worlds-bridge' },
      h('em', { text: `אל ${core.worldName[o.w]}` }),
      h('span', {}, h('b', { text: o.title }), shared.length ? h('span', { class: 'ux-note', text: ` · במשותף: ${shared.join(', ')}` }) : null));
    b.addEventListener('click', () => select(o.w, o.id));
    return b;
  }

  function drawSide() {
    const w = core.worlds.find((x) => x.key === current);
    if (!w) return;
    const { list } = counts();
    let items = list.filter((i) => i.w === current && (!domain || i.domain === domain));
    if (!q) items = items.sort((a, b) => b.d - a.d);
    // The open idea stays in the list even when it is far down.
    const open = openId ? core.byId.get(openId) : null;
    let page = items.slice(0, shown);
    if (open && open.w === current && !page.includes(open)) page = [open, ...page];

    const domainChips = h('div', { class: 'ux-row', role: 'group', 'aria-label': 'תחומים בעולם הזה' }, w.domains.map((d) => {
      const b = h('button', { type: 'button', class: 'ux-chip', 'aria-pressed': String(domain === d), text: label(DOMAINS, d) });
      b.addEventListener('click', () => { domain = domain === d ? null : d; shown = 30; drawSide(); });
      return b;
    }));
    const trailRow = trail.length ? h('nav', { class: 'worlds-trail', 'aria-label': 'המסלול שלי בין העולמות' },
      h('span', { class: 'ux-note', text: 'המסלול שלך:' }),
      trail.map((t, n) => {
        const o = core.byId.get(t.id);
        const b = h('button', { type: 'button', text: `${n + 1}. ${o ? o.title : t.id}` });
        b.addEventListener('click', () => select(t.world, t.id, { push: false }));
        return b;
      })) : null;

    const listEl = h('ul', { class: 'worlds-list' }, page.map((i) => {
      const isOpen = i.id === openId;
      const btn = h('button', { type: 'button', class: 'worlds-item', 'data-id': i.id, 'aria-expanded': String(isOpen) },
        h('b', { text: i.title }), h('span', { text: `${label(DOMAINS, i.domain)} · ${label(SIZES, i.size)}${i.d >= 60 ? ' · מפורט' : ''}` }));
      btn.addEventListener('click', () => { if (isOpen) { openId = null; drawSide(); } else select(i.w, i.id); });
      return h('li', {}, btn, isOpen ? h('div', { class: 'worlds-open' },
        h('p', { text: i.tagline }),
        h('h3', { text: 'גשרים לעולמות אחרים' }),
        (i.b || []).map((id) => bridgeButton(i, id)),
        h('h3', { text: 'קרובים באותו עולם או מחוצה לו' }),
        h('ul', {}, (i.r || []).slice(0, 3).map((id) => core.byId.get(id)).filter(Boolean).map((o) => h('li', {},
          h('a', { href: `#/idea/${encodeURIComponent(o.id)}`, text: `${o.title} (${core.worldName[o.w]})` })))),
        h('p', { style: 'margin-top:12px' }, h('a', { class: 'btn btn-accent', href: `#/idea/${encodeURIComponent(i.id)}`, text: 'לדף הרעיון המלא' }))) : null);
    }));
    const more = items.length > shown ? h('button', { type: 'button', class: 'btn', text: `עוד ${Math.min(30, items.length - shown)}` }) : null;
    if (more) more.addEventListener('click', () => { shown += 30; drawSide(); });

    side.replaceChildren(
      h('h1', { tabindex: '-1', text: w.he }),
      h('p', { class: 'ux-lead', text: q ? `${items.length} רעיונות בעולם הזה מתאימים לחיפוש ״${q}״. המספרים במפה מראים כמה יש בכל עולם.`
        : `${items.length} רעיונות. בחרו רעיון כדי לראות לאילו עולמות הוא מוביל.` }),
      ...[domainChips, trailRow, listEl, more].filter(Boolean));
  }

  core.stats.then((s) => { links = s.world_links; drawMap(); }).catch(() => {});
  core.events.addEventListener('semantic', () => { if (q && !root.hidden) { drawMap(); drawSide(); } });
  drawMap();
  drawSide();
  return {
    show() { drawMap(); drawSide(); },
    query(text) {
      q = text;
      shown = 30;
      if (q) {
        const { m } = counts();
        const best = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
        if (best && best[1] && !(m.get(current) > 0)) current = best[0];
      }
      drawMap();
      drawSide();
    },
  };
}
