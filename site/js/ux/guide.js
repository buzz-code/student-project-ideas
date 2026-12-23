// Guide mode: a calm conversation. One plain question per screen, large answer cards
// with icons, then six ideas with the reasons each one fits.
// Styles: css/ux-guide.css, everything scoped under [data-ux="guide"].
import { h } from '../demo.js';
import { DOMAINS, LEVELS, SIZES, label } from '../labels.js';

const WORLD_TEXT = {
  home: 'הבית, המשפחה, האוכל והדירה',
  money: 'חשבונות, זכויות, טפסים ומשרדי ממשלה',
  care: 'הורים מבוגרים, נגישות, הרגלים ובטיחות',
  community: 'שכנים, גמ״חים, התנדבות ושמחות',
  learning: 'ילדים, שיעורי בית, שפות ולימוד עצמי',
  culture: 'סיפורי משפחה, כתיבה, יצירה ומורשת',
  outdoors: 'תחבורה, טיולים, גינה וחיסכון באנרגיה',
  work: 'מקום העבודה, פרנסה ועסק קטן',
  tech: 'כלים למפתחים, אבטחה ומדע',
};

// Simple line icons, 24x24, drawn with currentColor. Abstract objects only.
const P = {
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
  money: '<rect x="3.5" y="7" width="17" height="11" rx="2.5"/><path d="M3.5 10.5h17"/><circle cx="16" cy="14.5" r="1.2"/><path d="M7 4.5h9"/>',
  care: '<path d="M12 19s-7-4.3-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 1.8C19 14.7 12 19 12 19Z"/>',
  community: '<path d="M4 6.5h10a2 2 0 0 1 2 2V13a2 2 0 0 1-2 2H9l-3 2.5V15H4a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2Z" transform="translate(1 0)"/><path d="M18 9.5h1a2 2 0 0 1 2 2V16a2 2 0 0 1-2 2v2l-2.5-2H12"/>',
  learning: '<path d="M12 7c-2-1.5-4.5-2-8-2v12.5c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V5c-3.5 0-6 .5-8 2Z"/><path d="M12 7v12.5"/>',
  culture: '<path d="M19 4c-6 .5-10 4.5-11 11l-2 5"/><path d="M8 15c4 0 8-2 10-6"/><path d="M10.5 11.5 15 7"/>',
  outdoors: '<path d="M12 21v-7"/><path d="M12 14c-4.5 0-7-3-7-8 4.5 0 7 2.5 7 8Z"/><path d="M12 14c0-4.5 2.5-8 7-8 0 5-2.5 8-7 8Z"/>',
  work: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3.5 12.5h17"/>',
  tech: '<path d="m8.5 8-4 4 4 4"/><path d="m15.5 8 4 4-4 4"/><path d="m13.5 6-3 12"/>',
  S: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12V3.5A8.5 8.5 0 0 1 18 6Z" fill="currentColor" stroke="none"/><path d="M12 7.5V12"/>',
  M: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor" stroke="none"/>',
  L: '<circle cx="12" cy="12" r="8.5" fill="currentColor"/>',
  beginner: '<path d="M12 20v-6"/><path d="M12 14c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M5 20h14"/>',
  intermediate: '<path d="M12 20V9"/><path d="M12 14c-3 0-5-2-5-5 3 0 5 2 5 5Z"/><path d="M12 11c0-3 2-5 5-5 0 3-2 5-5 5Z"/><path d="M5 20h14"/>',
  advanced: '<path d="M12 20v-5"/><path d="M12 15c-4.5 0-7-2.5-7-6a7 7 0 0 1 14 0c0 3.5-2.5 6-7 6Z"/><path d="M5 20h14"/>',
  solo: '<circle cx="12" cy="12" r="5"/>',
  team: '<circle cx="9" cy="10" r="4.2"/><circle cx="15" cy="10" r="4.2"/><circle cx="12" cy="15" r="4.2"/>',
  text: '<path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9l-4 3.5Z"/><path d="M9 9.5h6M9 12.5h4"/>',
  spark: '<path d="M12 3.5c.6 4.2 2.4 6.3 6.5 7-4.1.7-5.9 2.8-6.5 7-.6-4.2-2.4-6.3-6.5-7 4.1-.7 5.9-2.8 6.5-7Z"/><path d="M19 3v3M17.5 4.5h3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  next: '<path d="M14 6l-6 6 6 6"/>',
  prev: '<path d="M10 6l6 6-6 6"/>',
  heart: '<path d="M12 19s-7-4.3-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 1.8C19 14.7 12 19 12 19Z"/>',
  redo: '<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M5 4v4h4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  more: '<path d="M12 5v14M5 12h14"/>',
  pain: '<path d="M12 4v9"/><circle cx="12" cy="17.5" r="1.2" fill="currentColor" stroke="none"/><path d="M4.5 20 12 4l7.5 16Z" opacity=".55"/>',
};

function icon(name, cls = 'gd-ic') {
  const el = h('span', { class: cls, 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.spark}</svg>`;
  return el;
}

const EXAMPLES = ['סבתא שגרה לבד', 'חיסכון בחשמל', 'ילדים שלומדים לקרוא', 'גינה קהילתית', 'תקציב משפחתי', 'תורים לרופא'];
const STEP_NAMES = ['עולם', 'זמן', 'ניסיון', 'צוות', 'במילים שלכם'];

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => n.toLocaleString('he-IL');

function ensureStyles() {
  if (document.querySelector('link[href$="css/ux-guide.css"]')) return;
  document.head.append(h('link', { rel: 'stylesheet', href: 'css/ux-guide.css' }));
}

export function mount(root, core) {
  ensureStyles();
  const ans = { world: null, size: null, level: null, team: null, text: '', pain: false };
  let step = 0;
  let page = 0;
  let dir = 'fwd';
  let busy = false;
  let restored = false;
  try { Object.assign(ans, JSON.parse(sessionStorage.getItem('guide') || '{}')); restored = true; } catch { /* fresh */ }

  const steps = [
    {
      key: 'world', q: 'בשביל מי תרצו לבנות?', sub: 'בחרו את העולם שהכי קרוב ללב. אפשר גם לדלג.', layout: 'wide',
      options: () => core.worlds.map((w) => ({ value: w.key, title: w.he, text: WORLD_TEXT[w.key] || '', icon: w.key, tone: w.key })),
    },
    {
      key: 'size', q: 'כמה זמן יש לכם?', sub: 'זמן עבודה של סטודנט אחד עם כלי בינה מלאכותית.',
      options: () => ['S', 'M', 'L'].map((v, n) => ({ value: v, title: label(SIZES, v), icon: v, tone: ['learning', 'culture', 'home'][n],
        text: { S: 'פרויקט קצר וממוקד', M: 'גרסה ראשונה שלמה', L: 'מערכת עם כמה חלקים' }[v] })),
    },
    {
      key: 'level', q: 'כמה ניסיון יש לכם?', sub: 'זה רק עוזר לבחור. כל רעיון אפשר להקטין או להגדיל.',
      options: () => ['beginner', 'intermediate', 'advanced'].map((v, n) => ({ value: v, title: label(LEVELS, v), icon: v, tone: ['outdoors', 'money', 'tech'][n],
        text: { beginner: 'אתר, טופס, רשימות, מפה פשוטה', intermediate: 'שרת, מסד נתונים, חיבור לשירות', advanced: 'אלגוריתם, זמן אמת, עיבוד שפה' }[v] })),
    },
    {
      key: 'team', q: 'לבד או בצוות?', sub: 'יש רעיונות שנבנים יפה לבד, ויש כאלה שכיף לחלק.',
      options: () => [
        { value: 'solo', title: 'לבד', text: 'רעיונות לאדם אחד', icon: 'solo', tone: 'community' },
        { value: 'team', title: 'בצוות', text: 'רעיונות לשניים עד ארבעה', icon: 'team', tone: 'care' },
      ],
    },
    { key: 'text', q: 'מה מעניין אתכם, במילים שלכם?', sub: 'כתבו משהו מהחיים. החיפוש מבין גם משמעות, לא רק מילים מדויקות.' },
  ];

  const painTotal = core.ideas.reduce((n, i) => n + (i.p ? 1 : 0), 0);
  const fitsWith = (a) => (i) => (!a.pain || i.p) && (!a.world || i.w === a.world)
    && (!a.size || i.size === a.size)
    && (!a.level || i.level === a.level)
    && (!a.team || (a.team === 'solo' ? i.team === 1 : i.team > 1));

  let textMissed = false;
  const pool = () => {
    const fits = fitsWith(ans);
    let list = ans.text ? core.search(ans.text).filter(fits) : [];
    textMissed = !!ans.text && !list.length;
    // No idea holds the words (and the meaning search has not found one yet):
    // the other answers still choose, and the page says so.
    if (!list.length) { list = core.ideas.filter(fits); for (const i of list) i.score = 0; }
    // Real pains first, then detailed ideas.
    const rank = (i) => (ans.text ? i.score * 100 : 0) + i.d + (i.p ? 1000 : 0);
    return list.sort((a, b) => rank(b) - rank(a));
  };
  // How many ideas an answer would leave, given the other answers (words not counted).
  const countIf = (key, value) => { const f = fitsWith({ ...ans, [key]: value }); let n = 0; for (const i of core.ideas) if (f(i)) n += 1; return n; };

  const save = () => { try { sessionStorage.setItem('guide', JSON.stringify(ans)); } catch { /* none */ } };

  const answerText = (key) => {
    const v = ans[key];
    if (!v) return '';
    if (key === 'world') return core.worldName[v] || v;
    if (key === 'size') return label(SIZES, v);
    if (key === 'level') return label(LEVELS, v);
    if (key === 'team') return v === 'solo' ? 'לבד' : 'בצוות';
    return `״${v}״`;
  };
  const answerIcon = (key) => (key === 'world' ? ans.world : key === 'text' ? 'text' : ans[key]);

  // "רק כאבים אמיתיים": a switch that sits above every question and the results.
  function painToggle() {
    if (!painTotal) return null;
    const b = h('button', { type: 'button', class: 'gd-pain-toggle', 'aria-pressed': String(!!ans.pain) },
      icon('pain', 'gd-ic-sm'),
      h('span', { class: 'gd-pain-text' }, h('b', { text: 'רק כאבים אמיתיים' }),
        h('span', { text: ` · ${fmt(painTotal)} רעיונות שנולדו מתלונות של אנשים` })),
      h('span', { class: 'gd-switch', 'aria-hidden': 'true' }, h('i')));
    b.addEventListener('click', () => { ans.pain = !ans.pain; page = 0; dir = 'none'; render(); });
    return b;
  }

  function goto(n, d) {
    dir = d || (n >= step ? 'fwd' : 'back');
    step = n;
    if (step >= steps.length) page = 0;
    render();
  }

  // Leave the current screen with a short fade, then draw the next.
  function advance(n, d) {
    if (busy) return;
    const stage = root.querySelector('.gd-stage');
    if (!stage || reduced()) { goto(n, d); return; }
    busy = true;
    stage.classList.add(d === 'back' ? 'gd-out-back' : 'gd-out');
    setTimeout(() => { busy = false; goto(n, d); }, 200);
  }

  function progress() {
    const at = Math.min(step, steps.length);
    const pct = at >= steps.length ? 100 : Math.round(((at + 0.5) / steps.length) * 100);
    return h('nav', { class: 'gd-progress', 'aria-label': 'התקדמות' },
      h('div', { class: 'gd-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(steps.length), 'aria-valuenow': String(at), 'aria-label': `${at} מתוך ${steps.length} שאלות` },
        h('i', { style: `inline-size:${pct}%` })),
      h('ol', { class: 'gd-dots' }, steps.map((s, n) => {
        const state = n < at ? 'done' : n === at ? 'now' : 'todo';
        const b = h('button', { type: 'button', class: `gd-dot is-${state}`, 'aria-current': n === at ? 'step' : null,
          'aria-label': `שאלה ${n + 1}: ${STEP_NAMES[n]}${answerText(s.key) ? `, ${answerText(s.key)}` : ''}` },
        h('span', { class: 'gd-dot-mark' }, state === 'done' ? icon('check', 'gd-ic-sm') : h('span', { text: String(n + 1) })),
        h('span', { class: 'gd-dot-name', text: STEP_NAMES[n] }));
        b.addEventListener('click', () => { if (n !== step) advance(n, n < step ? 'back' : 'fwd'); });
        return h('li', {}, b);
      })));
  }

  function answersRow(onlyBefore) {
    const keys = steps.map((s) => s.key).filter((k, n) => (onlyBefore == null || n < onlyBefore) && ans[k]);
    if (!keys.length) return null;
    return h('ul', { class: 'gd-answers', 'aria-label': 'התשובות שלכם' }, keys.map((k) => {
      const n = steps.findIndex((s) => s.key === k);
      const b = h('button', { type: 'button', class: 'gd-answer', 'data-tone': k === 'world' ? ans.world : null, title: 'לשנות את התשובה' },
        icon(answerIcon(k), 'gd-ic-sm'), h('span', { text: answerText(k) }), h('span', { class: 'visually-hidden', text: ' (לשנות)' }));
      b.addEventListener('click', () => advance(n, 'back'));
      return h('li', {}, b);
    }));
  }

  function render() {
    save();
    if (step >= steps.length) { results(); return; }
    const s = steps[step];
    const left = pool().length;
    const body = [];
    if (s.options) {
      const opts = s.options();
      body.push(h('div', { class: `gd-options gd-options-${s.layout || opts.length}`, role: 'group', 'aria-label': s.q }, opts.map((o, n) => {
        const pressed = ans[s.key] === o.value;
        const count = countIf(s.key, o.value);
        const b = h('button', { type: 'button', class: `gd-option${count ? '' : ' is-empty'}`, 'data-tone': o.tone, 'aria-pressed': String(pressed), style: `--i:${n}` },
          h('span', { class: 'gd-option-icon' }, icon(o.icon, 'gd-ic-lg')),
          h('span', { class: 'gd-option-body' },
            h('span', { class: 'gd-option-title', text: o.title }),
            o.text ? h('span', { class: 'gd-option-text', text: o.text }) : null,
            h('span', { class: 'gd-option-count', text: count ? `${fmt(count)} רעיונות` : 'אין רעיונות עם התשובות האחרות' })),
          h('span', { class: 'gd-option-check' }, icon('check', 'gd-ic-sm')));
        b.addEventListener('click', () => {
          if (busy) return;
          ans[s.key] = pressed ? null : o.value;
          for (const x of b.parentElement.children) x.setAttribute('aria-pressed', String(x === b && !pressed));
          save();
          advance(step + 1, 'fwd');
        });
        return b;
      })));
    } else {
      const input = h('textarea', { class: 'gd-text', rows: '2', 'aria-label': s.q, placeholder: 'למשל: סבתא שגרה לבד וצריכה תזכורות', enterkeyhint: 'go' });
      input.value = ans.text;
      const go = () => { ans.text = input.value.trim().replace(/\s+/g, ' '); advance(steps.length, 'fwd'); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
      const next = h('button', { type: 'button', class: 'gd-btn gd-btn-primary gd-go' }, h('span', { text: 'להצגת ההמלצות' }), icon('next', 'gd-ic-sm'));
      next.addEventListener('click', go);
      body.push(h('div', { class: 'gd-compose' },
        h('div', { class: 'gd-compose-field' }, icon('text', 'gd-ic gd-compose-ic'), input),
        h('div', { class: 'gd-compose-foot' },
          h('p', { class: 'gd-hint', text: 'אפשר גם להשאיר ריק ולראות לפי התשובות הקודמות.' }), next)));
      body.push(h('div', { class: 'gd-examples' },
        h('p', { class: 'gd-examples-label', text: 'או בחרו דוגמה:' }),
        h('ul', {}, EXAMPLES.map((t) => {
          const c = h('button', { type: 'button', class: 'gd-chip', text: t });
          c.addEventListener('click', () => { input.value = t; input.focus(); });
          return h('li', {}, c);
        }))));
      queueMicrotask(() => { input.focus({ preventScroll: true }); input.setSelectionRange(input.value.length, input.value.length); });
    }
    const back = h('button', { type: 'button', class: 'gd-btn gd-btn-ghost', disabled: step === 0 }, icon('prev', 'gd-ic-sm'), h('span', { text: 'שאלה קודמת' }));
    back.addEventListener('click', () => advance(Math.max(0, step - 1), 'back'));
    let skip = null;
    if (s.options) {
      skip = h('button', { type: 'button', class: 'gd-btn gd-btn-soft gd-skip' }, h('span', { text: 'לא משנה לי, הלאה' }), icon('next', 'gd-ic-sm'));
      skip.addEventListener('click', () => { ans[s.key] = null; advance(step + 1, 'fwd'); });
    }

    root.replaceChildren(h('div', { class: 'gd' },
      progress(),
      h('section', { class: `gd-stage gd-in-${dir}`, 'aria-labelledby': 'gd-q' },
        h('header', { class: 'gd-head' },
          h('div', { class: 'gd-guide' },
            h('span', { class: 'gd-avatar' }, icon('spark', 'gd-ic')),
            h('p', { class: 'gd-eyebrow' }, h('span', { text: `שאלה ${step + 1} מתוך ${steps.length}` }),
              h('span', { class: 'gd-count', role: 'status' }, h('b', { text: fmt(left) }), h('span', { text: ' רעיונות מתאימים עד עכשיו' })))),
          h('h1', { class: 'gd-q', id: 'gd-q', tabindex: '-1', text: s.q }),
          s.sub ? h('p', { class: 'gd-sub', text: s.sub }) : null,
          painToggle(),
          answersRow(step)),
        ...body,
        h('div', { class: 'gd-nav' }, back, skip))));
    root.querySelector('h1').focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  }

  function why(i) {
    const out = [];
    if (i.p) out.push(`נולד מתלונות אמיתיות של ${i.p.w}`);
    if (ans.world && i.w === ans.world) out.push(`בעולם של ${core.worldName[i.w]}`);
    if (ans.size && i.size === ans.size) out.push(`אפשר לסיים ${label(SIZES, i.size)}`);
    if (ans.level && i.level === ans.level) out.push(`ברמה של ${label(LEVELS, i.level)}`);
    if (ans.team) out.push(i.team === 1 ? 'מתאים לעבודה לבד' : `מתאים לצוות של ${i.team}`);
    if (ans.text && !textMissed) out.push(i.sem ? 'קרוב במשמעות למה שכתבתם' : 'מכיל את המילים שכתבתם');
    if (i.d >= 60) out.push('מתואר בפירוט, עם הדגמה');
    if (!out.length) out.push(`${label(SIZES, i.size)} · ${label(LEVELS, i.level)}`);
    return out;
  }

  function saveButton(i) {
    const on = core.shortlist.has(i.id);
    const b = h('button', { type: 'button', class: 'gd-save', 'aria-pressed': String(on), 'aria-label': `שמירת ${i.title}` },
      icon('heart', 'gd-ic-sm'), h('span', { text: on ? 'נשמר' : 'שמירה' }));
    b.addEventListener('click', () => {
      const now = core.shortlist.toggle(i.id);
      b.setAttribute('aria-pressed', String(now));
      b.lastChild.textContent = now ? 'נשמר' : 'שמירה';
    });
    return b;
  }

  function results() {
    const list = pool();
    const shown = list.slice(page * 6, page * 6 + 6);
    const again = h('button', { type: 'button', class: 'gd-btn gd-btn-ghost' }, icon('redo', 'gd-ic-sm'), h('span', { text: 'להתחיל מחדש' }));
    again.addEventListener('click', () => { Object.assign(ans, { world: null, size: null, level: null, team: null, text: '', pain: false }); goto(0, 'back'); });
    const edit = h('button', { type: 'button', class: 'gd-btn gd-btn-ghost' }, icon('edit', 'gd-ic-sm'), h('span', { text: 'לשנות תשובה' }));
    edit.addEventListener('click', () => goto(steps.length - 1, 'back'));
    const hasMore = (page + 1) * 6 < list.length;
    const more = h('button', { type: 'button', class: 'gd-btn gd-btn-primary', disabled: !hasMore }, icon('more', 'gd-ic-sm'), h('span', { text: 'עוד שישה רעיונות' }));
    more.addEventListener('click', () => { page += 1; dir = 'fwd'; results(); window.scrollTo(0, 0); });
    const from = page * 6 + 1;

    const hero = h('header', { class: 'gd-hero' },
      h('span', { class: 'gd-hero-badge' }, icon(list.length ? 'spark' : 'text', 'gd-ic-lg')),
      h('div', { class: 'gd-hero-text' },
        h('p', { class: 'gd-eyebrow' }, h('span', { text: list.length ? `${fmt(list.length)} רעיונות מתאימים` : 'אין התאמה' }),
          list.length ? h('span', { text: `מוצגים ${fmt(from)}–${fmt(from + shown.length - 1)}, המפורטים קודם` }) : null),
        h('h1', { class: 'gd-q', tabindex: '-1', text: list.length ? (page ? 'עוד רעיונות שמתאימים לכם' : 'אלה הרעיונות שהכי מתאימים לכם') : 'לא מצאנו רעיון שמתאים לכל התשובות' }),
        h('p', { class: 'gd-sub', text: list.length ? 'לכל רעיון כתבנו למה בחרנו בו. אהבתם? שמרו אותו ללב.' : 'נסו לוותר על אחת התשובות. לחיצה על תשובה מחזירה אליה.' }),
        painToggle(),
        answersRow(null)));

    root.replaceChildren(h('div', { class: 'gd gd-results-page' },
      progress(),
      h('section', { class: `gd-stage gd-in-${dir}`, 'aria-label': 'ההמלצות' },
        hero,
        textMissed ? h('p', { class: 'gd-notice', role: 'status' }, icon('text', 'gd-ic-sm'),
          h('span', { text: `לא מצאנו רעיון שמתאים גם ל״${ans.text}״, ולכן הבחירה לפי שאר התשובות. החיפוש לפי משמעות עוד עשוי להוסיף התאמות.` })) : null,
        shown.length ? h('ol', { class: 'gd-results' }, shown.map((i, n) => {
          const href = `#/idea/${encodeURIComponent(i.id)}`;
          return h('li', { class: 'gd-card', 'data-tone': i.w, style: `--i:${n}` },
            h('div', { class: 'gd-card-top' },
              h('span', { class: 'gd-card-icon' }, icon(i.w, 'gd-ic')),
              h('p', { class: 'gd-card-meta' }, h('span', { text: core.worldName[i.w] || '' }), h('span', { text: label(DOMAINS, i.domain) })),
              i.p ? h('span', { class: 'gd-pain-badge', title: `עלה ב־${i.p.c} תלונות` }, icon('pain', 'gd-ic-xs'), h('span', { text: 'כאב אמיתי' })) : null,
              h('span', { class: 'gd-card-num', 'aria-hidden': 'true', text: String(page * 6 + n + 1) })),
            h('h2', { class: 'gd-card-title' }, h('a', { href, text: i.title })),
            i.tagline ? h('p', { class: 'gd-card-tag', text: i.tagline }) : null,
            h('div', { class: 'gd-why' },
              h('p', { class: 'gd-why-label', text: 'למה זה מתאים לכם' }),
              h('ul', {}, why(i).map((t) => h('li', {}, icon('check', 'gd-ic-xs'), h('span', { text: t }))))),
            h('div', { class: 'gd-card-actions' },
              h('a', { class: 'gd-btn gd-btn-primary gd-btn-sm', href, tabindex: '-1' }, h('span', { text: 'לקרוא את הרעיון' }), icon('next', 'gd-ic-sm')),
              saveButton(i)));
        })) : null,
        h('div', { class: 'gd-nav gd-nav-results' }, h('div', { class: 'gd-nav-group' }, again, edit), more))));
    root.querySelector('h1').focus({ preventScroll: true });
  }

  core.events.addEventListener('semantic', () => { if (!root.hidden && step >= steps.length && ans.text) { dir = 'none'; results(); } });
  if (restored && (ans.world || ans.size || ans.level || ans.team || ans.text || ans.pain)) step = steps.length;
  return {
    show() { dir = 'none'; render(); },
    query(q) { ans.text = q; step = steps.length; page = 0; dir = 'fwd'; render(); },
  };
}
