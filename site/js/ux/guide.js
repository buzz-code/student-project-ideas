// Guide mode: a few plain questions, one per screen, then six ideas with the reasons they fit.
// Low density, large type, answer buttons instead of filters.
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

export function mount(root, core) {
  const ans = { world: null, size: null, level: null, team: null, text: '' };
  let step = 0;
  let page = 0;
  let restored = false;
  try { Object.assign(ans, JSON.parse(sessionStorage.getItem('guide') || '{}')); restored = true; } catch { /* fresh */ }

  const steps = [
    {
      key: 'world', q: 'בשביל מי תרצו לבנות?', sub: 'בחרו את העולם שהכי קרוב ללב. אפשר גם לדלג.',
      options: () => core.worlds.map((w) => ({ value: w.key, title: w.he, text: WORLD_TEXT[w.key] || '',
        n: core.ideas.filter((i) => i.w === w.key).length })),
    },
    {
      key: 'size', q: 'כמה זמן יש לכם?', sub: 'זמן עבודה של סטודנט אחד עם כלי בינה מלאכותית.',
      options: () => ['S', 'M', 'L'].map((v) => ({ value: v, title: label(SIZES, v),
        text: { S: 'פרויקט קצר וממוקד', M: 'גרסה ראשונה שלמה', L: 'מערכת עם כמה חלקים' }[v] })),
    },
    {
      key: 'level', q: 'כמה ניסיון יש לכם?', sub: 'זה רק עוזר לבחור. כל רעיון אפשר להקטין או להגדיל.',
      options: () => ['beginner', 'intermediate', 'advanced'].map((v) => ({ value: v, title: label(LEVELS, v),
        text: { beginner: 'אתר, טופס, רשימות, מפה פשוטה', intermediate: 'שרת, מסד נתונים, חיבור לשירות', advanced: 'אלגוריתם, זמן אמת, עיבוד שפה' }[v] })),
    },
    {
      key: 'team', q: 'לבד או בצוות?', sub: '',
      options: () => [{ value: 'solo', title: 'לבד', text: 'רעיונות לאדם אחד' }, { value: 'team', title: 'בצוות', text: 'רעיונות לשניים עד ארבעה' }],
    },
    { key: 'text', q: 'מה מעניין אתכם, במילים שלכם?', sub: 'למשל: סבתא שגרה לבד, חיסכון בחשמל, ילדים שלומדים לקרוא. החיפוש מבין גם משמעות, לא רק מילים.' },
  ];

  let textMissed = false;
  const pool = () => {
    const fits = (i) => (!ans.world || i.w === ans.world)
      && (!ans.size || i.size === ans.size)
      && (!ans.level || i.level === ans.level)
      && (!ans.team || (ans.team === 'solo' ? i.team === 1 : i.team > 1));
    let list = ans.text ? core.search(ans.text).filter(fits) : [];
    textMissed = !!ans.text && !list.length;
    // No idea holds the words (and the meaning search has not found one yet):
    // the other answers still choose, and the page says so.
    if (!list.length) { list = core.ideas.filter(fits); for (const i of list) i.score = 0; }
    const rank = (i) => (ans.text ? i.score * 100 : 0) + i.d;   // detailed ideas first
    return list.sort((a, b) => rank(b) - rank(a));
  };

  const save = () => { try { sessionStorage.setItem('guide', JSON.stringify(ans)); } catch { /* none */ } };

  function progress() {
    return h('div', { class: 'guide-progress', 'aria-hidden': 'true' },
      [...steps, { key: 'done' }].map((_, n) => h('i', { class: n <= step ? 'on' : '' })));
  }

  function render() {
    save();
    if (step >= steps.length) return results();
    const s = steps[step];
    const left = pool().length;
    const body = [];
    if (s.options) {
      const opts = s.options();
      body.push(h('div', { class: 'guide-options', role: 'group', 'aria-label': s.q }, opts.map((o) => {
        const b = h('button', { type: 'button', class: 'guide-option', 'aria-pressed': String(ans[s.key] === o.value) },
          h('b', { text: o.title }), o.text ? h('span', { text: o.text }) : null,
          o.n ? h('span', { text: `${o.n} רעיונות` }) : null);
        b.addEventListener('click', () => { ans[s.key] = ans[s.key] === o.value ? null : o.value; step += 1; render(); });
        return b;
      })));
    } else {
      const input = h('input', { type: 'search', class: 'guide-text', value: ans.text, 'aria-label': s.q, placeholder: 'כתבו כאן, או השאירו ריק' });
      const go = () => { ans.text = input.value.trim(); step += 1; page = 0; render(); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      body.push(h('div', { class: 'guide-options' }), input);
      const next = h('button', { type: 'button', class: 'btn btn-accent', text: 'להצגת ההמלצות' });
      next.addEventListener('click', go);
      body.push(h('div', { class: 'guide-nav' }, h('span'), next));
      queueMicrotask(() => input.focus());
    }
    const back = h('button', { type: 'button', class: 'btn', text: 'שאלה קודמת', disabled: step === 0 });
    back.addEventListener('click', () => { step = Math.max(0, step - 1); render(); });
    const skip = h('button', { type: 'button', class: 'btn-link', text: 'לא משנה לי, הלאה' });
    skip.addEventListener('click', () => { if (s.key !== 'text') ans[s.key] = null; step += 1; render(); });
    root.replaceChildren(h('div', { class: 'ux-guide' }, progress(),
      h('div', { class: 'guide-step' },
        h('p', { class: 'ux-note', text: `שאלה ${step + 1} מתוך ${steps.length} · ${left} רעיונות מתאימים עד עכשיו` }),
        h('h1', { tabindex: '-1', text: s.q }),
        s.sub ? h('p', { class: 'ux-lead', text: s.sub }) : null,
        ...body,
        h('div', { class: 'guide-nav' }, back, s.options ? skip : null))));
    root.querySelector('h1').focus({ preventScroll: true });
  }

  function why(i) {
    const out = [];
    if (ans.world && i.w === ans.world) out.push(`בעולם של ${core.worldName[i.w]}`);
    if (ans.size && i.size === ans.size) out.push(label(SIZES, i.size));
    if (ans.level && i.level === ans.level) out.push(`לרמת ${label(LEVELS, i.level)}`);
    if (ans.team) out.push(i.team === 1 ? 'מתאים לעבודה לבד' : `צוות של ${i.team}`);
    if (ans.text && !textMissed) out.push(i.sem ? 'קרוב במשמעות למה שכתבתם' : 'מכיל את המילים שכתבתם');
    if (i.d >= 60) out.push('מתואר בפירוט');
    return out;
  }

  function results() {
    const list = pool();
    const shown = list.slice(page * 6, page * 6 + 6);
    const again = h('button', { type: 'button', class: 'btn', text: 'להתחיל מחדש' });
    again.addEventListener('click', () => { Object.assign(ans, { world: null, size: null, level: null, team: null, text: '' }); step = 0; page = 0; render(); });
    const more = h('button', { type: 'button', class: 'btn btn-accent', text: 'עוד שישה רעיונות', disabled: (page + 1) * 6 >= list.length });
    more.addEventListener('click', () => { page += 1; results(); window.scrollTo(0, 0); });
    const edit = h('button', { type: 'button', class: 'btn', text: 'לשנות תשובה' });
    edit.addEventListener('click', () => { step = steps.length - 1; render(); });
    root.replaceChildren(h('div', { class: 'ux-guide' }, progress(),
      h('h1', { class: 'ux-h1', tabindex: '-1', text: list.length ? 'אלה הרעיונות שהכי מתאימים לכם' : 'לא מצאנו רעיון שמתאים לכל התשובות' }),
      h('p', { class: 'ux-lead', text: list.length ? `${list.length} רעיונות מתאימים. הנה ${page * 6 + 1}–${page * 6 + shown.length}, המפורטים קודם.` : 'נסו לדלג על אחת השאלות.' }),
      textMissed ? h('p', { class: 'ux-note', text: `לא מצאנו רעיון שמתאים גם ל״${ans.text}״, ולכן הבחירה לפי שאר התשובות. החיפוש לפי משמעות עוד עשוי להוסיף התאמות.` }) : null,
      h('ol', { class: 'guide-results' }, shown.map((i) => {
        const saveBtn = h('button', { type: 'button', class: 'btn save-btn', 'aria-pressed': String(core.shortlist.has(i.id)), text: core.shortlist.has(i.id) ? 'שמור' : 'שמירה' });
        saveBtn.addEventListener('click', () => { const on = core.shortlist.toggle(i.id); saveBtn.setAttribute('aria-pressed', String(on)); saveBtn.textContent = on ? 'שמור' : 'שמירה'; });
        return h('li', { class: 'guide-card' },
          h('p', { class: 'ux-note', text: `${core.worldName[i.w]} · ${label(DOMAINS, i.domain)}` }),
          h('h2', {}, h('a', { href: `#/idea/${encodeURIComponent(i.id)}`, text: i.title })),
          h('p', { text: i.tagline }),
          h('ul', { class: 'guide-why', 'aria-label': 'למה זה מתאים' }, why(i).map((t) => h('li', { text: t }))),
          h('div', { class: 'guide-nav' }, h('a', { class: 'btn btn-accent', href: `#/idea/${encodeURIComponent(i.id)}`, text: 'לקרוא את הרעיון' }), saveBtn));
      })),
      h('div', { class: 'guide-nav' }, again, edit, more)));
    root.querySelector('h1').focus({ preventScroll: true });
  }

  core.events.addEventListener('semantic', () => { if (!root.hidden && step >= steps.length && ans.text) results(); });
  if (restored && (ans.world || ans.size || ans.level || ans.team || ans.text)) step = steps.length;
  return {
    show() { render(); },
    query(q) { ans.text = q; step = steps.length; page = 0; render(); },
  };
}
