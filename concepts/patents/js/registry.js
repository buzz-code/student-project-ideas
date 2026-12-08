import { h } from '../../../site/js/demo.js';
import { normalize, tokens, variants } from '../../../site/js/text.js';
import { AREAS, DOMAINS, FRAMES, LEVELS, PLATFORMS, SIZES, TEAMS, label } from '../../../site/js/labels.js';
import { sheet } from './drawing.js';

const main = document.getElementById('main');
const PAGE = 24;
const LETTERS = 'אבגדהוזחטי';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let ideas = [];
const byId = new Map();
const domainKeys = Object.keys(DOMAINS);
const areaKeys = Object.keys(AREAS);

/* ------------------------------------------------------------ numbering */

// A class code works like a shelf address: section letter + class number.
const classCode = (d) => {
  const i = Math.max(0, domainKeys.indexOf(d));
  return `${'ABCDEFGH'[Math.floor(i / 5)]}${String(i + 1).padStart(2, '0')}`;
};
const subCode = (a) => String(Math.max(0, areaKeys.indexOf(a)) + 1).padStart(2, '0');
const appNo = (idea) => `IL ${String(idea.seq).padStart(4, '0')}`;
const fullClass = (idea) => `${classCode(idea.domain)}/${(idea.se_areas || []).map(subCode).join('.')}`;

/* ------------------------------------------------------------ docket (shortlist) */

const DOCKET_KEY = 'patents.docket';
const docket = new Map(Object.entries(JSON.parse(localStorage.getItem(DOCKET_KEY) || '{}')));
function saveDocket() {
  localStorage.setItem(DOCKET_KEY, JSON.stringify(Object.fromEntries(docket)));
  document.getElementById('docketCount').textContent = String(docket.size);
}
const today = () => new Date().toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');

/* ------------------------------------------------------------ search state */

const FIELDS = {
  size: { name: 'היקף', values: SIZES, short: (v) => v },
  level: { name: 'רמה', values: LEVELS, short: (v) => LEVELS[v] },
  team: { name: 'מבקשים', values: TEAMS, short: (v) => v },
  frame: { name: 'צורת הציור', values: FRAMES, short: (v) => FRAMES[v] },
};

const emptyState = () => ({ q: '', domain: [], size: [], level: [], team: [], frame: [], platform: '', area: '', docket: false });
let state = emptyState();
let page = 0;
let log = JSON.parse(sessionStorage.getItem('patents.log') || 'null') || [];

function matches(idea, st, skip) {
  if (skip !== 'domain' && st.domain.length && !st.domain.includes(idea.domain)) return false;
  if (st.size.length && !st.size.includes(idea.size)) return false;
  if (st.level.length && !st.level.includes(idea.level)) return false;
  if (st.team.length && !st.team.includes(String(idea.team))) return false;
  if (st.frame.length && !st.frame.includes(idea.demo && idea.demo.frame)) return false;
  if (st.platform && idea.platform !== st.platform) return false;
  if (st.area && !(idea.se_areas || []).includes(st.area)) return false;
  if (st.docket && !docket.has(idea.id)) return false;
  if (st.q) {
    for (const w of tokens(st.q)) {
      if (!variants(w).some((v) => idea._text.includes(v))) return false;
    }
  }
  return true;
}

function describe(st) {
  const p = [];
  if (st.q.trim()) p.push(`"${st.q.trim()}"`);
  if (st.domain.length) p.push(`סיווג ∈ {${st.domain.map(classCode).join(', ')}}`);
  for (const [k, f] of Object.entries(FIELDS)) if (st[k].length) p.push(`${f.name} = ${st[k].map(f.short).join(' או ')}`);
  if (st.platform) p.push(`פלטפורמה = ${label(PLATFORMS, st.platform)}`);
  if (st.area) p.push(`תת־סיווג = ${label(AREAS, st.area)}`);
  if (st.docket) p.push('בתיק שלי');
  return p.length ? p.join(' ∧ ') : 'כל הבקשות';
}

function commit() {
  const hits = ideas.filter((i) => matches(i, state)).length;
  const text = describe(state);
  const last = log[log.length - 1];
  if (last && last.text === text) return;
  log.push({ n: (last ? last.n : 0) + 1, hits, text, st: JSON.parse(JSON.stringify(state)) });
  if (log.length > 9) log = log.slice(-9);
  sessionStorage.setItem('patents.log', JSON.stringify(log));
}

/* ------------------------------------------------------------ catalog view */

let ui = null;

function renderCatalog() {
  const q = h('input', { type: 'search', id: 'q', class: 'q-input', value: state.q, autocomplete: 'off',
    placeholder: 'למשל: מפה, תור, קוד פתוח' });
  const form = h('form', { class: 'q-form', role: 'search' },
    h('label', { for: 'q', class: 'q-label' }, 'חיפוש לפי מילים'),
    h('div', { class: 'q-row' }, q, h('button', { type: 'submit', class: 'q-go', text: 'חיפוש' })));
  let timer = 0;
  q.addEventListener('input', () => {
    state.q = q.value; page = 0;
    clearTimeout(timer);
    timer = setTimeout(() => { commit(); update(); }, 650);
    update(true);
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); state.q = q.value; commit(); update(); });

  // Eight steel banks, one per section letter, five drawers each.
  const cabinet = h('div', { class: 'cabinet', role: 'group', 'aria-labelledby': 'cab-h' });
  const banks = new Map();
  const drawers = domainKeys.map((d) => {
    const letter = classCode(d)[0];
    if (!banks.has(letter)) {
      const bank = h('div', { class: 'bank' }, h('span', { class: 'bank-letter', 'aria-hidden': 'true', text: letter }));
      banks.set(letter, bank);
      cabinet.append(bank);
    }
    const count = h('b', { class: 'dr-count' });
    const b = h('button', { type: 'button', class: 'drawer', 'aria-pressed': 'false' },
      h('span', { class: 'dr-plate' },
        h('span', { class: 'dr-code', text: classCode(d) }),
        h('span', { class: 'dr-name', text: DOMAINS[d] }),
        count),
      h('span', { class: 'dr-pull', 'aria-hidden': 'true' }));
    b.addEventListener('click', () => {
      state.domain = state.domain.includes(d) ? state.domain.filter((x) => x !== d) : [...state.domain, d];
      page = 0; commit(); update();
    });
    banks.get(letter).append(b);
    return { d, b, count };
  });

  const checks = [];
  const fieldsets = Object.entries(FIELDS).map(([key, f]) => h('fieldset', { class: 'fs' },
    h('legend', { text: f.name }),
    Object.entries(f.values).map(([v, name]) => {
      const box = h('input', { type: 'checkbox', value: v });
      box.checked = state[key].includes(v);
      box.addEventListener('change', () => {
        state[key] = box.checked ? [...state[key], v] : state[key].filter((x) => x !== v);
        page = 0; commit(); update();
      });
      const n = h('span', { class: 'fs-n' });
      checks.push({ key, v, box, n });
      return h('label', { class: 'fs-opt' }, box, h('span', { text: key === 'size' ? `${v} · ${name}` : name }), n);
    })));

  const mkSelect = (key, map, allText, id) => {
    const sel = h('select', { id, class: 'sel' }, h('option', { value: '', text: allText }),
      Object.entries(map).map(([v, name]) => h('option', { value: v, text: key === 'area' ? `${subCode(v)} ${name}` : name })));
    sel.value = state[key];
    sel.addEventListener('change', () => { state[key] = sel.value; page = 0; commit(); update(); });
    return sel;
  };
  const platSel = mkSelect('platform', PLATFORMS, 'כל הפלטפורמות', 'f-plat');
  const areaSel = mkSelect('area', AREAS, 'כל תתי־הסיווג', 'f-area');

  const more = h('details', { class: 'more' },
    h('summary', {}, h('span', { text: 'היקף, רמה, מבקשים, פלטפורמה' })),
    fieldsets,
    h('label', { class: 'sel-l', for: 'f-plat', text: 'פלטפורמה' }), platSel,
    h('label', { class: 'sel-l', for: 'f-area', text: 'תת־סיווג (תחום הנדסה)' }), areaSel);
  // On a wide screen the whole form is open; on a phone it would push the results off screen.
  more.open = window.innerWidth > 900;
  const logList = h('ol', { class: 'log-list' });
  const reset = h('button', { type: 'button', class: 'link-btn', text: 'שאילתה חדשה' });
  reset.addEventListener('click', () => { state = emptyState(); page = 0; commit(); renderCatalog(); });
  const random = h('button', { type: 'button', class: 'link-btn', text: 'שליפה אקראית' });
  random.addEventListener('click', () => {
    const pool = ideas.filter((i) => matches(i, state));
    if (pool.length) location.hash = `#/idea/${pool[Math.floor(Math.random() * pool.length)].id}`;
  });

  const status = h('p', { class: 'g-status', 'aria-live': 'polite' });
  const gazette = h('ol', { class: 'gazette' });
  const pager = h('nav', { class: 'pager', 'aria-label': 'עמודי הרשומות' });

  main.replaceChildren(
    h('section', { class: 'room', 'aria-labelledby': 'cab-h' },
      h('div', { class: 'room-head' },
        h('h1', { id: 'cab-h', class: 'room-title', text: 'ארון הסיווג' }),
        form),
      cabinet,
      h('p', { class: 'room-note', text: 'כל מגירה היא תחום. אפשר לפתוח כמה מגירות יחד. המספר הוא כמות הבקשות במגירה.' })),
    h('div', { class: 'desk' },
      h('aside', { class: 'examiner', 'aria-label': 'טופס חיפוש ויומן' },
        h('section', { class: 'log', 'aria-labelledby': 'log-h' },
          h('h2', { id: 'log-h', class: 'log-h', text: 'יומן החיפוש של הבוחן' }),
          logList,
          h('p', { class: 'log-actions' }, reset, ' · ', random)),
        h('div', { class: 'form-sheet' },
          h('p', { class: 'form-id' }, 'טופס ב/7 · ', h('span', { text: 'תנאי חיפוש' })),
          more)),
      h('section', { class: 'results', 'aria-labelledby': 'g-h' },
        h('div', { class: 'g-head' },
          h('h2', { id: 'g-h', class: 'g-title', text: 'פנקס הבקשות' }),
          status),
        h('p', { class: 'g-query' }, h('span', { class: 'g-query-n' }), h('span', { class: 'g-query-t' })),
        gazette, pager)));

  ui = { drawers, checks, logList, status, gazette, pager, platSel, areaSel, q,
    queryN: main.querySelector('.g-query-n'), queryT: main.querySelector('.g-query-t') };
  update();
}

function update(typing) {
  if (!ui) return;
  const list = ideas.filter((i) => matches(i, state));

  for (const { d, b, count } of ui.drawers) {
    const on = state.domain.includes(d);
    b.setAttribute('aria-pressed', String(on));
    const n = ideas.filter((i) => i.domain === d && matches(i, state, 'domain')).length;
    count.textContent = String(n);
    b.classList.toggle('is-empty', !n && !on);
    b.setAttribute('aria-label', `${classCode(d)} ${DOMAINS[d]}, ${n} בקשות`);
  }
  for (const c of ui.checks) {
    const st = { ...state, [c.key]: [c.v] };
    c.n.textContent = String(ideas.filter((i) => matches(i, st)).length);
  }

  ui.logList.replaceChildren(...log.map((l, k) => {
    const cur = k === log.length - 1;
    const b = h('button', { type: 'button', class: 'log-line', 'aria-current': cur ? 'step' : null },
      h('span', { class: 'log-n', text: `L${l.n}` }),
      h('span', { class: 'log-hits', text: String(l.hits) }),
      h('span', { class: 'log-text', text: l.text }));
    b.addEventListener('click', () => {
      state = JSON.parse(JSON.stringify(l.st)); page = 0;
      log = log.slice(0, k + 1);
      sessionStorage.setItem('patents.log', JSON.stringify(log));
      renderCatalog();
    });
    return h('li', {}, b);
  }));

  const lastLine = log[log.length - 1];
  ui.queryN.textContent = lastLine ? `L${lastLine.n}` : '';
  ui.queryT.textContent = describe(state);

  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  page = Math.min(page, pages - 1);
  ui.status.textContent = list.length
    ? `${list.length} בקשות · עמוד ${page + 1} מתוך ${pages}`
    : 'אין בקשות שעונות על השאילתה.';

  if (!list.length) {
    ui.gazette.replaceChildren(h('li', { class: 'g-empty' },
      h('p', { text: 'לא נמצאה בקשה כזאת ברשם.' }),
      h('p', { text: 'אפשר להסיר תנאי מהשאילתה, או לחזור לשורה קודמת ביומן החיפוש.' })));
  } else {
    ui.gazette.replaceChildren(...list.slice(page * PAGE, page * PAGE + PAGE).map(entry));
  }

  ui.pager.replaceChildren();
  if (pages > 1) {
    for (let p = 0; p < pages; p++) {
      const b = h('button', { type: 'button', class: 'pg', text: String(p + 1), 'aria-current': p === page ? 'page' : null,
        'aria-label': `עמוד ${p + 1}` });
      b.addEventListener('click', () => { page = p; update(); document.getElementById('g-h').scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' }); });
      ui.pager.append(b);
    }
  }
  void typing;
}

function claimOne(idea, max) {
  const els = (idea.mvp || []).map((m, k) => `(${LETTERS[k]}) ${m}`);
  const text = `מערכת הכוללת: ${els.join('; ')}.`;
  return max && text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : text;
}

// Small, stable variation in ink density per row: a ditto sheet never inks evenly.
function density(id) {
  let a = 7;
  for (const ch of id) a = (a * 31 + ch.charCodeAt(0)) % 997;
  return (0.8 + (a % 21) / 100).toFixed(2);
}

function entry(idea) {
  const filed = docket.has(idea.id);
  const label = (on) => `${on ? 'הוצאה מהתיק' : 'הגשה לתיק'}: ${idea.title}`;
  const slot = h('button', { type: 'button', class: 'g-slot', 'aria-pressed': String(filed), 'aria-label': label(filed) },
    filed ? h('span', { class: 'mini-stamp', text: 'בתיק' }) : h('span', { class: 'g-slot-t', text: 'לתיק' }));
  slot.addEventListener('click', () => {
    const on = !docket.has(idea.id);
    if (on) docket.set(idea.id, today()); else docket.delete(idea.id);
    saveDocket();
    slot.setAttribute('aria-pressed', String(on));
    slot.setAttribute('aria-label', label(on));
    slot.replaceChildren(on
      ? h('span', { class: `mini-stamp${reduceMotion.matches ? '' : ' is-landing'}`, text: 'בתיק' })
      : h('span', { class: 'g-slot-t', text: 'לתיק' }));
  });
  return h('li', { class: 'g-entry', style: `--dens:${density(idea.id)}` },
    h('a', { class: 'g-link', href: `#/idea/${idea.id}` },
      h('span', { class: 'g-no', dir: 'ltr', text: appNo(idea) }),
      h('span', { class: 'g-body' },
        h('span', { class: 'g-name', text: idea.title }),
        h('span', { class: 'g-tag', text: idea.tagline })),
      h('span', { class: 'g-meta' },
        h('span', { class: 'g-facts', text: `${SIZES[idea.size]} · ${LEVELS[idea.level]} · ${TEAMS[idea.team]}` }),
        h('span', { class: 'g-class', dir: 'ltr', text: fullClass(idea) }))),
    slot);
}

/* ------------------------------------------------------------ idea view */

let sheets = [];
const relayout = () => sheets.forEach((s) => s.layout());
window.addEventListener('resize', relayout);

function related(idea) {
  const tags = new Set(idea.tags || []);
  return ideas.filter((o) => o.id !== idea.id).map((o) => {
    let s = o.domain === idea.domain ? 2 : 0;
    for (const a of o.se_areas || []) if (idea.se_areas.includes(a)) s += 1;
    for (const t of o.tags || []) if (tags.has(t)) s += 1.5;
    return { o, s };
  }).sort((a, b) => b.s - a.s).slice(0, 4).map((x) => x.o);
}

function field(code, name, ...body) {
  return h('div', { class: 'fld' },
    h('dt', {}, h('span', { class: 'inid', text: `(${code})` }), ` ${name}`),
    h('dd', {}, ...body));
}

function stampEl(date) {
  return h('div', { class: 'stamp', role: 'img', 'aria-label': `נקלט בתיק ב־${date}` },
    h('span', { class: 'stamp-top', text: 'נקלט בתיק' }),
    h('span', { class: 'stamp-date', dir: 'ltr', text: date }),
    h('span', { class: 'stamp-bot', text: 'לשכת הבקשות' }));
}

function renderIdea(idea) {
  document.title = `${idea.title} · רשם ההמצאות`;

  const stampSlot = h('div', { class: 'stamp-slot' });
  const fileBtn = h('button', { type: 'button', class: 'file-btn' });
  const paintStamp = (animate) => {
    const on = docket.has(idea.id);
    fileBtn.textContent = on ? 'הוצאה מהתיק שלי' : 'הגשה לתיק שלי';
    fileBtn.setAttribute('aria-pressed', String(on));
    stampSlot.replaceChildren(on ? stampEl(docket.get(idea.id)) : '');
    if (on && animate && !reduceMotion.matches) stampSlot.firstChild.classList.add('is-landing');
  };
  fileBtn.addEventListener('click', () => {
    if (docket.has(idea.id)) docket.delete(idea.id); else docket.set(idea.id, today());
    saveDocket(); paintStamp(true);
  });
  paintStamp(false);

  const screens = (idea.demo && idea.demo.screens) || [];
  sheets = screens.map((_, i) => sheet(idea.demo, i, screens.length));

  const ext = idea.extensions || [];
  const claims = h('ol', { class: 'claims' },
    h('li', { value: '1' }, h('span', { class: 'cl-pre', text: `מערכת „${idea.title}", הכוללת:` }),
      h('ol', { class: 'cl-els' }, (idea.mvp || []).map((m, k, a) => h('li', {},
        h('span', { class: 'cl-l', text: `(${LETTERS[k]})` }),
        ` ${m}${k === a.length - 1 ? '.' : ';'}`)))),
    ext.map((e, k) => h('li', { value: String(k + 2) },
      `המערכת לפי תביעה 1, הכוללת גם ${e.replace(/^[א-ת]/, (c) => c)}.`)));

  const refList = h('dl', { class: 'refs' });
  sheets.forEach((s, i) => {
    refList.append(h('dt', {}, h('a', { href: `#fig-${i + 1}`, 'data-jump': `fig-${i + 1}`, text: `איור ${i + 1}` })),
      h('dd', { text: `מסך „${screens[i].title || ''}", ${idea.demo.frame === 'phone' ? 'בטלפון' : idea.demo.frame === 'terminal' ? 'במסוף' : 'במחשב'}.` }));
    for (const p of s.parts) {
      refList.append(h('dt', { class: 'ref-dt' }, h('button', { type: 'button', class: 'ref-btn', 'data-ref': String(p.no), text: String(p.no) })),
        h('dd', { class: 'ref-dd', text: p.text ? `${p.kind}: ${p.text}` : p.kind }));
    }
  });

  const rel = related(idea);
  const doc = h('article', { class: 'doc', 'aria-labelledby': 'title-54' },
    h('div', { class: 'front' },
      h('div', { class: 'front-top' },
        h('p', { class: 'ft-office' }, h('span', { class: 'inid', text: '(19)' }), ' רשם ההמצאות'),
        h('p', { class: 'ft-kind' }, h('span', { class: 'inid', text: '(12)' }), ' בקשה פתוחה למימוש'),
        h('p', { class: 'ft-no' }, h('span', { class: 'inid', text: '(21)' }), ' ', h('b', { dir: 'ltr', text: appNo(idea) }))),
      h('div', { class: 'front-body' },
        h('div', { class: 'front-main' },
          h('dl', { class: 'flds' },
            field('51', 'סיווג', h('span', { dir: 'ltr', class: 'mono', text: fullClass(idea) }), ` ${DOMAINS[idea.domain]} · ${(idea.se_areas || []).map((a) => AREAS[a]).join(' · ')}`),
            field('71', 'מבקשים', `${TEAMS[idea.team]} (${idea.team === 1 ? 'סטודנט אחד' : `${idea.team} סטודנטים`}) · ${label(PLATFORMS, idea.platform)}`),
            field('56', 'תקדימים ושירותים קיימים', (idea.integrations || []).length
              ? h('span', { dir: 'ltr', class: 'mono', text: idea.integrations.join(' ; ') })
              : 'לא צוינו.')),
          h('h1', { id: 'title-54', class: 'title54' }, h('span', { class: 'inid', text: '(54)' }), h('span', { text: idea.title })),
          fileBtn,
          stampSlot,
          h('div', { class: 'abstract' },
            h('h2', { class: 'sec-h' }, h('span', { class: 'inid', text: '(57)' }), ' תקציר'),
            h('p', { class: 'lead-p', text: idea.tagline }),
            h('p', { text: idea.problem }),
            h('p', { text: idea.solution }))),
        h('aside', { class: 'margin', 'aria-label': 'הערות הבוחן' },
          h('p', { class: 'margin-h', text: 'הערות הבוחן' }),
          h('p', { class: 'note' }, h('b', { text: 'חידוש. ' }), idea.wow),
          h('p', { class: 'note' }, h('b', { text: 'תועלת. ' }), idea.value),
          h('p', { class: 'note' }, h('b', { text: 'היקף. ' }), `${SIZES[idea.size]}, רמת ${LEVELS[idea.level]}.`),
          h('p', { class: 'note note-tech', dir: 'ltr', text: (idea.tech || []).join(' · ') })))),

    h('section', { class: 'part', 'aria-labelledby': 'claims-h' },
      h('h2', { id: 'claims-h', class: 'part-h', text: 'תביעות' }),
      h('p', { class: 'part-note', text: 'תביעה 1 היא הגרסה הראשונה. התביעות שאחריה הן הרחבות.' }),
      claims),

    h('section', { class: 'part', 'aria-labelledby': 'draw-h' },
      h('h2', { id: 'draw-h', class: 'part-h', text: 'ציורים' }),
      h('div', { class: 'draw-wrap' },
        h('div', { class: 'sheets' }, sheets.map((s) => s.el)),
        h('div', { class: 'refs-col' },
          h('h3', { class: 'refs-h', text: 'תיאור קצר של הציורים' }), refList))),

    h('section', { class: 'part', 'aria-labelledby': 'rel-h' },
      h('h2', { id: 'rel-h', class: 'part-h' }, h('span', { class: 'inid', text: '(60)' }), ' בקשות קרובות'),
      h('p', { class: 'part-note', text: 'בקשות שחולקות עם הבקשה הזאת סיווג, תחום הנדסה או תגיות.' }),
      h('ol', { class: 'rel' }, rel.map((o) => h('li', {},
        h('a', { href: `#/idea/${o.id}` },
          h('span', { class: 'rel-no', dir: 'ltr', text: appNo(o) }),
          h('span', { class: 'rel-t', text: o.title }),
          h('span', { class: 'rel-s', text: o.tagline }),
          h('span', { class: 'rel-c', dir: 'ltr', text: fullClass(o) })))))));

  main.replaceChildren(
    h('p', { class: 'crumbs' }, h('a', { href: '#/', text: '→ חזרה לחדר החיפוש' })),
    doc);

  // Hover or focus on a numeral lights up the same part on the drawing.
  const light = (ref, on) => main.querySelectorAll(`[data-ref="${ref}"]`).forEach((n) => n.classList.toggle('is-lit', on));
  main.querySelectorAll('.ref-btn').forEach((b) => {
    const r = b.dataset.ref;
    for (const [ev, on] of [['mouseenter', true], ['mouseleave', false], ['focus', true], ['blur', false]]) b.addEventListener(ev, () => light(r, on));
    b.addEventListener('click', () => {
      const fig = main.querySelector(`.sheet .ref[data-ref="${r}"]`);
      if (fig) fig.closest('.sheet').scrollIntoView({ block: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      light(r, true);
    });
  });
  main.querySelectorAll('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById(a.dataset.jump).scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }));
  requestAnimationFrame(relayout);
  document.fonts && document.fonts.ready.then(relayout);
}

/* ------------------------------------------------------------ routing */

function route() {
  sheets = [];
  const m = location.hash.match(/^#\/idea\/([\w-]+)/);
  if (m && byId.has(m[1])) {
    ui = null;
    renderIdea(byId.get(m[1]));
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
    return;
  }
  document.title = 'רשם ההמצאות · בקשות לפרויקטים';
  const wantDocket = location.hash.startsWith('#/docket');
  if (wantDocket !== state.docket) { state.docket = wantDocket; page = 0; commit(); }
  renderCatalog();
}

async function start() {
  main.replaceChildren(h('p', { class: 'loading', text: 'שולפים את התיקים מהארכיון…' }));
  try {
    const res = await fetch('../../site/data/ideas.json');
    const data = await res.json();
    ideas = data.ideas.map((i, k) => ({
      ...i, seq: k + 1,
      _text: normalize([i.title, i.tagline, i.problem, i.solution, i.wow, i.value, ...(i.mvp || []), ...(i.extensions || []),
        ...(i.tech || []), ...(i.interests || []), ...(i.tags || []), DOMAINS[i.domain] || ''].join(' ')),
    }));
    ideas.forEach((i) => byId.set(i.id, i));
  } catch (e) {
    main.replaceChildren(h('p', { class: 'loading', text: 'הארכיון לא נפתח. יש להגיש את האתר דרך שרת מקומי, למשל python3 -m http.server מתיקיית השורש.' }));
    return;
  }
  saveDocket();
  if (!log.length) commit();
  window.addEventListener('hashchange', route);
  route();
}

start();
