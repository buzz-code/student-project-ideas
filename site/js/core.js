// Shared state between the catalog (app.js) and the other interface modes in js/ux/.
// app.js fills it after the data loads; a mode reads it in mount().
export const core = {
  ideas: [],                 // index records, with i.f (facet values), i.w (world), i.d (detail 0-100)
  byId: new Map(),
  worlds: [],                // [{key, he, en, everyday, domains}]
  worldName: {},             // key -> Hebrew name
  full: null,                // Promise<Map id -> full idea>
  stats: null,               // Promise<stats.json>
  events: new EventTarget(), // 'semantic': new meaning scores arrived, search again
  search: null,              // (q) -> ideas ranked by words and meaning; [] of all when q is empty
  shortlist: null,           // see below
};

const KEY = 'ideas-shortlist';
/** The ideas the reader saved, in every mode. Kept in localStorage. */
core.shortlist = {
  ids() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } },
  has(id) { return this.ids().includes(id); },
  toggle(id) {
    const ids = this.ids();
    const at = ids.indexOf(id);
    if (at >= 0) ids.splice(at, 1); else ids.unshift(id);
    try { localStorage.setItem(KEY, JSON.stringify(ids.slice(0, 200))); } catch { /* private mode */ }
    core.events.dispatchEvent(new Event('shortlist'));
    return at < 0;
  },
};

export const MODES = [
  { key: 'catalog', he: 'כרטסת', hint: 'סינון מפורט ורשת כרטיסים' },
  { key: 'guide', he: 'מדריך', hint: 'כמה שאלות פשוטות ושש המלצות' },
  { key: 'worlds', he: 'עולמות', hint: 'מפה של עולמות תוכן והגשרים ביניהם' },
  { key: 'deck', he: 'חפיסה', hint: 'רעיון אחד בכל פעם, שומרים או מדלגים' },
  { key: 'table', he: 'טבלה', hint: 'טבלה צפופה עם מיון, מקלדת וייצוא' },
];
