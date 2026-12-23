// Table mode: every idea in one dense, sortable grid, like a spreadsheet.
// Keyboard first: j/k or the arrows move between rows, Enter opens, Space shows the
// details in place. The current rows can be downloaded as CSV or JSON.
import { h } from '../demo.js';
import { DOMAINS, LEVELS, PLATFORMS, SIZES, label } from '../labels.js';

const RANK = { S: 0, M: 1, L: 2, beginner: 0, intermediate: 1, advanced: 2 };
const DENSITY_KEY = 'ideas-table-density';

// Static inline icons (no user data inside), 16px grid, stroke follows currentColor.
const SVG = {
  sort: '<path d="M5 6.5 8 3.5l3 3M5 9.5l3 3 3-3"/>',
  chev: '<path d="M10 4 6 8l4 4"/>',
  down: '<path d="M4 6l4 4 4-4"/>',
  dl: '<path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10"/>',
  x: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
  rows: '<path d="M2.5 4h11M2.5 8h11M2.5 12h11"/>',
  rowsLoose: '<path d="M2.5 3.5h11M2.5 8h11M2.5 12.5h11"/><path d="M2.5 5.5h7M2.5 10h7" opacity=".45"/>',
  open: '<path d="M9 3h4v4M13 3 7.5 8.5M11.5 9.5V13h-9V4.5H6"/>',
  star: '<path d="M8 2.2l1.75 3.6 3.95.55-2.86 2.78.68 3.94L8 11.2l-3.52 1.87.68-3.94L2.3 6.35l3.95-.55z"/>',
  filter: '<path d="M2.5 3.5h11l-4.2 5v4l-2.6 1.2V8.5z"/>',
  pain: '<path d="M8 2.2 14.3 13.5H1.7z"/><path d="M8 6.5v3M8 11.6h.01"/>',
  empty: '<rect x="2.5" y="3" width="11" height="10" rx="1.5"/><path d="M2.5 6.5h11M6.5 6.5V13"/>',
};
const icon = (name, cls = '') => {
  const s = h('span', { class: `tb-i ${cls}`, 'aria-hidden': 'true' });
  s.innerHTML = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${SVG[name]}</svg>`;
  return s;
};
const fmt = new Intl.NumberFormat('he-IL');

function ensureStyles() {
  if (document.querySelector('link[href$="ux-table.css"]')) return;
  document.head.append(h('link', { rel: 'stylesheet', href: 'css/ux-table.css' }));
}

export function mount(root, core) {
  ensureStyles();
  // "כאב": how many real complaints an idea answers (0 = not born from complaints).
  const painTotal = core.ideas.reduce((n, i) => n + (i.p ? 1 : 0), 0);
  const COLS = [
    { key: 'title', he: 'רעיון', get: (i) => i.title },
    painTotal ? { key: 'p', he: 'כאב אמיתי', get: (i) => (i.p ? i.p.c : 0), num: true } : null,
    { key: 'w', he: 'עולם', get: (i) => core.worldName[i.w] || i.w },
    { key: 'domain', he: 'תחום', get: (i) => label(DOMAINS, i.domain) },
    { key: 'size', he: 'משך', get: (i) => label(SIZES, i.size), sort: (i) => RANK[i.size] },
    { key: 'level', he: 'רמה', get: (i) => label(LEVELS, i.level), sort: (i) => RANK[i.level] },
    { key: 'team', he: 'צוות', get: (i) => i.team, num: true },
    { key: 'platform', he: 'פלטפורמה', get: (i) => label(PLATFORMS, i.platform) },
    { key: 'd', he: 'פירוט', get: (i) => i.d, num: true },
    { key: 'tags', he: 'תגיות', get: (i) => (i.tags || []).slice(0, 3).join(', '), nosort: true },
  ].filter(Boolean);
  const SPAN = COLS.length + 1; // + row-number gutter
  const f = { pain: '', w: '', size: '', level: '', platform: '', detail: '' };
  const DEFAULT_SORT = painTotal ? 'p' : 'd';   // real pains first, then the detailed ideas
  let q = '';
  let sortKey = DEFAULT_SORT;
  let dir = -1;
  let rows = [];
  let limit = 150;
  const expanded = new Set();
  const collator = new Intl.Collator('he');
  let density = 'compact';
  try { density = localStorage.getItem(DENSITY_KEY) === 'cozy' ? 'cozy' : 'compact'; } catch { /* private mode */ }

  function compute() {
    let list = q ? core.search(q) : core.ideas.slice();
    list = list.filter((i) => (!f.pain || (f.pain === 'yes' ? !!i.p : !i.p)) && (!f.w || i.w === f.w) && (!f.size || i.size === f.size) && (!f.level || i.level === f.level)
      && (!f.platform || i.platform === f.platform) && (!f.detail || (f.detail === 'rich' ? i.d >= 60 : i.d < 60)));
    if (sortKey !== 'score') {
      const col = COLS.find((c) => c.key === sortKey);
      const val = col.sort || col.get;
      list.sort((a, b) => {
        const x = val(a); const y = val(b);
        return dir * (typeof x === 'number' ? x - y : collator.compare(String(x), String(y))) || (sortKey === 'p' ? b.d - a.d : 0);
      });
    }
    rows = list;
  }

  /* ---------------------------------------------------------------- toolbar */
  const filterEls = {};
  const filter = (key, he, options) => {
    const s = h('select', { 'aria-label': he },
      h('option', { value: '', text: 'הכול' }),
      options.map(([v, t]) => h('option', { value: v, text: t })));
    s.value = f[key];
    const wrapEl = h('label', { class: 'tb-flt' }, h('span', { class: 'tb-flt-k', text: he }), s, icon('down', 'tb-flt-chev'));
    s.addEventListener('change', () => { f[key] = s.value; limit = 150; syncFilters(); draw(); });
    filterEls[key] = { s, wrapEl };
    return wrapEl;
  };
  const clearBtn = h('button', { type: 'button', class: 'tb-clear', hidden: true }, icon('x'), h('span', { text: 'ניקוי הסינון' }));
  clearBtn.addEventListener('click', () => {
    for (const k of Object.keys(f)) f[k] = '';
    limit = 150; syncFilters(); draw();
    filterEls.w.s.focus();
  });
  function syncFilters() {
    let n = 0;
    for (const [k, { s, wrapEl }] of Object.entries(filterEls)) {
      s.value = f[k];
      wrapEl.classList.toggle('is-set', !!f[k]);
      if (f[k]) n += 1;
    }
    clearBtn.hidden = n === 0;
  }

  const download = (kind) => {
    const data = rows.map((i) => ({ id: i.id, title: i.title, tagline: i.tagline, world: i.w, domain: i.domain, size: i.size,
      level: i.level, team: i.team, platform: i.platform, detail: i.d, tags: (i.tags || []).join('; '),
      pain_count: i.p ? i.p.c : 0, pain_who: i.p ? i.p.w : '', pain: i.p ? i.p.s : '', url: `${new URL('.', location.href).href}#/idea/${i.id}` }));
    let text;
    if (kind === 'json') text = JSON.stringify(data, null, 1);
    else {
      const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
      text = `﻿${Object.keys(data[0] || { id: 1 }).join(',')}\n${data.map((r) => Object.values(r).map(cell).join(',')).join('\n')}`;
    }
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: kind === 'json' ? 'application/json' : 'text/csv' })), download: `ideas.${kind}` });
    document.body.append(a); a.click(); a.remove();
  };

  const densityBtns = ['compact', 'cozy'].map((d) => {
    const b = h('button', { type: 'button', class: 'tb-seg-b', 'aria-pressed': String(density === d), title: d === 'compact' ? 'שורות צפופות' : 'שורות מרווחות, עם תקציר' },
      icon(d === 'compact' ? 'rows' : 'rowsLoose'), h('span', { class: 'visually-hidden', text: d === 'compact' ? 'צפוף' : 'מרווח' }));
    b.addEventListener('click', () => {
      density = d;
      try { localStorage.setItem(DENSITY_KEY, d); } catch { /* private mode */ }
      for (const x of densityBtns) x.setAttribute('aria-pressed', String(x === b));
      shell.dataset.density = d;
      drawRows();
    });
    return b;
  });

  const exportBtn = (kind) => {
    const b = h('button', { type: 'button', class: 'tb-seg-b tb-seg-text', title: `הורדת השורות המסוננות כ-${kind.toUpperCase()}` },
      icon('dl'), h('span', { text: kind.toUpperCase() }));
    b.addEventListener('click', () => download(kind));
    return b;
  };

  const total = h('span', { class: 'tb-total' });
  const queryChip = h('span', { class: 'tb-q', hidden: true });
  const bar = h('div', { class: 'tb-bar' },
    h('div', { class: 'tb-bar-top' },
      h('div', { class: 'tb-titles' },
        h('h1', { class: 'tb-h1', tabindex: '-1' }, h('span', { text: 'טבלת הרעיונות' })),
        total, queryChip),
      h('div', { class: 'tb-tools' },
        h('div', { class: 'tb-seg', role: 'group', 'aria-label': 'צפיפות השורות' }, densityBtns),
        h('div', { class: 'tb-seg', role: 'group', 'aria-label': 'הורדה' }, h('span', { class: 'tb-seg-k', text: 'הורדה' }), exportBtn('csv'), exportBtn('json')))),
    h('div', { class: 'tb-filters', role: 'group', 'aria-label': 'סינון' },
      icon('filter', 'tb-filters-i'),
      painTotal ? filter('pain', 'כאב אמיתי', [['yes', `רק כאבים אמיתיים (${fmt.format(painTotal)})`], ['no', 'בלי']]) : null,
      filter('w', 'עולם', core.worlds.map((w) => [w.key, w.he])),
      filter('size', 'משך', ['S', 'M', 'L'].map((v) => [v, label(SIZES, v)])),
      filter('level', 'רמה', ['beginner', 'intermediate', 'advanced'].map((v) => [v, label(LEVELS, v)])),
      filter('platform', 'פלטפורמה', Object.keys(PLATFORMS).map((v) => [v, label(PLATFORMS, v)])),
      filter('detail', 'פירוט', [['rich', 'מפורט'], ['brief', 'תמציתי']]),
      clearBtn));

  const wrap = h('div', { class: 'tb-wrap', tabindex: '-1' });
  const status = h('p', { class: 'tb-status', role: 'status' });
  const more = h('button', { type: 'button', class: 'tb-more', hidden: true });
  more.addEventListener('click', () => { limit += 300; drawRows(); });
  const keys = h('p', { class: 'tb-keys' },
    h('kbd', { text: 'J' }), h('kbd', { text: 'K' }), h('span', { text: 'מעבר' }),
    h('kbd', { text: 'Enter' }), h('span', { text: 'פתיחה' }),
    h('kbd', { text: 'רווח' }), h('span', { text: 'פרטים' }));
  const foot = h('div', { class: 'tb-foot' }, status, more, keys);
  const grid = h('div', { class: 'tb-grid' }, wrap, foot);
  const shell = h('div', { class: 'tb', 'data-density': density }, bar, grid);
  root.append(shell);

  /* ---------------------------------------------------------------- cells */
  const worldIndex = (w) => Math.max(0, core.worlds.findIndex((x) => x.key === w));
  const tierBars = (n, cls) => {
    const s = h('span', { class: `tb-tier ${cls}`, 'aria-hidden': 'true' });
    for (let k = 0; k < 3; k += 1) s.append(h('i', { class: k <= n ? 'on' : '' }));
    return s;
  };
  function cell(c, i) {
    switch (c.key) {
      case 'title': {
        const td = h('td', { class: 'c-title' },
          h('div', { class: 'tb-tt' },
            icon('chev', 'tb-chev'),
            h('div', { class: 'tb-tt-txt' },
              h('a', { href: `#/idea/${encodeURIComponent(i.id)}`, tabindex: '-1', text: i.title }),
              i.sem ? h('span', { class: 'tb-sem', text: 'קרוב במשמעות' }) : null,
              density === 'cozy' && i.tagline ? h('span', { class: 'tb-tag-line', text: i.tagline }) : null)));
        return td;
      }
      case 'p':
        return h('td', { class: 'c-pain num' }, i.p
          ? h('span', { class: 'tb-pain', title: `${i.p.w} · עלה ב־${i.p.c} תלונות` }, icon('pain'), h('span', { class: 'tb-n', text: String(i.p.c) }),
            h('span', { class: 'visually-hidden', text: ' תלונות' }))
          : h('span', { class: 'tb-pain-none', 'aria-label': 'לא', text: '—' }));
      case 'w':
        return h('td', { class: 'c-w' }, h('span', { class: `tb-world wc${worldIndex(i.w)}` }, h('i', { 'aria-hidden': 'true' }), core.worldName[i.w] || i.w));
      case 'domain':
        return h('td', { class: 'c-dom', text: label(DOMAINS, i.domain) });
      case 'size':
        return h('td', { class: 'c-size' }, h('span', { class: `tb-size sz-${i.size}` }, h('b', { text: i.size }), label(SIZES, i.size)));
      case 'level':
        return h('td', { class: 'c-lvl' }, h('span', { class: `tb-lvl lv${RANK[i.level] ?? 0}` }, tierBars(RANK[i.level] ?? 0, ''), label(LEVELS, i.level)));
      case 'team': {
        const pips = h('span', { class: 'tb-pips', 'aria-hidden': 'true' });
        for (let k = 1; k <= 4; k += 1) pips.append(h('i', { class: k <= i.team ? 'on' : '' }));
        return h('td', { class: 'c-team num' }, h('span', { class: 'tb-team' }, h('span', { class: 'tb-n', text: String(i.team) }), pips));
      }
      case 'platform':
        return h('td', { class: 'c-plat', text: label(PLATFORMS, i.platform) });
      case 'd':
        return h('td', { class: 'c-d num' }, h('span', { class: `tb-meter${i.d >= 60 ? ' rich' : ''}` },
          h('span', { class: 'tb-n', text: String(i.d) }),
          h('span', { class: 'tb-meter-t', 'aria-hidden': 'true' }, h('span', { style: `inline-size:${Math.max(4, Math.min(100, i.d))}%` }))));
      case 'tags':
        return h('td', { class: 'c-tags' }, h('span', { class: 'tb-tags' }, (i.tags || []).slice(0, 3).map((t) => h('span', { class: 'tb-tag', text: t }))));
      default:
        return h('td', { text: String(c.get(i)) });
    }
  }

  function detail(i) {
    const bridges = (i.b || []).map((b) => core.byId.get(b)).filter(Boolean);
    const saved = core.shortlist.has(i.id);
    const save = h('button', { type: 'button', class: 'tb-btn', 'aria-pressed': String(saved) }, icon('star'), h('span', { text: saved ? 'שמור' : 'שמירה' }));
    save.addEventListener('click', (e) => {
      e.stopPropagation();
      const on = core.shortlist.toggle(i.id);
      save.setAttribute('aria-pressed', String(on));
      save.lastChild.textContent = on ? 'שמור' : 'שמירה';
    });
    const panel = h('div', { class: 'tb-panel' },
      h('div', { class: 'tb-panel-main' },
        i.p ? h('div', { class: 'tb-panel-pain' }, icon('pain'),
          h('p', {}, h('b', { text: 'הכאב: ' }), i.p.s, h('span', { class: 'tb-panel-pain-m', text: ` · ${i.p.w} · עלה ב־${fmt.format(i.p.c)} תלונות` }))) : null,
        h('p', { class: 'tb-panel-lead', text: i.tagline || '' }),
        bridges.length ? h('div', { class: 'tb-panel-sec' },
          h('h3', { text: 'גשרים לעולמות אחרים' }),
          h('ul', { class: 'tb-bridges' }, bridges.map((o) => h('li', {},
            h('a', { href: `#/idea/${encodeURIComponent(o.id)}`, class: 'tb-bridge' },
              h('span', { class: `tb-world wc${worldIndex(o.w)}` }, h('i', { 'aria-hidden': 'true' }), core.worldName[o.w] || o.w),
              h('span', { class: 'tb-bridge-t', text: o.title })))))) : null,
        h('div', { class: 'tb-panel-act' },
          h('a', { class: 'tb-btn tb-btn-primary', href: `#/idea/${encodeURIComponent(i.id)}` }, h('span', { text: 'לעמוד הרעיון' }), icon('open')),
          save)),
      h('dl', { class: 'tb-panel-meta' },
        h('div', {}, h('dt', { text: 'מזהה' }), h('dd', { dir: 'ltr', class: 'tb-mono', text: i.id })),
        h('div', {}, h('dt', { text: 'תחום' }), h('dd', { text: label(DOMAINS, i.domain) })),
        h('div', {}, h('dt', { text: 'פלטפורמה' }), h('dd', { text: label(PLATFORMS, i.platform) })),
        (i.tech || []).length ? h('div', { class: 'wide' }, h('dt', { text: 'טכנולוגיות' }),
          h('dd', { class: 'tb-chips', dir: 'ltr' }, i.tech.map((t) => h('span', { class: 'tb-chip', text: t })))) : null,
        (i.tags || []).length ? h('div', { class: 'wide' }, h('dt', { text: 'תגיות' }),
          h('dd', { class: 'tb-chips' }, i.tags.map((t) => h('span', { class: 'tb-tag', text: t })))) : null));
    return h('tr', { class: 'tb-more-row' }, h('td', { colspan: String(SPAN) }, panel));
  }

  function row(i, n) {
    const open = expanded.has(i.id);
    const tr = h('tr', { tabindex: '-1', 'data-id': i.id, class: `${n % 2 ? 'z' : ''}${open ? ' is-open' : ''}`, 'aria-expanded': String(open) },
      h('td', { class: 'c-n', text: String(n + 1) }),
      COLS.map((c) => cell(c, i)));
    tr.addEventListener('click', (e) => { if (!e.target.closest('a')) toggle(i.id); });
    return open ? [tr, detail(i)] : [tr];
  }

  function toggle(id) {
    if (expanded.has(id)) expanded.delete(id); else expanded.add(id);
    drawRows();
    const tr = wrap.querySelector(`tr[data-id="${CSS.escape(id)}"]`);
    if (tr) tr.focus({ preventScroll: false });
  }

  /* ---------------------------------------------------------------- drawing */
  let tbody;
  function drawRows() {
    if (!rows.length) {
      const clear = h('button', { type: 'button', class: 'tb-btn tb-btn-primary', text: 'ניקוי הסינון' });
      clear.addEventListener('click', () => clearBtn.click());
      tbody.replaceChildren(h('tr', { class: 'tb-empty-row' }, h('td', { colspan: String(SPAN) },
        h('div', { class: 'tb-empty' }, icon('empty', 'tb-empty-i'),
          h('p', { class: 'tb-empty-h', text: 'אין שורות שמתאימות' }),
          h('p', { text: q ? 'נסו חיפוש אחר או הסירו חלק מהסינונים.' : 'הסירו חלק מהסינונים כדי לראות עוד רעיונות.' }),
          Object.values(f).some(Boolean) ? clear : null))));
    } else {
      tbody.replaceChildren(...rows.slice(0, limit).flatMap(row));
    }
    const shown = Math.min(limit, rows.length);
    total.textContent = `${fmt.format(rows.length)} רעיונות`;
    status.replaceChildren(
      h('span', { class: 'tb-status-n', text: fmt.format(shown) }),
      h('span', { text: ` מתוך ${fmt.format(rows.length)} שורות` }),
      sortKey === 'score' ? h('span', { class: 'tb-status-s', text: ' · ממוין לפי התאמה לחיפוש' })
        : h('span', { class: 'tb-status-s', text: ` · ממוין לפי ${COLS.find((c) => c.key === sortKey).he}, ${dir > 0 ? 'בסדר עולה' : 'בסדר יורד'}` }));
    more.hidden = rows.length <= limit;
    more.textContent = `טעינת עוד ${fmt.format(Math.min(300, rows.length - limit))}`;
    queryChip.hidden = !q;
    queryChip.textContent = q ? `חיפוש: ${q}` : '';
  }

  function draw() {
    compute();
    tbody = h('tbody');
    const head = h('tr', {},
      h('th', { scope: 'col', class: 'c-n' }, h('span', { class: 'visually-hidden', text: 'מספר שורה' }), h('span', { 'aria-hidden': 'true', text: '#' })),
      COLS.map((c) => {
        const active = sortKey === c.key;
        const cls = `c-${{ title: 'title', p: 'pain', w: 'w', domain: 'dom', size: 'size', level: 'lvl', team: 'team', platform: 'plat', d: 'd', tags: 'tags' }[c.key]}${c.num ? ' num' : ''}`;
        if (c.nosort) return h('th', { scope: 'col', class: cls }, h('span', { class: 'tb-th', text: c.he }));
        const b = h('button', { type: 'button', class: 'tb-th' }, h('span', { text: c.he }), icon(active ? 'down' : 'sort', `tb-sort${active ? (dir > 0 ? ' asc' : ' desc') : ''}`));
        b.addEventListener('click', () => {
          if (sortKey === c.key) dir = -dir; else { sortKey = c.key; dir = c.num ? -1 : 1; }
          draw();
          wrap.querySelector(`th.${cls.split(' ')[0]} button`)?.focus();
        });
        return h('th', { scope: 'col', class: cls, 'aria-sort': active ? (dir > 0 ? 'ascending' : 'descending') : null }, b);
      }));
    wrap.replaceChildren(h('table', { class: 'tb-table' },
      h('caption', { class: 'visually-hidden', text: 'כל הרעיונות. לחיצה על כותרת עמודה ממיינת.' }), h('thead', {}, head), tbody));
    drawRows();
  }

  /* ---------------------------------------------------------------- layout */
  // The grid is its own scroll area so the header row and the title column stay put.
  // Its height fills the window below the toolbar.
  function fit() {
    if (root.hidden || root.closest('[hidden]')) return;
    const top = wrap.getBoundingClientRect().top + window.scrollY;
    const avail = window.innerHeight - top - foot.offsetHeight - 12;
    shell.style.setProperty('--tb-h', `${Math.max(360, Math.round(avail))}px`);
    shell.style.setProperty('--tb-w', `${wrap.clientWidth}px`);
  }
  window.addEventListener('resize', fit, { passive: true });
  let ticking = false;
  wrap.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      wrap.classList.toggle('sc-y', wrap.scrollTop > 0);
      wrap.classList.toggle('sc-x', Math.abs(wrap.scrollLeft) > 1);
    });
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (root.hidden || root.closest('[hidden]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' && document.activeElement.tagName === 'BUTTON') return;
    const trs = [...wrap.querySelectorAll('tbody tr[data-id]')];
    if (!trs.length) return;
    const at = trs.indexOf(document.activeElement);
    const go = (k) => { trs[k].focus({ preventScroll: true }); trs[k].scrollIntoView({ block: 'nearest' }); };
    if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); go(Math.min(trs.length - 1, at + 1)); }
    else if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); go(Math.max(0, at - 1)); }
    else if (at >= 0 && e.key === 'Enter') { e.preventDefault(); location.hash = `#/idea/${encodeURIComponent(trs[at].dataset.id)}`; }
    else if (at >= 0 && e.key === ' ') { e.preventDefault(); toggle(trs[at].dataset.id); }
  });
  core.events.addEventListener('semantic', () => { if (q && !root.hidden) draw(); });

  syncFilters();
  draw();
  requestAnimationFrame(fit);
  return {
    show() { requestAnimationFrame(fit); },
    query(text) { q = text; sortKey = q ? 'score' : DEFAULT_SORT; dir = -1; limit = 150; draw(); },
  };
}
