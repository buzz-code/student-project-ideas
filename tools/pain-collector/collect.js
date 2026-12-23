/*
 * Pain collector: gathers forum threads where people describe a problem or a missing tool.
 * Run it in the browser console (or a browser agent's "evaluate JS" tool) on an open,
 * already-loaded page of one of these sites:
 *   - https://www.prog.co.il/        (XenForo)
 *   - https://mitmachim.top/         (NodeBB)
 * The browser has passed the site's check, so same-origin fetches work.
 *
 * It saves progress in IndexedDB, so it can be stopped and run again (same tab or later) to resume.
 * At the end it downloads   pains-<site>-<date>.jsonl   (one thread per line).
 * No user names are stored; post text is trimmed and quotes are removed.
 *
 * Usage:   paste this whole file, then run   await painCollector.run()
 * Options: await painCollector.run({maxPages: 40, delayMs: 1500, since: '2023-01-01'})
 *          painCollector.listForums()   shows which forums will be read
 *          painCollector.download()     downloads what was collected so far
 *          painCollector.reset()        forgets saved progress
 */
(() => {
  const SITE = location.hostname.includes('prog.co.il') ? 'prog'
    : location.hostname.includes('mitmachim') ? 'mitmachim' : null;
  if (!SITE) { console.error('Open www.prog.co.il or mitmachim.top first.'); return; }

  // Forums whose name contains one of these words are read. Everything else is skipped.
  const FORUM_INCLUDE = [
    'מחשב', 'טכנולוג', 'תוכנ', 'אפליקצ', 'סלולר', 'טלפון', 'אינטרנט', 'אתר', 'פיתוח', 'תכנות',
    'עסק', 'פרנס', 'עבוד', 'משרד', 'קריירה', 'כלכל', 'כסף', 'צרכנ', 'חסכ', 'זכויות', 'ביטוח',
    'לימוד', 'סמינר', 'מוסדות', 'חינוך', 'הורות', 'בית', 'ניהול', 'מטבח', 'בישול', 'קניות',
    'שאלות', 'עזרה', 'המלצ', 'כללי', 'קהילה', 'חסד', 'ארגון', 'מערכת', 'גרפיק', 'עיצוב',
    'נדל', 'דירה', 'רכב', 'תחבורה', 'נסיע', 'חתונ', 'אירוע', 'מתמחים', 'פרויקט', 'בינה',
    'AI', 'Excel', 'אקסל', 'וורד', 'ימות', 'נטפרי', 'סינון', 'כשר',
  ];
  // Never read these (out of scope for this catalog).
  const FORUM_EXCLUDE = ['הריון', 'לידה', 'פוריות', 'נשים', 'זוגיות', 'שידוכ', 'רפוא', 'בריאות',
    'סרט', 'שיר', 'מוזיק', 'ספורט', 'בידור', 'פוליטי', 'חדשות', 'צילום', 'אופנה'];

  // A thread whose title matches one of these is read in full (first post).
  const PAIN_RE = new RegExp([
    'יש (?:תוכנה|אפליקציה|אתר|כלי|מערכת|דרך|אפשרות)', 'מכיר(?:ה|ים|ות)? (?:תוכנה|אפליקציה|אתר|כלי)',
    'למה אין', 'אין (?:תוכנה|אפליקציה|אתר|כלי|מערכת)', 'חסר', 'מחפש(?:ת|ים|ות)?', 'צריכ(?:ה|ים)? (?:תוכנה|כלי|עזרה)',
    'בעי(?:ה|ות)', 'תקל(?:ה|ות)', 'לא עובד', 'נמאס', 'מתסכל', 'מבזבז', 'לוקח (?:המון|הרבה) זמן', 'ידני',
    'איך (?:אפשר|ניתן|לעשות|מסדרים|מנהלים|עוקבים|זוכרים|מארגנים|מחשבים)', 'עזרה', 'המלצ', 'רעיון',
    'אוטומט', 'אקסל', 'excel', 'גוגל שיטס', 'טופס', 'רשימ', 'מעקב', 'תזכור', 'ניהול', 'סידור', 'תיאום',
    'הנהלת חשבונות', 'חשבוני', 'הכנס(?:ה|ות) צדדי', 'פרנסה מהבית', 'עבודה מהבית', 'פרויקט גמר', 'פרויקט',
  ].join('|'), 'i');

  const KEY = 'painCollector:' + SITE;
  const db = new Promise((ok, bad) => {
    const r = indexedDB.open('painCollector', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
  });
  const idb = async (mode, fn) => { const tx = (await db).transaction('kv', mode); const q = fn(tx.objectStore('kv'));
    return new Promise((ok, bad) => { tx.oncomplete = () => ok(q && q.result); tx.onerror = () => bad(tx.error); }); };
  let state = { done: {}, rows: [] };
  const seen = new Set();
  const load = async () => { state = (await idb('readonly', s => s.get(KEY))) || state; state.rows.forEach(r => seen.add(r.url)); };
  const save = () => idb('readwrite', s => s.put(state, KEY));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const trim = (s, n) => (s.length > n ? s.slice(0, n) + '…' : s);
  const wanted = name => FORUM_INCLUDE.some(w => name.toLowerCase().includes(w.toLowerCase()))
    && !FORUM_EXCLUDE.some(w => name.includes(w));

  async function get(url, opts) {
    for (let i = 0; i < 4; i++) {
      const r = await fetch(url, { credentials: 'include', ...opts });
      if (r.ok) return r;
      if (r.status === 429 || r.status >= 500) { await sleep(5000 * (i + 1)); continue; }
      throw new Error(r.status + ' ' + url);
    }
    throw new Error('gave up ' + url);
  }
  const html = async url => new DOMParser().parseFromString(await (await get(url)).text(), 'text/html');
  const json = async url => (await get(url, { headers: { accept: 'application/json' } })).json();

  function postText(node) {
    if (!node) return '';
    node.querySelectorAll('blockquote, .bbCodeBlock--quote, script, style').forEach(n => n.remove());
    return clean(node.textContent);
  }

  // ---------- prog.co.il (XenForo) ----------
  const prog = {
    async forums() {
      const d = await html('/forums/');
      return [...d.querySelectorAll('.node-title a[href*="/forums/"]')]
        .map(a => ({ name: clean(a.textContent), url: new URL(a.getAttribute('href'), location.origin).pathname }))
        .filter(f => wanted(f.name));
    },
    async page(forum, n) {
      const d = await html(forum.url.replace(/\/$/, '') + (n > 1 ? '/page-' + n : '/'));
      return [...d.querySelectorAll('.structItem--thread')].map(it => {
        const a = it.querySelector('.structItem-title a[href*="/threads/"]:last-of-type')
          || it.querySelector('.structItem-title a[href*="/threads/"]');
        const dd = [...it.querySelectorAll('.structItem-cell--meta dd')].map(x => clean(x.textContent));
        const t = it.querySelector('.structItem-startDate time, time[data-time]');
        return a && {
          url: new URL(a.getAttribute('href'), location.origin).href.replace(/\/(unread|latest)$/, '/'),
          title: clean(a.textContent), replies: dd[0] || '', views: dd[1] || '',
          date: t ? new Date((+t.getAttribute('data-time')) * 1000).toISOString().slice(0, 10) : '',
        };
      }).filter(Boolean);
    },
    async body(url) {
      const d = await html(url);
      return postText(d.querySelector('article.message .message-body .bbWrapper'));
    },
  };

  // ---------- mitmachim.top (NodeBB) ----------
  const mitmachim = {
    async forums() {
      const d = await json('/api/categories');
      const out = [];
      const walk = cs => (cs || []).forEach(c => {
        if (c.slug && !c.link) out.push({ name: clean(c.name), url: '/api/category/' + c.slug });
        walk(c.children);
      });
      walk(d.categories);
      return out.filter(f => wanted(f.name));
    },
    async page(forum, n) {
      const d = await json(forum.url + '?page=' + n);
      if (n > ((d.pagination && d.pagination.pageCount) || 1)) return [];
      return (d.topics || []).filter(t => !t.deleted).map(t => ({
        url: location.origin + '/topic/' + t.slug, api: '/api/topic/' + t.slug,
        title: clean(t.titleRaw || t.title), replies: String(t.postcount - 1), views: String(t.viewcount),
        date: new Date(t.timestamp).toISOString().slice(0, 10),
      }));
    },
    async body(url, row) {
      const d = await json(row.api);
      const div = document.createElement('div');
      div.innerHTML = (d.posts && d.posts[0] && d.posts[0].content) || '';
      return postText(div);
    },
  };

  const S = SITE === 'prog' ? prog : mitmachim;

  async function run(opt = {}) {
    await load();
    const maxPages = opt.maxPages || 40, delayMs = opt.delayMs || 1500, since = opt.since || '2022-01-01';
    const forums = await S.forums();
    console.log(`${forums.length} forums to read`, forums.map(f => f.name));
    for (const f of forums) {
      for (let n = 1; n <= maxPages; n++) {
        const key = f.url + '#' + n;
        if (state.done[key]) continue;
        let items;
        try { items = await S.page(f, n); } catch (e) { console.warn(e.message); break; }
        await sleep(delayMs);
        if (!items.length) { state.done[key] = 1; await save(); break; }
        let old = 0;
        for (const it of items) {
          if (it.date && it.date < since) { old++; continue; }
          if (seen.has(it.url)) continue;
          seen.add(it.url);
          const row = { source: SITE, forum: f.name, ...it, pain: PAIN_RE.test(it.title), text: '' };
          if (row.pain) {
            try { row.text = trim(await S.body(it.url, it), 1500); } catch (e) { console.warn(e.message); }
            await sleep(delayMs);
          }
          delete row.api;
          state.rows.push(row);
        }
        state.done[key] = 1; await save();
        console.log(`${f.name} p${n}: ${state.rows.length} threads (${state.rows.filter(r => r.pain).length} with text)`);
        if (old === items.length) break; // whole page older than `since`
      }
    }
    await download();
  }

  async function download() {
    if (!state.rows.length) await load();
    const blob = new Blob([state.rows.map(r => JSON.stringify(r)).join('\n') + '\n'], { type: 'application/jsonl' });
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob), download: `pains-${SITE}-${new Date().toISOString().slice(0, 10)}.jsonl`,
    });
    document.body.append(a); a.click(); a.remove();
    console.log(`downloaded ${state.rows.length} threads`);
  }

  window.painCollector = {
    run, download, listForums: async () => console.table(await S.forums()),
    reset: async () => { await idb('readwrite', s => s.delete(KEY)); state = { done: {}, rows: [] }; seen.clear(); console.log('progress cleared'); },
  };
  console.log(`painCollector ready for ${SITE}. Run: await painCollector.run()`);
})();
