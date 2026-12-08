// Redraws one demo screen as a patent drawing sheet: line art, reference
// numerals and lead lines. The screen itself comes from site/js/demo.js.
import { h, renderThumb } from '../../../site/js/demo.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const KIND = {
  header: 'כותרת', text: 'פסקה', input: 'שדה קלט', button: 'לחצן', list: 'רשימה', card: 'כרטיס',
  stat: 'מונה', chart: 'תרשים', table: 'טבלה', chat: 'חלון שיחה', code: 'קטע קוד', term: 'מסוף',
  progress: 'מד התקדמות', timeline: 'ציר זמן', kanban: 'לוח משימות', map: 'מפה', graph: 'גרף',
  grid: 'רשת', tags: 'תגיות',
};

function svg(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function partText(c) {
  const t = c.t || c.l || c.p || (c.items && typeof c.items[0] === 'string' && c.items[0]) || '';
  return t.length > 38 ? `${t.slice(0, 36)}…` : t;
}

/** The front-page figure and the catalog thumbnail use the site's own thumbnail. */
export function thumb(stage, demo) {
  const screen = demo && demo.screens && demo.screens[0];
  renderThumb(stage, { frame: demo && demo.frame, screen });
}

/**
 * Build a drawing sheet for screen `i`. Returns { el, parts, layout }.
 * Call layout() after the sheet is in the document and when its width changes.
 */
export function sheet(demo, i, total) {
  const screen = demo.screens[i];
  const figNo = i + 1;
  // renderThumb builds the frame; the frame is then moved into a stage this module scales.
  const scratch = h('div', {});
  renderThumb(scratch, { frame: demo.frame, screen });
  const frame = scratch.firstChild;
  frame.classList.add('fig-frame');
  frame.style.height = 'auto';
  frame.style.transform = '';

  const stage = h('div', { class: 'fig-stage' }, frame);
  const lines = svg('svg', { class: 'fig-leads', 'aria-hidden': 'true' });
  const plate = h('div', { class: 'fig-plate' }, stage, lines);
  const content = frame.querySelector('.frame-content');
  const comps = screen.components || [];
  const nodes = content ? [...content.children] : [];

  const parts = comps.map((c, k) => ({
    no: figNo * 100 + (k + 1) * 2,
    kind: KIND[c.k] || c.k,
    text: partText(c),
    node: nodes[k],
  })).filter((p) => p.node);
  parts.forEach((p) => { p.node.dataset.ref = String(p.no); });

  const label = h('p', { class: 'fig-label' }, h('span', { text: `איור ${figNo}` }));
  const el = h('figure', { class: 'sheet', id: `fig-${figNo}`, 'aria-labelledby': `figcap-${figNo}` },
    h('p', { class: 'sheet-no', text: `גיליון ${figNo} מתוך ${total}` }),
    plate,
    label,
    h('figcaption', { id: `figcap-${figNo}`, class: 'sr-only', text: `איור ${figNo}: מסך „${screen.title || ''}"` }));

  const tags = parts.map((p) => {
    const tag = h('span', { class: 'ref', 'data-ref': String(p.no), text: String(p.no) });
    plate.append(tag);
    return tag;
  });

  function layout() {
    const room = plate.clientWidth;
    if (!room) return;
    const gutter = room < 480 ? 40 : 70;
    // A wide frame gets a narrower logical width on a narrow sheet, so its text stays legible.
    const compact = demo.frame !== 'phone' && room < 640;
    frame.style.width = compact ? '440px' : '';
    frame.classList.toggle('frame-compact', compact);
    const natural = frame.offsetWidth;
    const scale = Math.min(1, (room - gutter * 2) / natural);
    frame.style.transform = `scale(${scale})`;
    const w = natural * scale;
    const hgt = frame.offsetHeight * scale;
    stage.style.width = `${w}px`;
    stage.style.height = `${hgt}px`;
    stage.style.left = `${(room - w) / 2}px`;
    plate.style.height = `${hgt + 20}px`;
    lines.setAttribute('viewBox', `0 0 ${room} ${hgt + 20}`);
    lines.replaceChildren();
    const pr = plate.getBoundingClientRect();
    const used = { left: [], right: [] };
    parts.forEach((p, k) => {
      // The lead line ends on the ink of the part, not on the empty side of its box.
      const range = document.createRange();
      range.selectNodeContents(p.node);
      const box = p.node.getBoundingClientRect();
      const ink = range.getBoundingClientRect();
      const r = ink.width && ink.height ? ink : box;
      const side = k % 2 ? 'right' : 'left';
      let y = r.top - pr.top + Math.min(r.height / 2, 18);
      for (const u of used[side]) if (Math.abs(u - y) < 22) y = u + 22;
      used[side].push(y);
      const ex = side === 'left' ? r.left - pr.left - 3 : r.right - pr.left + 3;
      const ey = r.top - pr.top + Math.min(r.height / 2, 18);
      const sx = side === 'left' ? 40 : room - 40;
      const mx = (sx + ex) / 2;
      const path = svg('path', {
        d: `M${sx} ${y} Q${mx} ${y - 14} ${ex} ${ey}`,
        class: 'lead', 'data-ref': String(p.no),
      });
      lines.append(path);
      const tag = tags[k];
      tag.style.top = `${y}px`;
      tag.style[side === 'left' ? 'left' : 'right'] = '0';
      tag.style[side === 'left' ? 'right' : 'left'] = 'auto';
      tag.style.textAlign = side === 'left' ? 'left' : 'right';
    });
  }

  return { el, parts, layout };
}
