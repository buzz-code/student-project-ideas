import { h, mountDemo, renderThumb } from './demo.js';
import { normalize, tokens, variants } from './text.js';
import { AREAS, DOMAINS, FRAMES, LEVELS, PLATFORMS, SIZES, TEAMS, label } from './labels.js';

const PAGE = 48;                               // cards added per step while scrolling
const SIZE_RANK = { S: 0, M: 1, L: 2 };
const LEVEL_RANK = { beginner: 0, intermediate: 1, advanced: 2 };
const nf = new Intl.NumberFormat('he-IL');
const collator = new Intl.Collator('he');

const $ = (id) => document.getElementById(id);
const els = {
  catalog: $('view-catalog'), idea: $('view-idea'), map: $('view-map'),
  q: $('q'), form: $('search-form'), sort: $('sort'), grid: $('grid'), gridEnd: $('grid-end'),
  count: $('result-count'), chips: $('chips'), facets: $('facets'), empty: $('empty'),
  filters: $('filters'), filtersOpen: $('filters-open'), clear: $('clear-filters'),
  brandCount: $('brand-count'),
};

// tech and interests are free text, so their facet key ignores letter case.
const loose = (v) => String(v).trim().toLowerCase();

const FACETS = [
  { key: 'domain', title: 'תחום', get: (i) => [i.domain], labels: DOMAINS, limit: 8 },
  { key: 'area', title: 'תחום בהנדסת תוכנה', get: (i) => i.se_areas, labels: AREAS, limit: 8 },
  { key: 'platform', title: 'פלטפורמה', get: (i) => [i.platform], labels: PLATFORMS, limit: 11 },
  { key: 'size', title: 'משך העבודה', get: (i) => [i.size], labels: SIZES, order: ['S', 'M', 'L'], open: true },
  { key: 'level', title: 'רמה', get: (i) => [i.level], labels: LEVELS, order: ['beginner', 'intermediate', 'advanced'], open: true },
  { key: 'team', title: 'גודל הצוות', get: (i) => [String(i.team)], labels: TEAMS, order: ['1', '2', '3', '4'] },
  { key: 'tech', title: 'טכנולוגיות', get: (i) => i.tech.map(loose), free: true, limit: 10 },
  { key: 'interest', title: 'תחומי עניין', get: (i) => i.interests.map(loose), free: true, limit: 10 },
];
const FACET = Object.fromEntries(FACETS.map((f) => [f.key, f]));

const state = { q: '', sort: 'mix', view: 'cards', sel: Object.fromEntries(FACETS.map((f) => [f.key, new Set()])) };
let ideas = [];                                // index records
let byId = new Map();
let fullById = null;                           // promise of Map id -> full idea
let statsPromise = null;
let results = [];
let rendered = 0;
let catalogScroll = 0;
let lastRoute = null;
let demoPlayer = null;

/* ------------------------------------------------------------------ data */

async function getJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

function mixKey(id) {
  let a = 2166136261;
  for (let i = 0; i < id.length; i++) a = Math.imul(a ^ id.charCodeAt(i), 16777619);
  return a >>> 0;
}

function prepare(list) {
  for (const i of list) {
    i.f = {};
    for (const f of FACETS) i.f[f.key] = f.get(i);
    i.nt = normalize(i.title);
    i.ng = normalize(i.tagline);
    // Hebrew taxonomy names are added here, so "נגישות" finds the accessibility domain.
    i.s = `${i.s} ${normalize([label(DOMAINS, i.domain), label(PLATFORMS, i.platform),
      ...i.se_areas.map((a) => label(AREAS, a)), i.domain, i.platform, ...i.se_areas].join(' '))}`;
    i.mix = mixKey(i.id);
  }
  for (const f of FACETS) {
    const totals = new Map();
    const names = new Map();
    for (const i of list) {
      const raw = f.key === 'tech' ? i.tech : f.key === 'interest' ? i.interests : null;
      i.f[f.key].forEach((v, n) => {
        totals.set(v, (totals.get(v) || 0) + 1);
        if (raw && !names.has(v)) names.set(v, String(raw[n]).trim());
      });
    }
    const values = f.order ? f.order.filter((v) => totals.has(v))
      : [...totals.keys()].sort((a, b) => totals.get(b) - totals.get(a) || collator.compare(a, b));
    f.options = values.map((v) => ({ value: v, label: f.free ? names.get(v) : label(f.labels, v), total: totals.get(v) }));
    f.byValue = new Map(f.options.map((o) => [o.value, o]));
  }
}

/* ------------------------------------------------------------------ URL <-> state */

function stateToHash(st = state) {
  const parts = [];
  if (st.q) parts.push(`q=${encodeURIComponent(st.q)}`);
  for (const f of FACETS) {
    if (st.sel[f.key].size) parts.push(`${f.key}=${[...st.sel[f.key]].map(encodeURIComponent).join(',')}`);
  }
  if (st.sort !== 'mix') parts.push(`sort=${st.sort}`);
  if (st.view !== 'cards') parts.push(`view=${st.view}`);
  return parts.length ? `#/?${parts.join('&')}` : '#/';
}

function filterHash(key, value) {
  return `#/?${key}=${encodeURIComponent(value)}`;
}

function parseHash(hash) {
  const raw = hash.replace(/^#\/?/, '');
  const safe = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  if (raw.startsWith('idea/')) return { name: 'idea', id: safe(raw.slice(5).split('?')[0]) };
  if (raw.startsWith('map')) return { name: 'map' };
  const params = {};
  const query = raw.startsWith('?') ? raw.slice(1) : '';
  for (const pair of query.split('&')) {
    const at = pair.indexOf('=');
    if (at > 0) params[pair.slice(0, at)] = pair.slice(at + 1);
  }
  return {
    name: 'catalog',
    q: safe(params.q || '').slice(0, 200),
    sort: [...els.sort.options].some((o) => o.value === params.sort) ? params.sort : 'mix',
    view: params.view === 'list' ? 'list' : 'cards',
    sel: Object.fromEntries(FACETS.map((f) => [f.key,
      new Set((params[f.key] || '').split(',').filter(Boolean).map(safe))])),
  };
}

function pushState() {
  const hash = stateToHash();
  if (location.hash !== hash) history.replaceState(null, '', hash);
  lastRoute = hash;
}

/* ------------------------------------------------------------------ filtering */

function compute() {
  const words = tokens(state.q).map(variants);
  const active = FACETS.filter((f) => state.sel[f.key].size);
  const counts = Object.fromEntries(FACETS.map((f) => [f.key, new Map()]));
  const out = [];
  for (const i of ideas) {
    let score = 1;
    if (words.length) {
      score = 0;
      let all = true;
      for (const alts of words) {
        let best = 0;
        for (const w of alts) {
          if (i.nt.includes(w)) best = Math.max(best, 6);
          else if (i.ng.includes(w)) best = Math.max(best, 3);
          else if (i.s.includes(w)) best = Math.max(best, 1);
        }
        if (!best) { all = false; break; }
        score += best;
      }
      if (!all) continue;
    }
    // An idea that fails only facet F still counts for the options of F, so the
    // numbers beside each option say what the list becomes when that option is added.
    let failed = null;
    let fails = 0;
    for (const f of active) {
      const sel = state.sel[f.key];
      if (!i.f[f.key].some((v) => sel.has(v))) { failed = f; if (++fails > 1) break; }
    }
    if (fails > 1) continue;
    for (const f of fails ? [failed] : FACETS) {
      const m = counts[f.key];
      for (const v of new Set(i.f[f.key])) m.set(v, (m.get(v) || 0) + 1);
    }
    if (!fails) { i.score = score; out.push(i); }
  }
  const by = {
    mix: (a, b) => (words.length ? b.score - a.score : 0) || a.mix - b.mix,
    title: (a, b) => collator.compare(a.title, b.title),
    short: (a, b) => SIZE_RANK[a.size] - SIZE_RANK[b.size] || a.mix - b.mix,
    long: (a, b) => SIZE_RANK[b.size] - SIZE_RANK[a.size] || a.mix - b.mix,
    easy: (a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || a.mix - b.mix,
    hard: (a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || a.mix - b.mix,
    team: (a, b) => a.team - b.team || a.mix - b.mix,
  };
  out.sort(by[state.sort] || by.mix);
  return { out, counts };
}

/* ------------------------------------------------------------------ facets UI */

function buildFacets() {
  els.facets.replaceChildren(...FACETS.map((f) => {
    const badge = h('span', { class: 'facet-badge', hidden: true });
    const list = h('ul', { class: 'facet-options' });
    f.rows = f.options.map((o, n) => {
      const input = h('input', { type: 'checkbox', value: o.value });
      const count = h('span', { class: 'opt-count', text: nf.format(o.total) });
      const row = h('li', {}, h('label', { class: 'opt' }, input, h('span', { class: 'opt-label', text: o.label }), count));
      input.addEventListener('change', () => {
        if (input.checked) state.sel[f.key].add(o.value); else state.sel[f.key].delete(o.value);
        update();
      });
      list.append(row);
      return { o, n, row, input, count };
    });
    const more = h('button', { type: 'button', class: 'btn-link facet-more', 'aria-expanded': 'false' });
    more.addEventListener('click', () => { f.expanded = !f.expanded; showRows(f); });
    let find = null;
    if (f.free && f.options.length > f.limit) {
      find = h('input', { type: 'search', class: 'facet-find', placeholder: `חיפוש ב${f.title}`, 'aria-label': `חיפוש ב${f.title}` });
      find.addEventListener('input', () => { f.find = normalize(find.value.trim()); showRows(f); });
    }
    f.more = more;
    f.badge = badge;
    f.find = '';
    return h('details', { class: 'facet', open: f.open || !f.limit || undefined, 'data-facet': f.key },
      h('summary', {}, h('span', { class: 'facet-title', text: f.title }), badge), find, list, more);
  }));
  // On a wide screen every facet starts open; on a phone only the short ones do.
  if (window.matchMedia('(min-width: 900px)').matches) {
    els.facets.querySelectorAll('details').forEach((d) => { d.open = true; });
  }
}

function showRows(f) {
  const sel = state.sel[f.key];
  let hiddenRows = 0;
  for (const r of f.rows) {
    let show;
    if (f.find) show = normalize(r.o.label).includes(f.find);
    else show = f.expanded || !f.limit || r.n < f.limit || sel.has(r.o.value);
    if (!show && !f.find) hiddenRows++;
    r.row.hidden = !show;
  }
  const extra = f.limit ? Math.max(0, f.options.length - f.limit) : 0;
  f.more.hidden = !extra || !!f.find;
  f.more.textContent = f.expanded ? 'פחות' : `עוד ${nf.format(hiddenRows)}`;
  f.more.setAttribute('aria-expanded', f.expanded ? 'true' : 'false');
}

function syncFacets(counts) {
  for (const f of FACETS) {
    const sel = state.sel[f.key];
    for (const r of f.rows) {
      const n = counts[f.key].get(r.o.value) || 0;
      r.input.checked = sel.has(r.o.value);
      r.count.textContent = nf.format(n);
      r.row.classList.toggle('is-zero', n === 0 && !r.input.checked);
    }
    f.badge.hidden = !sel.size;
    f.badge.textContent = sel.size ? nf.format(sel.size) : '';
    showRows(f);
  }
}

function renderChips() {
  const chips = [];
  const chip = (text, onRemove) => {
    const b = h('button', { type: 'button', class: 'chip', 'aria-label': `הסרת הסינון: ${text}` },
      h('span', { text }), h('span', { class: 'chip-x', 'aria-hidden': 'true', text: '×' }));
    b.addEventListener('click', onRemove);
    chips.push(h('li', {}, b));
  };
  if (state.q) chip(`חיפוש: ${state.q}`, () => { state.q = ''; els.q.value = ''; update(); });
  for (const f of FACETS) {
    for (const v of state.sel[f.key]) {
      const o = f.byValue.get(v);
      chip(o ? o.label : v, () => { state.sel[f.key].delete(v); update(); });
    }
  }
  if (chips.length > 1) {
    const all = h('button', { type: 'button', class: 'btn-link', text: 'ניקוי הכול' });
    all.addEventListener('click', clearAll);
    chips.push(h('li', {}, all));
  }
  els.chips.replaceChildren(...chips);
  els.chips.hidden = !chips.length;
  els.clear.hidden = !chips.length;
  const n = FACETS.reduce((sum, f) => sum + state.sel[f.key].size, 0);
  els.filtersOpen.textContent = n ? `סינון (${nf.format(n)})` : 'סינון';
}

function clearAll() {
  state.q = '';
  els.q.value = '';
  for (const f of FACETS) state.sel[f.key].clear();
  update();
}

/* ------------------------------------------------------------------ grid */

const thumbObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    thumbObserver.unobserve(e.target);
    const idea = byId.get(e.target.dataset.id);
    if (idea) renderThumb(e.target, idea.thumb);
  }
}, { rootMargin: '400px 0px' });

function card(i) {
  const thumb = h('div', { class: 'card-thumb', 'data-id': i.id });
  thumbObserver.observe(thumb);
  return h('li', { class: 'card' },
    h('a', { href: `#/idea/${encodeURIComponent(i.id)}`, class: 'card-link' },
      thumb,
      h('div', { class: 'card-body' },
        h('div', { class: 'card-top' },
          h('span', { class: 'card-domain', text: label(DOMAINS, i.domain) }),
          h('span', { class: `stamp stamp-${i.size}`, text: label(SIZES, i.size) })),
        h('h3', { class: 'card-title', text: i.title }),
        h('p', { class: 'card-tagline', text: i.tagline }),
        h('p', { class: 'card-foot', text: [label(PLATFORMS, i.platform), label(LEVELS, i.level), label(TEAMS, i.team)].join(' · ') }))));
}

function renderMore() {
  if (rendered >= results.length) return;
  const frag = document.createDocumentFragment();
  for (const i of results.slice(rendered, rendered + PAGE)) frag.append(card(i));
  rendered = Math.min(results.length, rendered + PAGE);
  els.grid.append(frag);
}

new IntersectionObserver((entries) => {
  if (entries.some((e) => e.isIntersecting) && !els.catalog.hidden) renderMore();
}, { rootMargin: '1200px 0px' }).observe(els.gridEnd);

function update({ keepUrl = false } = {}) {
  const { out, counts } = compute();
  results = out;
  rendered = 0;
  els.grid.replaceChildren();
  els.grid.classList.toggle('is-list', state.view === 'list');
  renderMore();
  syncFacets(counts);
  renderChips();
  els.empty.hidden = results.length > 0;
  els.count.textContent = results.length === ideas.length
    ? `${nf.format(ideas.length)} רעיונות בקטלוג`
    : `${nf.format(results.length)} מתוך ${nf.format(ideas.length)} רעיונות`;
  $('filters-apply').textContent = `הצגת ${nf.format(results.length)} רעיונות`;
  els.sort.value = state.sort;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  if (!keepUrl) pushState();
}

/* ------------------------------------------------------------------ idea page */

function chipLink(text, key, value) {
  return h('a', { class: 'tag-link', href: filterHash(key, value), text });
}

function section(title, ...body) {
  return h('section', { class: 'idea-section' }, h('h2', { text: title }), ...body);
}

function related(idea) {
  const tech = new Set(idea.tech.map(loose));
  const tags = new Set(idea.interests.map(loose));
  return ideas.filter((o) => o.id !== idea.id).map((o) => {
    let score = (o.domain === idea.domain ? 3 : 0) + (o.platform === idea.platform ? 1 : 0);
    score += o.se_areas.filter((a) => idea.se_areas.includes(a)).length * 2;
    score += o.f.tech.filter((t) => tech.has(t)).length;
    score += o.f.interest.filter((t) => tags.has(t)).length * 2;
    return { o, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.o.mix - b.o.mix).slice(0, 4).map((x) => x.o);
}

async function showIdea(id) {
  if (demoPlayer) { demoPlayer.destroy(); demoPlayer = null; }
  const back = h('a', { class: 'back-link', href: stateToHash(), text: 'חזרה לקטלוג' });
  let idea = null;
  try { idea = (await fullById).get(id); } catch { /* handled below */ }
  if (parseHash(location.hash).id !== id) return;     // the reader moved on while the data loaded
  if (!idea) {
    els.idea.replaceChildren(h('div', { class: 'idea-missing' }, back,
      h('h1', { tabindex: '-1', text: 'הרעיון לא נמצא' }),
      h('p', { text: `אין בקטלוג רעיון עם המזהה ${id}. ייתכן שהקישור ישן.` })));
    document.title = 'הרעיון לא נמצא · כרטסת רעיונות';
    return;
  }

  const at = results.findIndex((r) => r.id === id);
  const prev = at > 0 ? results[at - 1] : null;
  const next = at >= 0 && at < results.length - 1 ? results[at + 1] : null;
  const pager = h('div', { class: 'pager' },
    prev ? h('a', { href: `#/idea/${encodeURIComponent(prev.id)}`, rel: 'prev', text: 'הרעיון הקודם' }) : null,
    at >= 0 ? h('span', { class: 'pager-pos', text: `${nf.format(at + 1)} מתוך ${nf.format(results.length)}` }) : null,
    next ? h('a', { href: `#/idea/${encodeURIComponent(next.id)}`, rel: 'next', text: 'הרעיון הבא' }) : null);

  const fact = (term, ...value) => h('div', { class: 'fact' }, h('dt', { text: term }), h('dd', {}, ...value));
  const facts = h('dl', { class: 'facts' },
    fact('משך העבודה', chipLink(label(SIZES, idea.size), 'size', idea.size)),
    fact('רמה', chipLink(label(LEVELS, idea.level), 'level', idea.level)),
    fact('צוות', chipLink(`${label(TEAMS, idea.team)} (${idea.team})`, 'team', String(idea.team))),
    fact('פלטפורמה', chipLink(label(PLATFORMS, idea.platform), 'platform', idea.platform)),
    fact('תחום', chipLink(label(DOMAINS, idea.domain), 'domain', idea.domain)),
    fact('תחומי תוכנה', ...idea.se_areas.map((a) => chipLink(label(AREAS, a), 'area', a))),
    fact('חומרה', h('span', { text: idea.hardware === 'none' ? 'מחשב או טלפון רגיל, בלי ציוד נוסף' : String(idea.hardware) })));

  const ul = (items) => h('ul', { class: 'plain-list' }, items.map((t) => h('li', { text: t })));
  const demoRoot = h('div', {});
  const similar = related(idea);
  const frameName = label(FRAMES, idea.demo && idea.demo.frame);

  els.idea.replaceChildren(
    h('div', { class: 'idea-nav' }, back, pager),
    h('article', { class: 'idea' },
      h('header', { class: 'idea-head' },
        h('p', { class: 'idea-id' }, h('span', { text: 'מספר קטלוגי ' }), h('code', { dir: 'ltr', text: idea.id })),
        h('h1', { tabindex: '-1', text: idea.title }),
        h('p', { class: 'idea-lead', text: idea.tagline }),
        facts),
      h('div', { class: 'idea-cols' },
        h('div', { class: 'idea-text' },
          section('הבעיה', h('p', { text: idea.problem })),
          section('מה התוכנה עושה', h('p', { text: idea.solution })),
          section('הגרסה הראשונה', ul(idea.mvp)),
          section('מה מעניין כאן', h('p', { text: idea.wow })),
          section('למי זה עוזר', h('p', { text: idea.value })),
          section('איך אפשר להמשיך', ul(idea.extensions)),
          section('חיבורים לשירותים קיימים', idea.integrations.length
            ? h('ul', { class: 'tag-row' }, idea.integrations.map((t) => h('li', { class: 'tag-plain', dir: 'auto', text: t })))
            : h('p', { class: 'muted', text: 'הרעיון עומד בפני עצמו ואינו תלוי בשירות חיצוני.' })),
          section('טכנולוגיות', h('ul', { class: 'tag-row' },
            idea.tech.map((t) => h('li', {}, chipLink(t, 'tech', loose(t)))))),
          section('תחומי עניין', h('ul', { class: 'tag-row' },
            idea.interests.map((t) => h('li', {}, chipLink(t, 'interest', loose(t))))))),
        h('aside', { class: 'idea-demo', 'aria-label': 'הדגמה' },
          h('h2', { text: `הדגמה · ${frameName}` }),
          demoRoot,
          h('p', { class: 'muted demo-note', text: 'ההדגמה היא שרטוט של המסכים, לא תוכנה עובדת.' }))),
      similar.length ? h('section', { class: 'idea-related' },
        h('h2', { text: 'רעיונות קרובים' }),
        h('ul', { class: 'related-list' }, similar.map((o) => h('li', {},
          h('a', { href: `#/idea/${encodeURIComponent(o.id)}` },
            h('span', { class: 'related-title', text: o.title }),
            h('span', { class: 'related-tagline', text: o.tagline }),
            h('span', { class: 'related-meta', text: `${label(DOMAINS, o.domain)} · ${label(SIZES, o.size)}` })))))) : null));

  demoPlayer = mountDemo(demoRoot, idea.demo);
  document.title = `${idea.title} · כרטסת רעיונות`;
}

/* ------------------------------------------------------------------ map of the catalog */

const HEAT = ['#cce3fd', '#84b9f3', '#338ced', '#1b64be', '#0e3d7e'];

async function showMap() {
  let stats;
  try { stats = await statsPromise; } catch {
    els.map.replaceChildren(h('p', { class: 'empty', text: 'לא ניתן לטעון את נתוני הקטלוג.' }));
    return;
  }
  const dist = (title, counts, labels, key) => {
    const entries = Object.entries(counts);
    const max = Math.max(1, ...entries.map((e) => e[1]));
    return h('section', { class: 'dist' }, h('h2', { text: title }),
      h('ul', {}, entries.map(([k, n]) => h('li', {},
        n ? h('a', { class: 'dist-name', href: filterHash(key, k), text: label(labels, k) })
          : h('span', { class: 'dist-name is-zero', text: label(labels, k) }),
        h('span', { class: 'dist-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${(n / max) * 100}%` })),
        h('span', { class: 'dist-num', text: nf.format(n) })))));
  };
  const sorted = (obj) => Object.fromEntries(Object.entries(obj).sort((a, b) => b[1] - a[1]));

  const { domains, se_areas: areas } = stats.taxonomy;
  const max = Math.max(1, ...stats.matrix.flat());
  const step = (n) => HEAT[Math.min(HEAT.length - 1, Math.floor(((n - 1) / max) * HEAT.length))];
  const table = h('table', { class: 'matrix' },
    h('caption', { text: 'כמה רעיונות יש בכל צירוף של תחום ותחום בהנדסת תוכנה. לחיצה על מספר פותחת את הרעיונות.' }),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col', class: 'matrix-corner', text: 'תחום' }),
      areas.map((a) => h('th', { scope: 'col' }, h('span', { text: label(AREAS, a) }))))),
    h('tbody', {}, domains.map((d, r) => h('tr', {},
      h('th', { scope: 'row', text: label(DOMAINS, d) }),
      areas.map((a, c) => {
        const n = stats.matrix[r][c];
        if (!n) return h('td', { class: 'is-empty' }, h('span', { class: 'visually-hidden', text: '0' }));
        const level = HEAT.indexOf(step(n));
        return h('td', {}, h('a', {
          href: `#/?domain=${encodeURIComponent(d)}&area=${encodeURIComponent(a)}`,
          class: level >= 3 ? 'on-dark' : '', style: `background:${step(n)}`,
          'aria-label': `${label(DOMAINS, d)}, ${label(AREAS, a)}: ${n} רעיונות`, text: nf.format(n),
        }));
      })))));

  const filled = stats.matrix.flat().filter(Boolean).length;
  els.map.replaceChildren(
    h('header', { class: 'map-head' },
      h('h1', { tabindex: '-1', text: 'מפת הקטלוג' }),
      h('p', { class: 'idea-lead', text: `${nf.format(stats.total)} רעיונות ב-${domains.length} תחומים. ${nf.format(filled)} מתוך ${nf.format(domains.length * areas.length)} הצירופים של תחום ותחום תוכנה כבר מכילים רעיון.` })),
    h('div', { class: 'dist-grid' },
      dist('משך העבודה', stats.by_size, SIZES, 'size'),
      dist('רמה', stats.by_level, LEVELS, 'level'),
      dist('גודל הצוות', stats.by_team, TEAMS, 'team'),
      dist('פלטפורמה', sorted(stats.by_platform), PLATFORMS, 'platform'),
      dist('תחום', sorted(stats.by_domain), DOMAINS, 'domain'),
      dist('תחום בהנדסת תוכנה', sorted(stats.by_se_area), AREAS, 'area')),
    h('section', { class: 'matrix-section' },
      h('h2', { text: 'תחום מול תחום בהנדסת תוכנה' }),
      h('div', { class: 'matrix-scroll', tabindex: '0', role: 'region', 'aria-label': 'טבלת תחום מול תחום בהנדסת תוכנה' }, table)),
    h('section', { class: 'dist-tags' },
      h('h2', { text: 'הטכנולוגיות הנפוצות' }),
      h('ul', { class: 'tag-row' }, stats.top_tech.slice(0, 40).map(([t, n]) => h('li', {},
        h('a', { class: 'tag-link', href: filterHash('tech', loose(t)) }, h('span', { dir: 'auto', text: t }), h('span', { class: 'tag-n', text: ` ${nf.format(n)}` })))))));
  document.title = 'מפת הקטלוג · כרטסת רעיונות';
}

/* ------------------------------------------------------------------ routing */

function showView(name) {
  els.catalog.hidden = name !== 'catalog';
  els.idea.hidden = name !== 'idea';
  els.map.hidden = name !== 'map';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

async function route() {
  const r = parseHash(location.hash);
  const wasCatalog = !els.catalog.hidden;
  if (wasCatalog && r.name !== 'catalog') catalogScroll = window.scrollY;
  closeFilters();

  if (r.name === 'catalog') {
    const changed = location.hash !== lastRoute && stateToHash() !== stateToHash(r);
    if (changed) {
      state.q = r.q; state.sort = r.sort; state.view = r.view;
      for (const f of FACETS) state.sel[f.key] = new Set([...r.sel[f.key]].filter((v) => f.byValue.has(v)));
      els.q.value = state.q;
      update({ keepUrl: true });
    }
    lastRoute = location.hash;
    if (demoPlayer) { demoPlayer.destroy(); demoPlayer = null; }
    showView('catalog');
    document.title = 'כרטסת רעיונות · רעיונות לפרויקטים בתוכנה';
    window.scrollTo(0, wasCatalog || changed ? 0 : catalogScroll);
    return;
  }
  showView(r.name);
  window.scrollTo(0, 0);
  if (r.name === 'idea') await showIdea(r.id); else await showMap();
  const heading = (r.name === 'idea' ? els.idea : els.map).querySelector('h1');
  if (heading) heading.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ filter drawer (narrow screens) */

function openFilters() {
  els.filters.classList.add('is-open');
  document.body.classList.add('no-scroll');
  els.filtersOpen.setAttribute('aria-expanded', 'true');
  $('filters-close').focus();
}

function closeFilters() {
  if (!els.filters.classList.contains('is-open')) return;
  els.filters.classList.remove('is-open');
  document.body.classList.remove('no-scroll');
  els.filtersOpen.setAttribute('aria-expanded', 'false');
  els.filtersOpen.focus();
}

/* ------------------------------------------------------------------ start */

function bind() {
  let timer = 0;
  els.q.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = els.q.value.trim();
      if (els.catalog.hidden) location.hash = stateToHash(); else update();
    }, 140);
  });
  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(timer);
    state.q = els.q.value.trim();
    if (els.catalog.hidden) location.hash = stateToHash(); else update();
    els.q.blur();
  });
  els.sort.addEventListener('change', () => { state.sort = els.sort.value; update(); });
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    state.view = b.dataset.view;
    update();
  }));
  $('surprise').addEventListener('click', () => {
    const pool = results.length ? results : ideas;
    if (!pool.length) return;
    let pick = pool[Math.floor(Math.random() * pool.length)];
    const here = parseHash(location.hash);
    if (pool.length > 1 && here.name === 'idea' && pick.id === here.id) pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    location.hash = `#/idea/${encodeURIComponent(pick.id)}`;
  });
  els.clear.addEventListener('click', clearAll);
  $('empty-clear').addEventListener('click', clearAll);
  els.filtersOpen.addEventListener('click', openFilters);
  $('filters-close').addEventListener('click', closeFilters);
  $('filters-apply').addEventListener('click', closeFilters);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeFilters();
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); els.q.focus(); }
  });
  window.addEventListener('hashchange', route);
}

async function start() {
  bind();
  try {
    const index = await getJSON('data/index.json');
    ideas = index.ideas;
  } catch (err) {
    els.count.textContent = 'לא ניתן לטעון את הרעיונות.';
    els.grid.replaceChildren(h('li', { class: 'empty' },
      h('p', { text: 'הקובץ data/index.json חסר. יש להריץ python3 scripts/build.py ולרענן את הדף.' })));
    console.error(err);
    return;
  }
  byId = new Map(ideas.map((i) => [i.id, i]));
  prepare(ideas);
  // The full records are large, so they load after the catalog is on screen.
  fullById = getJSON('data/ideas.json').then((d) => new Map(d.ideas.map((i) => [i.id, i])));
  fullById.catch((err) => console.error(err));
  statsPromise = getJSON('data/stats.json');
  statsPromise.catch(() => {});
  els.brandCount.textContent = `${nf.format(ideas.length)} רעיונות לפרויקטים בתוכנה`;
  buildFacets();

  const r = parseHash(location.hash);
  if (r.name === 'catalog') {
    state.q = r.q; state.sort = r.sort; state.view = r.view;
    for (const f of FACETS) state.sel[f.key] = new Set([...r.sel[f.key]].filter((v) => f.byValue.has(v)));
    els.q.value = state.q;
  }
  update({ keepUrl: true });
  lastRoute = r.name === 'catalog' ? location.hash : null;
  await route();
}

start();
