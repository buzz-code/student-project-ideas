import { h, mountDemo } from 'lib/demo.js';
import { DOMAINS, LEVELS, SIZES, TEAMS, label } from 'lib/labels.js';

// Five zones of the wall. Each zone owns one block colour, so a region of the
// wall reads as one field of ideas, the way colour blocks read in a grid painting.
const ZONES = [
  { key: 'red', name: 'אנשים וקהילה', domains: ['accessibility', 'nonprofit-volunteering', 'community-neighborhood', 'family-home', 'elderly-care', 'kids-learning', 'communication', 'health-habits', 'pets-animals', 'events-scheduling', 'emergency-preparedness', 'food-cooking'] },
  { key: 'blue', name: 'מקומות ותנועה', domains: ['transport-mobility', 'maps-geo', 'travel-tourism', 'environment-energy', 'agriculture-gardening', 'real-estate-housing', 'logistics-supply'] },
  { key: 'yellow', name: 'מדע ולמידה', domains: ['education', 'math', 'science-lab', 'language-linguistics', 'writing-reading', 'history-heritage', 'games-puzzles-educational', 'art-design-crafts'] },
  { key: 'ink', name: 'קוד ונתונים', domains: ['developer-tools', 'cybersecurity', 'ai-tools', 'data-journalism', 'government-data'] },
  { key: 'white', name: 'כסף ועבודה', domains: ['small-business', 'personal-finance', 'workplace-hr', 'retail-ecommerce', 'legal-civic', 'productivity'] },
];
const zoneOf = (d) => ZONES.find((z) => z.domains.includes(d)) || ZONES[4];

// Components that move during playback weigh more: the first screen should be the liveliest.
const WEIGHT = { chart: 4, map: 4, graph: 4, kanban: 4, grid: 4, chat: 3, term: 3, code: 3, timeline: 2, tags: 1, stat: 1, progress: 1, input: -1 };
const liveliness = (idea) => {
  const kinds = new Set();
  let n = 0;
  (idea.demo.screens || []).forEach((sc, i) => {
    // The first screen is what the wall shows at rest, so it counts three times.
    for (const c of sc.components || []) { kinds.add(c.k); n += (WEIGHT[c.k] || 0) * (i === 0 ? 3 : 1); }
  });
  return n + kinds.size * 2;
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const wall = document.getElementById('wall');
const tiles = [];          // { el, idea, zone, player, root, visible }
let order = [];            // ideas in wall order, used by the next/previous buttons

const res = await fetch('./data/ideas.json');
const { ideas } = await res.json();

// Build bands: each round takes the next few liveliest ideas of every zone in turn.
const byZone = new Map(ZONES.map((z) => [z.key, []]));
for (const i of ideas) byZone.get(zoneOf(i.domain).key).push(i);
for (const list of byZone.values()) list.sort((a, b) => liveliness(b) - liveliness(a));


function heroTile() {
  return h('section', { class: 'tile t-intro' },
    h('p', { class: 'intro-k', text: `${ideas.length} רעיונות לפרויקט` }),
    h('h1', { class: 'intro-h', text: 'כל מסך פה הוא אפליקציה שעוד לא בנית.' }),
    h('p', { class: 'intro-s', text: 'המסכים רצים לבד. עוברים עם העכבר מעל מסך, או נוגעים בו, והרעיון יוצא אליכם.' }));
}

// A plain colour block. The colour cycles so neighbouring rests rarely match.
let restN = 0;
function restTile() {
  const keys = ['yellow', 'red', 'white', 'blue', 'yellow', 'ink'];
  const k = keys[restN % keys.length];
  return h('div', { class: `tile t-rest z-${k}${restN++ % 3 === 1 ? ' t-wide' : ''}`, 'aria-hidden': 'true' });
}

function zoneTile(z, round) {
  const total = ideas.filter((i) => zoneOf(i.domain) === z).length;
  return h('div', { class: `tile t-zone z-${z.key}`, 'data-zone': z.key, id: round === 0 ? `zone-${z.key}` : null },
    h('span', { class: 'zone-name', text: z.name }),
    round === 0 ? h('span', { class: 'zone-n', text: `${total} רעיונות` }) : null);
}

function ideaTile(idea, z, wide, hero) {
  const root = h('div', { class: 'screen' });
  const peek = h('button', { type: 'button', class: 'peek', 'aria-label': `${idea.title}: ${idea.wow}` },
    h('span', { class: 'peek-panel' },
      h('span', { class: 'peek-zone', text: label(DOMAINS, idea.domain) }),
      h('strong', { class: 'peek-title', text: idea.title }),
      h('span', { class: 'peek-wow', text: idea.wow }),
      h('span', { class: 'peek-go', text: 'לראות את הרעיון' })));
  const el = h('article', { class: `tile t-idea z-${z.key} f-${idea.demo.frame}${wide ? ' t-wide' : ''}${hero ? ' t-hero' : ''}`, 'data-zone': z.key }, root, peek);
  const t = { el, idea, zone: z, root, player: null, visible: false, lastPlayed: 0 };
  tiles.push(t);
  peek.addEventListener('click', () => openIdea(idea));
  el.addEventListener('pointerenter', () => { if (fine.matches) startPlay(t, true); });
  peek.addEventListener('focus', () => startPlay(t, true));
  mountObserver.observe(el);
  return el;
}

// Demos are mounted only near the viewport, and only a few play at a time.
const mountObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    const t = tiles.find((x) => x.el === e.target);
    mountObserver.unobserve(e.target);
    t.player = mountDemo(t.root, t.idea.demo, { fit: 'cover' });
    t.el.classList.add('is-mounted');
    visibleObserver.observe(t.el);
  }
}, { rootMargin: '600px 0px' });

const visibleObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const t = tiles.find((x) => x.el === e.target);
    t.visible = e.isIntersecting;
    if (!t.visible && isPlaying(t)) toggle(t);
  }
}, { threshold: 0.6 });

const isPlaying = (t) => t.root.classList.contains('is-playing');
const toggle = (t) => { const b = t.root.querySelector('.demo-play'); if (b) b.click(); };
function startPlay(t, now) {
  if (reduce.matches || !t.player || isPlaying(t)) return;
  if (!now && performance.now() - t.lastPlayed < 9000) return;
  t.lastPlayed = performance.now();
  toggle(t);
}

function build() {
  wall.append(heroTile());
  // A sampler first, one idea per zone in turn, so the first screen holds every colour.
  for (let r = 0; r < 4; r++) for (const z of ZONES) {
    const idea = byZone.get(z.key).shift();
    const wide = idea && idea.demo.frame !== 'phone';
    if (idea) wall.append(ideaTile(idea, z, wide, wide && r === 0 && z.key === 'blue'));
    if ((r === 1 && z.key === 'blue') || (r === 2 && z.key === 'red')) wall.append(restTile());
  }
  // Then bands: each zone in turn, a plate and its next ideas, so regions of one colour form.
  let round = 0;
  let desktopCount = 0;
  while ([...byZone.values()].some((l) => l.length)) {
    for (const z of ZONES) {
      const take = byZone.get(z.key).splice(0, 9);
      if (!take.length) continue;
      wall.append(zoneTile(z, round));
      take.forEach((idea, k) => {
        if (k === 4) wall.append(restTile(round + k));
        const wide = idea.demo.frame !== 'phone';
        const hero = wide && desktopCount++ % 8 === 3;
        wall.append(ideaTile(idea, z, wide, hero));
      });
    }
    round++;
  }
  order = tiles.map((t) => t.idea);
  buildLegend();
}
build();

setInterval(() => {
  if (reduce.matches || document.hidden || document.getElementById('idea').open) return;
  const max = innerWidth < 700 ? 3 : 7;
  const playing = tiles.filter((t) => t.player && isPlaying(t)).length;
  if (playing >= max) return;
  const idle = tiles.filter((t) => t.visible && t.player && !isPlaying(t) && !t.el.hidden);
  if (!idle.length) return;
  startPlay(idle[Math.floor(Math.random() * idle.length)], false);
}, 650);

function buildLegend() {
  const nav = document.getElementById('legend');
  for (const z of ZONES) {
    const a = h('a', { href: `#zone-${z.key}`, class: `chip z-${z.key}`, text: z.name });
    nav.append(a);
  }
}

// ---- search: hides tiles; a zone tile stays only while its zone still has ideas
const q = document.getElementById('q');
const norm = (s) => s.toLowerCase().replace(/[֑-ׇ"'׳״]/g, '');
q.addEventListener('input', () => {
  const words = norm(q.value).split(/\s+/).filter(Boolean);
  let shown = 0;
  const zoneHas = new Set();
  for (const t of tiles) {
    const hay = norm([t.idea.title, t.idea.tagline, t.idea.wow, label(DOMAINS, t.idea.domain), ...(t.idea.tech || []), ...(t.idea.interests || [])].join(' '));
    const ok = words.every((w) => hay.includes(w));
    t.el.hidden = !ok;
    if (ok) { shown++; zoneHas.add(t.zone.key); }
  }
  wall.querySelectorAll('.t-zone').forEach((z) => { z.hidden = words.length > 0; });
  wall.querySelector('.t-intro').hidden = words.length > 0;
  document.getElementById('empty').hidden = shown > 0;
  order = tiles.filter((t) => !t.el.hidden).map((t) => t.idea);
});

// ---- the idea, brought forward
const dlg = document.getElementById('idea');
let bigPlayer = null;
let current = null;
function openIdea(idea) {
  current = idea;
  const z = zoneOf(idea.domain);
  dlg.className = `idea z-${z.key}`;
  document.getElementById('idea-zone').textContent = `${z.name} · ${label(DOMAINS, idea.domain)}`;
  document.getElementById('idea-title').textContent = idea.title;
  document.getElementById('idea-tag').textContent = idea.tagline;
  document.getElementById('idea-wow').textContent = idea.wow;
  const stats = document.getElementById('idea-stats');
  stats.replaceChildren(
    ...[['זמן', label(SIZES, idea.size)], ['רמה', label(LEVELS, idea.level)], ['צוות', label(TEAMS, idea.team)]]
      .map(([k, v]) => h('div', {}, h('dt', { text: k }), h('dd', { text: v }))));
  document.getElementById('idea-mvp').replaceChildren(...(idea.mvp || []).map((m) => h('li', { text: m })));
  document.getElementById('idea-tech').textContent = (idea.tech || []).join(' · ');
  const box = document.getElementById('idea-demo');
  if (bigPlayer) bigPlayer.destroy();
  if (!dlg.open) dlg.showModal();
  bigPlayer = mountDemo(box, idea.demo);
  // Start after a beat: the first frame shows the full screen, not an empty one mid-animation.
  const player = bigPlayer;
  if (!reduce.matches) setTimeout(() => { if (bigPlayer === player) box.querySelector('.demo-play').click(); }, 1400);
  dlg.querySelector('.idea-in').scrollTop = 0;
}
dlg.addEventListener('close', () => { if (bigPlayer) { bigPlayer.destroy(); bigPlayer = null; } document.getElementById('idea-demo').replaceChildren(); });
dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
dlg.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
  const i = order.indexOf(current);
  const next = order[(i + Number(b.dataset.step) + order.length) % order.length];
  if (next) openIdea(next);
}));
