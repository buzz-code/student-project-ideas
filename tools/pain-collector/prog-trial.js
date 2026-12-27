/*
 * Prog trial: a small test of collecting from https://www.prog.co.il/ (about 15 requests).
 * Paste into the console of an open page of the site, then run:   await progTrial()
 * Options: await progTrial({forums: 3, read: 10})
 * List all forums (1 request):        await progTrial({list: true})
 * Pick forums by part of their name:  await progTrial({names: ["מחשבים", "עסקים"]})
 * It prints what it found and downloads pains-prog-trial-<date>.jsonl.
 * If something is not found, it prints counts of page parts, to help fix the script.
 * No user names are stored. Phone numbers and e-mail addresses are removed from the text.
 */
window.progTrial = async ({ forums = 3, read = 10, delayMs = 2000, urls = null, names = null, list = false, sort = 'replies' } = {}) => {
  const PREFER = /מחשב|טכנולוג|תוכנ|אפליקצ|עסק|פרנס|עבוד|משרד|צרכנ|כלכל|ניהול|בית|לימוד|סמינר/;
  const SKIP = /הריון|היריון|לידה|פוריות|זוגיות|שידוכ|רפוא|בריאות|סרט|שיר|מוזיק|ספורט|נשים|גוף|אופנה/;
  const PAIN = /יש (?:איזה |איזו )?(?:תוכנה|אפליקציה|אתר|כלי|מערכת|דרך|פתרון)|למה אין|אין (?:תוכנה|אפליקציה|אתר|כלי)|רעיון|הלוואי|איך (?:אפשר|ניתן|עושים|מסדרים|מנהלים)|האם (?:יש|אפשר|קיים)|אקסל|טופס|רשימ|מעקב|ניהול|סידור|תורים|חשבוני|תקציב|לקוחות|עסק|משרד/;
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
      .replace(/[\w.+-]+[@%][\w-]+\.[\w.]+/g, '[mail]').replace(/\d{7,}/g, '[num]').replace(/(?:\+?972|0)[-\s]?\d(?:[-\s]?\d){7,8}/g, '[phone]'));
    return t.length > n ? t.slice(0, n) + '…' : t; };
  const parts = (d, sels) => Object.fromEntries(sels.map(s => [s, d.querySelectorAll(s).length]));

  // 1. Forum list (1 request, or 2 if the forum index has no forum links).
  const collect = d => { const seen = new Set(); const out = [];
    d.querySelectorAll('a[href*="/forums/"]').forEach(a => {
      const href = (a.getAttribute('href') || '').split('?')[0].split('#')[0]; const name = clean(a.textContent);
      if (!/\/forums\/[^/]*\.\d+\/?$/.test(href) || !name || seen.has(href)) return;
      seen.add(href); out.push({ name, url: new URL(href, location.origin).pathname });
    }); return out; };
  let chosen, all = [];
  if (urls && urls.some(u => /[<>]|%3C/i.test(u))) throw new Error('Replace the <...> placeholders with real forum addresses, or use progTrial({list:true}) / progTrial({names:[...]})');
  if (urls) chosen = urls.map(u => ({ name: u, url: new URL(u, location.origin).pathname }));
  else {
    let home;
    try { home = await page('/forums/'); all = collect(home); } catch (e) { console.warn(e.message); }
    if (!all.length) { const h2 = await page('/'); all = collect(h2); home = home || h2; }
    const crawl = async () => {
      // The index may show only top-level nodes: open up to 8 category/forum pages to find sub-forums.
      const seen = new Set(all.map(f => f.url));
      const cats = [...new Set([...(home ? home.querySelectorAll('a[href*="/categories/"]') : [])]
        .map(a => new URL((a.getAttribute('href') || '').split('?')[0], location.origin).pathname))];
      for (const u of [...cats, ...all.map(f => f.url)].slice(0, 8)) {
        await sleep(delayMs);
        try { collect(await page(u)).forEach(f => { if (!seen.has(f.url)) { seen.add(f.url); all.push(f); } }); }
        catch (e) { console.warn(e.message); }
      }
    };
    if (list || (names && !names.every(n => all.some(f => f.name.includes(n))))) await crawl();
    if (list) {
      console.table(all.map((f, i) => ({ n: i + 1, name: f.name, url: f.url })));
      return all.map(f => f.name + ' ' + f.url).join('\n');
    }
    chosen = names
      ? all.filter(f => names.some(n => f.name.includes(n)))
      : all.filter(f => PREFER.test(f.name) && !SKIP.test(f.name)).slice(0, forums);
    console.log(`forums on the site: ${all.length}; chosen:`, chosen.map(f => f.name));
    if (!chosen.length) {
      const info = { error: 'no forum chosen', forumsFound: all.length, names: all.slice(0, 40).map(f => f.name),
        pageTitle: home && clean((home.querySelector('title') || {}).textContent),
        parts: home && parts(home, ['.node-title a', '.node--forum', 'a[href*="/forums/"]']) };
      console.warn(info); return info;
    }
  }

  // 2. One page of each chosen forum (1 request each).
  const rows = []; const perForum = {}; let shown = false;
  const DATE_LIKE = /^(?:\d{1,2}\/\d{1,2}\/\d{2,4}|היום|אתמול|ביום|במוצאי|לפני|עודכן)/;
  // The thread title is the primary link; other links in the title area are dates or prefixes.
  const pickTitle = it => {
    const links = [...it.querySelectorAll('.structItem-title a[href*="/threads/"]')];
    return links.find(a => a.hasAttribute('data-tp-primary'))
      || links.filter(a => !DATE_LIKE.test(clean(a.textContent))).sort((x, y) => clean(y.textContent).length - clean(x.textContent).length)[0]
      || links[0];
  };
  const slugTitle = href => { const m = decodeURIComponent(href).match(/\/threads\/(.+?)\.\d+\/?$/); return m ? m[1].replace(/-/g, ' ') : ''; };
  // Replies and views: the meta cell's <dd> values, or else the first two numbers in that cell.
  const counters = it => {
    const dd = [...it.querySelectorAll('.structItem-cell--meta dd')].map(x => num(x.textContent));
    if (dd.some(Boolean)) return [dd[0] || 0, dd[1] || 0];
    const cell = it.querySelector('.structItem-cell--meta'); if (!cell) return [0, 0];
    const ns = (clean(cell.textContent).match(/[\d.,]+\s*(?:K|k|M|אלף)?/g) || []).map(num);
    const t = cell.getAttribute('title') || ''; if (!ns.length && t) return (t.match(/[\d.,]+/g) || []).map(num).concat([0, 0]).slice(0, 2);
    return [ns[0] || 0, ns[1] || 0];
  };
  const skeleton = (el, depth = 0) => depth > 6 ? '' : [...el.children].map(c =>
    '  '.repeat(depth) + c.tagName.toLowerCase() + (c.className ? '.' + String(c.className).trim().split(/\s+/).join('.') : '')
    + (c.tagName === 'A' ? ` [href ~ ${(c.getAttribute('href') || '').replace(/[^/]+\.(\d+)/, '…$1').slice(0, 40)}]` : '')
    + (c.hasAttribute('data-time') ? ' [data-time]' : '') + '\n' + skeleton(c, depth + 1)).join('');
  for (const f of chosen) {
    // Default: the most discussed threads of the last year (not just today's newest).
    const q = sort === 'replies' ? '?order=reply_count&direction=desc&last_days=365' : '?order=post_date&direction=desc';
    let d; try { d = await page(f.url.replace(/\/?$/, '/') + q); await sleep(delayMs); }
    catch (e) { console.warn(`Skipped ${f.name}: ${e.message}`); continue; }
    const items = d.querySelectorAll('.structItem--thread');
    if (!items.length) console.warn(`No threads found in ${f.name}. Page parts:`,
      parts(d, ['.structItem', '.structItem--thread', '.structItem-title a', 'a[href*="/threads/"]', '.p-title-value']));
    let n = 0;
    items.forEach(it => {
      const a = pickTitle(it); if (!a) return;
      const href = a.getAttribute('href').replace(/(unread|latest|post-\d+)\/?$/, '');
      const [replies, views] = counters(it);
      const start = it.querySelector('.structItem-startDate time, time[data-time]');
      const t0 = clean(a.textContent);
      const title = t0 && !DATE_LIKE.test(t0) ? t0 : slugTitle(href) || t0;
      n++;
      rows.push({ source: 'prog', forum: f.name, title, url: new URL(href, location.origin).href,
        date: day(start && start.getAttribute('data-time')), replies, views,
        sticky: !!it.closest('.structItemContainer-group--sticky'), pain: PAIN.test(title) && !SKIP.test(title), text: '', answers: [] });
    });
    perForum[f.name] = n;
    if (!shown && items.length) { shown = true; console.log('Shape of one thread row (tags and classes only, no text):\n' + skeleton(items[items.length - 1])); }
  }

  // 3. Read the first page of the most promising threads (1 request each).
  let todo = rows.filter(r => r.pain && !r.sticky).sort((a, b) => b.replies - a.replies).slice(0, read);
  // Nothing looked like a pain: read a few busy threads anyway, to test reading posts.
  if (!todo.length) todo = rows.filter(r => !r.sticky).sort((a, b) => b.replies - a.replies).slice(0, Math.min(5, read));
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
  console.log('threads per forum:', perForum);
  console.log(`requests: ${requests}; threads: ${rows.length}; marked as pain: ${rows.filter(r => r.pain).length}; read with text: ${withText}`);
  console.table(rows.filter(r => r.pain).slice(0, 15).map(r => ({ forum: r.forum, title: r.title, replies: r.replies, views: r.views, text: r.text.slice(0, 60) })));
  const blob = new Blob([rows.map(r => JSON.stringify(r)).join('\n') + '\n'], { type: 'application/jsonl' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `pains-prog-trial-${new Date().toISOString().slice(0, 10)}.jsonl` });
  document.body.append(a); a.click(); a.remove();
  const report = { requests, threads: rows.length, withText, perForum, allForums: all.map(f => f.name) };
  console.log('All forum names (copy this list back):', JSON.stringify(report.allForums));
  return report;
};
console.log('Ready. Run: await progTrial()');
