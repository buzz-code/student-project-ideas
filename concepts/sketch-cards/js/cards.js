import { h, mountDemo, renderThumb } from 'lib/demo.js';
import { DOMAINS, LEVELS, SIZES, TEAMS, label } from 'lib/labels.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const { ideas } = await (await fetch('./data/ideas.json')).json();

// Rarity follows how much the project asks of the builder: level, size and team.
const RARITY = [
  { key: 'common', name: 'נפוץ' },
  { key: 'uncommon', name: 'לא שכיח' },
  { key: 'rare', name: 'נדיר' },
  { key: 'legend', name: 'אגדי' },
];
const LV = { beginner: 0, intermediate: 1, advanced: 2 };
const SZ = { S: 0, M: 1, L: 2 };
for (const [n, i] of ideas.entries()) {
  const score = LV[i.level] + SZ[i.size] + (i.team >= 3 ? 1 : 0);
  i.rarity = score >= 5 ? 3 : score >= 3 ? 2 : score === 2 ? 1 : 0;
  i.no = n + 1;
}
const total = ideas.length;
document.getElementById('total').textContent = total;
document.getElementById('pack-n').textContent = total;

const KEY = 'project-cards-owned';
const owned = new Set(JSON.parse(localStorage.getItem(KEY) || '[]'));
const saveOwned = () => { localStorage.setItem(KEY, JSON.stringify([...owned])); document.getElementById('have').textContent = owned.size; };
saveOwned();

const SYMBOL = [
  '<circle cx="8" cy="8" r="5"/>',
  '<rect x="3" y="3" width="10" height="10" transform="rotate(45 8 8)"/>',
  '<path d="M8 1.5l1.9 4.4 4.6.4-3.5 3 1.1 4.6L8 11.4l-4.1 2.5 1.1-4.6-3.5-3 4.6-.4z"/>',
  '<path d="M8 1l2 5 5 .5-3.8 3.4L12.4 15 8 12.3 3.6 15l1.2-5.1L1 6.5 6 6z"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/>',
];
const symbol = (r) => {
  const s = document.createElement('span');
  s.className = 'sym';
  s.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">${SYMBOL[r]}</svg>`;
  return s;
};

const pips = (n, of) => h('span', { class: 'pips', 'aria-hidden': 'true' }, ...Array.from({ length: of }, (_, k) => h('i', { class: k < n ? 'on' : '' })));

/** One card face. `live` mounts the playing demo; otherwise a still picture of its first screen. */
function cardFace(idea, live) {
  const r = RARITY[idea.rarity];
  const art = h('div', { class: 'art' });
  const face = h('article', { class: `card r-${r.key} f-${idea.demo.frame}`, 'aria-label': `${idea.title}, קלף ${r.name}` },
    h('div', { class: 'c-top' },
      h('span', { class: 'c-rar' }, symbol(idea.rarity), h('span', { text: r.name })),
      h('span', { class: 'c-no', text: label(DOMAINS, idea.domain) })),
    h('h3', { class: 'c-title', text: idea.title }),
    art,
    h('p', { class: 'c-wow', text: idea.wow }),
    h('dl', { class: 'c-stats' },
      h('div', {}, h('dt', { text: 'זמן' }), h('dd', {}, h('b', { text: idea.size }), h('small', { text: label(SIZES, idea.size) }))),
      h('div', {}, h('dt', { text: 'רמה' }), h('dd', {}, pips(LV[idea.level] + 1, 3), h('small', { text: label(LEVELS, idea.level) }))),
      h('div', {}, h('dt', { text: 'צוות' }), h('dd', {}, h('b', { text: `×${idea.team}` }), h('small', { text: label(TEAMS, idea.team) })))),
    h('p', { class: 'c-domain', text: `PRJ-${String(idea.no).padStart(3, '0')} · ${idea.tech.slice(0, 3).join(' · ')}` }));
  const out = { el: face, art, player: null };
  if (live) out.mount = () => {
    if (out.player) return;
    out.player = mountDemo(art, idea.demo, { fit: 'cover' });
    loopPlay(art);
  };
  else out.mount = () => renderThumb(art, { frame: idea.demo.frame, screen: idea.demo.screens[0] });
  if (idea.rarity >= 2) foil(face);
  return out;
}

// Replays a mounted demo after a pause, while it stays on the page.
function loopPlay(root) {
  if (reduce.matches) return;
  const btn = root.querySelector('.demo-play');
  const tick = () => {
    if (!root.isConnected) return;
    // Not bubbling: the card sits inside a button that opens the details.
    if (!root.classList.contains('is-playing')) btn.dispatchEvent(new MouseEvent('click', { bubbles: false }));
    setTimeout(tick, 2600);
  };
  setTimeout(tick, 1500);   // first show the full screen, then animate
}

// Foil: the light follows the pointer across rare cards.
function foil(card) {
  card.addEventListener('pointermove', (e) => {
    const b = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${((e.clientX - b.left) / b.width) * 100}%`);
    card.style.setProperty('--my', `${((e.clientY - b.top) / b.height) * 100}%`);
  });
}

// ---- the pack
const packZone = document.getElementById('pack-zone');
const pack = document.getElementById('pack');
const hand = document.getElementById('hand');
const handCards = document.getElementById('hand-cards');
let slots = [];

function draw() {
  const pick = (pool) => {
    const fresh = pool.filter((i) => !owned.has(i.id));
    const from = fresh.length ? fresh : pool;
    return from[Math.floor(Math.random() * from.length)];
  };
  const by = (r) => ideas.filter((i) => i.rarity === r);
  const out = [];
  const add = (pool) => { let i; do { i = pick(pool); } while (out.includes(i)); out.push(i); };
  add(by(0)); add(by(0)); add(by(1)); add(by(Math.random() < 0.5 ? 1 : 0));
  add(Math.random() < 0.3 ? by(3) : by(2));         // one slot is always rare or better
  // The rarest card lands in the middle of the fan.
  const best = out.pop();
  out.splice(2, 0, best);
  return out;
}

function openPack() {
  if (pack.classList.contains('torn')) return;
  pack.classList.add('torn');
  const cards = draw();
  const delay = reduce.matches ? 0 : 650;
  setTimeout(() => deal(cards), delay);
}

function deal(cards) {
  packZone.hidden = true;
  hand.hidden = false;
  document.getElementById('table').classList.add('dark');
  handCards.replaceChildren();
  slots = cards.map((idea, n) => {
    const face = cardFace(idea, true);
    const back = h('div', { class: `back${idea.rarity >= 2 ? ' back-hot' : ''}`, 'aria-hidden': 'true' },
      h('span', { class: 'back-mark', text: 'פרויקטים' }), h('span', { class: 'back-s', text: 'סדרה 01' }));
    const flip = h('div', { class: 'flip' }, back, h('div', { class: 'front' }, face.el));
    const btn = h('button', { type: 'button', class: 'slot', style: `--i:${n}`, 'aria-label': `קלף ${n + 1}: לחשוף` }, flip);
    const s = { idea, face, btn, open: false };
    btn.addEventListener('click', () => (s.open ? showDetail(idea) : reveal(s)));
    handCards.append(btn);
    return s;
  });
  requestAnimationFrame(() => handCards.classList.add('dealt'));
  handCards.scrollLeft = 0;
  slots[0].btn.focus({ preventScroll: true });
}

function reveal(s) {
  s.open = true;
  s.btn.classList.add('open');
  s.btn.setAttribute('aria-label', `${s.idea.title}: לפרטים`);
  s.face.mount();
  owned.add(s.idea.id);
  saveOwned();
  markOwned(s.idea.id);
}

// Three of the rarest cards lie fanned behind the sealed pack, playing, so the table shows what a pack holds.
const fan = document.getElementById('fan');
for (const idea of [...ideas].filter((i) => i.rarity === 3).sort(() => Math.random() - 0.5).slice(0, 3)) {
  const f = cardFace(idea, true);
  fan.append(h('div', { class: 'fan-card' }, f.el));
  f.mount();
}

pack.addEventListener('click', openPack);
document.getElementById('flip-all').addEventListener('click', () => {
  // Commons first, the rarest last, as in a real pack.
  slots.filter((s) => !s.open).sort((a, b) => a.idea.rarity - b.idea.rarity)
    .forEach((s, k) => setTimeout(() => reveal(s), reduce.matches ? 0 : k * 380));
});
document.getElementById('again').addEventListener('click', () => {
  hand.hidden = true;
  document.getElementById('table').classList.remove('dark');
  handCards.classList.remove('dealt');
  handCards.replaceChildren();
  pack.classList.remove('torn');
  packZone.hidden = false;
  pack.focus();
});

// ---- the collection
const grid = document.getElementById('grid');
const gridItems = [];
const thumbIO = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    thumbIO.unobserve(e.target);
    gridItems.find((g) => g.btn === e.target).face.mount();
  }
}, { rootMargin: '500px 0px' });
for (const idea of ideas) {
  const face = cardFace(idea, false);
  const btn = h('button', { type: 'button', class: `cell${owned.has(idea.id) ? ' owned' : ''}`, 'data-id': idea.id }, face.el);
  btn.addEventListener('click', () => showDetail(idea));
  grid.append(btn);
  gridItems.push({ idea, btn, face });
  thumbIO.observe(btn);
}
function markOwned(id) { const g = gridItems.find((x) => x.idea.id === id); if (g) g.btn.classList.add('owned'); }

const rarFilter = document.getElementById('rar-filter');
const active = new Set();
RARITY.forEach((r, n) => {
  const count = ideas.filter((i) => i.rarity === n).length;
  const b = h('button', { type: 'button', class: `rchip r-${r.key}`, 'aria-pressed': 'false' }, symbol(n), h('span', { text: `${r.name} ${count}` }));
  b.addEventListener('click', () => {
    if (active.has(n)) active.delete(n); else active.add(n);
    b.setAttribute('aria-pressed', active.has(n) ? 'true' : 'false');
    filter();
  });
  rarFilter.append(b);
});
const q = document.getElementById('q');
const mine = document.getElementById('mine');
const norm = (s) => s.toLowerCase().replace(/[֑-ׇ"'׳״]/g, '');
function filter() {
  const words = norm(q.value).split(/\s+/).filter(Boolean);
  let n = 0;
  for (const g of gridItems) {
    const i = g.idea;
    const hay = norm([i.title, i.tagline, i.wow, label(DOMAINS, i.domain), ...(i.tech || [])].join(' '));
    const ok = (!active.size || active.has(i.rarity)) && (!mine.checked || owned.has(i.id)) && words.every((w) => hay.includes(w));
    g.btn.hidden = !ok;
    if (ok) n++;
  }
  document.getElementById('col-count').textContent = n;
  document.getElementById('empty').hidden = n > 0;
}
q.addEventListener('input', filter);
mine.addEventListener('change', filter);

// ---- one card, up close
const dlg = document.getElementById('detail');
function showDetail(idea) {
  const face = cardFace(idea, true);
  const box = document.getElementById('detail-card');
  box.replaceChildren(face.el);
  dlg.className = `detail r-${RARITY[idea.rarity].key}`;
  document.getElementById('d-title').textContent = idea.title;
  document.getElementById('d-tag').textContent = idea.tagline;
  document.getElementById('d-problem').textContent = idea.problem;
  document.getElementById('d-solution').textContent = idea.solution;
  document.getElementById('d-mvp').replaceChildren(...idea.mvp.map((m) => h('li', { text: m })));
  document.getElementById('d-ext').replaceChildren(...(idea.extensions || []).map((m) => h('li', { text: m })));
  dlg.showModal();
  face.mount();
}
dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
dlg.addEventListener('close', () => document.getElementById('detail-card').replaceChildren());
