// Deck mode: one idea at a time on a card table. The reader drags the top card
// (or uses the buttons and keys) to keep it or skip it; kept ideas collect in a
// drawer where they can be opened, removed and copied.
import { h, renderThumb } from '../demo.js';
import { DOMAINS, LEVELS, PLATFORMS, SIZES, TEAMS, label } from '../labels.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

// One color and one abstract motif per content world (no pictures, only shapes).
const WORLD_STYLE = {
  home: { c: '#e0663a', m: 'dots' },
  money: { c: '#2f8f6b', m: 'bars' },
  care: { c: '#d24a6a', m: 'rings' },
  community: { c: '#e2a233', m: 'waves' },
  learning: { c: '#4f6bd8', m: 'grid' },
  culture: { c: '#8a55c9', m: 'arcs' },
  outdoors: { c: '#3f9a46', m: 'tri' },
  work: { c: '#2a87a8', m: 'steps' },
  tech: { c: '#4b5563', m: 'circuit' },
};
const styleOf = (w) => WORLD_STYLE[w] || { c: '#5b6b63', m: 'dots' };

function svg(tag, attrs, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
  for (const c of kids.flat()) if (c) el.append(c);
  return el;
}

/** A small decorative pattern drawn in the world's color. */
function motif(kind) {
  const g = [];
  const W = 240;
  if (kind === 'dots') for (let x = 0; x < 12; x++) for (let y = 0; y < 3; y++) g.push(svg('circle', { cx: 10 + x * 20 + (y % 2) * 10, cy: 10 + y * 18, r: 3.2 }));
  if (kind === 'bars') for (let x = 0; x < 16; x++) g.push(svg('rect', { x: 4 + x * 15, y: 56 - (8 + ((x * 37) % 40)), width: 8, height: 8 + ((x * 37) % 40), rx: 2 }));
  if (kind === 'rings') for (let x = 0; x < 6; x++) g.push(svg('circle', { cx: 20 + x * 40, cy: 28, r: 14, fill: 'none', 'stroke-width': 4 }));
  if (kind === 'waves') for (let y = 0; y < 3; y++) g.push(svg('path', { d: `M0 ${14 + y * 16} q15 -10 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0`, fill: 'none', 'stroke-width': 3.5 }));
  if (kind === 'grid') for (let x = 0; x < 12; x++) for (let y = 0; y < 3; y++) if ((x + y) % 3) g.push(svg('rect', { x: 4 + x * 20, y: 4 + y * 18, width: 12, height: 12, rx: 2 }));
  if (kind === 'arcs') for (let x = 0; x < 8; x++) g.push(svg('path', { d: `M${x * 32} 56 a16 16 0 0 1 32 0`, fill: 'none', 'stroke-width': 4 }), svg('path', { d: `M${x * 32 + 8} 56 a8 8 0 0 1 16 0`, fill: 'none', 'stroke-width': 4 }));
  if (kind === 'tri') for (let x = 0; x < 10; x++) g.push(svg('path', { d: `M${x * 26} 56 l13 -${22 + (x % 3) * 10} l13 ${22 + (x % 3) * 10}z` }));
  if (kind === 'steps') for (let x = 0; x < 8; x++) g.push(svg('path', { d: `M${x * 30} 50 h10 v-12 h10 v-12 h10`, fill: 'none', 'stroke-width': 4 }));
  if (kind === 'circuit') for (let x = 0; x < 6; x++) g.push(svg('path', { d: `M${x * 40} ${x % 2 ? 14 : 40} h18 v${x % 2 ? 26 : -26} h22`, fill: 'none', 'stroke-width': 3 }), svg('circle', { cx: x * 40 + 18, cy: x % 2 ? 14 : 40, r: 4 }));
  return svg('svg', { class: 'dk-motif', viewBox: `0 0 ${W} 56`, preserveAspectRatio: 'xMinYMid slice', 'aria-hidden': 'true', focusable: 'false' }, g);
}

/** Line icons used on buttons and meta chips. */
const ICONS = {
  x: 'M6 6l12 12M18 6L6 18',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2',
  open: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  clock: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',
  level: 'M5 19v-4M12 19V10M19 19V5',
  team: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 2.2-5 5-5s5 2 5 5M13 19c0-3 1.3-5 3-5 2.8 0 5 2 5 5',
  screen: 'M4 5h16v11H4zM9 20h6M12 16v4',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  close: 'M6 6l12 12M18 6L6 18',
  shuffle: 'M4 7h3c5 0 5 10 10 10h3M17 14l3 3-3 3M4 17h3c1.5 0 2.6-.9 3.5-2M13.5 9c.9-1.1 2-2 3.5-2h3M17 4l3 3-3 3',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  pain: 'M12 3l9.5 17h-19zM12 10v4.5M12 17.5h.01',
};
const icon = (name, cls = 'dk-ic') => svg('svg', { class: cls, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
  svg('path', { d: ICONS[name] }));

const fmt = new Intl.NumberFormat('he-IL');

export function mount(root, core) {
  // The mode's own stylesheet (index.html may link it too; a second link is harmless).
  if (!document.querySelector('link[data-ux-css="deck"]') && !document.querySelector('link[href$="css/ux-deck.css"]')) {
    document.head.append(h('link', { rel: 'stylesheet', href: 'css/ux-deck.css', 'data-ux-css': 'deck' }));
  }

  let world = null;
  let size = null;
  let painOnly = false;        // deal only ideas born from real complaints
  let q = '';
  let order = [];
  let at = 0;
  let full = null;
  let busy = false;
  core.full.then((m) => { full = m; if (!root.hidden) fillTop(); }).catch(() => {});

  // Detailed ideas first; within the same detail, a stable shuffle per day.
  const day = new Date().toISOString().slice(0, 10);
  let salt = '';
  const mix = (id) => { let a = 2166136261; for (const c of day + salt + id) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return a >>> 0; };
  function reorder() {
    const list = (q ? core.search(q) : core.ideas.slice()).filter((i) => (!world || i.w === world) && (!size || i.size === size) && (!painOnly || i.p));
    // Real pains are dealt first.
    order = q ? list : list.sort((a, b) => !!b.p - !!a.p || (b.d >= 60) - (a.d >= 60) || mix(a.id) - mix(b.id));
    at = 0;
  }

  /* ---------------------------------------------------------------- skeleton */
  const top = h('div', { class: 'dk-bar' });
  const stage = h('div', { class: 'dk-stage' });
  const live = h('p', { class: 'visually-hidden', 'aria-live': 'polite' });
  const progress = h('div', { class: 'dk-progress', 'aria-hidden': 'true' }, h('i'));
  const count = h('p', { class: 'dk-count' });

  const roundBtn = (name, text, kind, cls) => {
    const b = h('button', { type: 'button', class: `dk-btn ${cls}`, 'aria-label': text, title: text }, icon(name), h('span', { class: 'dk-btn-text', text }));
    b.addEventListener('click', () => act(kind));
    return b;
  };
  const skipBtn = roundBtn('x', 'דילוג', 'skip', 'dk-btn-skip');
  const backBtn = roundBtn('undo', 'הקודם', 'back', 'dk-btn-small');
  const keepBtn = roundBtn('heart', 'שמירה', 'keep', 'dk-btn-keep');
  const openLink = h('a', { class: 'dk-btn dk-btn-small', href: '#/', 'aria-label': 'לדף המלא', title: 'לדף המלא' }, icon('open'), h('span', { class: 'dk-btn-text', text: 'לדף המלא' }));
  const controls = h('div', { class: 'dk-controls', role: 'group', 'aria-label': 'פעולות על הכרטיס' }, skipBtn, backBtn, openLink, keepBtn);
  const kbd = (k) => h('kbd', { text: k });
  const keys = h('p', { class: 'dk-keys' },
    h('span', {}, kbd('←'), ' דילוג'), h('span', {}, kbd('S'), ' שמירה'), h('span', {}, kbd('→'), ' הקודם'), h('span', {}, kbd('Enter'), ' פתיחה'),
    h('span', { class: 'dk-keys-touch', text: 'גררו את הכרטיס: ימינה לשמירה, שמאלה לדילוג' }));

  // Saved drawer.
  const savedCount = h('span', { class: 'dk-badge', text: '0' });
  const savedToggle = h('button', { type: 'button', class: 'dk-saved-toggle', 'aria-expanded': 'false', 'aria-controls': 'dk-drawer' },
    icon('list'), h('span', { text: 'הרשימה שלי' }), savedCount);
  const drawerBody = h('div', { class: 'dk-drawer-body' });
  const drawerHead = h('div', { class: 'dk-drawer-head' });
  const drawer = h('section', { class: 'dk-drawer', id: 'dk-drawer', 'aria-label': 'הרעיונות ששמרתי', tabindex: '-1' }, drawerHead, drawerBody);
  const scrim = h('div', { class: 'dk-scrim', 'aria-hidden': 'true' });
  let drawerOpen = false;
  function setDrawer(open) {
    drawerOpen = open;
    root.querySelector('.ux-deck').classList.toggle('drawer-open', open);
    savedToggle.setAttribute('aria-expanded', String(open));
    if (open) { drawSaved(); drawer.focus({ preventScroll: true }); } else if (drawer.contains(document.activeElement)) savedToggle.focus();
  }
  savedToggle.addEventListener('click', () => setDrawer(!drawerOpen));
  scrim.addEventListener('click', () => setDrawer(false));

  root.append(h('div', { class: 'ux-deck' },
    top,
    h('div', { class: 'dk-table' }, stage, controls, keys),
    live, scrim, drawer));

  /* ---------------------------------------------------------------- top bar */
  function chips(values, cur, name, set) {
    return h('div', { class: 'dk-chips', role: 'group', 'aria-label': name }, values.map(([v, t]) => {
      const b = h('button', { type: 'button', class: 'dk-chip', 'aria-pressed': String(cur === v), text: t });
      b.addEventListener('click', () => { set(cur === v ? null : v); reorder(); drawTop(); draw(); });
      return b;
    }));
  }

  const painTotal = core.ideas.reduce((n, i) => n + (i.p ? 1 : 0), 0);
  function painChip() {
    if (!painTotal) return null;
    const b = h('button', { type: 'button', class: 'dk-pain-chip', 'aria-pressed': String(painOnly), title: 'לחלק רק רעיונות שנולדו מתלונות אמיתיות' },
      icon('pain'), h('span', { text: 'רק רעיונות מהשטח' }), h('b', { text: fmt.format(painTotal) }));
    b.addEventListener('click', () => { painOnly = !painOnly; reorder(); drawTop(); draw('in'); });
    return b;
  }

  function drawTop() {
    const pick = h('select', { 'aria-label': 'עולם תוכן', class: 'dk-select' }, h('option', { value: '', text: 'כל העולמות' }),
      core.worlds.map((w) => h('option', { value: w.key, text: w.he })));
    pick.value = world || '';
    pick.addEventListener('change', () => { world = pick.value || null; reorder(); draw(); });
    const dot = h('span', { class: 'dk-select-dot', style: `--wc:${world ? styleOf(world).c : 'var(--dk-gold)'}` });
    top.replaceChildren(
      h('div', { class: 'dk-filters' },
        h('label', { class: 'dk-select-wrap' }, dot, pick),
        chips(['S', 'M', 'L'].map((v) => [v, label(SIZES, v)]), size, 'משך', (v) => { size = v; }),
        painChip()),
      h('div', { class: 'dk-status' }, count, progress),
      savedToggle);
  }

  /* ---------------------------------------------------------------- cards */
  const meta = (name, text) => h('span', { class: 'dk-meta' }, icon(name), h('span', { text }));

  function cardShell(i, pos) {
    const st = styleOf(i.w);
    return h('article', {
      class: `dk-card${pos === 0 ? ' is-top' : ''}`, 'data-pos': String(pos), style: `--wc:${st.c}`,
      'aria-hidden': pos === 0 ? null : 'true',
    }, h('div', { class: 'dk-band' }, motif(st.m)));
  }

  function head(i, n, tag) {
    return h('header', { class: 'dk-head' },
      h('div', { class: 'dk-kicker' },
        h('span', { class: 'dk-world' }, h('i'), core.worldName[i.w] || ''),
        h('span', { class: 'dk-domain', text: label(DOMAINS, i.domain) }),
        i.p ? h('span', { class: 'dk-pain', title: `${i.p.w} · עלה ב־${i.p.c} תלונות` }, icon('pain'), h('span', { text: 'מהשטח' })) : null,
        h('span', { class: 'dk-num', 'aria-hidden': 'true', text: `№${String(n + 1).padStart(3, '0')}` })),
      h(tag, { tabindex: tag === 'h1' ? '-1' : null, class: 'dk-title', text: i.title }),
      h('p', { class: 'dk-tagline', text: i.tagline }));
  }

  function topCard(i) {
    const card = cardShell(i, 0);
    card.setAttribute('aria-roledescription', 'כרטיס');
    card.setAttribute('aria-label', `${at + 1} מתוך ${order.length}: ${i.title}`);
    const thumb = h('div', { class: 'dk-thumb' });
    card.append(
      h('div', { class: 'dk-stamp dk-stamp-keep', 'aria-hidden': 'true', text: 'שמור' }),
      h('div', { class: 'dk-stamp dk-stamp-skip', 'aria-hidden': 'true', text: 'דילוג' }),
      head(i, at, 'h1'),
      h('div', { class: 'dk-body' },
        h('div', { class: 'dk-main' }, h('p', { class: 'dk-loading', text: 'טוען את הפרטים…' })),
        h('aside', { class: 'dk-side' }, i.thumb ? h('figure', { class: 'dk-shot' }, thumb, h('figcaption', {}, icon('screen'), h('span', { text: 'מסך מתוך ההדגמה' }))) : null, h('div', { class: 'dk-wow-slot' }))),
      h('footer', { class: 'dk-foot' },
        meta('clock', label(SIZES, i.size)), meta('level', label(LEVELS, i.level)), meta('team', label(TEAMS, i.team)), meta('screen', label(PLATFORMS, i.platform)),
        h('a', { class: 'dk-more', href: `#/idea/${encodeURIComponent(i.id)}`, text: 'לכל הפרטים' })));
    if (i.thumb) requestAnimationFrame(() => { try { renderThumb(thumb, i.thumb); } catch { thumb.remove(); } });
    return card;
  }

  /** Fill the problem/solution/wow of the top card once the full data is here. */
  function fillTop() {
    const card = stage.querySelector('.dk-card.is-top');
    const i = order[at];
    if (!card || !i || !full) return;
    const f = full.get(i.id);
    if (!f) return;
    const sec = (title, text, cls = '') => h('section', { class: `dk-sec ${cls}` }, h('h2', { text: title }), h('p', { text }));
    card.querySelector('.dk-main').replaceChildren(
      f.pain ? h('section', { class: 'dk-sec dk-sec-pain' }, h('h2', { text: 'מה עלה בשטח' }), h('p', { text: f.pain.summary }),
        h('p', { class: 'dk-pain-meta', text: `${f.pain.who} · עלה ב־${fmt.format(f.pain.count)} ${f.pain.count === 1 ? 'תלונה' : 'תלונות'}` })) : null,
      sec('הבעיה', f.problem, 'dk-sec-problem'),
      sec('הפתרון', f.solution, 'dk-sec-solution'),
      (f.mvp && f.mvp.length) ? h('section', { class: 'dk-sec' }, h('h2', { text: 'הגרסה הראשונה' }),
        h('ol', { class: 'dk-mvp' }, f.mvp.slice(0, 5).map((t) => h('li', { text: t })))) : null);
    if (f.wow) card.querySelector('.dk-wow-slot').replaceChildren(h('div', { class: 'dk-wow' }, h('p', { class: 'dk-wow-label' }, icon('star'), h('span', { text: 'רגע הוואו' })), h('p', { text: f.wow })));
    if (f.value) card.querySelector('.dk-wow-slot').append(h('div', { class: 'dk-value' }, h('p', { class: 'dk-wow-label', text: 'למי זה עוזר' }), h('p', { text: f.value })));
  }

  function draw(enter) {
    const i = order[at];
    openLink.setAttribute('href', i ? `#/idea/${encodeURIComponent(i.id)}` : '#/');
    count.replaceChildren(order.length
      ? h('span', {}, h('b', { text: fmt.format(Math.min(at + 1, order.length)) }), ` מתוך ${fmt.format(order.length)}`, q ? h('span', { class: 'dk-q', text: ` · “${q}”` }) : null)
      : h('span', { text: 'אין רעיונות' }));
    progress.firstChild.style.width = `${order.length ? Math.min(100, (at / order.length) * 100) : 0}%`;
    backBtn.disabled = at === 0;
    skipBtn.disabled = keepBtn.disabled = !i;
    if (!i) {
      const again = h('button', { type: 'button', class: 'dk-pill dk-pill-solid' }, icon('shuffle'), h('span', { text: 'לערבב ולהתחיל מחדש' }));
      again.addEventListener('click', () => { salt = String(Date.now()); reorder(); draw('in'); });
      const list = h('button', { type: 'button', class: 'dk-pill' }, icon('list'), h('span', { text: 'לרשימה ששמרתי' }));
      list.addEventListener('click', () => setDrawer(true));
      stage.replaceChildren(h('article', { class: 'dk-card is-top dk-empty', 'data-pos': '0' },
        h('div', { class: 'dk-empty-art', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        h('h1', { tabindex: '-1', class: 'dk-title', text: order.length ? 'עברתם על כל החפיסה' : 'אין רעיונות שמתאימים לבחירה' }),
        h('p', { class: 'dk-tagline', text: order.length ? 'אפשר לערבב מחדש, לבחור עולם אחר למעלה, או לעבור על הרעיונות ששמרתם.' : 'נסו עולם אחר, משך אחר או חיפוש אחר.' }),
        h('div', { class: 'dk-empty-actions' }, order.length ? again : null, list)));
      drawSaved();
      return;
    }
    const behind = [order[at + 2], order[at + 1]].map((x, n) => x && cardShell(x, 2 - n)).filter(Boolean);
    const next = behind[behind.length - 1];
    if (order[at + 1] && next) next.append(head(order[at + 1], at + 1, 'p'));
    const card = topCard(i);
    if (enter) card.classList.add(enter === 'back' ? 'enter-back' : 'enter-in');
    stage.replaceChildren(...behind, card);
    fillTop();
    bindDrag(card);
    drawSaved();
  }

  /* ---------------------------------------------------------------- actions */
  function fly(card, dir, done) {
    if (reduceMotion.matches || !card) { done(); return; }
    busy = true;
    stage.classList.add('advancing');
    const w = Math.max(innerWidth, 800);
    const cur = card._drag || { x: 0, y: 0 };
    card.classList.remove('dragging');
    card.classList.add(dir > 0 ? 'show-keep' : 'show-skip');
    card.style.transition = 'transform .42s cubic-bezier(.3,.55,.35,1), opacity .42s ease-in';
    card.style.transform = `translate(${dir * w * 0.9}px, ${cur.y + 60}px) rotate(${dir * 24}deg)`;
    card.style.opacity = '0';
    setTimeout(() => { busy = false; stage.classList.remove('advancing'); done(); }, 300);
  }

  function act(kind) {
    if (busy) return;
    const i = order[at];
    if (kind === 'back') {
      if (at === 0) return;
      at -= 1; draw(reduceMotion.matches ? null : 'back');
      live.textContent = `חזרה אל: ${order[at].title}`;
      return;
    }
    if (!i) return;
    const card = stage.querySelector('.dk-card.is-top');
    if (kind === 'keep') {
      if (!core.shortlist.has(i.id)) core.shortlist.toggle(i.id);
      savedToggle.classList.remove('bump'); void savedToggle.offsetWidth; savedToggle.classList.add('bump');
      live.textContent = `נשמר: ${i.title}`;
    } else live.textContent = `דילגתם על ${i.title}`;
    fly(card, kind === 'keep' ? 1 : -1, () => { at += 1; draw(null); if (order[at]) live.textContent += `. הבא: ${order[at].title}`; });
  }

  /* ---------------------------------------------------------------- drag */
  function bindDrag(card) {
    let start = null;
    let samples = [];
    let moved = false;
    const set = (x, y) => {
      card._drag = { x, y };
      card.style.transform = `translate(${x}px, ${y * 0.35}px) rotate(${x * 0.05}deg)`;
      const p = Math.min(1, Math.abs(x) / 120);
      card.style.setProperty('--keep', x > 0 ? p : 0);
      card.style.setProperty('--skip', x < 0 ? p : 0);
      stage.style.setProperty('--lift', Math.min(1, Math.abs(x) / 160));
    };
    card.addEventListener('pointerdown', (e) => {
      if (busy || e.button > 0 || e.target.closest('a, button, select, .dk-thumb')) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      samples = [{ x: e.clientX, t: e.timeStamp }];
      moved = false;
    });
    card.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!moved) {
        if (Math.abs(dx) < 8) { if (Math.abs(dy) > 10) start = null; return; }
        moved = true;
        card.setPointerCapture(e.pointerId);
        card.classList.add('dragging');
        card.style.transition = 'none';
        window.getSelection()?.removeAllRanges();
      }
      samples.push({ x: e.clientX, t: e.timeStamp });
      if (samples.length > 5) samples.shift();
      set(dx, dy);
    });
    const end = (e) => {
      if (!start || e.pointerId !== start.id) return;
      const s = start; start = null;
      if (!moved) return;
      const dx = e.clientX - s.x;
      const a = samples[0]; const b = samples[samples.length - 1];
      const vx = b && a && b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
      if (Math.abs(dx) > 120 || (Math.abs(vx) > 0.55 && Math.abs(dx) > 40 && Math.sign(vx) === Math.sign(dx))) {
        act(dx > 0 ? 'keep' : 'skip');
      } else {
        card.classList.remove('dragging');
        card.style.transition = reduceMotion.matches ? 'none' : 'transform .5s cubic-bezier(.2,1.5,.4,1)';
        card.style.transform = '';
        card.style.setProperty('--keep', 0); card.style.setProperty('--skip', 0);
        stage.style.setProperty('--lift', 0);
        card._drag = null;
      }
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', (e) => { if (start) { e = { pointerId: start.id, clientX: start.x, clientY: start.y }; end(e); } });
    card.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  /* ---------------------------------------------------------------- saved */
  function drawSaved() {
    const ids = core.shortlist.ids().filter((id) => core.byId.has(id));
    savedCount.textContent = fmt.format(ids.length);
    savedToggle.setAttribute('aria-label', `הרשימה שלי, ${ids.length} רעיונות`);
    if (!drawerOpen && drawerBody.childElementCount) return;
    const close = h('button', { type: 'button', class: 'dk-icon-btn', 'aria-label': 'סגירת הרשימה' }, icon('close'));
    close.addEventListener('click', () => setDrawer(false));
    const copy = h('button', { type: 'button', class: 'dk-pill dk-pill-solid', disabled: ids.length ? null : true }, icon('copy'), h('span', { text: 'העתקת הרשימה' }));
    copy.addEventListener('click', async () => {
      const base = new URL('.', location.href).href;
      const text = ids.map((id) => core.byId.get(id)).map((i, n) => `${n + 1}. ${i.title} – ${i.tagline}\n   ${base}#/idea/${i.id}`).join('\n');
      try { await navigator.clipboard.writeText(text); copy.lastChild.textContent = 'הועתק ✓'; } catch { copy.lastChild.textContent = 'ההעתקה לא הצליחה'; }
    });
    drawerHead.replaceChildren(
      h('div', { class: 'dk-drawer-title' }, h('h2', { text: 'הרשימה שלי' }), h('p', { text: ids.length ? `${fmt.format(ids.length)} רעיונות שמורים · נשמרים גם בממשקים האחרים` : 'נשמרת גם בממשקים האחרים' })),
      close);
    if (!ids.length) {
      drawerBody.replaceChildren(h('div', { class: 'dk-drawer-empty' },
        h('div', { class: 'dk-empty-art', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        h('p', { class: 'dk-drawer-empty-title', text: 'עוד לא שמרתם רעיון' }),
        h('p', { text: 'גררו כרטיס ימינה, לחצו על הלב או הקישו S, והוא יחכה לכם כאן.' })));
      return;
    }
    drawerBody.replaceChildren(
      h('ol', { class: 'dk-saved-list' }, ids.map((id) => core.byId.get(id)).map((i) => {
        const rm = h('button', { type: 'button', class: 'dk-icon-btn dk-rm', 'aria-label': `הסרת ${i.title} מהרשימה` }, icon('trash'));
        rm.addEventListener('click', () => {
          const li = rm.closest('li');
          const next = li.nextElementSibling || li.previousElementSibling;
          core.shortlist.toggle(i.id);
          drawSaved();
          const target = next && drawerBody.querySelector(`[data-id="${CSS.escape(next.dataset.id)}"] .dk-rm`);
          (target || drawer).focus();
        });
        return h('li', { class: 'dk-saved-item', 'data-id': i.id, style: `--wc:${styleOf(i.w).c}` },
          h('a', { href: `#/idea/${encodeURIComponent(i.id)}` },
            h('span', { class: 'dk-saved-world', text: core.worldName[i.w] || '' }),
            h('span', { class: 'dk-saved-title', text: i.title }),
            h('span', { class: 'dk-saved-tag', text: i.tagline }),
            h('span', { class: 'dk-saved-meta', text: [label(SIZES, i.size), label(LEVELS, i.level), label(TEAMS, i.team)].join(' · ') })),
          rm);
      })),
      h('div', { class: 'dk-drawer-foot' }, copy));
  }

  /* ---------------------------------------------------------------- keys */
  // Keys work only while this mode is on screen and the reader is not typing.
  document.addEventListener('keydown', (e) => {
    if (root.hidden || root.closest('[hidden]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && drawerOpen) { e.preventDefault(); setDrawer(false); return; }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || drawerOpen) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); act('skip'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); act('back'); }
    else if (e.key === 's' || e.key === 'S' || e.key === 'ד') { e.preventDefault(); act('keep'); }
    else if (e.key === 'Enter' && document.activeElement === document.body && order[at]) location.hash = `#/idea/${encodeURIComponent(order[at].id)}`;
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
