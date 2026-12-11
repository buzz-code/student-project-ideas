// Table mode: every idea in one dense, sortable table. Keyboard first: j/k or the
// arrows move between rows, Enter opens, Space shows the details in place.
// The current rows can be downloaded as CSV or JSON, for a spreadsheet or an agent.
import { h } from '../demo.js';
import { DOMAINS, LEVELS, PLATFORMS, SIZES, label } from '../labels.js';

const RANK = { S: 0, M: 1, L: 2, beginner: 0, intermediate: 1, advanced: 2 };

export function mount(root, core) {
  const COLS = [
    { key: 'title', he: 'רעיון', get: (i) => i.title, wrap: true },
    { key: 'w', he: 'עולם', get: (i) => core.worldName[i.w] },
    { key: 'domain', he: 'תחום', get: (i) => label(DOMAINS, i.domain) },
    { key: 'size', he: 'משך', get: (i) => label(SIZES, i.size), sort: (i) => RANK[i.size] },
    { key: 'level', he: 'רמה', get: (i) => label(LEVELS, i.level), sort: (i) => RANK[i.level] },
    { key: 'team', he: 'צוות', get: (i) => i.team, num: true },
    { key: 'platform', he: 'פלטפורמה', get: (i) => label(PLATFORMS, i.platform) },
    { key: 'd', he: 'פירוט', get: (i) => i.d, num: true },
    { key: 'tags', he: 'תגיות', get: (i) => (i.tags || []).slice(0, 3).join(', ') },
  ];
  const f = { w: '', size: '', level: '', platform: '', detail: '' };
  let q = '';
  let sortKey = q ? 'score' : 'd';
  let dir = -1;
  let rows = [];
  let limit = 150;
  const expanded = new Set();
  const collator = new Intl.Collator('he');

  function compute() {
    let list = q ? core.search(q) : core.ideas.slice();
    list = list.filter((i) => (!f.w || i.w === f.w) && (!f.size || i.size === f.size) && (!f.level || i.level === f.level)
      && (!f.platform || i.platform === f.platform) && (!f.detail || (f.detail === 'rich' ? i.d >= 60 : i.d < 60)));
    if (sortKey !== 'score') {
      const col = COLS.find((c) => c.key === sortKey);
      const val = col.sort || col.get;
      list.sort((a, b) => {
        const x = val(a); const y = val(b);
        return dir * (typeof x === 'number' ? x - y : collator.compare(String(x), String(y)));
      });
    }
    rows = list;
  }

  const select = (key, he, options) => {
    const s = h('select', { 'aria-label': he },
      h('option', { value: '', text: `${he}: הכול` }),
      options.map(([v, t]) => h('option', { value: v, text: t })));
    s.value = f[key];
    s.addEventListener('change', () => { f[key] = s.value; limit = 150; draw(); });
    return s;
  };
  const download = (kind) => {
    const data = rows.map((i) => ({ id: i.id, title: i.title, tagline: i.tagline, world: i.w, domain: i.domain, size: i.size,
      level: i.level, team: i.team, platform: i.platform, detail: i.d, tags: (i.tags || []).join('; '), url: `${new URL('.', location.href).href}#/idea/${i.id}` }));
    let text;
    if (kind === 'json') text = JSON.stringify(data, null, 1);
    else {
      const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
      text = `﻿${Object.keys(data[0] || { id: 1 }).join(',')}\n${data.map((r) => Object.values(r).map(cell).join(',')).join('\n')}`;
    }
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: kind === 'json' ? 'application/json' : 'text/csv' })), download: `ideas.${kind}` });
    document.body.append(a); a.click(); a.remove();
  };

  const bar = h('div', { class: 'tbl-bar' });
  const wrap = h('div', { class: 'tbl-wrap' });
  const foot = h('div', { class: 'tbl-foot' });
  const count = h('p', { class: 'ux-note', role: 'status' });
  root.append(h('div', { class: 'ux-table' },
    h('h1', { class: 'visually-hidden', tabindex: '-1', text: 'טבלת הרעיונות' }), bar, count, wrap, foot));

  function drawBar() {
    const csv = h('button', { type: 'button', class: 'btn', text: 'הורדה כ-CSV' });
    csv.addEventListener('click', () => download('csv'));
    const json = h('button', { type: 'button', class: 'btn', text: 'הורדה כ-JSON' });
    json.addEventListener('click', () => download('json'));
    bar.replaceChildren(
      select('w', 'עולם', core.worlds.map((w) => [w.key, w.he])),
      select('size', 'משך', ['S', 'M', 'L'].map((v) => [v, label(SIZES, v)])),
      select('level', 'רמה', ['beginner', 'intermediate', 'advanced'].map((v) => [v, label(LEVELS, v)])),
      select('platform', 'פלטפורמה', Object.keys(PLATFORMS).map((v) => [v, label(PLATFORMS, v)])),
      select('detail', 'פירוט', [['rich', 'מפורט'], ['brief', 'תמציתי']]),
      csv, json,
      h('span', { class: 'ux-note', text: 'מקשים: j/k או חצים לשורות, Enter פותח, רווח מציג פרטים' }));
  }

  function row(i) {
    const tr = h('tr', { tabindex: '-1', 'data-id': i.id }, COLS.map((c) => {
      const v = c.get(i);
      if (c.key === 'title') return h('td', { class: 'wrap' }, h('a', { href: `#/idea/${encodeURIComponent(i.id)}`, tabindex: '-1', text: v }), i.sem ? h('span', { class: 'ux-note', text: ' · קרוב במשמעות' }) : null);
      if (c.key === 'd') return h('td', { class: 'num' }, h('span', { class: 'bar', style: `width:${Math.round(v / 3)}px`, 'aria-hidden': 'true' }), String(v));
      return h('td', { class: c.num ? 'num' : '', text: String(v) });
    }));
    tr.addEventListener('click', (e) => { if (e.target.tagName !== 'A') toggle(i.id); });
    const out = [tr];
    if (expanded.has(i.id)) {
      out.push(h('tr', { class: 'tbl-more' }, h('td', { colspan: String(COLS.length) },
        h('p', { text: i.tagline }),
        h('p', { class: 'ux-note', text: `גשרים: ${(i.b || []).map((b) => core.byId.get(b)).filter(Boolean).map((o) => `${o.title} (${core.worldName[o.w]})`).join(' · ')}` }),
        h('p', { class: 'ux-note', dir: 'ltr', text: `${i.id} · ${i.tech.join(', ')}` }))));
    }
    return out;
  }

  function toggle(id) {
    if (expanded.has(id)) expanded.delete(id); else expanded.add(id);
    drawRows();
    const tr = wrap.querySelector(`tr[data-id="${CSS.escape(id)}"]`);
    if (tr) tr.focus();
  }

  let tbody;
  function drawRows() {
    tbody.replaceChildren(...rows.slice(0, limit).flatMap(row));
    count.textContent = `${rows.length} רעיונות${rows.length > limit ? `, מוצגים ${limit}` : ''}`;
    foot.replaceChildren();
    if (rows.length > limit) {
      const more = h('button', { type: 'button', class: 'btn', text: `עוד ${Math.min(300, rows.length - limit)} שורות` });
      more.addEventListener('click', () => { limit += 300; drawRows(); });
      foot.append(more);
    }
  }

  function draw() {
    compute();
    tbody = h('tbody');
    const head = h('tr', {}, COLS.map((c) => {
      const b = h('button', { type: 'button', text: c.he });
      b.addEventListener('click', () => {
        if (sortKey === c.key) dir = -dir; else { sortKey = c.key; dir = c.num ? -1 : 1; }
        draw();
      });
      return h('th', { scope: 'col', 'aria-sort': sortKey === c.key ? (dir > 0 ? 'ascending' : 'descending') : null }, b);
    }));
    wrap.replaceChildren(h('table', { class: 'tbl' }, h('caption', { class: 'visually-hidden', text: 'כל הרעיונות. לחיצה על כותרת עמודה ממיינת.' }), h('thead', {}, head), tbody));
    drawRows();
  }

  document.addEventListener('keydown', (e) => {
    if (root.hidden || root.closest('[hidden]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const trs = [...wrap.querySelectorAll('tbody tr[data-id]')];
    if (!trs.length) return;
    const at = trs.indexOf(document.activeElement);
    if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); trs[Math.min(trs.length - 1, at + 1)].focus(); }
    else if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); trs[Math.max(0, at - 1)].focus(); }
    else if (at >= 0 && e.key === 'Enter') { e.preventDefault(); location.hash = `#/idea/${encodeURIComponent(trs[at].dataset.id)}`; }
    else if (at >= 0 && e.key === ' ') { e.preventDefault(); toggle(trs[at].dataset.id); }
  });
  core.events.addEventListener('semantic', () => { if (q && !root.hidden) draw(); });

  drawBar();
  draw();
  return {
    show() {},
    query(text) { q = text; sortKey = q ? 'score' : 'd'; dir = -1; limit = 150; draw(); },
  };
}
