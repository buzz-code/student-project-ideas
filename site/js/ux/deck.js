// Deck mode: one idea fills the screen, with its problem, solution and first version.
// The reader keeps it or skips it (buttons, keys or a swipe), and the kept ideas
// collect in a list that can be compared and copied.
import { h } from '../demo.js';
import { DOMAINS, LEVELS, PLATFORMS, SIZES, TEAMS, label } from '../labels.js';

export function mount(root, core) {
  let world = null;
  let size = null;
  let q = '';
  let order = [];
  let at = 0;
  let full = null;
  core.full.then((m) => { full = m; if (!root.hidden) draw(); }).catch(() => {});

  // Detailed ideas first; within the same detail, a stable shuffle per day.
  const day = new Date().toISOString().slice(0, 10);
  const mix = (id) => { let a = 2166136261; for (const c of day + id) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return a >>> 0; };
  function reorder() {
    const list = (q ? core.search(q) : core.ideas.slice()).filter((i) => (!world || i.w === world) && (!size || i.size === size));
    order = q ? list : list.sort((a, b) => (b.d >= 60) - (a.d >= 60) || mix(a.id) - mix(b.id));
    at = 0;
  }

  const stage = h('div', { class: 'deck-stage' });
  const top = h('div', { class: 'deck-top' });
  const saved = h('section', { class: 'deck-saved', 'aria-label': 'הרעיונות ששמרתי' });
  root.append(h('div', { class: 'ux-deck' }, top, stage, saved));

  function chips(values, cur, name, set) {
    return h('div', { class: 'ux-row', role: 'group', 'aria-label': name }, values.map(([v, t]) => {
      const b = h('button', { type: 'button', class: 'ux-chip', 'aria-pressed': String(cur === v), text: t });
      b.addEventListener('click', () => { set(cur === v ? null : v); reorder(); drawTop(); draw(); });
      return b;
    }));
  }

  function drawTop() {
    const pick = h('select', { 'aria-label': 'עולם תוכן' }, h('option', { value: '', text: 'כל העולמות' }),
      core.worlds.map((w) => h('option', { value: w.key, text: w.he })));
    pick.value = world || '';
    pick.addEventListener('change', () => { world = pick.value || null; reorder(); draw(); });
    top.replaceChildren(
      pick,
      chips(['S', 'M', 'L'].map((v) => [v, label(SIZES, v)]), size, 'משך', (v) => { size = v; }));
  }

  function act(kind) {
    const i = order[at];
    if (!i) return;
    if (kind === 'keep' && !core.shortlist.has(i.id)) core.shortlist.toggle(i.id);
    const card = stage.querySelector('.deck-card');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (card && !reduce && (kind === 'keep' || kind === 'skip')) {
      card.classList.add(kind === 'keep' ? 'go-keep' : 'go-skip');
      setTimeout(() => { at += 1; draw(); }, 170);
    } else {
      at = kind === 'back' ? Math.max(0, at - 1) : at + 1;
      draw();
    }
  }

  function draw() {
    const i = order[at];
    if (!i) {
      stage.replaceChildren(h('div', { class: 'deck-card' },
        h('h1', { tabindex: '-1', text: order.length ? 'עברתם על כל הרעיונות בחפיסה הזאת' : 'אין רעיונות שמתאימים לבחירה' }),
        h('p', { class: 'tagline', text: 'אפשר לבחור עולם אחר למעלה, או לעבור על הרשימה ששמרתם למטה.' })));
      drawSaved();
      return;
    }
    const f = full && full.get(i.id);
    const list = (items) => h('ul', {}, (items || []).map((t) => h('li', { text: t })));
    const btn = (text, kind, cls = 'btn') => { const b = h('button', { type: 'button', class: cls, text }); b.addEventListener('click', () => act(kind)); return b; };
    const card = h('article', { class: 'deck-card', 'aria-roledescription': 'כרטיס', 'aria-label': `${at + 1} מתוך ${order.length}` },
      h('div', { class: 'ux-row' },
        h('span', { class: 'deck-world', text: core.worldName[i.w] }),
        h('span', { class: 'ux-note', text: `${label(DOMAINS, i.domain)} · ${at + 1} מתוך ${order.length}` })),
      h('h1', { tabindex: '-1', text: i.title }),
      h('p', { class: 'tagline', text: i.tagline }),
      f ? h('div', { class: 'deck-cols' },
        h('section', {}, h('h2', { text: 'הבעיה' }), h('p', { text: f.problem }), h('h2', { text: 'למי זה עוזר', style: 'margin-top:16px' }), h('p', { text: f.value })),
        h('section', {}, h('h2', { text: 'מה התוכנה עושה' }), h('p', { text: f.solution }), h('h2', { text: 'הגרסה הראשונה', style: 'margin-top:16px' }), list(f.mvp)))
        : h('p', { class: 'ux-note', text: 'טוען את הפרטים…' }),
      h('p', { class: 'ux-note', style: 'margin-top:16px', text: [label(SIZES, i.size), label(LEVELS, i.level), label(TEAMS, i.team), label(PLATFORMS, i.platform)].join(' · ') }),
      h('div', { class: 'deck-actions' },
        btn('דילוג', 'skip'),
        h('a', { class: 'btn', href: `#/idea/${encodeURIComponent(i.id)}`, text: 'לדף המלא' }),
        btn(core.shortlist.has(i.id) ? 'שמור, הבא' : 'שמירה', 'keep', 'btn btn-accent')),
      h('p', { class: 'ux-note deck-keys', text: 'מקשים: חץ שמאלה מדלג, חץ ימינה חוזר, S שומר, Enter פותח. בטלפון: החלקה ימינה שומרת, שמאלה מדלגת.' }));
    stage.replaceChildren(card);
    drawSaved();
  }

  function drawSaved() {
    const ids = core.shortlist.ids().filter((id) => core.byId.has(id));
    if (!ids.length) { saved.replaceChildren(h('h2', { text: 'הרשימה שלי' }), h('p', { class: 'ux-note', text: 'עוד לא שמרתם רעיון. מה ששומרים כאן נשמר גם בממשקים האחרים.' })); return; }
    const copy = h('button', { type: 'button', class: 'btn', text: 'העתקת הרשימה' });
    copy.addEventListener('click', async () => {
      const base = new URL('.', location.href).href;
      const text = ids.map((id) => core.byId.get(id)).map((i, n) => `${n + 1}. ${i.title} – ${i.tagline}\n   ${base}#/idea/${i.id}`).join('\n');
      try { await navigator.clipboard.writeText(text); copy.textContent = 'הועתק'; } catch { copy.textContent = 'ההעתקה לא הצליחה'; }
    });
    saved.replaceChildren(h('div', { class: 'ux-row', style: 'justify-content:space-between' }, h('h2', { text: `הרשימה שלי (${ids.length})` }), copy),
      h('div', { class: 'tbl-wrap', style: 'margin-top:12px' }, h('table', { class: 'tbl' },
        h('thead', {}, h('tr', {}, ['רעיון', 'עולם', 'משך', 'רמה', 'צוות', ''].map((t) => h('th', { scope: 'col', text: t })))),
        h('tbody', {}, ids.map((id) => core.byId.get(id)).map((i) => {
          const rm = h('button', { type: 'button', class: 'btn-link', text: 'הסרה' });
          rm.addEventListener('click', () => { core.shortlist.toggle(i.id); drawSaved(); });
          return h('tr', {}, h('td', { class: 'wrap' }, h('a', { href: `#/idea/${encodeURIComponent(i.id)}`, text: i.title })),
            h('td', { text: core.worldName[i.w] }), h('td', { text: label(SIZES, i.size) }), h('td', { text: label(LEVELS, i.level) }),
            h('td', { text: label(TEAMS, i.team) }), h('td', {}, rm));
        })))));
  }

  // Keys work only while this mode is on screen and the reader is not typing.
  document.addEventListener('keydown', (e) => {
    if (root.hidden || root.closest('[hidden]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); act('skip'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); act('back'); }
    else if (e.key === 's' || e.key === 'S' || e.key === 'ד') { e.preventDefault(); act('keep'); }
    else if (e.key === 'Enter' && document.activeElement === document.body && order[at]) location.hash = `#/idea/${encodeURIComponent(order[at].id)}`;
  });
  // A horizontal swipe on the card: right keeps, left skips.
  let x0 = null;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 80) act(dx > 0 ? 'keep' : 'skip');
  });
  core.events.addEventListener('shortlist', () => { if (!root.hidden) drawSaved(); });
  core.events.addEventListener('semantic', () => { if (q && !root.hidden) { reorder(); draw(); } });

  reorder();
  drawTop();
  return {
    show() { draw(); },
    query(text) { q = text; reorder(); draw(); },
  };
}
