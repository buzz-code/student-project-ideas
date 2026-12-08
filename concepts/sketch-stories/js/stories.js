import { mountDemo } from './demo.js';
import { DOMAINS, SIZES, LEVELS, label } from './labels.js';

// One idea per screen. Scrolling down moves to the next idea; each screen is
// also a sideways row whose next slides are related ideas.

const INKS = ['#ff4f8b', '#ffd23f', '#2ee59d', '#ff7a2f', '#7fdcff', '#c6f432'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const feed = document.getElementById('feed');
const counter = document.getElementById('counter');
const FRAME_AR = { phone: 320 / 620, desktop: 760 / 500, terminal: 720 / 440 };

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

let ideas = [], inkOf = new Map();

function firstSentence(t) {
  const m = String(t).match(/^.*?[.?!](\s|$)/);
  return (m ? m[0] : t).trim();
}
function statOf(idea) {
  for (const s of idea.demo.screens || []) for (const c of s.components || []) if (c.k === 'stat' && c.v) return c;
  return null;
}
function related(idea) {
  const tags = new Set(idea.tags || []), areas = new Set(idea.se_areas);
  return ideas.filter((o) => o !== idea).map((o) => {
    let s = o.domain === idea.domain ? 1 : 0;
    for (const t of o.tags || []) if (tags.has(t)) s += 2;
    for (const a of o.se_areas) if (areas.has(a)) s += 1;
    return [o, s + Math.random() * 0.1];
  }).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
}

function buildSlide(idea, from) {
  const s = el('article', 'slide');
  s.style.setProperty('--bg', inkOf.get(idea.domain));
  s.setAttribute('aria-label', idea.title);
  const copy = el('div', 'copy');
  const meta = el('p', 'meta');
  meta.append(el('span', 'chip', label(DOMAINS, idea.domain)), el('span', '', `${label(SIZES, idea.size)} · ${label(LEVELS, idea.level)}`));
  if (from) copy.append(el('p', 'from', `קרוב ל״${from.title}״`));
  copy.append(meta, el('p', 'problem', firstSentence(idea.problem)), el('h2', 'title', idea.title), el('p', 'tagline', idea.tagline));
  const stage = el('div', 'stage');
  stage.style.setProperty('--ar', FRAME_AR[idea.demo.frame] || FRAME_AR.phone);
  stage.dataset.frame = idea.demo.frame;
  const wow = el('div', 'wow');
  const st = statOf(idea);
  if (st) {
    const big = el('p', 'num');
    big.append(el('b', '', st.v), el('span', '', st.l || ''));
    wow.append(big);
  }
  wow.append(el('p', 'wow-t', idea.wow));
  s.append(copy, stage, wow);
  s.idea = idea;
  return s;
}

function buildStory(idea, n) {
  const sec = el('section', 'story');
  sec.dataset.n = n;
  const row = el('div', 'row');
  row.append(buildSlide(idea));
  const rel = related(idea);
  rel.forEach((o) => row.append(buildSlide(o, idea)));
  const more = el('p', 'more', `עוד ${rel.length} קרובים ←`);
  more.setAttribute('aria-hidden', 'true');
  row.firstChild.querySelector('.wow').append(more);
  sec.append(row);
  return sec;
}

/* --------------------------------------------------------- playback of the visible slide */

let active = null;
function activate(slide) {
  if (active === slide) return;
  if (active) {
    active.classList.remove('play');
    if (active.player) { active.player.destroy(); active.player = null; }
    active.querySelector('.stage').replaceChildren();
  }
  active = slide;
  const stage = slide.querySelector('.stage');
  slide.player = mountDemo(stage, slide.idea.demo);
  // Restart the CSS sequence: problem, then demo, then the number.
  void slide.offsetWidth;
  slide.classList.add('play');
  const n = Number(slide.closest('.story').dataset.n);
  counter.textContent = n === 0 ? `${n + 1} / ${ideas.length} · גללו ↓` : `${n + 1} / ${ideas.length}`;
  if (!reduce.matches) setTimeout(() => {
    const p = stage.querySelector('.demo-play');
    if (active === slide && p && !p.hidden) p.click();
  }, 900);
}

const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) activate(e.target);
}, { threshold: 0.65 });

// Stories are added in batches as the reader nears the end of the feed.
let built = 0;
function addBatch(k = 8) {
  const end = Math.min(ideas.length, built + k);
  for (; built < end; built++) {
    const sec = buildStory(ideas[built], built);
    feed.append(sec);
    sec.querySelectorAll('.slide').forEach((s) => seen.observe(s));
  }
}
feed.addEventListener('scroll', () => {
  if (feed.scrollTop + feed.clientHeight * 3 > feed.scrollHeight) addBatch();
}, { passive: true });

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); feed.scrollBy({ top: feed.clientHeight, behavior: reduce.matches ? 'auto' : 'smooth' }); }
  if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); feed.scrollBy({ top: -feed.clientHeight, behavior: reduce.matches ? 'auto' : 'smooth' }); }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && active) {
    e.preventDefault();
    const row = active.closest('.row');
    // RTL: the next slide sits to the left.
    row.scrollBy({ left: (e.key === 'ArrowLeft' ? -1 : 1) * row.clientWidth, behavior: reduce.matches ? 'auto' : 'smooth' });
  }
});

fetch('data/ideas.json').then((r) => r.json()).then((data) => {
  const list = data.ideas;
  const domains = [...new Set(list.map((i) => i.domain))];
  domains.forEach((d, n) => inkOf.set(d, INKS[n % INKS.length]));
  // Shuffle, then open on an idea whose demo has a number to land.
  ideas = list.slice().sort(() => Math.random() - 0.5);
  const lead = ideas.findIndex((i) => statOf(i) && i.demo.frame !== 'terminal');
  if (lead > 0) ideas.unshift(...ideas.splice(lead, 1));
  addBatch(6);
});
