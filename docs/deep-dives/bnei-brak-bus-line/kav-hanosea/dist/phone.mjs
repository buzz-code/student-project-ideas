// קו הנוסע של בני ברק — קוד צד השרת של השלוחה הראשית.
// מקור הנתונים: Open Bus Stride API של הסדנא לידע ציבורי (לוח הזמנים הרשמי ומיקומי האוטובוסים).
// נתוני המיקום מגיעים באיחור של כ-10 דקות, לכן:
//   1 = זמני הגעה: הערכה לפי מיקום האוטובוס או לפי האיחור של האוטובוס הקודם בקו, הזמן לפי הלוח, ואמינות הקו בשבוע האחרון
//   2 = מה השתנה היום בתחנה לעומת אותו יום בשבוע שעבר
//   3 = דיווח "לא עצר לי" (נשמר, ונבדק כשהנתונים מגיעים)
//   4 = תוצאות הבדיקה של הדיווחים שלי
// כל מקטע טקסט עובר ניקוי: נקודה, מקף, פסיק, שווה ו-& הם חלק מהדקדוק של ימות.

import { readYemotParams, isHangup, reply } from './yemot.mjs';

const SELF = '/';
const STRIDE = 'https://open-bus-stride-api.hasadna.org.il';
const TZ = 'Asia/Jerusalem';
const HORIZON_MIN = 45;     // כמה דקות קדימה להקריא
const MAX_RIDES = 5;        // כמה נסיעות להקריא
const VERIFY_AFTER_MIN = 12; // אחרי כמה דקות יש נתוני מיקום לבדיקת דיווח
const REL_BUDGET_MS = 8000; // כמה זמן לחכות לחישוב האמינות לפני שעונים בלעדיו

// ---------- טקסט ----------
const clean = s => String(s ?? '')
  .replace(/''/g, '').replace(/"/g, '')
  .replace(/ת\.רכבת/g, 'תחנת רכבת ').replace(/ת\. ?מרכזית/g, 'תחנה מרכזית ')
  .replace(/[.,=&\-\/\\#<>]/g, ' ').replace(/\s+/g, ' ').trim();
const say = (...parts) => parts.flat().filter(Boolean).map(p => 't-' + clean(p)).filter(p => p !== 't-').join('.');

// "א/ב-עיר<->ג/ד-עיר-20#" → יעד קריא
function destination(longName) {
  const to = String(longName || '').split('<->')[1] || '';
  const parts = to.replace(/#$/, '').split('-');
  if (parts.length >= 2 && /^\d+$/.test(parts[parts.length - 1])) parts.pop();
  const city = parts.length > 1 ? parts.pop() : '';
  const place = parts.join(' ');
  return city && city !== 'בני ברק' ? `${city}, ${place}` : place;
}

// ---------- זמן ----------
const pad = n => String(n).padStart(2, '0');
function ilParts(d) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = Object.fromEntries(f.formatToParts(d).map(p => [p.type, p.value]));
  return { date: `${o.year}-${o.month}-${o.day}`, hour: +o.hour, minute: +o.minute };
}
const ilDate = d => ilParts(d).date;
const ilHM = d => { const p = ilParts(d); return `${p.hour}:${pad(p.minute)}`; };
// חצות של תאריך ישראלי, כ-Date
function ilMidnight(dateStr) {
  const guess = new Date(dateStr + 'T00:00:00Z');
  const p = ilParts(guess);
  const offsetMin = (p.hour >= 12 ? p.hour - 24 : p.hour) * 60 + p.minute;
  return new Date(guess.getTime() - offsetMin * 60000);
}
const addDays = (dateStr, n) => new Date(Date.parse(dateStr + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const iso = d => d.toISOString().replace(/\.\d+Z$/, 'Z');
// מרחק במטרים בין שתי נקודות (קירוב מספיק לטווח של עיר)
const meters = (lat1, lon1, lat2, lon2) => Math.hypot((lat1 - lat2) * 111320, (lon1 - lon2) * 111320 * Math.cos(lat1 * Math.PI / 180));
// מהירות ממוצעת בפועל בבני ברק בשעות עומס: כ-200 מטר לדקה, ודרך הכביש ארוכה בכשליש מהקו הישר
const ROAD_FACTOR = 1.3, METERS_PER_MIN = 200;
const minutesWord = m => m <= 0 ? 'עכשיו' : m === 1 ? 'בעוד דקה' : `בעוד ${m} דקות`;

// ---------- Stride ----------
// זמני התגובה של המאגר משתנים מאוד (מחצי שנייה ועד עשרים שניות), לכן ניסיון שני קצר אחרי כישלון
async function stride(path, q, timeoutMs = 8000, tries = 2) {
  const u = new URL(STRIDE + path);
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, v);
  let err;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(i ? Math.min(timeoutMs, 6000) : timeoutMs), headers: { accept: 'application/json' } });
      if (r.ok) return r.json();
      err = new Error(`stride ${path} ${r.status}`);
      if (r.status < 500) break;
    } catch (e) { err = e; }
  }
  throw err;
}
async function strideAll(path, q, page = 5000, maxPages = 6, timeoutMs = 20000) {
  let out = [];
  for (let i = 0; i < maxPages; i++) {
    const d = await stride(path, { ...q, limit: page, offset: i * page }, timeoutMs);
    out = out.concat(d);
    if (d.length < page) break;
  }
  return out;
}
// מספר הנסיעה המשותף ל-GTFS ול-SIRI: "584700233_131226" ו-"2026-12-13-584700233"
const gtfsJourney = r => String(r.gtfs_ride__journey_ref || '').split('_')[0];
const siriJourney = r => String(r.journey_ref || '').slice(11);

// לכל תאריך יש לתחנה מזהה אחר במאגר; שאילתה לפי המזהה מהירה פי עשרה משאילתה לפי מספר התחנה
async function stopsByCode(code, from, to = from) {
  return stride('/gtfs_stops/list', { code, date_from: from, date_to: to, limit: 40 }, 15000);
}
// מזהה התחנה לתאריך, עם מטמון ב-D1 (גם "לא קיימת" נשמר, ליום אחד)
let DB = null;
async function stopName(code, date) {
  const c = DB && await DB.prepare(`SELECT id, name, lat, lon FROM stops WHERE code = ? AND date = ?`).bind(String(code), date).first();
  if (c) return c.id ? { id: c.id, name: c.name, lat: c.lat, lon: c.lon, code } : null;
  const st = (await stride('/gtfs_stops/list', { code, date_from: date, date_to: date, limit: 1 }, 12000))[0] || null;
  if (DB) await DB.prepare(`INSERT OR REPLACE INTO stops (code, date, id, name, lat, lon) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(String(code), date, st ? st.id : null, st ? st.name : null, st ? st.lat : null, st ? st.lon : null).run();
  return st;
}
// כל הנסיעות של יום שלם בתחנה, בצורה מקוצרת, עם מטמון ב-D1: רק השיחה הראשונה ביום לתחנה מחכה למאגר
async function daySchedule(code, date) {
  const c = await DB.prepare(`SELECT data FROM day_rides WHERE code = ? AND date = ?`).bind(String(code), date).first();
  if (c) { const d = JSON.parse(c.data); if (d.v === 2) return d; } // גרסה ישנה במטמון: טוענים מחדש
  const st = await stopName(code, date);
  if (!st) return null;
  const rows = await rideStops(st.id, ilMidnight(date), ilMidnight(addDays(date, 1)), 3000);
  const data = { v: 2, name: st.name, lat: st.lat, lon: st.lon, rides: rows.map(r => ({
    t: Date.parse(r.arrival_time), line: r.gtfs_route__route_short_name, ref: r.gtfs_route__line_ref,
    dest: destination(r.gtfs_route__route_long_name), j: `${r.gtfs_route__date}-${gtfsJourney(r)}`, g: r.gtfs_ride_id,
  })) };
  await DB.prepare(`INSERT OR REPLACE INTO day_rides (code, date, data, ts) VALUES (?, ?, ?, ?)`)
    .bind(String(code), date, JSON.stringify(data), Date.now()).run();
  return data;
}

async function rideStops(stopIds, fromD, toD, limit = 300) {
  return strideAll('/gtfs_ride_stops/list', {
    gtfs_stop_ids: [].concat(stopIds).join(','),
    arrival_time_from: iso(fromD), arrival_time_to: iso(toD), order_by: 'arrival_time asc',
  }, limit, 4);
}

// ---------- D1 ----------
async function ensureSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS favorites (phone TEXT PRIMARY KEY, stop_code TEXT, stop_name TEXT, ts INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT, stop_code TEXT, stop_name TEXT, line TEXT,
      ts INTEGER, status TEXT DEFAULT 'pending', verdict TEXT, vehicle TEXT, pass_time TEXT, checked_ts INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS reliability (stop_code TEXT, date TEXT, data TEXT, ts INTEGER, PRIMARY KEY (stop_code, date))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS day_rides (code TEXT, date TEXT, data TEXT, ts INTEGER, PRIMARY KEY (code, date))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS stops (code TEXT, date TEXT, id INTEGER, name TEXT, lat REAL, lon REAL, PRIMARY KEY (code, date))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS calls (id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT, action TEXT, stop_code TEXT, ok INTEGER, ms INTEGER, ts INTEGER)`),
    // מקשים מהירים: עד 5 תחנות לכל מספר טלפון
    db.prepare(`CREATE TABLE IF NOT EXISTS saved_stops (phone TEXT, slot INTEGER, stop_code TEXT, label TEXT, ts INTEGER, PRIMARY KEY (phone, slot))`),
    // נסיעה קבועה עם החלפה, אחת לכל מספר
    db.prepare(`CREATE TABLE IF NOT EXISTS trips (phone TEXT PRIMARY KEY, line1 TEXT, stop1 TEXT, transfer_stop TEXT, line2 TEXT, min_transfer INTEGER, ts INTEGER)`),
    // חשבונות באתר. מספר טלפון מחובר לחשבון רק אחרי שיחה מאותו מספר
    db.prepare(`CREATE TABLE IF NOT EXISTS accounts (id INTEGER PRIMARY KEY AUTOINCREMENT, display_name TEXT, created_ts INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS account_phones (id INTEGER PRIMARY KEY AUTOINCREMENT, account_id INTEGER, phone TEXT, label TEXT, verified_ts INTEGER, UNIQUE (account_id, phone))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS codes (code TEXT, purpose TEXT, account_id INTEGER, phone_expected TEXT, label TEXT, web_token TEXT, expires_ts INTEGER, used_ts INTEGER, created_ts INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, account_id INTEGER, expires_ts INTEGER)`),
  ]);
}

// ---------- קלט ----------
const readMenu = prompt => reply(`read=${prompt}=M,no,1,1,10,No,yes,no,,123459,2,Ok,NONE,,no`);
// מספר תחנה: עד 5 ספרות; ספרה אחת = מקש מהיר; סולמית בלבד = התחנה האחרונה (ערך NONE)
const readStopAs = (name, prompt) => reply(`read=${prompt}=${name},no,5,1,15,Digits,yes,no,,,2,Ok,NONE,,no`);
const readLineAs = (name, prompt) => reply(`read=${prompt}=${name},no,3,1,15,Number,yes,yes,,,2,Ok,NONE,,no`);
const readKey = (name, prompt, allowed, timeout = 8) => reply(`read=${prompt}=${name},no,1,1,${timeout},No,yes,no,,${allowed},1,Ok,NONE,,no`);

const BACK = 'לחזרה לתפריט הראשי הקישו 1. לסיום הקישו 2';
// סוף כל פעולה. extra = שורה נוספת שמציעה מקש 3
function finish(text, extra = '', name = 'R') {
  return readKey(name, say(text, extra, BACK), extra ? '123' : '12');
}
// מספר מזוהה אמיתי (לא חסוי)
const realPhone = p => /^0\d{8,9}$/.test(p || '');

// ---------- מיקום ואיחור בפועל ----------
// מזהי הנסיעות בלוח ובנתוני המיקום לא תמיד תואמים (כשקובץ הלוח במאגר מתעדכן באיחור).
// לכן מתאימים לפי קו ושעת יציאה: שעת ההגעה המתוכננת לתחנה = שעת היציאה + הזמן מתחילת הקו עד התחנה.
async function ensureOffsets(code, date, day) {
  day.off ??= {};
  const need = {};
  for (const r of day.rides) if (day.off[r.ref] === undefined && !need[r.ref]) need[r.ref] = r;
  const list = Object.values(need);
  if (!list.length) return day.off;
  await Promise.all(list.map(async r => {
    try {
      const first = await stride('/gtfs_ride_stops/list', {
        gtfs_ride_ids: r.g, arrival_time_from: iso(new Date((r.t0 ?? r.t) - 4 * 3600e3)), arrival_time_to: iso(new Date(r.t0 ?? r.t)),
        order_by: 'stop_sequence asc', limit: 1,
      }, 6000, 1);
      if (first[0]) day.off[r.ref] = Math.round(((r.t0 ?? r.t) - Date.parse(first[0].arrival_time)) / 60000);
    } catch (e) { /* ננסה בשיחה הבאה */ }
  }));
  if (!day.merged) await DB.prepare(`UPDATE day_rides SET data = ? WHERE code = ? AND date = ?`).bind(JSON.stringify(day), String(code), date).run();
  return day.off;
}

// לכל קו: האוטובוסים שנראו ב-25 הדקות האחרונות, מתי היו אמורים להגיע לתחנה, איפה הם, והאם כבר עברו
async function liveByLine(day, refs, now) {
  const out = {};
  await Promise.all(refs.map(async ref => {
    const off = day.off?.[ref];
    if (off === undefined) return;
    const locs = await stride('/siri_vehicle_locations/list', {
      siri_routes__line_ref: ref,
      recorded_at_time_from: iso(new Date(now - 25 * 60000)), recorded_at_time_to: iso(new Date(now.getTime() + 5 * 60000)),
      limit: 2000,
    }, 5000, 1);
    const rides = new Map();
    for (const l of locs) {
      const x = rides.get(l.siri_ride__id) ?? { planned: Date.parse(l.siri_ride__scheduled_start_time) + off * 60000, pts: [] };
      x.pts.push({ t: Date.parse(l.recorded_at_time), m: meters(l.lat, l.lon, day.lat, day.lon) });
      rides.set(l.siri_ride__id, x);
    }
    out[ref] = [...rides.values()].map(x => {
      x.pts.sort((a, b) => a.t - b.t);
      const near = x.pts.reduce((a, b) => (b.m < a.m ? b : a));
      const last = x.pts[x.pts.length - 1];
      const passed = near.m <= 150 && near.t <= last.t;
      return { planned: x.planned, last, passed, passT: passed ? near.t : null, moved: x.pts.length > 1 && x.pts[0].m - last.m > 100 };
    });
  }));
  return out;
}

// קווים שאוטובוסים שלהם עברו בתחנה היום (לפי נתוני המיקום), כדי לזהות חוסרים בלוח שבמאגר
async function seenAtStopToday(day, refs, date, now) {
  const seen = new Set();
  await Promise.all(refs.map(async ref => {
    const locs = await stride('/siri_vehicle_locations/list', {
      siri_routes__line_ref: ref,
      recorded_at_time_from: iso(new Date(Math.max(ilMidnight(date).getTime(), now - 6 * 3600e3))), recorded_at_time_to: iso(now),
      lat__greater_or_equal: day.lat - 0.0015, lat__lower_or_equal: day.lat + 0.0015,
      lon__greater_or_equal: day.lon - 0.0018, lon__lower_or_equal: day.lon + 0.0018, limit: 5,
    }, 6000, 1);
    if (locs.length) seen.add(ref);
  }));
  return seen;
}

// לוח היום, ובו גם קווים שחסרים בלוח שבמאגר אבל נסעו באותו יום בשבוע שעבר (מסומנים prev)
async function todayWithGaps(code, date, ctx) {
  const day = await daySchedule(code, date);
  if (!day) return null;
  let prev = null;
  try {
    prev = await Promise.race([daySchedule(code, addDays(date, -7)), new Promise(r => setTimeout(() => r(null), 4000))]);
  } catch (e) { prev = null; }
  if (!prev) { ctx?.waitUntil?.(daySchedule(code, addDays(date, -7)).catch(() => {})); return day; }
  const have = new Set(day.rides.map(r => r.line));
  const extra = prev.rides.filter(r => !have.has(r.line)).map(r => ({ ...r, t: r.t + 7 * 864e5, t0: r.t, prev: true }));
  if (!extra.length) return day;
  day.off = { ...(prev.off || {}), ...(day.off || {}) };
  return { ...day, rides: day.rides.concat(extra), merged: true };
}

// ---------- 1: זמני הגעה ----------
async function arrivals(code, now, env, ctx) {
  const date = ilDate(now);
  const day = await todayWithGaps(code, date, ctx);
  if (!day) return { ok: false, text: [`לא מצאתי תחנה שמספרה ${code}`, 'בדקו את המספר שעל שלט התחנה'] };
  const from = now - 2 * 60000, to = now.getTime() + HORIZON_MIN * 60000;
  const rides = day.rides.filter(r => r.t >= from && r.t <= to).sort((a, b) => a.t - b.t).slice(0, MAX_RIDES);
  if (!rides.length) return { ok: true, name: day.name, text: [`בתחנה ${day.name} אין אוטובוסים מתוכננים ב${HORIZON_MIN} הדקות הקרובות`] };

  // אמינות בשבוע האחרון: מתחילים לחשב במקביל, ומחכים לה רק עד תום התקציב
  const relP = reliability(code, date, env, ctx);

  // מיקום האוטובוסים ואיחור הקו עכשיו. איטי? מוותרים ועונים לפי הלוח
  const refs = [...new Set(rides.map(r => r.ref))].slice(0, 5);
  const liveP = day.lat ? ensureOffsets(code, date, day).then(() => liveByLine(day, refs, now)).catch(() => null) : Promise.resolve(null);
  const budget = new Promise(r => setTimeout(() => r(null), REL_BUDGET_MS));
  const [rel, live] = await Promise.all([Promise.race([relP, budget]), Promise.race([liveP, budget])]);

  const text = [`תחנה ${day.name}`];
  const rows = [];
  for (const r of rides) {
    const e = estimate(r, live?.[r.ref], now);
    let s = `קו ${r.line} לכיוון ${r.dest}`;
    if (r.prev) s += ', לפי לוח השבוע שעבר';
    s += e.phrase;
    const st = rel && rel[r.line] && rel[r.line][ilParts(new Date(r.t)).hour];
    // אמינות נאמרת רק כשיש בעיה, כדי לקצר את השיחה
    const warn = st && st.p >= 2 && st.s < st.p ? `בשבוע האחרון בשעה הזו נראו בכביש רק ${st.s} מתוך ${st.p} נסיעות` : '';
    if (warn) s += `. שימו לב: ${warn}`;
    text.push(s);
    rows.push({ line: r.line, dest: r.dest, t: r.t, prev: !!r.prev, est: e.est, passed: e.passed, note: e.note, warn });
  }
  return { ok: true, name: day.name, text, rows };
}

// הערכת זמן ההגעה של נסיעה אחת לפי נתוני המיקום של הקו
// est = דקות משוערות עד ההגעה (null אם אין הערכה), delay = האיחור המשוער בדקות
function estimate(r, group = [], now) {
  const mins = Math.round((r.t - now) / 60000);
  const mine = group.find(x => Math.abs(x.planned - r.t) <= 90000);
  // האיחור של האוטובוס האחרון בקו שכבר עבר בתחנה
  const lastPass = group.filter(x => x.passed).sort((a, b) => b.passT - a.passT)[0];
  const late = lastPass ? Math.round((lastPass.passT - lastPass.planned) / 60000) : null;
  if (mine && mine.passed)
    return { mins, est: null, delay: 0, passed: true, note: 'כבר עבר בתחנה', phrase: `. לפי הנתונים האוטובוס של ${ilHM(new Date(r.t))} כבר עבר בתחנה` };
  if (mine && mine.moved) {
    const ago = Math.max(0, Math.round((now - mine.last.t) / 60000));
    const road = mine.last.m * ROAD_FACTOR;
    const est = Math.max(1, Math.round(road / METERS_PER_MIN - ago));
    const dist = road >= 1000 ? (Math.round(road / 500) / 2 + ' קילומטר').replace('.5', ' וחצי') : Math.round(road / 100) * 100 + ' מטר';
    return { mins, est, delay: est - mins, note: `לפני ${ago} דקות היה במרחק כ ${dist} נסיעה`,
      phrase: `, צפוי בערך ${minutesWord(est)}. לפי הלוח ${minutesWord(mins)}. לפני ${ago} דקות האוטובוס היה במרחק של כ ${dist} נסיעה מהתחנה` };
  }
  if (late !== null && late >= 3)
    return { mins, est: mins + late, delay: late, note: `האוטובוס הקודם בקו עבר באיחור של ${late} דקות`,
      phrase: `, צפוי בערך ${minutesWord(mins + late)}. לפי הלוח ${minutesWord(mins)}, אבל האוטובוס הקודם בקו הזה עבר כאן באיחור של ${late} דקות` };
  return { mins, est: null, delay: 0, note: late !== null ? 'האוטובוס הקודם בקו עבר בזמן' : '',
    phrase: `, לפי הלוח ${minutesWord(mins)}` + (late !== null ? '. האוטובוס הקודם בקו הזה עבר כאן בזמן' : '') };
}

// לכל קו ושעה בתחנה: כמה נסיעות תוכננו בשבוע האחרון וכמה נראו בנתוני המיקום
async function reliability(code, date, env, ctx) {
  const cached = await env.DB.prepare(`SELECT data FROM reliability WHERE stop_code = ? AND date = ?`).bind(code, date).first();
  if (cached) return JSON.parse(cached.data);
  const job = (async () => {
    const from = addDays(date, -7), to = addDays(date, -1);
    const ids = (await stopsByCode(code, from, to)).map(s => s.id);
    if (!ids.length) return {};
    const planned = await rideStops(ids, ilMidnight(from), ilMidnight(date), 5000);
    const lineRefs = [...new Set(planned.map(r => r.gtfs_route__line_ref))];
    const seen = new Set();
    for (let i = 0; i < lineRefs.length; i += 8) {
      const sr = await strideAll('/siri_rides/list', {
        siri_route__line_refs: lineRefs.slice(i, i + 8).join(','),
        scheduled_start_time_from: iso(new Date(ilMidnight(from) - 4 * 3600e3)), scheduled_start_time_to: iso(ilMidnight(date)),
      }, 10000, 4, 25000);
      for (const s of sr) seen.add(siriJourney(s));
    }
    const data = {};
    for (const r of planned) {
      const line = r.gtfs_route__route_short_name, h = ilParts(new Date(r.arrival_time)).hour;
      const c = ((data[line] ??= {})[h] ??= { p: 0, s: 0 });
      c.p++; if (seen.has(gtfsJourney(r))) c.s++;
    }
    await env.DB.prepare(`INSERT OR REPLACE INTO reliability (stop_code, date, data, ts) VALUES (?, ?, ?, ?)`)
      .bind(code, date, JSON.stringify(data), Date.now()).run();
    return data;
  })().catch(() => null);
  ctx?.waitUntil?.(job);
  return job;
}

// ---------- 2: מה השתנה היום ----------
async function changes(code, now) {
  const date = ilDate(now), prev = addDays(date, -7);
  const [ra, rb] = await Promise.allSettled([daySchedule(code, date), daySchedule(code, prev)]);
  if (ra.status === 'rejected' || rb.status === 'rejected')
    return { ok: false, text: ['המאגר של התחבורה הציבורית איטי כרגע. חלק מהנתונים כבר נשמרו, נסו שוב בעוד דקה'] };
  const a0 = ra.value, b0 = rb.value;
  if (!a0 && !b0) return { ok: false, text: [`לא מצאתי תחנה שמספרה ${code}`] };
  const name = (a0 || b0).name;
  const today = a0 ? a0.rides : [], before = b0 ? b0.rides : [];
  if (!today.length && !before.length) return { ok: true, name, text: [`בתחנה ${name} אין נסיעות מתוכננות היום וגם לא באותו יום בשבוע שעבר`] };
  const count = rows => rows.reduce((m, r) => { (m[r.line] ??= { n: 0, dest: r.dest }).n++; return m; }, {});
  const a = count(today), b = count(before);
  const text = [`תחנה ${name}. השוואה בין היום לאותו יום בשבוע שעבר`];
  let gone = Object.keys(b).filter(k => !a[k]);
  // קו שחסר בלוח של היום אבל אוטובוסים שלו עברו בתחנה היום: חוסר במאגר, לא שינוי
  if (gone.length && (a0 || b0).lat) {
    const refOf = Object.fromEntries(before.map(r => [r.line, r.ref]));
    try {
      const seen = await seenAtStopToday(a0 || b0, gone.map(k => refOf[k]), date, now);
      gone = gone.filter(k => !seen.has(refOf[k]));
    } catch (e) { /* בלי בדיקה: מדווחים בזהירות */ }
  }
  const added = Object.keys(a).filter(k => !b[k]);
  const fewer = Object.keys(a).filter(k => b[k] && a[k].n <= b[k].n * 0.7);
  const more = Object.keys(a).filter(k => b[k] && a[k].n >= b[k].n * 1.3 && a[k].n - b[k].n >= 3);
  for (const k of gone) text.push(`קו ${k} לכיוון ${b[k].dest} לא עוצר היום בתחנה. בשבוע שעבר עצר ${b[k].n} פעמים`);
  for (const k of fewer) text.push(`בקו ${k} פחות נסיעות היום: ${a[k].n} במקום ${b[k].n}`);
  for (const k of added) text.push(`קו ${k} לכיוון ${a[k].dest} עוצר היום בתחנה, ובשבוע שעבר לא עצר`);
  for (const k of more) text.push(`בקו ${k} יותר נסיעות היום: ${a[k].n} במקום ${b[k].n}`);
  const n = new Set([...Object.keys(a), ...Object.keys(b)].filter(k => !gone.includes(k))).size;
  if (text.length === 1) text.push(`אין שינויים. היום עוצרים בתחנה ${n === 1 ? 'קו אחד' : n + ' קווים'}, כמו בשבוע שעבר`);
  else text.push('ייתכן שינוי בגלל חג או אירוע. מומלץ לבדוק גם בשלט התחנה');
  return { ok: true, name, text };
}

// ---------- 3 + 4: דיווח "לא עצר" ובדיקתו ----------
async function verify(rep) {
  const t = new Date(rep.ts), date = ilDate(t);
  const st = await stopName(rep.stop_code, date);
  if (!st) return { status: 'no_stop', verdict: 'התחנה לא נמצאה במאגר' };
  const rows = (await rideStops(st.id, new Date(t - 45 * 60000), new Date(t.getTime() + 10 * 60000), 300))
    .filter(r => r.gtfs_route__route_short_name === rep.line);
  if (!rows.length) return { status: 'no_line', verdict: `קו ${rep.line} לא היה אמור לעבור בתחנה סביב השעה ${ilHM(t)}` };
  const refs = rows.map(r => `${r.gtfs_route__date}-${gtfsJourney(r)}`);
  const sr = await stride('/siri_rides/list', { journey_refs: refs.join(','), limit: 50 });
  if (!sr.length) return { status: 'no_data', verdict: `לא נמצאו נתוני מיקום לנסיעות של קו ${rep.line} סביב השעה ${ilHM(t)}. ייתכן שהנסיעה לא יצאה` };
  const locs = await strideAll('/siri_vehicle_locations/list', {
    siri_rides__ids: sr.map(s => s.id).join(','),
    recorded_at_time_from: iso(new Date(t - 50 * 60000)), recorded_at_time_to: iso(new Date(t.getTime() + 15 * 60000)),
    order_by: 'recorded_at_time asc',
  }, 3000, 2);
  // המעבר בתחנה = הנקודה הקרובה ביותר לתחנה במפה. "עצר" = נקודה במרחק 80 מטר עם מהירות כמעט אפס
  let best = null;
  for (const x of sr) {
    const pts = locs.filter(l => l.siri_ride__id === x.id).map(l => ({ ...l, m: meters(l.lat, l.lon, st.lat, st.lon) }));
    if (!pts.length) continue;
    const c = pts.reduce((a, b) => (b.m < a.m ? b : a));
    if (c.m > 200) continue;
    const passTs = Date.parse(c.recorded_at_time);
    const stopped = pts.some(p => p.m <= 80 && (p.velocity ?? 99) <= 2);
    const cand = { passTs, stopped, vehicle: String(x.vehicle_ref || ''), gap: Math.abs(passTs - rep.ts) };
    if (passTs <= rep.ts + 5 * 60000 && (!best || cand.gap < best.gap)) best = cand;
  }
  if (!best) return { status: 'not_arrived', verdict: `לפי נתוני המיקום, אוטובוס של קו ${rep.line} לא עבר בתחנה ב45 הדקות שלפני הדיווח` };
  const when = ilHM(new Date(best.passTs));
  if (best.stopped) return { status: 'stopped', verdict: `לפי הנתונים, אוטובוס של קו ${rep.line} עצר בתחנה בסביבות ${when}`, vehicle: best.vehicle, pass: when };
  return { status: 'passed', verdict: `אוטובוס של קו ${rep.line} עבר בתחנה בסביבות ${when}, ולא נקלטה עצירה בנתוני המיקום. מספר הרכב ${best.vehicle.split('').join(' ')}`, vehicle: best.vehicle, pass: when };
}

// בדיקת דיווח שממתין, אם כבר הגיעו נתוני המיקום. מחזיר את הדיווח המעודכן; זורק אם המאגר לא ענה
async function checkReport(rep, env, now) {
  if (rep.status !== 'pending' || now - rep.ts < VERIFY_AFTER_MIN * 60000) return rep;
  const v = await verify(rep);
  await env.DB.prepare(`UPDATE reports SET status = ?, verdict = ?, vehicle = ?, pass_time = ?, checked_ts = ? WHERE id = ?`)
    .bind(v.status, v.verdict, v.vehicle || null, v.pass || null, now, rep.id).run();
  return { ...rep, status: v.status, verdict: v.verdict, vehicle: v.vehicle || null, pass_time: v.pass || null, checked_ts: now };
}

async function myReports(phone, env, now) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM reports WHERE phone = ? AND ts > ? ORDER BY ts DESC LIMIT 3`).bind(phone, now - 3 * 864e5).all();
  if (!results.length) return ['אין לכם דיווחים בשלושת הימים האחרונים'];
  const text = [];
  for (let rep of results) {
    const head = `דיווח על קו ${rep.line} בתחנה ${rep.stop_name}, בשעה ${ilHM(new Date(rep.ts))}`;
    if (rep.status === 'pending' && now - rep.ts < VERIFY_AFTER_MIN * 60000) {
      text.push(`${head}: הנתונים עוד לא הגיעו. נסו שוב בעוד ${Math.ceil(VERIFY_AFTER_MIN - (now - rep.ts) / 60000)} דקות`);
      continue;
    }
    try { rep = await checkReport(rep, env, now); } catch (e) {
      console.log('verify error', rep.id, e && (e.stack || e.message));
      text.push(`${head}: הבדיקה נכשלה כרגע. נסו שוב מאוחר יותר`);
      continue;
    }
    text.push(`${head}. ${rep.verdict}`);
  }
  text.push('לתלונה במשרד התחבורה חייגו כוכבית 8787, ומסרו את מספר הקו, התחנה, השעה ומספר הרכב');
  text.push('אם בן משפחה מחובר אצלכם לחשבון באתר, הוא יכול להדפיס מכתב תלונה מוכן עם כל הפרטים');
  return text;
}

// ---------- 5: נסיעה קבועה עם החלפה ----------
// t = { line1, stop1, transfer_stop, line2, min_transfer }
// מחזיר טקסט להקראה וגם שורות מובנות לאתר
async function tripPlan(t, now, env, ctx) {
  const date = ilDate(now);
  const minX = Math.max(1, +t.min_transfer || 3);
  const [d1, dT] = await Promise.all([todayWithGaps(t.stop1, date, ctx), todayWithGaps(t.transfer_stop, date, ctx)]);
  if (!d1) return { ok: false, text: [`לא מצאתי את תחנת העלייה שמספרה ${t.stop1}`] };
  if (!dT) return { ok: false, text: [`לא מצאתי את תחנת ההחלפה שמספרה ${t.transfer_stop}`] };
  const head = `הנסיעה שלכם: קו ${t.line1} מתחנה ${d1.name}, ובתחנה ${dT.name} מחליפים לקו ${t.line2}`;

  const firsts = d1.rides.filter(r => r.line === t.line1 && r.t >= now - 60000 && r.t <= now.getTime() + 120 * 60000).sort((a, b) => a.t - b.t);
  if (!firsts.length) return { ok: true, name: d1.name, text: [head, `קו ${t.line1} לא יוצא מתחנה ${d1.name} בשעתיים הקרובות`] };

  // זמן הנסיעה בין התחנות: לפי אותה נסיעה בשתי התחנות (מזהה נסיעה זהה)
  const atT = new Map(dT.rides.filter(r => r.line === t.line1).map(r => [r.g, r]));
  const travels = d1.rides.filter(r => r.line === t.line1 && atT.has(r.g)).map(r => atT.get(r.g).t - r.t).filter(x => x > 0);
  if (!travels.length) return { ok: true, name: d1.name, text: [head, `לפי הלוח קו ${t.line1} לא עוצר בתחנת ההחלפה אחרי תחנת העלייה. בדקו את מספרי התחנות`] };
  travels.sort((a, b) => a - b);
  const typical = travels[Math.floor(travels.length / 2)];

  // מיקום האוטובוס של הקו הראשון, ואמינות הקו השני בתחנת ההחלפה, עד תום התקציב
  const r1 = firsts[0];
  const liveP = d1.lat ? ensureOffsets(t.stop1, date, d1).then(() => liveByLine(d1, [r1.ref], now)).catch(() => null) : Promise.resolve(null);
  const relP = reliability(t.transfer_stop, date, env, ctx);
  const budget = new Promise(r => setTimeout(() => r(null), REL_BUDGET_MS));
  const [live, rel] = await Promise.all([Promise.race([liveP, budget]), Promise.race([relP, budget])]);

  const e = estimate(r1, live?.[r1.ref], now);
  // האוטובוס כבר עבר? מתכננים לפי הבא אחריו
  const ride = e.passed && firsts[1] ? firsts[1] : r1;
  const e1 = ride === r1 ? e : estimate(ride, live?.[ride.ref], now);
  const planArrive = atT.get(ride.g)?.t ?? ride.t + typical;
  const delay = Math.max(0, e1.delay || 0);
  const arrive = planArrive + delay * 60000;

  const seconds = dT.rides.filter(r => r.line === t.line2 && r.t >= arrive + minX * 60000 && r.t <= arrive + 150 * 60000).sort((a, b) => a.t - b.t).slice(0, 2);
  const text = [head];
  text.push(`קו ${t.line1}` + (ride !== r1 ? ' הבא' : '') + e1.phrase);
  text.push(`לפי הלוח תגיעו לתחנת ההחלפה ב ${ilHM(new Date(planArrive))}` + (delay >= 3 ? `, ועם האיחור הצפוי בערך ב ${ilHM(new Date(arrive))}` : ''));
  let warn = '';
  if (!seconds.length) text.push(`אין נסיעה של קו ${t.line2} מתחנת ההחלפה בשעתיים וחצי שאחרי`);
  else {
    const wait = Math.round((seconds[0].t - arrive) / 60000);
    text.push(`קו ${t.line2} הבא אחרי זה יוצא ב ${ilHM(new Date(seconds[0].t))}, כלומר כ ${wait} דקות המתנה` + (seconds[0].prev ? ', לפי לוח השבוע שעבר' : ''));
    if (wait <= minX + 1) text.push('שימו לב: זמן ההחלפה קצר');
    if (seconds[1]) text.push(`ואחריו ב ${ilHM(new Date(seconds[1].t))}`);
    const st = rel && rel[t.line2] && rel[t.line2][ilParts(new Date(seconds[0].t)).hour];
    if (st && st.p >= 2 && st.s < st.p) { warn = `בשבוע האחרון בשעה הזו נראו בכביש רק ${st.s} מתוך ${st.p} נסיעות של קו ${t.line2} בתחנת ההחלפה`; text.push('שימו לב: ' + warn); }
  }
  const next1 = firsts.find(r => r.t > ride.t);
  if (next1) text.push(`האוטובוס הבא של קו ${t.line1} לפי הלוח יוצא ב ${ilHM(new Date(next1.t))}`);
  return { ok: true, name: d1.name, text };
}

// תחנה מהקלט: ספרה אחת = מקש מהיר, NONE = התחנה האחרונה, אחרת מספר תחנה
async function resolveStop(raw, phone, env) {
  if (raw === null || raw === undefined) return { code: null };
  if (raw === 'NONE') {
    const fav = await env.DB.prepare(`SELECT stop_code FROM favorites WHERE phone = ?`).bind(phone).first();
    return fav ? { code: fav.stop_code } : { err: 'לא נקלט מספר תחנה, ועדיין אין לכם תחנה אחרונה' };
  }
  const d = raw.replace(/\D/g, '');
  if (!d) return { err: 'לא נקלט מספר תחנה' };
  if (d.length === 1) {
    const s = await env.DB.prepare(`SELECT stop_code FROM saved_stops WHERE phone = ? AND slot = ?`).bind(phone, +d).first();
    return s ? { code: s.stop_code, slot: +d } : { err: `אין תחנה שמורה על מקש ${d}` };
  }
  return { code: d };
}

async function stopPrompt(first, phone, env) {
  const { results } = await env.DB.prepare(`SELECT slot, label FROM saved_stops WHERE phone = ? ORDER BY slot`).bind(phone).all();
  const fav = await env.DB.prepare(`SELECT stop_name FROM favorites WHERE phone = ?`).bind(phone).first();
  return say(first,
    results.map(s => `ל${s.label} הקישו ${s.slot} וסולמית`),
    results.length ? 'לתחנה אחרת הקישו את המספר שעל השלט וסולמית' : '',
    fav && !results.length ? `לתחנה האחרונה, ${fav.stop_name}, הקישו סולמית בלבד` : '');
}

// ---------- ראשי ----------
// כל בקשה כאן היא שיחה מימות. האתר נכנס דרך handleWeb שבסוף הקובץ
export default {
  async fetch(request, env, ctx) {
    await ensureSchema(env.DB);
    DB = env.DB;
    return phoneCall(request, env, ctx);
  },
};

async function phoneCall(request, env, ctx) {
  const params = await readYemotParams(request);
  if (isHangup(params)) return reply('ok');
  // בקשה שלא הגיעה מימות: הקו מוסיף מפתח קבוע (api_add_0=k=...)
  if (env.LINE_KEY && params.get('k') !== env.LINE_KEY) return new Response('forbidden', { status: 403 });

  const phone = params.get('ApiPhone') || 'unknown';
  const P = n => params.get(n);
  const M = P('M'), S = P('S'), L = P('L'), R = P('R');
  const now = new Date();
  const t0 = Date.now();
  const bye = () => reply('id_list_message=t-תודה ולהתראות&go_to_folder=hangup');
  const menu = () => reply(`go_to_folder=${SELF}`);
  const log = (action, code, ok) => ctx?.waitUntil?.(env.DB.prepare(`INSERT INTO calls (phone, action, stop_code, ok, ms, ts) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(phone, action, code || null, ok ? 1 : 0, Date.now() - t0, Date.now()).run());

  // סיום של תת־תהליך (שמירת מקש, חיבור לחשבון)
  if (P('Q') !== null) return P('Q') === '1' ? menu() : bye();

  if (M === null || M === 'NONE') {
    if (M === 'NONE') return reply('id_list_message=t-לא נקלטה הקשה, להתראות&go_to_folder=hangup');
    const trip = realPhone(phone) && await env.DB.prepare(`SELECT line1, line2 FROM trips WHERE phone = ?`).bind(phone).first();
    return readMenu(say(
      'שלום, הגעתם לקו הנוסע',
      'לזמני האוטובוסים בתחנה הקישו 1',
      'לשינויים בקווים היום בתחנה הקישו 2',
      'אם אוטובוס עבר בלי לעצור הקישו 3',
      'לתוצאות הבדיקה של הדיווחים שלכם הקישו 4',
      trip ? `לנסיעה הקבועה שלכם, קו ${trip.line1} ואחריו קו ${trip.line2}, הקישו 5` : 'להגדרת נסיעה קבועה עם החלפה הקישו 5',
      'לחיבור לחשבון באתר הקישו 9'));
  }

  // מקש 3 בסוף פעולה
  if (R === '3' && M === '5') {
    await env.DB.prepare(`DELETE FROM trips WHERE phone = ?`).bind(phone).run();
    return reply(`id_list_message=${say('הנסיעה הקבועה נמחקה. כדי להגדיר נסיעה חדשה הקישו 5 בתפריט')}&go_to_folder=${SELF}`);
  }
  if (R === '3' && M === '1') {
    const K = P('K');
    if (K === null) return readKey('K', say('על איזה מקש לשמור את התחנה? הקישו ספרה מ1 עד 5'), '12345', 10);
    if (K === 'NONE') return finish('לא נקלט מקש', '', 'Q');
    const st = await resolveStop(S, phone, env);
    const s2 = st.code && await stopName(st.code, ilDate(now));
    if (!s2) return finish('לא הצלחתי לשמור את התחנה', '', 'Q');
    await env.DB.prepare(`INSERT OR REPLACE INTO saved_stops (phone, slot, stop_code, label, ts) VALUES (?, ?, ?, ?, ?)`)
      .bind(phone, +K, st.code, `תחנה ${clean(s2.name)}`, Date.now()).run();
    log('save_key', st.code, true);
    return finish([`התחנה ${s2.name} נשמרה על מקש ${K}`, `מעכשיו הקישו ${K} וסולמית במקום מספר התחנה`], '', 'Q');
  }
  if (R === '1') return menu();
  if (R !== null) return bye();

  if (M === '4') { log('4', null, true); return finish(await myReports(phone, env, now.getTime())); }
  if (M === '9') return linkAccount(params, phone, env, now, finish);

  if (M === '5') {
    if (!realPhone(phone)) return finish('המספר שלכם חסוי, ולכן אי אפשר לשמור נסיעה קבועה');
    let trip = await env.DB.prepare(`SELECT * FROM trips WHERE phone = ?`).bind(phone).first();
    if (!trip) {
      const A = P('A'), B = P('B'), C = P('C'), D = P('D');
      if (A === null) return readLineAs('A', say('הגדרת נסיעה קבועה עם החלפה. אחרי ההגדרה תשמעו אותה בכל פעם שתקישו 5', 'הקישו את מספר הקו הראשון ובסיום סולמית'));
      if (B === null) return readStopAs('B', await stopPrompt('באיזו תחנה עולים? הקישו את מספר התחנה שעל השלט ובסיום סולמית', phone, env));
      if (C === null) return readStopAs('C', say('באיזו תחנה מחליפים לקו השני? הקישו את מספר התחנה שעל השלט ובסיום סולמית'));
      if (D === null) return readLineAs('D', say('הקישו את מספר הקו השני ובסיום סולמית'));
      const line1 = (A || '').replace(/\D/g, ''), line2 = (D || '').replace(/\D/g, '');
      const s1 = await resolveStop(B, phone, env), sT = await resolveStop(C === 'NONE' ? '' : C, phone, env);
      if (!line1 || !line2) return finish('לא נקלט מספר קו. נסו שוב');
      if (s1.err || sT.err) return finish(s1.err || sT.err);
      trip = { phone, line1, stop1: s1.code, transfer_stop: sT.code, line2, min_transfer: 3 };
      let r;
      try { r = await tripPlan(trip, now, env, ctx); } catch (e) { r = { ok: false, text: ['מאגר הנתונים של התחבורה הציבורית לא ענה כרגע. הנסיעה לא נשמרה, נסו שוב בעוד כמה דקות'] }; }
      if (!r.ok) return finish(r.text);
      await env.DB.prepare(`INSERT OR REPLACE INTO trips (phone, line1, stop1, transfer_stop, line2, min_transfer, ts) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(phone, line1, trip.stop1, trip.transfer_stop, line2, 3, Date.now()).run();
      log('5new', trip.stop1, true);
      return finish(['הנסיעה נשמרה', ...r.text], 'למחיקת הנסיעה ולהגדרת נסיעה אחרת הקישו 3');
    }
    let r;
    try { r = await tripPlan(trip, now, env, ctx); } catch (e) {
      console.log('trip error', e && (e.stack || e.message));
      r = { ok: false, text: ['מאגר הנתונים של התחבורה הציבורית לא ענה כרגע. נסו שוב בעוד כמה דקות'] };
    }
    log('5', trip.stop1, r.ok);
    return finish(r.text, 'למחיקת הנסיעה ולהגדרת נסיעה אחרת הקישו 3');
  }

  // 1 עד 3 צריכים תחנה
  if (S === null) return readStopAs('S', await stopPrompt('הקישו את מספר התחנה שעל שלט התחנה, ובסיום סולמית', phone, env));
  const rs = await resolveStop(S, phone, env);
  if (rs.err) return finish(rs.err);
  const code = rs.code;

  if (M === '3' && L === null) return readLineAs('L', say('הקישו את מספר הקו שלא עצר, ובסיום סולמית'));

  let result;
  try {
    if (M === '1') result = await arrivals(code, now, env, ctx);
    else if (M === '2') result = await changes(code, now);
    else if (M === '3') {
      const line = (L || '').replace(/\D/g, '');
      if (!line) return finish('לא נקלט מספר קו');
      const st = await stopName(code, ilDate(now));
      if (!st) result = { ok: false, text: [`לא מצאתי תחנה שמספרה ${code}`] };
      else {
        await env.DB.prepare(`INSERT INTO reports (phone, stop_code, stop_name, line, ts) VALUES (?, ?, ?, ?, ?)`)
          .bind(phone, code, st.name, line, now.getTime()).run();
        result = { ok: true, name: st.name, text: [
          `הדיווח על קו ${line} בתחנה ${st.name} נשמר`,
          `נתוני המיקום של האוטובוסים מגיעים באיחור של כעשר דקות`,
          `התקשרו שוב בעוד ${VERIFY_AFTER_MIN} דקות והקישו 4 כדי לשמוע אם האוטובוס עבר בלי לעצור, ואת מספר הרכב`] };
      }
    }
  } catch (e) {
    console.log('error', M, code, e && (e.stack || e.message));
    result = { ok: false, text: ['מאגר הנתונים של התחבורה הציבורית לא ענה כרגע. נסו שוב בעוד כמה דקות'] };
  }

  if (result.ok && result.name) {
    await env.DB.prepare(`INSERT OR REPLACE INTO favorites (phone, stop_code, stop_name, ts) VALUES (?, ?, ?, ?)`)
      .bind(phone, code, result.name, Date.now()).run();
  }
  log(M, code, result.ok);
  // הצעה לשמור על מקש מהיר: רק בזמני הגעה, למספר מזוהה, לתחנה שעוד לא שמורה
  let extra = '';
  if (M === '1' && result.ok && result.name && !rs.slot && realPhone(phone)) {
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM saved_stops WHERE phone = ? AND stop_code = ?`).bind(phone, code).first();
    if (!n?.n) extra = 'לשמירת התחנה על מקש מהיר הקישו 3';
  }
  return finish(result.text, extra);
}

// ---------- 9: חיבור לחשבון באתר ----------
async function linkAccount(params, phone, env, now, finish) {
  const C = params.get('C'), Y = params.get('Y');
  if (!realPhone(phone)) return finish('המספר שלכם חסוי, ולכן אי אפשר לחבר אותו לחשבון');
  if (C === null) return reply(`read=${say('לחיבור לחשבון באתר הקישו את הקוד בן שש הספרות שמופיע באתר, ובסיום סולמית',
    'לשמיעה מי מנהל את המספר שלכם הקישו 0 וסולמית')}=C,no,6,1,20,Digits,yes,no,,,2,Ok,NONE,,no`);
  if (C === 'NONE') return finish('לא נקלט קוד');

  if (C === '0') {
    const { results } = await env.DB.prepare(
      `SELECT a.display_name, p.verified_ts FROM account_phones p JOIN accounts a ON a.id = p.account_id WHERE p.phone = ? ORDER BY p.verified_ts`).bind(phone).all();
    if (!results.length) return finish('המספר שלכם לא מחובר לאף חשבון באתר');
    if (Y === null) return readKey('Y', say(results.map(r => `המספר שלכם מנוהל על ידי החשבון של ${r.display_name || 'משתמש בלי שם'}, מאז ${hebDate(r.verified_ts)}`),
      'לניתוק המספר מכל החשבונות הקישו 9', 'לחזרה לתפריט הקישו 1'), '19', 10);
    if (Y === '9') {
      await env.DB.prepare(`DELETE FROM account_phones WHERE phone = ?`).bind(phone).run();
      return finish('המספר נותק מכל החשבונות. ההגדרות שלכם בטלפון נשארו', '', 'Q');
    }
    return reply(`go_to_folder=${SELF}`);
  }

  const code = C.replace(/\D/g, '');
  const row = await env.DB.prepare(`SELECT rowid AS rid, * FROM codes WHERE code = ? AND used_ts IS NULL AND expires_ts > ?`).bind(code, now.getTime()).first();
  if (!row) return finish('הקוד לא נמצא, או שעבר זמנו. צרו קוד חדש באתר ונסו שוב');
  if (row.phone_expected !== phone) return finish('הקוד הזה נוצר עבור מספר טלפון אחר. התקשרו מהמספר שהקלדתם באתר');

  if (row.purpose === 'login') {
    await env.DB.prepare(`UPDATE codes SET used_ts = ? WHERE rowid = ?`).bind(now.getTime(), row.rid).run();
    return finish(['הכניסה לאתר אושרה', 'חזרו למחשב ולחצו על המשך'], '', 'Q');
  }
  // purpose = link: מקריאים את שם בעל החשבון ומבקשים אישור
  const acc = await env.DB.prepare(`SELECT display_name FROM accounts WHERE id = ?`).bind(row.account_id).first();
  if (Y === null) return readKey('Y', say(`המספר שלכם יחובר לחשבון של ${acc?.display_name || 'משתמש בלי שם'} באתר`,
    'החשבון יוכל לשמור לכם תחנות ונסיעה קבועה, ולראות את הדיווחים שלכם', 'לאישור הקישו 1', 'לביטול הקישו 2'), '12', 10);
  if (Y !== '1') return finish('החיבור בוטל', '', 'Q');
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM account_phones WHERE phone = ?`).bind(phone).first();
  if ((n?.n || 0) >= 3) return finish('המספר שלכם כבר מחובר לשלושה חשבונות. אפשר לנתק בהקשה 9 ואחר כך 0', '', 'Q');
  await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO account_phones (account_id, phone, label, verified_ts) VALUES (?, ?, ?, ?)`)
      .bind(row.account_id, phone, row.label || '', now.getTime()),
    env.DB.prepare(`UPDATE codes SET used_ts = ? WHERE rowid = ?`).bind(now.getTime(), row.rid),
  ]);
  return finish([`המספר חובר לחשבון של ${acc?.display_name || 'משתמש בלי שם'}`, 'בכל עת אפשר לשמוע מי מנהל את המספר, ולנתק, בהקשה 9 ואחר כך 0'], '', 'Q');
}

// תאריך עברי, למשל "ט״ו כסלו"
function hebDate(ts) {
  try {
    return new Intl.DateTimeFormat('he-IL-u-ca-hebrew', { day: 'numeric', month: 'long', timeZone: TZ }).format(new Date(ts));
  } catch (e) { return ilDate(new Date(ts)); }
}
