import { h, mountDemo, renderThumb } from './demo.js';
import { normalize, tagKey, tokens, variants } from './text.js';
import { AREAS, DOMAINS, FRAMES, LEVELS, PLATFORMS, SIZES, TEAMS, label } from './labels.js';
import { core, MODES } from './core.js';

const WORLDS = {};                             // world key -> Hebrew name, from index.json
const DETAIL = { rich: 'מפורט', brief: 'תמציתי' };
const RICH = 60;                               // detail score from which an idea counts as detailed

const PAGE = 48;                               // cards added per step while scrolling
const SIZE_RANK = { S: 0, M: 1, L: 2 };
const LEVEL_RANK = { beginner: 0, intermediate: 1, advanced: 2 };
const nf = new Intl.NumberFormat('he-IL');
const collator = new Intl.Collator('he');

const $ = (id) => document.getElementById(id);
const els = {
  catalog: $('view-catalog'), idea: $('view-idea'), map: $('view-map'), agents: $('view-agents'), ux: $('view-ux'),
  q: $('q'), form: $('search-form'), sort: $('sort'), grid: $('grid'), gridEnd: $('grid-end'),
  count: $('result-count'), chips: $('chips'), facets: $('facets'), empty: $('empty'),
  filters: $('filters'), filtersOpen: $('filters-open'), clear: $('clear-filters'),
  brandCount: $('brand-count'), semStatus: $('search-status'),
};

// tech is free text, so its facet key ignores letter case.
const loose = (v) => String(v).trim().toLowerCase();

// Tags come first and are drawn as a cloud. Several tags narrow the list (AND)
// unless the reader switches state.tagMode to 'any'.
// "Real pains" (ideas born from real user complaints, `p` in index.json) come first of all.
const PAIN = { yes: 'נולדו מתלונות אמיתיות' };
const FACETS = [
  { key: 'pain', title: 'רעיונות מהשטח', get: (i) => (i.p ? ['yes'] : []), labels: PAIN, order: ['yes'], open: true, pain: true },
  { key: 'tag', title: 'תגיות', get: (i) => i.tags || [], cloud: true, limit: 28, open: true },
  { key: 'world', title: 'עולם תוכן', get: (i) => [i.w], labels: WORLDS, limit: 9, open: true },
  { key: 'detail', title: 'רמת הפירוט', get: (i) => [i.d >= RICH ? 'rich' : 'brief'], labels: DETAIL, order: ['rich', 'brief'] },
  { key: 'domain', title: 'תחום', get: (i) => [i.domain], labels: DOMAINS, limit: 8 },
  { key: 'area', title: 'תחום בהנדסת תוכנה', get: (i) => i.se_areas, labels: AREAS, limit: 8 },
  { key: 'platform', title: 'פלטפורמה', get: (i) => [i.platform], labels: PLATFORMS, limit: 11 },
  { key: 'size', title: 'משך העבודה', get: (i) => [i.size], labels: SIZES, order: ['S', 'M', 'L'], open: true },
  { key: 'level', title: 'רמה', get: (i) => [i.level], labels: LEVELS, order: ['beginner', 'intermediate', 'advanced'], open: true },
  { key: 'team', title: 'גודל הצוות', get: (i) => [String(i.team)], labels: TEAMS, order: ['1', '2', '3', '4'] },
  { key: 'tech', title: 'טכנולוגיות', get: (i) => i.tech.map(loose), free: true, limit: 10 },
];
const FACET = Object.fromEntries(FACETS.map((f) => [f.key, f]));

const state = { q: '', sort: 'mix', view: 'cards', tagMode: 'all', sel: Object.fromEntries(FACETS.map((f) => [f.key, new Set()])) };
let ideas = [];                                // index records
// Semantic search (docs/SPEC.md, section 9). `scores` holds, per query text, the
// similarity of every idea; compute() blends it with the word matches.
const sem = { info: null, state: 'off', percent: 0, api: null, scores: new Map(), found: 0 };
// An idea without the query words joins the results when it is this close in
// meaning: high for this query (z-score) and high in absolute terms (cosine).
const SEM_MIN_Z = 2.5;
const SEM_MIN_COS = 0.35;
const SEM_MAX = 24;
let tagAlias = {};                             // key form of a synonym -> its tag (from docs/tags.json)
let tagByKey = new Map();                      // key form of a tag -> the tag
let byId = new Map();
let fullById = null;                           // promise of Map id -> full idea
let statsPromise = null;
let results = [];
let rendered = 0;
let catalogScroll = 0;
let lastRoute = null;
let demoPlayer = null;
let routedOnce = false;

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
  list.forEach((i, n) => { i.n = n; });
  for (const f of FACETS) {
    const totals = new Map();
    const names = new Map();
    for (const i of list) {
      const raw = f.key === 'tech' ? i.tech : null;
      i.f[f.key].forEach((v, n) => {
        totals.set(v, (totals.get(v) || 0) + 1);
        if (raw && !names.has(v)) names.set(v, String(raw[n]).trim());
      });
    }
    const values = f.order ? f.order.filter((v) => totals.has(v))
      : [...totals.keys()].sort((a, b) => totals.get(b) - totals.get(a) || collator.compare(a, b));
    f.options = values.map((v) => ({ value: v, label: f.free ? names.get(v) : f.cloud ? v : label(f.labels, v), total: totals.get(v) }));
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
  if (st.tagMode === 'any' && st.sel.tag.size > 1) parts.push('tagmode=any');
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
  if (raw.startsWith('agents')) return { name: 'agents' };
  const mode = MODES.find((m) => m.key !== 'catalog' && (raw === m.key || raw.startsWith(`${m.key}?`) || raw.startsWith(`${m.key}/`)));
  if (mode) return { name: 'ux', mode: mode.key, rest: raw.slice(mode.key.length) };
  const params = {};
  const query = raw.startsWith('?') ? raw.slice(1) : '';
  for (const pair of query.split('&')) {
    const at = pair.indexOf('=');
    if (at > 0) params[pair.slice(0, at)] = pair.slice(at + 1);
  }
  const sel = Object.fromEntries(FACETS.map((f) => [f.key,
    new Set((params[f.key] || '').split(',').filter(Boolean).map(safe))]));
  // A typed or old spelling still opens its tag: "interest=" links from before
  // the tag vocabulary, and any synonym that docs/tags.json lists.
  const names = [...sel.tag, ...(params.interest || '').split(',').filter(Boolean).map(safe)];
  sel.tag = new Set(names.map((v) => (tagByKey.has(tagKey(v)) ? tagByKey.get(tagKey(v)) : tagAlias[tagKey(v)] || v)));
  return {
    name: 'catalog',
    tagMode: params.tagmode === 'any' ? 'any' : 'all',
    q: safe(params.q || '').slice(0, 200),
    sort: [...els.sort.options].some((o) => o.value === params.sort) ? params.sort : 'mix',
    view: params.view === 'list' ? 'list' : 'cards',
    sel,
  };
}

/** An old or hand-typed link (a synonym, "interest=") is rewritten to the form the site writes. */
function canonicalUrl() {
  if (decodeURIComponent(location.hash).includes('interest=') || /[?&]tag=/.test(location.hash)) {
    const hash = stateToHash();
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
}

function pushState() {
  const hash = stateToHash();
  if (location.hash !== hash) history.replaceState(null, '', hash);
  lastRoute = hash;
}

/* ------------------------------------------------------------------ filtering */

/** The search score of one idea, or -1 when it does not match. Sets i.sem when only the meaning matched. */
function scoreIdea(i, words, close) {
  i.sem = false;
  if (!words.length) return 1;
  let score = 0;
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
  // Blend: the word score (0.5 for any match, up to 1 for a title match) plus
  // the closeness in meaning (0-1). See docs/SPEC.md, section 10.
  score = all ? 0.5 + 0.5 * (score / (6 * words.length)) : 0;
  if (close) {
    if (!all && !close.pass.has(i.n)) return -1;
    score += Math.max(0, Math.min(1, (close.scores[i.n] - 0.15) / 0.45));
    i.sem = !all;
  } else if (!all) return -1;
  return score;
}

/** Search for the other interface modes: every idea that matches q, best first. */
function searchIdeas(q) {
  const words = tokens(q).map(variants);
  if (!words.length) return ideas.slice();
  requestSemantic(q);
  const close = semanticMatches(q);
  const out = [];
  for (const i of ideas) {
    const score = scoreIdea(i, words, close);
    if (score >= 0) { i.score = score; out.push(i); }
  }
  return out.sort((a, b) => b.score - a.score || b.d - a.d);
}

function compute() {
  const words = tokens(state.q).map(variants);
  const active = FACETS.filter((f) => state.sel[f.key].size);
  const counts = Object.fromEntries(FACETS.map((f) => [f.key, new Map()]));
  const out = [];
  const close = words.length ? semanticMatches(state.q) : null;
  for (const i of ideas) {
    const score = scoreIdea(i, words, close);
    if (score < 0) continue;
    // An idea that fails only facet F still counts for the options of F, so the
    // numbers beside each option say what the list becomes when that option is added.
    let failed = null;
    let fails = 0;
    for (const f of active) {
      const sel = state.sel[f.key];
      const ok = f.cloud && state.tagMode === 'all'
        ? [...sel].every((v) => i.f[f.key].includes(v))
        : i.f[f.key].some((v) => sel.has(v));
      if (!ok) { failed = f; if (++fails > 1) break; }
    }
    if (fails > 1) continue;
    // With "all tags" one more tag can only narrow the list, so an idea that
    // fails the tag filter adds nothing to the tag numbers.
    if (fails && failed.cloud && state.tagMode === 'all') continue;
    for (const f of fails ? [failed] : FACETS) {
      const m = counts[f.key];
      for (const v of new Set(i.f[f.key])) m.set(v, (m.get(v) || 0) + 1);
    }
    if (!fails) { i.score = score; out.push(i); }
  }
  sem.found = out.reduce((n, i) => n + (i.sem ? 1 : 0), 0);
  const by = {
    // Without a query, real pains come first, then the detailed ideas, each group in a stable mixed order.
    // With a query the score leads and a real pain breaks the tie.
    mix: (a, b) => (words.length ? b.score - a.score || !!b.p - !!a.p
      : !!b.p - !!a.p || (b.d >= RICH) - (a.d >= RICH)) || a.mix - b.mix,
    title: (a, b) => collator.compare(a.title, b.title),
    short: (a, b) => SIZE_RANK[a.size] - SIZE_RANK[b.size] || a.mix - b.mix,
    long: (a, b) => SIZE_RANK[b.size] - SIZE_RANK[a.size] || a.mix - b.mix,
    easy: (a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || a.mix - b.mix,
    hard: (a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || a.mix - b.mix,
    team: (a, b) => a.team - b.team || a.mix - b.mix,
    depth: (a, b) => b.d - a.d || a.mix - b.mix,
  };
  out.sort(by[state.sort] || by.mix);
  return { out, counts };
}

/* ------------------------------------------------------------------ semantic search */

/** The ideas that are close in meaning to the query, or null while the model has no answer yet. */
function semanticMatches(q) {
  const scores = sem.scores.get(q);
  if (!scores) return null;
  if (!scores.pass) {
    // A Latin string that the tokenizer breaks into single letters ("xqzv") is
    // not a word, and its nearest ideas are noise. Hebrew words split into more
    // pieces by nature, so the check is for Latin text only.
    const letters = q.replace(/\s+/g, '').length;
    const noise = /^[\x20-\x7e]+$/.test(q) && letters >= 4 && (scores.ids.length - 2) / letters > 0.7;
    let sum = 0;
    let sq = 0;
    for (const v of scores) { sum += v; sq += v * v; }
    const mean = sum / scores.length;
    const std = Math.sqrt(Math.max(1e-9, sq / scores.length - mean * mean));
    const order = noise ? [] : [...scores.keys()].filter((n) => scores[n] >= SEM_MIN_COS && (scores[n] - mean) / std >= SEM_MIN_Z)
      .sort((a, b) => scores[b] - scores[a]).slice(0, SEM_MAX);
    scores.pass = new Set(order);
  }
  return { scores, pass: scores.pass };
}

function setSemState(name) {
  sem.state = name;
  renderSemStatus();
}

function renderSemStatus() {
  const el = els.semStatus;
  const searching = !!state.q && !!sem.info;
  let body = null;
  if (searching && sem.state === 'loading') {
    body = [h('span', { text: `טוען את החיפוש לפי משמעות, פעם אחת בלבד… ${nf.format(sem.percent)}%` }),
      h('span', { class: 'sem-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${sem.percent}%` }))];
  } else if (searching && sem.state === 'ask') {
    const b = h('button', { type: 'button', class: 'btn-link', text: `להפעיל חיפוש לפי משמעות (הורדה של כ-${nf.format(sem.megabytes)} מ״ב)` });
    b.addEventListener('click', () => { loadSemanticNow(); });
    body = [h('span', { text: 'מצב חיסכון בנתונים פעיל, לכן החיפוש הוא לפי מילים בלבד. ' }), b];
  } else if (searching && sem.state === 'error') {
    body = [h('span', { text: 'החיפוש לפי משמעות לא נטען. מוצגות התאמות לפי מילים בלבד.' })];
  } else if (searching && sem.state === 'ready' && sem.scores.has(state.q) && sem.found) {
    body = [h('span', { text: sem.found === results.length
      ? 'אין רעיון עם המילים האלה עצמן. מוצגים רעיונות קרובים במשמעות.'
      : `${nf.format(sem.found)} מהרעיונות נמצאו לפי משמעות, בלי המילים עצמן. הם מסומנים ״קרוב במשמעות״.` })];
  }
  el.hidden = !body;
  el.dataset.state = sem.state;
  el.replaceChildren(...(body || []));
}

async function loadSemanticNow() {
  sem.percent = 0;
  setSemState('loading');
  try {
    const { loadSemantic } = await import('./semantic.js');
    sem.api = await loadSemantic(sem.info, (percent) => { sem.percent = percent; renderSemStatus(); });
    setSemState('ready');
    if (state.q) requestSemantic(state.q);
    core.events.dispatchEvent(new Event('semantic'));
  } catch (err) {
    // The catalog works without the model, so this is a warning and not an error.
    console.warn('semantic search is off:', err);
    setSemState('error');
    if (state.q) update({ keepUrl: true });
  }
}

/** Ask the model about the query. The list is drawn again when the answer comes. */
function requestSemantic(q) {
  if (!sem.info || !q || sem.scores.has(q)) return;
  if (sem.state === 'idle') {
    // The model is about 50 MB, so a reader who asked the browser to save data decides.
    if (navigator.connection && navigator.connection.saveData) setSemState('ask'); else loadSemanticNow();
    return;
  }
  if (sem.state !== 'ready') return;
  sem.api.scores(q).then((scores) => {
    if (sem.scores.size > 100) sem.scores.clear();
    sem.scores.set(q, scores);
    if (state.q === q) update({ keepUrl: true });
    core.events.dispatchEvent(new Event('semantic'));
  }).catch((err) => { console.warn('semantic query failed:', err); });
}

/* ------------------------------------------------------------------ facets UI */

function buildFacets() {
  els.facets.replaceChildren(...FACETS.map((f) => {
    const badge = h('span', { class: 'facet-badge', hidden: true });
    const list = h('ul', { class: 'facet-options' });
    f.rows = f.options.map((o, n) => {
      if (f.cloud) {
        const count = h('span', { class: 'tag-n', text: nf.format(o.total) });
        const input = h('button', { type: 'button', class: 'tag-chip', 'aria-pressed': 'false' },
          h('span', { text: o.label }), count);
        const row = h('li', {}, input);
        input.addEventListener('click', () => toggleTag(o.value));
        list.append(row);
        return { o, n, row, input, count };
      }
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
    if ((f.free || f.cloud) && f.options.length > f.limit) {
      find = h('input', { type: 'search', class: 'facet-find', placeholder: `חיפוש ב${f.title}`, 'aria-label': `חיפוש ב${f.title}` });
      find.addEventListener('input', () => { f.find = normalize(find.value.trim()); showRows(f); });
    }
    f.more = more;
    f.badge = badge;
    f.find = '';
    let mode = null;
    if (f.cloud) {
      list.className = 'facet-options tag-cloud';
      // Shown only when two tags or more are selected; see syncFacets.
      f.modeButtons = ['all', 'any'].map((m) => {
        const b = h('button', { type: 'button', class: 'btn', 'data-mode': m, text: m === 'all' ? 'כל התגיות יחד' : 'אחת מהן לפחות' });
        b.addEventListener('click', () => { state.tagMode = m; update(); });
        return b;
      });
      f.mode = mode = h('div', { class: 'tag-mode', role: 'group', 'aria-label': 'איך לצרף את התגיות', hidden: true }, f.modeButtons);
    }
    return h('details', { class: `facet${f.pain ? ' facet-pain' : ''}`, open: f.open || !f.limit || undefined, 'data-facet': f.key,
      hidden: f.options.length ? undefined : true },
      h('summary', {}, f.pain ? h('span', { class: 'pain-dot', 'aria-hidden': 'true' }) : null,
        h('span', { class: 'facet-title', text: f.title }), badge),
      f.pain ? h('p', { class: 'facet-note', text: 'רעיונות שנולדו מתלונות של אנשים אמיתיים' }) : null,
      find, mode, list, more);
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
    // In the cloud a tag that would empty the list is noise, unless the reader asked for the full list.
    if (f.cloud && !f.find && !f.expanded && r.zero && !sel.has(r.o.value)) show = false;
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
      const on = sel.has(r.o.value);
      if (f.cloud) r.input.setAttribute('aria-pressed', String(on)); else r.input.checked = on;
      r.count.textContent = nf.format(n);
      r.zero = n === 0;
      r.row.classList.toggle('is-zero', n === 0 && !on);
      if (f.cloud) r.input.disabled = n === 0 && !on;
    }
    if (f.cloud) {
      f.mode.hidden = sel.size < 2;
      for (const b of f.modeButtons) b.setAttribute('aria-pressed', String(b.dataset.mode === state.tagMode));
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
    if (f.cloud && state.sel[f.key].size > 1) {
      // The same switch as in the sidebar, here because on a phone the sidebar is closed.
      const any = state.tagMode === 'any';
      const b = h('button', { type: 'button', class: 'btn-link tag-mode-link',
        text: any ? 'מוצגים רעיונות עם אחת מהתגיות. להציג רק עם כולן' : 'מוצגים רעיונות עם כל התגיות. להציג גם עם אחת מהן' });
      b.addEventListener('click', () => { state.tagMode = any ? 'all' : 'any'; update(); });
      chips.push(h('li', {}, b));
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
  state.tagMode = 'all';
  for (const f of FACETS) state.sel[f.key].clear();
  update();
}

function toggleTag(tag) {
  const sel = state.sel.tag;
  if (sel.has(tag)) sel.delete(tag); else sel.add(tag);
  if (sel.size < 2) state.tagMode = 'all';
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
  // The tags sit outside the link, because a button inside a link is not valid HTML.
  const tags = h('ul', { class: 'card-tags', 'aria-label': 'תגיות' }, (i.tags || []).slice(0, 3).map((t) => {
    const on = state.sel.tag.has(t);
    const b = h('button', { type: 'button', class: 'tag-chip', 'aria-pressed': String(on), text: t,
      title: on ? `הסרת הסינון לפי ${t}` : `סינון לפי ${t}` });
    b.addEventListener('click', () => { toggleTag(t); window.scrollTo(0, 0); });
    return h('li', {}, b);
  }));
  return h('li', { class: 'card' },
    h('a', { href: `#/idea/${encodeURIComponent(i.id)}`, class: 'card-link' },
      thumb,
      h('div', { class: 'card-body' },
        h('div', { class: 'card-top' },
          h('span', { class: 'card-domain', text: label(DOMAINS, i.domain) }),
          h('span', { class: `stamp stamp-${i.size}`, text: label(SIZES, i.size) })),
        i.sem ? h('p', { class: 'card-sem', text: 'קרוב במשמעות' }) : null,
        i.p ? h('p', { class: 'pain-badge', title: `${i.p.w} · עלה ב־${i.p.c} תלונות` }, h('span', { class: 'pain-dot', 'aria-hidden': 'true' }), h('span', { text: 'מהשטח' })) : null,
        h('h3', { class: 'card-title', text: i.title }),
        h('p', { class: 'card-tagline', text: i.tagline }),
        h('p', { class: 'card-foot', text: [label(PLATFORMS, i.platform), label(LEVELS, i.level), label(TEAMS, i.team)].join(' · ') }))),
    tags);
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
  requestSemantic(state.q);
  const { out, counts } = compute();
  results = out;
  rendered = 0;
  els.grid.replaceChildren();
  els.grid.classList.toggle('is-list', state.view === 'list');
  renderMore();
  syncFacets(counts);
  renderChips();
  // While the model still works on this query, "nothing found" would be too early.
  const waiting = !!state.q && !!sem.info && !sem.scores.has(state.q) && (sem.state === 'loading' || sem.state === 'ready');
  els.empty.hidden = results.length > 0 || waiting;
  renderSemStatus();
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
  const near = (byId.get(idea.id)?.r || []).map((id) => byId.get(id)).filter(Boolean);
  if (near.length) return near;
  const tech = new Set(idea.tech.map(loose));
  const tags = new Set(idea.tags || []);
  return ideas.filter((o) => o.id !== idea.id).map((o) => {
    let score = (o.domain === idea.domain ? 3 : 0) + (o.platform === idea.platform ? 1 : 0);
    score += o.se_areas.filter((a) => idea.se_areas.includes(a)).length * 2;
    score += o.f.tech.filter((t) => tech.has(t)).length;
    score += o.f.tag.filter((t) => tags.has(t)).length * 2;
    return { o, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.o.mix - b.o.mix).slice(0, 4).map((x) => x.o);
}

/** A small line icon (inline SVG, drawn with currentColor). */
const ICONS = {
  back: 'M5 12h14M13 6l6 6-6 6',
  prev: 'M5 12h14M13 6l6 6-6 6',
  next: 'M19 12H5M11 6l-6 6 6 6',
  save: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z',
  arrow: 'M19 12H5M11 6l-6 6 6 6',
  plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8zM12 17v4',
  file: 'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4zM14 3v4h4M9 13h6M9 17h4',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  browser: 'M3 5h18v14H3zM3 9h18M6.5 7h.01M9 7h.01',
};
function icon(name, cls = '') {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (cls) svg.setAttribute('class', cls);
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

/** "מה עלה בשטח": the real complaints an idea answers, with links to where they were seen. */
function painSection(pain) {
  return h('section', { class: 'idea-pain', 'aria-labelledby': 'pain-h' },
    h('p', { class: 'pain-badge' }, h('span', { class: 'pain-dot', 'aria-hidden': 'true' }), h('span', { text: 'מהשטח' })),
    h('h2', { id: 'pain-h', text: 'מה עלה בשטח' }),
    h('p', { class: 'pain-summary', text: pain.summary }),
    h('p', { class: 'pain-meta' },
      h('span', { text: `מי: ${pain.who}` }),
      h('span', { text: `עלה ב־${nf.format(pain.count)} ${pain.count === 1 ? 'תלונה' : 'תלונות'}` })),
    h('ul', { class: 'pain-sources', 'aria-label': 'מקורות' }, pain.sources.map((s) => h('li', {},
      h('a', { href: s.url, target: '_blank', rel: 'noopener nofollow', dir: 'auto' },
        h('span', { class: 'pain-src-title', text: s.title }),
        h('span', { class: 'pain-src-site', text: s.site }))))));
}

async function showIdea(id) {
  if (demoPlayer) { demoPlayer.destroy(); demoPlayer = null; }
  const mode = currentMode();
  const back = mode === 'catalog'
    ? h('a', { class: 'back-link nav-pill', href: stateToHash() }, icon('back'), h('span', { text: 'חזרה לקטלוג' }))
    : h('a', { class: 'back-link nav-pill', href: `#/${mode}` }, icon('back'), h('span', { text: `חזרה ל${MODES.find((m) => m.key === mode).he}` }));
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
    prev ? h('a', { class: 'nav-pill', href: `#/idea/${encodeURIComponent(prev.id)}`, rel: 'prev', title: prev.title }, icon('prev'), h('span', { text: 'הקודם' })) : null,
    at >= 0 ? h('span', { class: 'pager-pos', text: `${nf.format(at + 1)} מתוך ${nf.format(results.length)}` }) : null,
    next ? h('a', { class: 'nav-pill', href: `#/idea/${encodeURIComponent(next.id)}`, rel: 'next', title: next.title }, h('span', { text: 'הבא' }), icon('next')) : null);

  const fact = (term, ...value) => h('div', { class: 'fact' }, h('dt', { text: term }), h('dd', {}, ...value));
  const facts = h('dl', { class: 'facts' },
    fact('משך העבודה', chipLink(label(SIZES, idea.size), 'size', idea.size)),
    fact('רמה', chipLink(label(LEVELS, idea.level), 'level', idea.level)),
    fact('צוות', chipLink(`${label(TEAMS, idea.team)} (${idea.team})`, 'team', String(idea.team))),
    fact('פלטפורמה', chipLink(label(PLATFORMS, idea.platform), 'platform', idea.platform)),
    fact('תחום', chipLink(label(DOMAINS, idea.domain), 'domain', idea.domain)),
    fact('תחומי תוכנה', ...idea.se_areas.map((a) => chipLink(label(AREAS, a), 'area', a))),
    fact('חומרה', h('span', { text: idea.hardware === 'none' ? 'מחשב או טלפון רגיל, בלי ציוד נוסף' : String(idea.hardware) })));

  const ul = (items, cls = '') => h('ul', { class: `plain-list ${cls}`.trim() }, items.map((t) => h('li', { text: t })));
  const demoRoot = h('div', {});
  const similar = related(idea);
  const record = byId.get(idea.id);
  const bridges = (record?.b || []).map((id) => byId.get(id)).filter(Boolean);
  const saveLabel = h('span');
  const saveBtn = h('button', { type: 'button', class: 'btn save-btn' }, icon('save'), saveLabel);
  const paintSave = () => {
    const on = core.shortlist.has(idea.id);
    saveLabel.textContent = on ? 'שמור ברשימה שלי' : 'שמירה ברשימה שלי';
    saveBtn.setAttribute('aria-pressed', String(on));
  };
  paintSave();
  saveBtn.addEventListener('click', () => { core.shortlist.toggle(idea.id); paintSave(); });
  const frameName = label(FRAMES, idea.demo && idea.demo.frame);
  const ideaTags = idea.tags || idea.interests;
  const renamed = idea.interests.filter((t) => !ideaTags.includes(t.trim()));
  const rich = (record?.d || 0) >= RICH;
  const relatedCard = (o, meta, world) => h('li', {},
    h('a', { href: `#/idea/${encodeURIComponent(o.id)}` },
      world ? h('span', { class: 'related-world', text: world }) : null,
      h('span', { class: 'related-title', text: o.title }),
      h('span', { class: 'related-tagline', text: o.tagline }),
      h('span', { class: 'related-meta', text: meta })));

  els.idea.replaceChildren(
    h('nav', { class: 'idea-nav', 'aria-label': 'ניווט בין רעיונות' }, back, pager),
    h('article', { class: 'idea' },
      idea.pain ? painSection(idea.pain) : null,
      h('header', { class: 'idea-hero' },
        h('div', { class: 'idea-head' },
          h('p', { class: 'idea-eyebrow idea-world' },
            h('a', { class: 'world-link', href: filterHash('world', record?.w || ''), text: `עולם ${WORLDS[record?.w] || ''}` }),
            h('span', { class: `detail-badge detail-${rich ? 'rich' : 'brief'}`, text: rich ? 'תיאור מפורט' : 'תיאור תמציתי' })),
          h('h1', { tabindex: '-1', text: idea.title }),
          h('p', { class: 'idea-lead', text: idea.tagline }),
          h('div', { class: 'idea-actions' }, saveBtn)),
        h('aside', { class: 'index-card', 'aria-label': 'כרטיס קטלוגי' },
          h('p', { class: 'index-card-head idea-id' }, h('span', { text: 'כרטיס קטלוגי' }), h('code', { dir: 'ltr', text: idea.id })),
          facts)),
      h('div', { class: 'idea-cols' },
        h('div', { class: 'idea-text' },
          section('הבעיה', h('p', { text: idea.problem })),
          section('מה התוכנה עושה', h('p', { text: idea.solution })),
          section('הגרסה הראשונה', ul(idea.mvp, 'list-mvp')),
          h('section', { class: 'idea-section idea-wow' }, h('h2', { text: 'מה מעניין כאן' }), h('blockquote', {}, h('p', { text: idea.wow }))),
          section('למי זה עוזר', h('p', { text: idea.value })),
          section('איך אפשר להמשיך', ul(idea.extensions, 'list-next')),
          section('חיבורים לשירותים קיימים', idea.integrations.length
            ? h('ul', { class: 'tag-row' }, idea.integrations.map((t) => h('li', { class: 'tag-plain', dir: 'auto', text: t })))
            : h('p', { class: 'muted', text: 'הרעיון עומד בפני עצמו ואינו תלוי בשירות חיצוני.' })),
          section('טכנולוגיות', h('ul', { class: 'tag-row' },
            idea.tech.map((t) => h('li', {}, h('a', { class: 'tag-link tag-tech', dir: 'auto', href: filterHash('tech', loose(t)), text: t }))))),
          section('תגיות', h('ul', { class: 'tag-row' },
            ideaTags.map((t) => h('li', {}, chipLink(t, 'tag', t)))),
            renamed.length ? h('p', { class: 'muted tag-note', text: `תחומי העניין כפי שנכתבו ברעיון: ${idea.interests.join(', ')}` }) : null)),
        h('aside', { class: 'idea-demo', 'aria-label': 'הדגמה' },
          h('h2', {}, h('span', { text: 'הדגמה' }), h('span', { text: frameName })),
          demoRoot,
          h('p', { class: 'muted demo-note', text: 'ההדגמה היא שרטוט של המסכים, לא תוכנה עובדת.' }))),
      bridges.length ? h('section', { class: 'idea-related idea-bridges' },
        h('h2', { text: 'גשרים לעולמות אחרים' }),
        h('p', { text: 'רעיונות מעולמות תוכן אחרים שקרובים לרעיון הזה במשמעות. לפעמים הפתרון של עולם אחד מתאים בדיוק לבעיה של עולם אחר.' }),
        h('ul', { class: 'related-list' }, bridges.map((o) => {
          const shared = (o.tags || []).filter((t) => (record.tags || []).includes(t)).slice(0, 3);
          return relatedCard(o, shared.length ? `במשותף: ${shared.join(', ')}` : `${label(DOMAINS, o.domain)} · ${label(SIZES, o.size)}`, WORLDS[o.w]);
        }))) : null,
      similar.length ? h('section', { class: 'idea-related' },
        h('h2', { text: 'רעיונות קרובים' }),
        h('ul', { class: 'related-list' }, similar.map((o) => relatedCard(o, `${label(DOMAINS, o.domain)} · ${label(SIZES, o.size)}`)))) : null));

  demoPlayer = mountDemo(demoRoot, idea.demo);
  document.title = `${idea.title} · כרטסת רעיונות`;
}

/* ------------------------------------------------------------------ map of the catalog */

const HEAT = ['#f7e4d6', '#eebf9f', '#dc8a62', '#b03d1c', '#6f230d'];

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
      h('p', { class: 'eyebrow', text: 'מבט על' }),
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
      h('h2', { text: 'התגיות הנפוצות' }),
      h('ul', { class: 'tag-row' }, (stats.tags || []).slice(0, 60).map(([t, n]) => h('li', {},
        h('a', { class: 'tag-link', href: filterHash('tag', t) }, h('span', { text: t }), h('span', { class: 'tag-n', text: ` ${nf.format(n)}` })))))),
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
  els.agents.hidden = name !== 'agents';
  els.ux.hidden = name !== 'ux';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/* ------------------------------------------------------------------ interface modes */

const MODE_KEY = 'ideas-ux';
const mounted = new Map();                     // mode key -> {root, api}

function currentMode() {
  const m = document.documentElement.dataset.ux;
  return MODES.some((x) => x.key === m) ? m : 'catalog';
}

/** Remember and show the mode: the page colors, type and density follow it (css/modes.css). */
function setMode(key) {
  document.documentElement.dataset.ux = key;
  try { localStorage.setItem(MODE_KEY, key); } catch { /* private mode */ }
  document.querySelectorAll('#mode-list a').forEach((a) => {
    if (a.dataset.mode === key) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
}

function storedMode() {
  const fromQuery = new URLSearchParams(location.search).get('ux');
  if (MODES.some((m) => m.key === fromQuery)) return fromQuery;
  try { const m = localStorage.getItem(MODE_KEY); if (MODES.some((x) => x.key === m)) return m; } catch { /* none */ }
  return 'catalog';
}

function buildModeBar() {
  $('mode-list').replaceChildren(...MODES.map((m) => h('li', {},
    h('a', { href: m.key === 'catalog' ? '#/' : `#/${m.key}`, 'data-mode': m.key, title: m.hint },
      h('span', { class: 'mode-name', text: m.he }), h('span', { class: 'mode-hint', text: m.hint })))));
}

async function showMode(key, rest) {
  for (const [k, m] of mounted) m.root.hidden = k !== key;
  let m = mounted.get(key);
  if (!m) {
    const root = h('div', { class: `ux-root ux-${key}` });
    els.ux.append(root);
    m = { root, api: null };
    mounted.set(key, m);
    try {
      const mod = await import(`./ux/${key}.js`);
      m.api = mod.mount(root, core) || {};
    } catch (err) {
      console.error(err);
      root.replaceChildren(h('p', { class: 'empty', text: 'לא ניתן לטעון את הממשק הזה.' }));
      return;
    }
  }
  if (m.api && m.api.show) m.api.show(rest || '');
  document.title = `${MODES.find((x) => x.key === key).he} · כרטסת רעיונות`;
}

/* ------------------------------------------------------------------ page for agents */

function showAgents() {
  const base = new URL('.', location.href).href;
  const code = (t, lang) => {
    const copy = h('button', { type: 'button', class: 'code-copy', text: 'העתקה' });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(t); copy.textContent = 'הועתק'; } catch { copy.textContent = 'לא הועתק'; }
      setTimeout(() => { copy.textContent = 'העתקה'; }, 1600);
    });
    return h('div', { class: 'code-block' },
      h('div', { class: 'code-head', dir: 'ltr' }, h('span', { class: 'code-lang', text: lang }), copy),
      h('pre', { class: 'agent-code', dir: 'ltr' }, h('code', { text: t })));
  };
  const panel = (iconName, title, wide, ...body) => h('section', { class: `agent-panel${wide ? ' is-wide' : ''}` },
    h('div', { class: 'agent-panel-head' }, h('span', { class: 'agent-icon' }, icon(iconName)), h('h2', { text: title })), ...body);
  const step = (labelText, ...body) => h('div', { class: 'agent-step' }, h('p', { class: 'agent-step-label', text: labelText }), ...body);
  els.agents.replaceChildren(
    h('header', { class: 'page-hero' },
      h('p', { class: 'eyebrow', text: 'לסוכנים ולמפתחים' }),
      h('h1', { tabindex: '-1', text: 'הקטלוג לסוכנים ולמודלי שפה' }),
      h('p', { class: 'idea-lead', text: 'כל מה שהאתר מציג זמין גם כקבצים קבועים שסוכן יכול לקרוא, וגם דרך שרת MCP שרץ מקומית.' })),
    h('div', { class: 'agents-grid' },
      panel('plug', 'שרת MCP', true,
        h('p', {}, 'השרת נמצא במאגר בקובץ ', h('code', { dir: 'ltr', text: 'mcp/server.py' }),
          '. הוא כתוב ב-Python בלי חבילות חיצוניות, קורא את הקטלוג מהמאגר או מכתובת האתר, ומציע כלים לחיפוש (גם לפי משמעות, כשהחבילות numpy ו-onnxruntime מותקנות), לסינון, להמלצה לפי פרופיל, לרעיונות קרובים ולגשרים בין עולמות.'),
        h('div', { class: 'agent-cols' },
          step('הגדרה בלקוח MCP', code(`{
  "mcpServers": {
    "project-ideas": {
      "command": "python3",
      "args": ["mcp/server.py"]
    }
  }
}`, 'json')),
          step('בלי עותק של המאגר, קריאה מהאתר', code(`python3 mcp/server.py \\
  --source ${base}`, 'shell')),
          step('כשרת HTTP (Streamable HTTP, JSON)', code('python3 mcp/server.py --http 8765', 'shell')))),
      panel('file', 'קבצים קבועים', false,
        h('div', { class: 'file-list' }, [
          ['llms.txt', 'הסבר קצר למודלי שפה: מה יש כאן ואיך לקרוא'],
          ['data/llms-full.txt', 'כל הרעיונות בקובץ טקסט אחד'],
          ['data/ideas.jsonl', 'כל הרעיונות, רעיון בשורה'],
          ['data/api/catalog.json', 'תיאור הקטלוג: שדות, עולמות, תגיות וקישורים'],
          ['data/api/ideas/{id}.json', 'רעיון אחד במלואו, עם רעיונות קרובים וגשרים'],
          ['data/api/ideas/{id}.md', 'רעיון אחד ב-Markdown'],
        ].map(([path, text]) => h('a', { class: 'file-row', href: path.replace('{id}', 'grocery-price-compare') },
          h('span', { class: 'file-path', dir: 'ltr', text: path }), h('span', { class: 'file-desc', text: text }), icon('arrow', 'file-arrow'))))),
      panel('link', 'קישורים שסוכן יכול לבנות', false,
        h('p', { text: 'כל מצב באתר הוא כתובת. חיפוש, סינון, רעיון בודד וממשק מסוים נפתחים ישירות מהקישור.' }),
        code(`${base}#/?q=עזרה לקשישים
${base}#/?world=home&detail=rich&size=S
${base}#/idea/{id}
${base}?ux=table#/table`, 'url')),
      panel('browser', 'בתוך הדפדפן', true,
        h('p', {}, 'סוכן שמפעיל דפדפן יכול לקרוא ל-', h('code', { dir: 'ltr', text: 'window.ideasCatalog' }),
          '. כשהדפדפן תומך ב-WebMCP (', h('code', { dir: 'ltr', text: 'navigator.modelContext' }), '), הדף רושם את אותם כלים גם שם.'),
        h('ul', { class: 'api-list' }, [
          ['search(text, limit)', 'חיפוש לפי מילים ומשמעות'],
          ['get(id)', 'רעיון אחד במלואו'],
          ['filter({world, size, level, tag})', 'סינון לפי שדות'],
          ['bridges(id)', 'רעיונות קרובים מעולמות אחרים'],
          ['related(id)', 'רעיונות קרובים'],
          ['open(id)', 'פתיחת דף הרעיון'],
        ].map(([sig, text]) => h('li', {}, h('code', { text: sig }), h('span', { text })))),
        code("const hits = await window.ideasCatalog.search('recycling', 5);\nconst idea = await window.ideasCatalog.get(hits[0].id);", 'js'))));
  document.title = 'לסוכנים · כרטסת רעיונות';
}

async function route() {
  let r = parseHash(location.hash);
  // An empty address opens the interface the reader chose last time.
  if (r.name === 'catalog' && (!location.hash || location.hash === '#' || location.hash === '#/') && !routedOnce && storedMode() !== 'catalog') {
    routedOnce = true;
    history.replaceState(null, '', `#/${storedMode()}`);
    r = parseHash(location.hash);
  }
  routedOnce = true;
  if (r.name === 'catalog') setMode('catalog');
  else if (r.name === 'ux') setMode(r.mode);
  const wasCatalog = !els.catalog.hidden;
  if (wasCatalog && r.name !== 'catalog') catalogScroll = window.scrollY;
  closeFilters();

  if (r.name === 'catalog') {
    const changed = location.hash !== lastRoute && stateToHash() !== stateToHash(r);
    if (changed) {
      state.q = r.q; state.sort = r.sort; state.view = r.view; state.tagMode = r.tagMode;
      for (const f of FACETS) state.sel[f.key] = new Set([...r.sel[f.key]].filter((v) => f.byValue.has(v)));
      els.q.value = state.q;
      update({ keepUrl: true });
      canonicalUrl();
    }
    lastRoute = location.hash;
    if (demoPlayer) { demoPlayer.destroy(); demoPlayer = null; }
    showView('catalog');
    document.title = 'כרטסת רעיונות · רעיונות לפרויקטים בתוכנה';
    window.scrollTo(0, wasCatalog || changed ? 0 : catalogScroll);
    return;
  }
  if (demoPlayer && r.name !== 'idea') { demoPlayer.destroy(); demoPlayer = null; }
  showView(r.name);
  window.scrollTo(0, 0);
  if (r.name === 'ux') { await showMode(r.mode, r.rest); return; }
  if (r.name === 'idea') await showIdea(r.id); else if (r.name === 'agents') showAgents(); else await showMap();
  const heading = (r.name === 'idea' ? els.idea : r.name === 'agents' ? els.agents : els.map).querySelector('h1');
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

/* ------------------------------------------------------------------ for agents in the browser */

function exposeForAgents() {
  const brief = (i) => ({ id: i.id, title: i.title, tagline: i.tagline, world: i.w, domain: i.domain, size: i.size,
    level: i.level, team: i.team, platform: i.platform, tags: i.tags, detail: i.d, url: `#/idea/${i.id}`,
    ...(i.p ? { pain: { summary: i.p.s, who: i.p.w, count: i.p.c } } : {}) });
  const painFirst = (list) => list.slice().sort((a, b) => !!b.p - !!a.p);
  const api = {
    version: 1,
    count: () => ideas.length,
    worlds: () => core.worlds.map((w) => ({ key: w.key, he: w.he, en: w.en, everyday: w.everyday })),
    search: (text, limit = 20, opts = {}) => searchIdeas(String(text || '')).filter((i) => !opts.onlyPain || i.p).slice(0, limit).map(brief),
    pains: (limit = 50) => painFirst(ideas.filter((i) => i.p)).slice(0, limit).map(brief),
    filter: (f = {}, limit = 50) => painFirst(ideas).filter((i) => (!f.onlyPain || i.p) && (!f.world || i.w === f.world) && (!f.size || i.size === f.size)
      && (!f.level || i.level === f.level) && (!f.domain || i.domain === f.domain)
      && (!f.tag || (i.tags || []).includes(f.tag)) && (!f.minDetail || i.d >= f.minDetail)).slice(0, limit).map(brief),
    get: async (id) => (await fullById).get(id) || null,
    bridges: (id) => (byId.get(id)?.b || []).map((b) => brief(byId.get(b))),
    related: (id) => (byId.get(id)?.r || []).map((b) => brief(byId.get(b))),
    open: (id) => { location.hash = `#/idea/${encodeURIComponent(id)}`; },
  };
  window.ideasCatalog = api;
  // WebMCP: a browser that offers navigator.modelContext lets an agent call these tools directly.
  const mc = navigator.modelContext;
  if (mc && typeof mc.provideContext === 'function') {
    const tool = (name, description, properties, run) => ({ name, description,
      inputSchema: { type: 'object', properties }, async execute(args) {
        return { content: [{ type: 'text', text: JSON.stringify(await run(args || {})) }] };
      } });
    try {
      mc.provideContext({ tools: [
        tool('search_ideas', 'Search the Hebrew project-idea catalog by words and meaning. onlyPain: only ideas born from real user complaints.', { text: { type: 'string' }, limit: { type: 'number' }, onlyPain: { type: 'boolean' } }, (a) => api.search(a.text, a.limit, { onlyPain: a.onlyPain })),
        tool('filter_ideas', 'Filter ideas by world, size (S/M/L), level, domain, tag, minimum detail, or onlyPain (real user complaints). Real pains come first.', { world: { type: 'string' }, size: { type: 'string' }, level: { type: 'string' }, domain: { type: 'string' }, tag: { type: 'string' }, minDetail: { type: 'number' }, onlyPain: { type: 'boolean' } }, (a) => api.filter(a)),
        tool('get_idea', 'Get one idea in full by id.', { id: { type: 'string' } }, (a) => api.get(a.id)),
        tool('idea_bridges', 'Ideas from other content worlds that are close to this idea.', { id: { type: 'string' } }, (a) => api.bridges(a.id)),
      ] });
    } catch (err) { console.warn('WebMCP registration failed:', err); }
  }
}

/* ------------------------------------------------------------------ start */

function bind() {
  let timer = 0;
  els.q.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = els.q.value.trim();
      if (!els.ux.hidden && mounted.get(currentMode())?.api?.query) mounted.get(currentMode()).api.query(state.q);
      else if (els.catalog.hidden) location.hash = stateToHash(); else update();
    }, 140);
  });
  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(timer);
    state.q = els.q.value.trim();
    if (!els.ux.hidden && mounted.get(currentMode())?.api?.query) mounted.get(currentMode()).api.query(state.q);
    else if (els.catalog.hidden) location.hash = stateToHash(); else update();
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
  buildModeBar();
  setMode(storedMode());
  bind();
  try {
    const index = await getJSON('data/index.json');
    ideas = index.ideas;
    tagAlias = index.tag_alias || {};
    core.worlds = index.worlds || [];
    for (const w of core.worlds) { WORLDS[w.key] = w.he; core.worldName[w.key] = w.he; }
    if (index.semantic && index.semantic.count === ideas.length && typeof Worker === 'function') {
      sem.info = index.semantic;
      sem.megabytes = Math.round((index.semantic.download_bytes || 50e6) / 1e6);
      sem.state = 'idle';
    }
  } catch (err) {
    els.count.textContent = 'לא ניתן לטעון את הרעיונות.';
    els.grid.replaceChildren(h('li', { class: 'empty' },
      h('p', { text: 'הקובץ data/index.json חסר. יש להריץ python3 scripts/build.py ולרענן את הדף.' })));
    console.error(err);
    return;
  }
  byId = new Map(ideas.map((i) => [i.id, i]));
  prepare(ideas);
  tagByKey = new Map(FACET.tag.options.map((o) => [tagKey(o.value), o.value]));
  // The full records are large, so they load after the catalog is on screen.
  fullById = getJSON('data/ideas.json').then((d) => new Map(d.ideas.map((i) => [i.id, i])));
  fullById.catch((err) => console.error(err));
  statsPromise = getJSON('data/stats.json');
  statsPromise.catch(() => {});
  els.brandCount.textContent = `${nf.format(ideas.length)} רעיונות לפרויקטים בתוכנה`;
  buildFacets();
  Object.assign(core, { ideas, byId, full: fullById, stats: statsPromise, search: searchIdeas });
  exposeForAgents();

  const r = parseHash(location.hash);
  if (r.name === 'catalog') {
    state.q = r.q; state.sort = r.sort; state.view = r.view; state.tagMode = r.tagMode;
    for (const f of FACETS) state.sel[f.key] = new Set([...r.sel[f.key]].filter((v) => f.byValue.has(v)));
    els.q.value = state.q;
  }
  update({ keepUrl: true });
  if (r.name === 'catalog') canonicalUrl();
  lastRoute = r.name === 'catalog' ? location.hash : null;
  await route();
}

start();
