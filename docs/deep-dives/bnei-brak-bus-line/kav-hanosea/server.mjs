// שרת קו הנוסע: הטלפון (בקשות מימות בנתיב /yemot) והאתר (כל השאר), על אותו מסד נתונים.
// המסד: SQLite בקובץ DB_FILE (בדוקר: /data/kav.db, על volume).
import http from 'node:http';
import worker, { handleWeb, ensureSchema } from './src/worker.mjs';
import { localD1 } from './src/local-d1.mjs';

const PORT = +(process.env.PORT || 8080);
const DB_FILE = process.env.DB_FILE || './kav.db';
// מפתח שימות שולחת בכל בקשה (api_add_0=k=...). בלעדיו כל אחד יכול "להתקשר" לקוד מבחוץ
const LINE_KEY = process.env.LINE_KEY || '';
const DB = localD1(DB_FILE);
await ensureSchema(DB);
console.log('מסד הנתונים:', DB_FILE);
if (!LINE_KEY) console.log('אזהרה: LINE_KEY לא מוגדר, ונתיב הטלפון פתוח לכל בקשה');

const env = { DB, LINE_KEY };
const pending = new Set();
const ctx = { waitUntil: p => { const q = Promise.resolve(p).catch(e => console.log('background', e?.message)).finally(() => pending.delete(q)); pending.add(q); } };

const server = http.createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0];
    if (path === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    if (path === '/robots.txt') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('User-agent: *\nAllow: /$\nDisallow: /\n'); }
    if (path === '/favicon.ico') { res.writeHead(204); return res.end(); }
    const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim();
    const url = new URL(req.url, `${proto}://${host}`);
    const chunks = [];
    let size = 0;
    for await (const c of req) { size += c.length; if (size > 64 * 1024) { res.writeHead(413); return res.end(); } chunks.push(c); }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
    const request = new Request(url, { method: req.method, headers, body });
    const r = path === '/yemot' ? await worker.fetch(request, env, ctx) : await handleWeb(request, env, ctx);
    const out = {};
    r.headers.forEach((v, k) => { if (k !== 'set-cookie') out[k] = v; });
    const cookies = r.headers.getSetCookie();
    if (cookies.length) out['set-cookie'] = cookies;
    out['x-content-type-options'] = 'nosniff';
    if (path !== '/yemot') { out['referrer-policy'] = 'same-origin'; out['x-frame-options'] = 'DENY'; }
    res.writeHead(r.status, out);
    res.end(req.method === 'HEAD' ? undefined : Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    console.log('server error', e?.stack || e?.message);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(req.url.startsWith('/yemot') ? 'id_list_message=t-אירעה תקלה, נסו שוב בעוד רגע&go_to_folder=hangup' : 'תקלה זמנית. נסו שוב בעוד רגע.');
  }
});
// שיחה לתחנה חדשה יכולה לחכות למאגר עד כחצי דקה
server.requestTimeout = 60000;
server.listen(PORT, () => console.log('קו הנוסע מאזין בפורט', PORT));
const stop = () => server.close(() => Promise.allSettled([...pending]).then(() => process.exit(0)));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
