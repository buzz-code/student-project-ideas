/*
 * Prog trial: a small test of collecting from https://www.prog.co.il/ (about 15 requests).
 * Paste into the console of an open page of the site, then run:   await progTrial()
 * Options: await progTrial({forums: 3, read: 10})
 * It prints what it found and downloads pains-prog-trial-<date>.jsonl.
 * If something is not found, it prints counts of page parts, to help fix the script.
 * No user names are stored. Phone numbers and e-mail addresses are removed from the text.
 */
window.progTrial = async ({ forums = 3, read = 10, delayMs = 2000 } = {}) => {
  const PREFER = /מחשב|טכנולוג|תוכנ|אפליקצ|עסק|פרנס|עבוד|משרד|צרכנ|כלכל|ניהול|בית|לימוד|סמינר/;
  const SKIP = /הריון|היריון|לידה|פוריות|זוגיות|שידוכ|רפוא|בריאות|סרט|שיר|מוזיק|ספורט|נשים|גוף|אופנה/;
  const PAIN = /יש (?:איזה |איזו )?(?:תוכנה|אפליקציה|אתר|כלי|מערכת|דרך|פתרון)|מחפש|למה אין|אין (?:תוכנה|אפליקציה|אתר|כלי)|בקשה|רעיון|הלוואי|איך (?:אפשר|ניתן|עושים|מסדרים|מנהלים)|האם (?:יש|אפשר|קיים)|המלצ|עזרה|אקסל|טופס|רשימ|מעקב|ניהול|סידור|תורים|חשבוני|תקציב|לקוחות|עסק|משרד/;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const num = s => { s = clean(s).replace(/,/g, ''); const m = s.match(/([\d.]+)\s*(K|k|M|אלף)?/); if (!m) return 0;
    return Math.round(parseFloat(m[1]) * (/K|k|אלף/.test(m[2] || '') ? 1e3 : /M/.test(m[2] || '') ? 1e6 : 1)); };
  const day = t => (t ? new Date(+t * 1000).toISOString().slice(0, 10) : '');
  let requests = 0;
  const page = async path => { if (requests) await sleep(delayMs); requests++;
    const r = await fetch(path, { credentials: 'include' }); if (!r.ok) throw new Error(r.status + ' ' + path);
    return new DOMParser().parseFromString(await r.text(), 'text/html'); };
  const text = (node, n) => { if (!node) return ''; const d = node.cloneNode(true);
    d.querySelectorAll('blockquote, .bbCodeBlock--quote, .bbCodeBlock-expandLink, .username, script, style, img, noscript').forEach(x => x.remove());
    const t = clean(clean(d.textContent).replace(/לחצ?י? להרחבה\.*/g, ' ').replace(/@\S+/g, ' ')
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[mail]').replace(/(?:\+?972|0)[-\s]?\d(?:[-\s]?\d){7,8}/g, '[phone]'));
    return t.length > n ? t.slice(0, n) + '…' : t; };
  const parts = (d, sels) => Object.fromEntries(sels.map(s => [s, d.querySelectorAll(s).length]));

  // 1. Forum list (1 request).
  const home = await page('/forums/');
  const seen = new Set(); const all = [];
  home.querySelectorAll('a[href*="/forums/"]').forEach(a => {
    const href = (a.getAttribute('href') || '').split('?')[0]; const name = clean(a.textContent);
    if (!/\/forums\/[^/]*\.\d+\/?$/.test(href) || !name || seen.has(href)) return;
    seen.add(href); all.push({ name, url: new URL(href, location.origin).pathname });
  });
  const chosen = all.filter(f => PREFER.test(f.name) && !SKIP.test(f.name)).slice(0, forums);
  console.log(`forums on the site: ${all.length}; chosen:`, chosen.map(f => f.name));
  if (!chosen.length) { console.warn('No forum chosen. Page parts:', parts(home, ['.node-title a', '.node--forum', 'a[href*="/forums/"]'])); return; }

  // 2. One page of each chosen forum (1 request each).
  const rows = [];
  for (const f of chosen) {
    const d = await page(f.url.replace(/\/?$/, '/') + '?order=post_date&direction=desc');
    const items = d.querySelectorAll('.structItem--thread');
    if (!items.length) console.warn(`No threads found in ${f.name}. Page parts:`,
      parts(d, ['.structItem', '.structItem--thread', '.structItem-title a', 'a[href*="/threads/"]', '.p-title-value']));
    items.forEach(it => {
      const a = [...it.querySelectorAll('.structItem-title a[href*="/threads/"]')].pop(); if (!a) return;
      const href = a.getAttribute('href').replace(/(unread|latest|post-\d+)\/?$/, '');
      const dd = [...it.querySelectorAll('.structItem-cell--meta dd')].map(x => x.textContent);
      const start = it.querySelector('.structItem-startDate time, time[data-time]');
      const title = clean(a.textContent);
      rows.push({ source: 'prog', forum: f.name, title, url: new URL(href, location.origin).href,
        date: day(start && start.getAttribute('data-time')), replies: num(dd[0]), views: num(dd[1]),
        sticky: !!it.closest('.structItemContainer-group--sticky'), pain: PAIN.test(title) && !SKIP.test(title), text: '', answers: [] });
    });
  }

  // 3. Read the first page of the most promising threads (1 request each).
  const todo = rows.filter(r => r.pain && !r.sticky).sort((a, b) => b.replies - a.replies).slice(0, read);
  for (const r of todo) {
    try {
      const d = await page(new URL(r.url).pathname);
      const posts = [...d.querySelectorAll('article.message')].map(p => p.querySelector('.message-body .bbWrapper')).filter(Boolean);
      if (!posts.length) console.warn(`No posts found in "${r.title}". Page parts:`,
        parts(d, ['article.message', '.message-body', '.bbWrapper', '.message-content']));
      r.text = text(posts[0], 2000);
      r.answers = posts.slice(1, 8).map(p => text(p, 350)).filter(t => t.length > 3);
    } catch (e) { console.warn(e.message); }
  }

  // 4. Report and download.
  const withText = rows.filter(r => r.text).length;
  console.log(`requests: ${requests}; threads: ${rows.length}; marked as pain: ${rows.filter(r => r.pain).length}; read with text: ${withText}`);
  console.table(rows.filter(r => r.pain).slice(0, 15).map(r => ({ forum: r.forum, title: r.title, replies: r.replies, views: r.views, text: r.text.slice(0, 60) })));
  const blob = new Blob([rows.map(r => JSON.stringify(r)).join('\n') + '\n'], { type: 'application/jsonl' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `pains-prog-trial-${new Date().toISOString().slice(0, 10)}.jsonl` });
  document.body.append(a); a.click(); a.remove();
  return { requests, threads: rows.length, withText };
};
console.log('Ready. Run: await progTrial()');
