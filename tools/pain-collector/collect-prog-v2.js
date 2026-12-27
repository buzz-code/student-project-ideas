/*
 * Pain collector v2, for https://www.prog.co.il/ (XenForo).
 * The same flow and output as the mitmachim v2 script.
 * Usage, in the console of an open page of the site:
 *   await pc2.forums()              shows the forums that will be read (chosen by name)
 *   await pc2.list({maxPages: 3})   lists threads (titles and counters) of the chosen forums
 *   await pc2.read({limit: 100})    reads the best-ranked threads: first post and first-page replies
 *   await pc2.download()            downloads pains-prog-<date>.jsonl
 *   pc2.status                      progress
 * Most discussed threads of the last year, 20 pages per forum:
 *   await pc2.list({forums: [...], sort: 'replies', maxPages: 20})
 * Options of list(): {forums: ['/forums/name.123/', ...]} to read exactly these forums,
 *   since: 'YYYY-MM-DD' (default 2022-01-01).
 * Progress is in IndexedDB, so a stopped run continues from the same place.
 * No user names are stored. Phone numbers and e-mail addresses are removed from the text.
 */
(() => {
  if (!location.hostname.includes('prog.co.il')) throw new Error('Open www.prog.co.il first.');
  const MIN_DELAY = 1500;

  // Forums whose name contains one of these words are read. Everything else is skipped.
  const FORUM_INCLUDE = [
    'מחשב', 'טכנולוג', 'תוכנ', 'אפליקצ', 'סלולר', 'טלפון', 'אינטרנט', 'אתר', 'פיתוח', 'תכנות',
    'עסק', 'פרנס', 'עבוד', 'משרד', 'קריירה', 'כלכל', 'כסף', 'צרכנ', 'חסכ', 'זכויות', 'ביטוח',
    'לימוד', 'סמינר', 'מוסדות', 'חינוך', 'הורות', 'בית', 'ניהול', 'מטבח', 'בישול', 'קניות',
    'שאלות', 'עזרה', 'המלצ', 'כללי', 'קהילה', 'חסד', 'ארגון', 'מערכת', 'גרפיק', 'עיצוב',
    'נדל', 'דירה', 'רכב', 'תחבורה', 'נסיע', 'חתונ', 'אירוע', 'פרויקט', 'בינה', 'AI',
    'Excel', 'אקסל', 'ימות', 'נטפרי', 'סינון', 'גמ"ח', 'גמח', 'מורות', 'גננות', 'הנהלת חשבונות',
  ];
  // Never read these forums (private subjects and subjects out of scope).
  const FORUM_EXCLUDE = ['הריון', 'היריון', 'לידה', 'פוריות', 'זוגיות', 'שידוכ', 'רפוא', 'בריאות',
    'סרט', 'שיר', 'מוזיק', 'ספורט', 'בידור', 'פוליטי', 'חדשות', 'צילום', 'אופנה', 'נשים', 'גוף'];

  const RX = {
    wish: /יש (?:איזה |איזו |אולי )?(?:תוכנה|תוכנת|אפליקציה|אפליקציית|אתר|כלי|מערכת|תוסף|דרך|אפשרות|פתרון|מישהי ש|מישהו ש|מי ש)|קיי(?:ם|מת) |מחפש(?:ת|ים|ות)?|חיפוש (?:תוכנה|אפליקציה|אתר)|דרוש|למה אין|אין (?:תוכנה|אפליקציה|אתר|כלי|מערכת|פתרון)|חסר(?:ה|ים)? (?:תוכנה|אפליקציה|אתר|כלי|פיצ)|בקש(?:ה|ת) (?:תוכנה|אפליקציה|תוסף|כלי|סקריפט|מאקרו)|בקשת |בקשה|רעיון|רעיונות|הצעה|הלוואי|חלום|פיתוח|מוכנה? לשלם|בתשלום/i,
    how: /איך (?:אפשר|ניתן|לעשות|עושים|מסדרים|מנהלים|עוקבים|מארגנים|מחשבים|להעביר|ל[א-ת]{3,})|כיצד|האם (?:יש|אפשר|ניתן|קיים)|אפשר(?:ות)? ל|ניתן ל|דרך ל/i,
    auto: /אוטומ|אקסל|excel|שיטס|sheets|גוגל פורמס|טופס|טפסים|רשימ(?:ה|ת|ות)|מעקב|תזכור|ניהול|סידור|תיאום|תורים|יומן|לוח שנה|לוז|חשבוני|קבלות|תקציב|הוצאות|מלאי|לקוחות|CRM|סקריפט|מאקרו|בוט|API|ימות|מערכת טלפונית|IVR|המר(?:ה|ת)|תמלול|OCR|סריק|מיזוג|דוח|הדפס|תרומות|גבא|קהילה|ישיב|כולל|סמינר|תלמיד|מורה|גננת|גן |ציונים|נוכחות|בית ספר|עסק|משרד|חוג|הזמנות/i,
    ask: /המלצ|מומלץ|עזרה|בירור|איזה |איזו |מה הכי/i,
    fix: /תקל(?:ה|ות)|לא (?:עובד|נדלק|נטען|מזהה|נפתח|מגיב)|שגיאה|נתקע|מסך (?:כחול|שחור)|דרייבר|פורמט|צריב|קושח|root|רוט|פריצ|סוללה|מטען|החלפת מסך|תיקון|מחיר|קניי?ת|כדאי לקנות|להורדה|מדריך|שיתוף|מבצע/i,
  };
  const BODY_RX = /אין (?:לי )?(?:שום |אף )?(?:תוכנה|אפליקציה|אתר|כלי|דרך|פתרון|אפשרות)|לא מצאתי|חיפשתי|מחפש|ידני|לוקח (?:לי )?(?:המון|הרבה|מלא) זמן|כל פעם (?:מחדש|צריך|צריכה)|נמאס|מתסכל|מעצבן|מסורבל|חבל ש|הלוואי|היה (?:טוב|נחמד|כדאי) אם|צריכ?ה? (?:תוכנה|כלי|מערכת|אפליקציה)|יש (?:תוכנה|אפליקציה|כלי|תוסף|פתרון|דרך)|עולה (?:המון|הרבה|יקר)|יקר(?:ה|ים)? מ(?:די|אוד)|בחינם/;
  const SAME_RX = /גם אני (?:מחפש|צריכ|אשמח|רוצה|מעוניינ)|גם לי|מצטרפת? לשאלה|מצטרפת? לבקשה|מעניין גם אותי|אשמח גם|אותה בעיה|אותו דבר אצלי|עוקבת?\b/g;
  const SKIP_RX = /הריון|היריון|לידה|פוריות|שידוכ|זוגיות|גירוש|עקיפת|לעקוף|פריצת סינון|הסרת סינון|סרט(?:ים)? |משחק/;
  // Threads on health and family care: the title, link and counters are kept, and the text is not.
  const HEALTH_RX = /רפוא|קופ(?:ת|ות) (?:ה)?חולים|מכבי|כללית|מאוחדת|לאומית|רופא|תרופ|מרשם|בריאות|סוכר|מטופל|נכות|נכה|קשיש|סיעוד|טיפול רגשי|דיכאון|חרדה/;

  const status = { phase: 'idle', requests: 0, warnings: [], skippedForums: [] };
  const db = new Promise((ok, bad) => {
    const r = indexedDB.open('painCollectorProg2', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('topics', { keyPath: 'tid' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
  });
  const tx = async (store, mode, fn) => { const t = (await db).transaction(store, mode); const q = fn(t.objectStore(store));
    return new Promise((ok, bad) => { t.oncomplete = () => ok(q && q.result); t.onerror = () => bad(t.error); }); };
  const all = () => tx('topics', 'readonly', s => s.getAll());
  const kvGet = k => tx('kv', 'readonly', s => s.get(k));
  const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));

  // Chrome slows page timers in a background tab to one a minute. A worker's timer keeps its pace.
  const w = new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data[1]),e.data[0])'], { type: 'text/javascript' })));
  const waits = new Map(); let wid = 0; w.onmessage = e => { waits.get(e.data)(); waits.delete(e.data); };
  const sleep = ms => new Promise(ok => { waits.set(++wid, ok); w.postMessage([ms, wid]); });

  let last = 0;
  async function get(path) {
    for (let i = 0; i < 5; i++) {
      const wait = last + MIN_DELAY - Date.now(); if (wait > 0) await sleep(wait);
      let r; try { r = await fetch(path, { credentials: 'include' }); } catch (e) { r = { status: 599 }; }
      last = Date.now(); status.requests++;
      if (r.ok) return new DOMParser().parseFromString(await r.text(), 'text/html');
      if (r.status === 429 || r.status >= 500) { await sleep(10000 * (i + 1)); continue; }
      throw new Error(r.status + ' ' + path);
    }
    throw new Error('gave up ' + path);
  }

  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const day = t => (t ? new Date(+t * 1000).toISOString().slice(0, 10) : '');
  // "1,234", "1.2K", "3K", "2M" and "1.2 אלף" all become numbers.
  function num(s) {
    s = clean(s).replace(/,/g, '');
    const m = s.match(/([\d.]+)\s*(K|k|M|m|אלף|מיליון)?/); if (!m) return 0;
    const n = parseFloat(m[1]); const u = m[2] || '';
    return Math.round(/K|k|אלף/.test(u) ? n * 1e3 : /M|m|מיליון/.test(u) ? n * 1e6 : n);
  }
  function text(node, n) {
    if (!node) return '';
    const d = node.cloneNode(true);
    d.querySelectorAll('blockquote, .bbCodeBlock--quote, .bbCodeBlock-expandLink, .username, script, style, img, noscript, .js-unfurl')
      .forEach(x => x.remove());
    const t = clean(d.textContent).replace(/לחצ?י? להרחבה\.*/g, ' ').replace(/@\S+/g, ' ')
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[mail]').replace(/(?:\+?972|0)[-\s]?\d(?:[-\s]?\d){7,8}/g, '[phone]');
    const c = clean(t); return c.length > n ? c.slice(0, n) + '…' : c;
  }
  function rank(t) {
    const k = Object.keys(RX).filter(x => RX[x].test(t.title));
    let s = (k.includes('wish') ? 4 : 0) + (k.includes('how') ? 2.5 : 0) + (k.includes('auto') ? 2.5 : 0) + (k.includes('ask') ? 1 : 0) - (k.includes('fix') ? 2.5 : 0);
    s += Math.min(3, Math.log2(1 + t.replies) * 0.5) + Math.min(2, Math.log10(1 + t.views) * 0.5) + Math.min(2, Math.max(0, t.votes) * 0.3);
    return { kinds: k, score: +s.toFixed(2) };
  }
  const wanted = name => FORUM_INCLUDE.some(x => name.toLowerCase().includes(x.toLowerCase()))
    && !FORUM_EXCLUDE.some(x => name.includes(x));

  async function forums() {
    const d = await get('/forums/');
    const seen = new Set(); const out = [];
    d.querySelectorAll('.node--forum .node-title a, .node-subNodeFlatList a, .subNodeLink--forum').forEach(a => {
      const href = a.getAttribute('href') || ''; const name = clean(a.textContent);
      if (!/\/forums\/[^/]*\.\d+\/?$/.test(href) || seen.has(href)) return;
      seen.add(href); if (wanted(name)) out.push({ name, url: new URL(href, location.origin).pathname });
    });
    return out;
  }

  function pageCount(d) {
    const ns = [...d.querySelectorAll('.pageNav-page a, .pageNav-main a')].map(a => parseInt(a.textContent, 10)).filter(n => n > 0);
    return ns.length ? Math.max(...ns) : 1;
  }

  async function list({ forums: chosen = null, maxPages = 1000, since = '2022-01-01', sort = 'date', lastDays = 365 } = {}) {
    // sort: 'date' walks every page back to `since`; 'replies' takes the most discussed threads of the last `lastDays` days.
    const q = sort === 'replies' ? `?order=reply_count&direction=desc&last_days=${lastDays}` : '?order=post_date&direction=desc';
    status.phase = 'list';
    const fs = chosen ? chosen.map(u => ({ name: u, url: u })) : await forums();
    status.forums = fs.length;
    for (const f of fs) {
      const key = 'forum' + f.url + (sort === 'replies' ? '#replies' : '');
      const st = (await kvGet(key)) || { next: 1, end: false };
      while (!st.end && st.next <= maxPages) {
        let d;
        const path = f.url.replace(/\/?$/, '/') + (st.next > 1 ? 'page-' + st.next : '') + q;
        try { d = await get(path); }
        catch (e) { status.warnings.push(e.message); status.skippedForums.push(f.url + ' p' + st.next); break; }
        const forumName = clean((d.querySelector('h1.p-title-value') || {}).textContent) || f.name;
        const items = [...d.querySelectorAll('.structItem--thread')];
        const have = new Set(await tx('topics', 'readonly', s => s.getAllKeys()));
        const parsed = items.map(it => {
          const a = [...it.querySelectorAll('.structItem-title a[href*="/threads/"]')].pop();
          if (!a) return null;
          const href = a.getAttribute('href').replace(/(unread|latest|post-\d+)\/?$/, '');
          const m = href.match(/\.(\d+)\/?$/); if (!m) return null;
          const dd = [...it.querySelectorAll('.structItem-cell--meta dd')].map(x => x.textContent);
          const start = it.querySelector('.structItem-startDate time, .structItem-minor time');
          const lastT = it.querySelector('.structItem-latestDate, .structItem-cell--latest time');
          const sticky = !!it.closest('.structItemContainer-group--sticky') || it.classList.contains('structItem--sticky');
          return { sticky, row: { tid: +m[1], source: 'prog', forum: forumName, title: clean(a.textContent),
            url: new URL(href, location.origin).href, date: day(start && start.getAttribute('data-time')),
            last: day(lastT && lastT.getAttribute('data-time')), replies: num(dd[0]), views: num(dd[1]), votes: 0, text: '', read: 0 } };
        }).filter(Boolean);
        const rows = parsed.map(p => p.row).filter(r => !have.has(r.tid) && (!r.date || r.date >= since) && !SKIP_RX.test(r.title))
          .map(r => Object.assign(r, rank(r)));
        await tx('topics', 'readwrite', s => { rows.forEach(r => s.put(r)); });
        const plain = parsed.filter(p => !p.sticky).map(p => p.row);
        const pages = pageCount(d);
        st.end = st.next >= pages || !items.length || (sort !== 'replies' && plain.length > 0 && plain.every(r => r.date && r.date < since));
        st.next++; st.pages = pages; st.name = forumName; await kvSet(key, st);
        status.at = `${forumName} ${st.next - 1}/${pages}`;
      }
    }
    status.phase = 'listed';
  }

  async function readOne(t) {
    const d = await get(new URL(t.url).pathname);
    const ps = [...d.querySelectorAll('article.message--post, article.message')]
      .filter((p, i, arr) => arr.indexOf(p) === i && p.querySelector('.message-body .bbWrapper'));
    const body = p => p.querySelector('.message-body .bbWrapper');
    const votes = p => num((p.querySelector('.reactionsBar-link') || {}).textContent || '0') || 0;
    t.text = text(ps[0] && body(ps[0]), 2000);
    t.votes = ps[0] ? votes(ps[0]) : 0;
    t.answers = ps.slice(1).map(p => ({ v: votes(p), t: text(body(p), 350) })).filter(a => a.t.length > 3);
    t.same = (t.answers.map(a => a.t).join(' ').match(SAME_RX) || []).length;
    t.bodyPain = BODY_RX.test(t.text); t.read = 1;
    t.health = HEALTH_RX.test(t.title);
    if (t.health) { t.text = ''; t.answers = []; }
    Object.assign(t, rank(t));
    await tx('topics', 'readwrite', s => s.put(t));
  }
  async function read({ limit = 100, filter = null } = {}) {
    status.phase = 'read'; status.readDone = 0;
    const todo = (await all()).filter(t => !t.read && (!filter || filter(t))).sort((a, b) => b.score - a.score).slice(0, limit);
    status.readTotal = todo.length;
    for (const t of todo) { try { await readOne(t); } catch (e) { t.read = -1; await tx('topics', 'readwrite', s => s.put(t)); status.warnings.push(e.message); } status.readDone++; }
    status.phase = 'readDone';
  }
  async function download(name) {
    const rows = (await all()).sort((a, b) => b.score - a.score).map(({ tid, read, ...r }) => r);
    const blob = new Blob([rows.map(r => JSON.stringify(r)).join('\n') + '\n'], { type: 'application/jsonl' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name || `pains-prog-${new Date().toISOString().slice(0, 10)}.jsonl` });
    document.body.append(a); a.click(); a.remove();
    return { rows: rows.length, withText: rows.filter(r => r.text).length, bytes: blob.size };
  }
  window.pc2 = { forums, list, read, download, all, status, rank, RX, BODY_RX, get };
})();
