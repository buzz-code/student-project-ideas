import { drawPlant, hash } from './plant.js';
import { mountDemo } from '../../../site/js/demo.js';
import { DOMAINS, PLATFORMS, SIZES, TEAMS } from '../../../site/js/labels.js';
import { tokens, variants } from '../../../site/js/text.js';

const main = document.getElementById('main');

// Each domain is a drawer and a botanical genus. The genus gives every idea a
// binomial name: the genus of its drawer, then its id as the species.
const GENUS = {
  'education': 'Didactica', 'accessibility': 'Accessibilis', 'health-habits': 'Salubria',
  'personal-finance': 'Pecunia', 'small-business': 'Mercatoria', 'nonprofit-volunteering': 'Benevolentia',
  'community-neighborhood': 'Vicinia', 'family-home': 'Domestica', 'food-cooking': 'Culinaria',
  'environment-energy': 'Energetica', 'transport-mobility': 'Viatoria', 'maps-geo': 'Cartographa',
  'travel-tourism': 'Peregrina', 'agriculture-gardening': 'Agraria', 'science-lab': 'Laboratoria',
  'math': 'Mathematica', 'language-linguistics': 'Linguaria', 'writing-reading': 'Scriptoria',
  'history-heritage': 'Memoria', 'art-design-crafts': 'Artificia', 'productivity': 'Industria',
  'workplace-hr': 'Officina', 'logistics-supply': 'Vectoria', 'retail-ecommerce': 'Tabernaria',
  'real-estate-housing': 'Habitatia', 'legal-civic': 'Civilis', 'government-data': 'Publica',
  'emergency-preparedness': 'Praesidia', 'pets-animals': 'Bestiaria', 'developer-tools': 'Instrumentaria',
  'data-journalism': 'Diurnalia', 'cybersecurity': 'Custodia', 'ai-tools': 'Machinalis',
  'games-puzzles-educational': 'Ludica', 'kids-learning': 'Puerilis', 'elderly-care': 'Senecta',
  'events-scheduling': 'Calendaria', 'communication': 'Colloquia',
};
const LEVEL = {
  beginner: ['קל לגידול', 'מתחילים'],
  intermediate: ['דורש השגחה', 'ביניים'],
  advanced: ['למגדלים מנוסים', 'מתקדמים'],
};
const WEEKS = { S: 1, M: 2, L: 4 };
const SHORT = { S: 'שבוע', M: 'שבועיים', L: 'חודש' };
const HEB = ['א', 'ב', 'ג', 'ד', 'ה', 'ו'];
const ROMAN = ['I', 'II', 'III', 'IV'];

let ideas = [];
let byId = new Map();
let drawers = [];          // domain keys in taxonomy order
let lastList = [];         // the filtered list, for previous/next on the idea page

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const two = (n) => String(n).padStart(2, '0');
const genus = (i) => GENUS[i.domain] || 'Varia';
const drawerNo = (d) => two(drawers.indexOf(d) + 1);

/* ---------------------------------------------------------------- data */

async function load() {
  const res = await fetch('../../site/data/ideas.json');
  const data = await res.json();
  ideas = data.ideas;
  const order = Object.keys(DOMAINS);
  drawers = order.filter((d) => ideas.some((i) => i.domain === d));
  for (const d of new Set(ideas.map((i) => i.domain))) if (!drawers.includes(d)) drawers.push(d);
  const perDrawer = {};
  ideas.sort((a, b) => drawers.indexOf(a.domain) - drawers.indexOf(b.domain)
    || a.title.localeCompare(b.title, 'he'));
  for (const i of ideas) {
    perDrawer[i.domain] = (perDrawer[i.domain] || 0) + 1;
    i._no = `${drawerNo(i.domain)}·${two(perDrawer[i.domain])}`;
    i._hay = ' ' + tokens([i.title, i.tagline, i.problem, i.solution, (i.tags || []).join(' '),
      (i.tech || []).join(' '), DOMAINS[i.domain] || ''].join(' ')).join(' ') + ' ';
    byId.set(i.id, i);
  }
}

/* ---------------------------------------------------------------- state */

const FILTERS = ['size', 'level', 'team', 'plat', 'd', 'view'];

function readState() {
  const raw = location.hash.replace(/^#\/?/, '');
  if (raw.startsWith('idea/')) return { route: 'idea', id: decodeURIComponent(raw.slice(5)) };
  const q = new URLSearchParams(raw.replace(/^\?/, ''));
  const st = { route: 'catalog', q: q.get('q') || '' };
  for (const k of FILTERS) st[k] = q.get(k) || '';
  return st;
}

function stateHash(st) {
  const q = new URLSearchParams();
  if (st.q) q.set('q', st.q);
  for (const k of FILTERS) if (st[k]) q.set(k, st[k]);
  const s = q.toString();
  return s ? `#/?${s}` : '#/';
}

function matches(i, st, skip) {
  if (skip !== 'size' && st.size && i.size !== st.size) return false;
  if (skip !== 'level' && st.level && i.level !== st.level) return false;
  if (skip !== 'team' && st.team && String(i.team) !== st.team) return false;
  if (skip !== 'plat' && st.plat && i.platform !== st.plat) return false;
  if (skip !== 'd' && st.d && i.domain !== st.d) return false;
  // 'view' is a display choice, not a filter.
  if (st._words) {
    for (const w of st._words) {
      if (!variants(w).some((v) => i._hay.includes(' ' + v) )) return false;
    }
  }
  return true;
}

function prepare(st) {
  st._words = tokens(st.q);
  return st;
}

/* ---------------------------------------------------------------- packet (catalog) */

const plantObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const el = e.target;
    plantObserver.unobserve(el);
    const idea = byId.get(el.dataset.id);
    if (idea) el.innerHTML = drawPlant(idea).svg;
  }
}, { rootMargin: '600px 0px' });

function packetHTML(i) {
  return `<a class="pk" href="#/idea/${encodeURIComponent(i.id)}" data-size="${i.size}">
    <span class="pk-top"><span>${esc(i._no)}</span><span class="pk-wk"><b>${i.size}</b> ${SHORT[i.size]}</span></span>
    <span class="pk-plate" data-id="${esc(i.id)}"></span>
    <span class="pk-flap" aria-hidden="true"></span>
    <span class="pk-title">${esc(i.title)}</span>
    <span class="pk-bin" dir="ltr" lang="la">${esc(genus(i))} <i>${esc(i.id)}</i></span>
    <span class="pk-tag">${esc(i.tagline)}</span>
    <span class="pk-meta">${(LEVEL[i.level] || [i.level])[0]} · ${TEAMS[i.team] || ''}</span>
  </a>`;
}

/** One line of the ledger view: the index page at the back of a seed catalog. */
function ledgerHTML(i) {
  const lv = LEVEL[i.level] || [i.level];
  return `<li><a class="lg" href="#/idea/${encodeURIComponent(i.id)}">
    <span class="lg-no">${esc(i._no)}</span>
    <span class="pk-plate lg-plate" data-id="${esc(i.id)}"></span>
    <span class="lg-main"><span class="lg-title">${esc(i.title)}</span><span class="lg-tag">${esc(i.tagline)}</span></span>
    <span class="lg-cal" aria-label="זמן גידול ${SIZES[i.size]}">${[1, 2, 3, 4].map((w) => `<i class="${w <= WEEKS[i.size] ? 'on' : ''}${w === WEEKS[i.size] ? ' end' : ''}"></i>`).join('')}</span>
    <span class="lg-lv">${lv[0]}</span>
  </a></li>`;
}

/* ---------------------------------------------------------------- catalog */

let cat = null;   // mounted catalog: { st, els }

function sizeRows() {
  return ['S', 'M', 'L'].map((s) => `
    <button type="button" class="cal-row" data-f="size" data-v="${s}">
      <span class="cal-name"><b>${s}</b> ${SIZES[s]}</span>
      <span class="cal-cells" aria-hidden="true">${[1, 2, 3, 4].map((w) => `<i class="${w <= WEEKS[s] ? 'on' : ''}${w === WEEKS[s] ? ' end' : ''}"></i>`).join('')}</span>
      <span class="n"></span>
    </button>`).join('');
}

function renderCatalog(st) {
  main.innerHTML = `
  <div class="nursery">
    <aside class="cabinet" aria-label="סינון">
      <details class="cab-details" open>
        <summary class="cab-summary">מגירות וסינון <span class="cab-active"></span></summary>
        <div class="cab-body">
          <label class="field">
            <span class="lbl">חיפוש זן</span>
            <input type="search" class="search" placeholder="למשל: מפות, בישול, CLI" value="${esc(st.q)}" autocomplete="off">
          </label>
          <fieldset class="grp">
            <legend class="lbl">זמן גידול <span class="lbl-sub">שבועות 1–4</span></legend>
            <div class="cal-head" aria-hidden="true"><span></span><span class="cal-cells"><i>1</i><i>2</i><i>3</i><i>4</i></span><span></span></div>
            ${sizeRows()}
          </fieldset>
          <fieldset class="grp">
            <legend class="lbl">קושי גידול</legend>
            <div class="chips">${Object.entries(LEVEL).map(([k, [a, b]]) => `<button type="button" class="chip" data-f="level" data-v="${k}">${a}<small>${b}</small><span class="n"></span></button>`).join('')}</div>
          </fieldset>
          <fieldset class="grp">
            <legend class="lbl">ידיים בערוגה</legend>
            <div class="chips chips-team">${[1, 2, 3, 4].map((t) => `<button type="button" class="chip" data-f="team" data-v="${t}" aria-label="${TEAMS[t]}">${t}<span class="n"></span></button>`).join('')}</div>
          </fieldset>
          <label class="field">
            <span class="lbl">קרקע (פלטפורמה)</span>
            <select class="plat"><option value="">כל הקרקעות</option>${Object.entries(PLATFORMS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select>
          </label>
          <fieldset class="grp">
            <legend class="lbl">ארון המגירות</legend>
            <div class="drawers">${drawers.map((d) => `<button type="button" class="drw" data-f="d" data-v="${d}"><span class="drw-no">${drawerNo(d)}</span><span class="drw-name">${esc(DOMAINS[d] || d)}</span><span class="n"></span></button>`).join('')}</div>
          </fieldset>
        </div>
      </details>
    </aside>
    <section class="shelves" aria-label="מדפי הזרעים">
      <div class="shelf-bar">
        <p class="count" aria-live="polite"></p>
        <div class="shelf-actions">
          <div class="views" role="group" aria-label="תצוגה">
            <button type="button" class="vw" data-view="">מדפים</button>
            <button type="button" class="vw" data-view="ledger">פנקס</button>
          </div>
          <button type="button" class="link clear">ניקוי הסינון</button>
          <button type="button" class="btn-act random">שליפת זרע אקראי</button>
        </div>
      </div>
      <div class="racks"></div>
    </section>
  </div>`;

  const root = main.querySelector('.nursery');
  const els = {
    root,
    search: root.querySelector('.search'),
    plat: root.querySelector('.plat'),
    count: root.querySelector('.count'),
    racks: root.querySelector('.racks'),
    active: root.querySelector('.cab-active'),
    details: root.querySelector('.cab-details'),
  };
  els.plat.value = st.plat;
  cat = { st, els };

  const mq = matchMedia('(max-width: 860px)');
  els.details.open = !mq.matches;

  let tm;
  els.search.addEventListener('input', () => {
    clearTimeout(tm);
    tm = setTimeout(() => { cat.st.q = els.search.value.trim(); commit(); }, 140);
  });
  els.plat.addEventListener('change', () => { cat.st.plat = els.plat.value; commit(); });
  root.addEventListener('click', (e) => {
    const vw = e.target.closest('[data-view]');
    if (vw) { cat.st.view = vw.dataset.view; commit(); return; }
    const b = e.target.closest('[data-f]');
    if (b) {
      const k = b.dataset.f;
      cat.st[k] = cat.st[k] === b.dataset.v ? '' : b.dataset.v;
      commit();
      return;
    }
    if (e.target.closest('.clear')) {
      Object.assign(cat.st, { q: '', size: '', level: '', team: '', plat: '', d: '', view: cat.st.view });
      els.search.value = '';
      els.plat.value = '';
      commit();
    }
    if (e.target.closest('.random') && lastList.length) {
      const pick = lastList[Math.floor(Math.random() * lastList.length)];
      location.hash = `#/idea/${encodeURIComponent(pick.id)}`;
    }
  });
  update();
}

function commit() {
  history.replaceState(null, '', stateHash(cat.st));
  update();
}

function update() {
  const st = prepare(cat.st);
  const { els } = cat;
  const list = ideas.filter((i) => matches(i, st));
  lastList = list;

  // Counts: how many ideas the list would hold with this value selected.
  for (const b of els.root.querySelectorAll('[data-f]')) {
    const k = b.dataset.f;
    const v = b.dataset.v;
    const on = st[k] === v;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    const trial = { ...st, [k]: v };
    const n = ideas.reduce((c, i) => c + (matches(i, trial) ? 1 : 0), 0);
    b.querySelector('.n').textContent = n;
    b.classList.toggle('is-empty', n === 0 && !on);
  }
  const nActive = FILTERS.filter((k) => k !== 'view' && st[k]).length + (st.q ? 1 : 0);
  for (const v of els.root.querySelectorAll('[data-view]')) v.setAttribute('aria-pressed', (st.view || '') === v.dataset.view ? 'true' : 'false');
  els.active.textContent = nActive ? `(${nActive} פעילים)` : '';
  els.root.querySelector('.clear').hidden = !nActive;

  els.count.innerHTML = list.length
    ? `<b>${list.length}</b> זנים על ${new Set(list.map((i) => i.domain)).size} מדפים`
    : 'אין זן שמתאים לכל התנאים.';

  // One shelf per drawer. Plants are drawn only when they come near the viewport.
  const groups = new Map();
  for (const i of list) {
    if (!groups.has(i.domain)) groups.set(i.domain, []);
    groups.get(i.domain).push(i);
  }
  let html = '';
  for (const [d, items] of groups) {
    html += `<section class="rack" aria-labelledby="r-${d}">
      <h2 class="rack-label" id="r-${d}"><span class="rack-no">מגירה ${drawerNo(d)}</span> ${esc(DOMAINS[d] || d)} <span class="rack-genus" lang="la" dir="ltr">${GENUS[d] || ''}</span> <span class="rack-n">${items.length} זנים</span></h2>
      ${st.view === 'ledger'
    ? `<ol class="ledger">${items.map(ledgerHTML).join('')}</ol>`
    : `<div class="shelf">${items.map(packetHTML).join('')}</div>`}
    </section>`;
  }
  if (!list.length) {
    html = `<div class="empty"><p>המדף ריק. אפשר להסיר תנאי אחד, או</p><button type="button" class="btn-line clear2">לנקות את כל הסינון</button></div>`;
  }
  els.racks.innerHTML = html;
  const c2 = els.racks.querySelector('.clear2');
  if (c2) c2.addEventListener('click', () => els.root.querySelector('.clear').click());
  for (const p of els.racks.querySelectorAll('.pk-plate')) plantObserver.observe(p);
}

/* ---------------------------------------------------------------- idea page */

function spread(items, minGap, lo, hi) {
  items.sort((a, b) => a.y - b.y);
  for (let i = 1; i < items.length; i++) if (items[i].y - items[i - 1].y < minGap) items[i].y = items[i - 1].y + minGap;
  const over = items.length ? items[items.length - 1].y - hi : 0;
  if (over > 0) for (const it of items) it.y -= over;
  for (const it of items) it.y = Math.max(lo, it.y);
  return items;
}

/** The front-panel plate: the plant with numbered leader lines to both margins. */
function plate(idea) {
  return drawPlant(idea, {
    className: 'plate-svg',
    viewBox: '-34 -8 288 290',
    extra: (marks) => {
      const all = [
        ...marks.leaves.map((p, n) => ({ p, t: String(n + 1), k: 'leaf' })),
        ...marks.buds.map((p, n) => ({ p, t: HEB[n], k: 'bud' })),
        ...marks.roots.map((p, n) => ({ p, t: ROMAN[n], k: 'root' })),
      ].map((m) => ({ ...m, y: m.p[1], side: m.p[0] < 110 ? 'l' : 'r' }));
      let out = '<g class="callouts">';
      for (const side of ['l', 'r']) {
        const group = spread(all.filter((m) => m.side === side), 15, 4, 276);
        for (const m of group) {
          const lx = side === 'l' ? -18 : 238;
          const ex = side === 'l' ? -8 : 228;
          out += `<path d="M${m.p[0].toFixed(1)},${m.p[1].toFixed(1)}L${ex},${m.y.toFixed(1)}"/>`
            + `<circle class="pin" cx="${m.p[0].toFixed(1)}" cy="${m.p[1].toFixed(1)}" r="1.4"/>`
            + `<text x="${lx}" y="${(m.y + 3.4).toFixed(1)}" text-anchor="middle">${m.t}</text>`;
        }
      }
      return out + '</g>';
    },
  }).svg;
}

function calendar(idea) {
  const w = WEEKS[idea.size];
  const cell = (on, cls = '') => `<td class="${on ? 'on' : ''} ${cls}">${on && cls === 'mark' ? '<span class="sr">כן</span>' : ''}</td>`;
  const rows = [
    ['זריעה', (n) => n === 1],
    ['גידול', (n) => n <= w],
    ['קטיף ראשון', (n) => n === w],
  ];
  return `<table class="calendar">
    <caption>לוח גידול</caption>
    <thead><tr><th scope="col"><span class="sr">שלב</span></th>${[1, 2, 3, 4].map((n) => `<th scope="col">שבוע ${n}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([name, fn]) => `<tr><th scope="row">${name}</th>${[1, 2, 3, 4].map((n) => cell(fn(n), name === 'גידול' ? '' : 'mark')).join('')}</tr>`).join('')}</tbody>
  </table>`;
}

/** The packet back as a Markdown checklist, to paste into a README or an AI tool. */
function sowingText(i) {
  const lines = [`# ${i.title}`, '', i.tagline, '', `זמן גידול: ${SIZES[i.size]} · ${i.tech.join(', ')}`, '',
    '## הגרסה הראשונה', ...i.mvp.map((m) => `- [ ] ${m}`), ''];
  if (i.integrations.length) lines.push('## שירותים', ...i.integrations.map((x) => `- ${x}`), '');
  lines.push('## ענפים לאחר מכן', ...i.extensions.map((x) => `- ${x}`), '');
  return lines.join('\n');
}

function renderIdea(id) {
  cat = null;
  const i = byId.get(id);
  if (!i) {
    main.innerHTML = `<div class="empty"><p>אין במשתלה זן בשם הזה.</p><a class="btn-line" href="#/">חזרה למדפים</a></div>`;
    return;
  }
  const list = lastList.length ? lastList : ideas;
  const at = list.indexOf(i);
  const prev = at > 0 ? list[at - 1] : null;
  const next = at >= 0 && at < list.length - 1 ? list[at + 1] : null;
  const kin = ideas.filter((x) => x.domain === i.domain && x.id !== i.id)
    .map((x) => ({ x, s: (x.tags || []).filter((t) => (i.tags || []).includes(t)).length + (x.size === i.size ? 0.5 : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 4).map((o) => o.x);
  const lv = LEVEL[i.level] || [i.level, ''];

  main.innerHTML = `
  <article class="entry">
    <nav class="crumbs" aria-label="מיקום">
      <a href="#/">כל המדפים</a><span aria-hidden="true"> / </span><a href="#/?d=${i.domain}">מגירה ${drawerNo(i.domain)} · ${esc(DOMAINS[i.domain] || i.domain)}</a>
    </nav>

    <div class="dieline" aria-label="שקית הזרעים, פרוסה">
      <section class="panel front" aria-label="חזית השקית">
        <div class="flap" aria-hidden="true"></div>
        <p class="f-top"><span>בית הזרעים</span><span>זן ${esc(i._no)}</span></p>
        <div class="f-plate">${plate(i)}</div>
        <h1 class="f-title">${esc(i.title)}</h1>
        <p class="f-bin" dir="ltr" lang="la">${esc(genus(i))} <i>${esc(i.id)}</i> <span>var. ${i.size}</span></p>
        <p class="f-tag">${esc(i.tagline)}</p>
        <p class="f-foot"><b class="f-size">${i.size}</b><span>זמן גידול<br><strong>${SIZES[i.size]}</strong></span><span>קושי<br><strong>${lv[0]}</strong></span></p>
      </section>
      <section class="panel back" aria-label="גב השקית">
        <h2 class="b-h">הוראות זריעה <small>הגרסה הראשונה, לפי הסדר</small></h2>
        <ol class="b-mvp">${i.mvp.map((m) => `<li>${esc(m)}</li>`).join('')}</ol>
        ${calendar(i)}
        <dl class="b-spec">
          <div><dt>קושי</dt><dd>${lv[0]} <small>(${lv[1]})</small></dd></div>
          <div><dt>ידיים בערוגה</dt><dd>${i.team} · ${TEAMS[i.team] || ''}</dd></div>
          <div><dt>קרקע</dt><dd>${esc(PLATFORMS[i.platform] || i.platform)}</dd></div>
          <div><dt>דשן</dt><dd dir="ltr" class="tech">${i.tech.map(esc).join(' · ')}</dd></div>
        </dl>
        <div class="b-two">
          <div>
            <h3 class="b-h3">גדל היטב עם</h3>
            ${i.integrations.length ? `<ol class="b-roots">${i.integrations.map((x) => `<li dir="auto">${esc(x)}</li>`).join('')}</ol>` : '<p class="b-none">גדל לבד, בלי שירות חיצוני.</p>'}
          </div>
          <div>
            <h3 class="b-h3">ענפים לעונה הבאה</h3>
            <ol class="b-ext">${i.extensions.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
          </div>
        </div>
        <p class="b-key">במפתח הציור: עלים 1–${i.mvp.length} הם שלבי הזריעה, ניצנים א–${HEB[i.extensions.length - 1]} הם הענפים${i.integrations.length ? `, שורשים I–${ROMAN[i.integrations.length - 1]} הם השותפים` : ''}.</p>
        <p class="b-lot"><span>נארז לעונת 2027</span><span>אצווה ${(hash(i.id) % 9000 + 1000)}</span></p>
      </section>
    </div>

    <div class="sow">
      <button type="button" class="btn-act sow-btn">העתקת הוראות הזריעה</button>
      <p class="sow-note" aria-live="polite">רשימת משימות ב-Markdown, להדבקה ב-README או בכלי AI.</p>
    </div>

    <section class="cat-text" aria-label="תיאור הזן בקטלוג">
      <div class="ct-col">
        <h2 class="ct-h">הקרקע</h2>
        <p class="ct-drop">${esc(i.problem)}</p>
        <h2 class="ct-h">מה צומח</h2>
        <p>${esc(i.solution)}</p>
      </div>
      <div class="ct-col">
        <h2 class="ct-h">למה הזן הזה</h2>
        <p>${esc(i.wow)}</p>
        <h2 class="ct-h">מי קוטף</h2>
        <p>${esc(i.value)}</p>
        ${(i.tags || []).length ? `<p class="ct-tags">${i.tags.map((t) => `<a href="#/?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</p>` : ''}
      </div>
    </section>

    <section class="grown" aria-labelledby="grown-h">
      <h2 id="grown-h" class="sec-h">כך זה נראה כשזה גדל</h2>
      <div class="grown-demo"></div>
      <p class="grown-cap">ציור ב׳. מסכי הגרסה הראשונה, כפי שהם נראים אחרי ${SHORT[i.size]} של עבודה.</p>
    </section>

    <section class="kin" aria-labelledby="kin-h">
      <h2 id="kin-h" class="sec-h">זנים מאותה מגירה</h2>
      <div class="shelf shelf-kin">${kin.map(packetHTML).join('')}</div>
      <nav class="pn" aria-label="זן קודם וזן הבא">
        ${prev ? `<a rel="prev" href="#/idea/${encodeURIComponent(prev.id)}"><small>הזן הקודם</small>${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a rel="next" href="#/idea/${encodeURIComponent(next.id)}"><small>הזן הבא</small>${esc(next.title)}</a>` : '<span></span>'}
      </nav>
    </section>
  </article>`;
  mountDemo(main.querySelector('.grown-demo'), i.demo);
  main.querySelector('.sow-btn').addEventListener('click', async () => {
    const note = main.querySelector('.sow-note');
    try {
      await navigator.clipboard.writeText(sowingText(i));
      note.textContent = 'הועתק. אפשר להדביק.';
    } catch {
      note.textContent = 'הדפדפן לא איפשר העתקה. אפשר לסמן את הרשימה בגב השקית.';
    }
  });
  for (const p of main.querySelectorAll('.pk-plate')) p.innerHTML = drawPlant(byId.get(p.dataset.id)).svg;
  document.title = `${i.title} · בית הזרעים`;
}

/* ---------------------------------------------------------------- legend */

/** The key to every plate: one specimen whose parts are labelled with what they mean. */
function legend() {
  const spec = { id: 'legend-specimen-b', domain: 'legend', size: 'L', team: 2,
    mvp: [1, 2, 3, 4, 5], extensions: [1, 2], integrations: [1, 2] };
  return drawPlant(spec, {
    className: 'legend-svg',
    viewBox: '-178 14 680 272',
    headType: 'daisy',
    leafType: 'ovate',
    extra: (m) => {
      const items = [
        [m.leaves[2], 'עלה: תכונה בגרסה הראשונה', 'r'],
        [m.buds[0], 'ניצן: ענף לעונה הבאה', 'r'],
        [m.top, 'פרח: הגרסה הראשונה עובדת', 'l'],
        [m.stalks[0], 'גבעול נוסף: עוד זוג ידיים', 'l'],
        [m.roots[0], 'שורש: שירות חיצוני', m.roots[0] && m.roots[0][0] < 110 ? 'l' : 'r'],
      ].filter((x) => x[0]);
      let out = '<g class="callouts">';
      for (const [p, label, side] of items) {
        const ex = side === 'l' ? -14 : 250;
        out += `<path d="M${p[0].toFixed(1)},${p[1].toFixed(1)}L${ex},${p[1].toFixed(1)}"/><circle class="pin" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="1.6"/>`
          + `<text direction="ltr" x="${side === 'l' ? ex - 4 : ex + 4}" y="${(p[1] + 3.6).toFixed(1)}" text-anchor="${side === 'l' ? 'end' : 'start'}">${label}</text>`;
      }
      const topY = m.top ? m.top[1] - 12 : 30;
      out += `<path d="M404,226L410,226L410,${topY.toFixed(1)}L404,${topY.toFixed(1)}"/><text direction="ltr" x="416" y="${((226 + topY) / 2).toFixed(1)}" text-anchor="start">גובה הצמח</text><text direction="ltr" x="416" y="${((226 + topY) / 2 + 14).toFixed(1)}" text-anchor="start">= זמן הגידול</text>`;
      return out + '</g>';
    },
  }).svg;
}

/* ---------------------------------------------------------------- router */

let lastRoute = '';
function route() {
  const st = readState();
  document.body.dataset.route = st.route;
  if (st.route === 'idea') {
    renderIdea(st.id);
    window.scrollTo(0, 0);
    if (lastRoute) main.focus({ preventScroll: true });
  } else {
    document.title = 'בית הזרעים · קטלוג זרעים לפרויקטי תוכנה';
    if (cat) { Object.assign(cat.st, st); cat.els.search.value = st.q; cat.els.plat.value = st.plat; update(); }
    else renderCatalog(st);
  }
  lastRoute = st.route;
}

load().then(() => {
  const lg = document.querySelector('.mast-legend');
  if (lg) lg.insertAdjacentHTML('afterbegin', legend());
  window.addEventListener('hashchange', route);
  route();
}).catch((e) => {
  main.innerHTML = `<div class="empty"><p>הקטלוג לא נטען. צריך להריץ את האתר משרת מקומי, מתיקיית השורש של המאגר.</p></div>`;
  console.error(e);
});
