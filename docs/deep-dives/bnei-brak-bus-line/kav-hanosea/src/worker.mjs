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

// =====================================================================
// האתר: HTML פשוט שנוצר בשרת, בלי סקריפטים ובלי תוכן חיצוני, כדי שייפתח גם בדפדפן מסונן ויודפס יפה
// =====================================================================
const LINE_NUMBER = '073-371-2779';
const LABELS = ['תחנת הבית', 'תחנת הישיבה', 'תחנת הכולל', 'תחנת העבודה', 'תחנת בית הכנסת', 'תחנת הילדים'];
// גם מחליף '' (כך כתובים ראשי תיבות במאגר) בגרשיים
const esc = s => String(s ?? '').replace(/''/g, '״').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const maskPhone = p => '•••••' + String(p).slice(-3);
const normPhone = s => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('972')) d = '0' + d.slice(3); return /^0\d{8,9}$/.test(d) ? d : null; };
const digits = (s, max) => String(s || '').replace(/\D/g, '').slice(0, max);

const CSS = `
*{box-sizing:border-box}body{font-family:Arial,"Noto Sans Hebrew",sans-serif;margin:0;background:#f4f5f7;color:#1d2330;line-height:1.55;font-size:17px}
header{background:#123a63;color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
header a{color:#fff;text-decoration:none}header .brand{font-size:21px;font-weight:bold}header nav a{margin-inline-start:14px;font-size:15px}
main{max-width:860px;margin:0 auto;padding:18px}
.card{background:#fff;border:1px solid #dde1e7;border-radius:8px;padding:16px 18px;margin:0 0 16px}
h1{font-size:24px;margin:4px 0 12px}h2{font-size:19px;margin:0 0 10px}
.big{font-size:40px;letter-spacing:6px;font-weight:bold;direction:ltr;text-align:center;background:#eef4fb;border-radius:8px;padding:10px}
.phone{font-size:26px;font-weight:bold;direction:ltr;display:inline-block}
input,select{font:inherit;padding:7px 9px;border:1px solid #b9c0cc;border-radius:6px;background:#fff}input[type=text],input[type=tel]{width:11em}
button,.btn{font:inherit;background:#1f6fb5;color:#fff;border:0;border-radius:6px;padding:8px 16px;cursor:pointer;text-decoration:none;display:inline-block}
button.light,.btn.light{background:#e7ebf1;color:#1d2330}button.danger{background:#b3261e}
table{border-collapse:collapse;width:100%}td,th{padding:7px 6px;border-bottom:1px solid #e3e6eb;text-align:right;vertical-align:top}th{font-size:14px;color:#566074}
.muted{color:#5b6578;font-size:14px}.ok{color:#1b7a36}.bad{color:#b3261e}.warn{color:#9a5b00}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:6px 0}
.pill{display:inline-block;background:#eef4fb;border-radius:12px;padding:1px 10px;margin:2px;font-size:15px}
footer{max-width:860px;margin:0 auto;padding:10px 18px 30px;color:#5b6578;font-size:13px}
.letter{background:#fff;padding:30px 40px;border:1px solid #ccc;max-width:720px;margin:0 auto;font-size:16px}
.sheet{background:#fff;border:2px solid #123a63;border-radius:6px;padding:18px 22px;margin:0 0 18px;page-break-inside:avoid}
.sheet h2{font-size:26px}.sheet .call{font-size:20px;background:#123a63;color:#fff;padding:8px 12px;border-radius:6px;margin-top:10px}
@media print{header,footer,.noprint{display:none!important}body{background:#fff}main{padding:0;max-width:none}.card{border:0;padding:0}.letter{border:0;padding:0}}
`;

function page(title, body, { status = 200, headers = {}, user = null } = {}) {
  const nav = user
    ? `<nav><a href="?p=home">החשבון שלי</a><a href="?p=stop">חיפוש תחנה</a><a href="?p=logout">יציאה</a></nav>`
    : `<nav><a href="?p=stop">חיפוש תחנה</a><a href="?p=login">כניסה</a></nav>`;
  const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · קו הנוסע</title><style>${CSS}</style></head><body>
<header><a class="brand" href="?p=home">קו הנוסע · בני ברק</a>${nav}</header>
<main>${body}</main>
<footer>קו הנוסע: <b>${LINE_NUMBER}</b>, מכל טלפון, גם כשר. הנתונים: לוח הזמנים הרשמי ומיקומי האוטובוסים, דרך המאגר הפתוח של הסדנא לידע ציבורי. נתוני המיקום מגיעים באיחור של כעשר דקות. · <a href="?p=privacy">פרטיות</a></footer>
</body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers } });
}
const redirect = (to, headers = {}) => new Response(null, { status: 303, headers: { location: to, 'cache-control': 'no-store', ...headers } });

function cookies(request) {
  const out = {};
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
const cookie = (url, name, value, maxAge) => `${name}=${encodeURIComponent(value)}; Path=${url.pathname}; Max-Age=${maxAge}; HttpOnly${url.protocol === 'https:' ? '; Secure' : ''}; SameSite=Lax`;
function randomToken(bytes = 24) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
}
function randomCode() {
  const a = crypto.getRandomValues(new Uint32Array(1));
  return String(100000 + (a[0] % 900000));
}
async function sha256(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function currentUser(request, env) {
  const sid = cookies(request).sid;
  if (!sid) return null;
  const row = await env.DB.prepare(`SELECT a.* FROM sessions s JOIN accounts a ON a.id = s.account_id WHERE s.token_hash = ? AND s.expires_ts > ?`)
    .bind(await sha256(sid), Date.now()).first();
  return row || null;
}
// קוד בן שש ספרות שלא נמצא כרגע בשימוש
async function newCode(env, fields) {
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    const clash = await env.DB.prepare(`SELECT 1 FROM codes WHERE code = ? AND used_ts IS NULL AND expires_ts > ?`).bind(code, Date.now()).first();
    if (clash) continue;
    const webToken = randomToken();
    await env.DB.prepare(`INSERT INTO codes (code, purpose, account_id, phone_expected, label, web_token, expires_ts, created_ts) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(code, fields.purpose, fields.account_id ?? null, fields.phone, fields.label ?? null, webToken, Date.now() + 30 * 60000, Date.now()).run();
    return { code, webToken };
  }
  throw new Error('no free code');
}
async function tooManyCodes(env, phone) {
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM codes WHERE phone_expected = ? AND created_ts > ?`).bind(phone, Date.now() - 3600e3).first();
  return (n?.n || 0) >= 5;
}
async function ownedPhone(env, user, id) {
  if (!user) return null;
  return env.DB.prepare(`SELECT * FROM account_phones WHERE id = ? AND account_id = ?`).bind(+id || 0, user.id).first();
}
const callBox = (code, phone) => `<div class="card"><h2>מאשרים בשיחה מהטלפון</h2>
<ol><li>התקשרו <b>מהמספר ${esc(maskPhone(phone))}</b> לקו הנוסע: <span class="phone">${LINE_NUMBER}</span></li>
<li>בתפריט הקישו <b>9</b></li><li>הקישו את הקוד ואחריו סולמית:</li></ol>
<div class="big">${esc(code)}</div><p class="muted">הקוד בתוקף 30 דקות. בלי SMS: האישור הוא השיחה עצמה, ורק מהמספר הזה.</p></div>`;

async function web(request, env, ctx, url) {
  const p = url.searchParams.get('p') || 'home';
  const user = await currentUser(request, env);
  const form = request.method === 'POST' ? await request.formData() : null;
  const f = k => (form ? String(form.get(k) ?? '') : '');
  const now = new Date();

  switch (p) {
    case 'home': {
      if (!user) return page('ברוכים הבאים', landing(), { user });
      return accountHome(env, user);
    }

    case 'login': {
      if (user) return redirect('?p=home');
      if (!form) return page('כניסה', `<div class="card"><h1>כניסה לאתר</h1>
<p>אין סיסמה ואין SMS. מקלידים מספר טלפון, ומאשרים בשיחה קצרה מאותו מספר לקו הנוסע.</p>
<form method="post" action="?p=login" class="row"><label>מספר טלפון <input type="tel" name="phone" required inputmode="numeric" autocomplete="tel"></label><button>קבלת קוד</button></form>
<p class="muted">מי שנכנס בפעם הראשונה מקבל חשבון חדש, והמספר הזה מחובר אליו. אחר כך אפשר להוסיף לחשבון את הטלפונים של ההורים או של הסבים.</p></div>`, { user });
      const phone = normPhone(f('phone'));
      if (!phone) return page('כניסה', `<div class="card"><p class="bad">מספר הטלפון לא תקין.</p><a class="btn" href="?p=login">חזרה</a></div>`, { user });
      if (await tooManyCodes(env, phone)) return page('כניסה', `<div class="card"><p class="bad">נוצרו יותר מדי קודים למספר הזה בשעה האחרונה. נסו שוב מאוחר יותר.</p></div>`, { user });
      const { code, webToken } = await newCode(env, { purpose: 'login', phone });
      return page('כניסה', callBox(code, phone) + `<form method="get" class="card"><input type="hidden" name="p" value="wait"><button>התקשרתי, המשך</button></form>`,
        { user, headers: { 'set-cookie': cookie(url, 'pl', webToken, 1800) } });
    }

    case 'wait': {
      const tok = cookies(request).pl;
      const row = tok && await env.DB.prepare(`SELECT * FROM codes WHERE web_token = ? AND purpose = 'login'`).bind(tok).first();
      if (!row) return redirect('?p=login');
      if (!row.used_ts) {
        if (row.expires_ts < Date.now()) return page('כניסה', `<div class="card"><p class="bad">הקוד פג. <a href="?p=login">צרו קוד חדש</a>.</p></div>`);
        return page('ממתינים לשיחה', `<div class="card"><p class="warn">עוד לא התקבל אישור מהטלפון.</p></div>` + callBox(row.code, row.phone_expected) +
          `<form method="get" class="card"><input type="hidden" name="p" value="wait"><button>התקשרתי, המשך</button></form>`);
      }
      // הטלפון אישר: חשבון קיים של המספר, או חשבון חדש
      let acc = await env.DB.prepare(`SELECT account_id FROM account_phones WHERE phone = ? ORDER BY verified_ts LIMIT 1`).bind(row.phone_expected).first();
      let accountId = acc?.account_id;
      if (!accountId) {
        const ins = await env.DB.prepare(`INSERT INTO accounts (display_name, created_ts) VALUES (NULL, ?) RETURNING id`).bind(Date.now()).first();
        accountId = ins.id;
        await env.DB.prepare(`INSERT INTO account_phones (account_id, phone, label, verified_ts) VALUES (?, ?, ?, ?)`).bind(accountId, row.phone_expected, 'הטלפון שלי', row.used_ts).run();
      }
      await env.DB.prepare(`UPDATE codes SET web_token = NULL WHERE rowid = (SELECT rowid FROM codes WHERE web_token = ?)`).bind(tok).run();
      const sid = randomToken(32);
      await env.DB.prepare(`INSERT INTO sessions (token_hash, account_id, expires_ts) VALUES (?, ?, ?)`).bind(await sha256(sid), accountId, Date.now() + 30 * 864e5).run();
      const h = new Headers({ location: '?p=home', 'cache-control': 'no-store' });
      h.append('set-cookie', cookie(url, 'sid', sid, 30 * 86400));
      h.append('set-cookie', cookie(url, 'pl', '', 0));
      return new Response(null, { status: 303, headers: h });
    }

    case 'logout': {
      const sid = cookies(request).sid;
      if (sid) await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(await sha256(sid)).run();
      return redirect('?p=home', { 'set-cookie': cookie(url, 'sid', '', 0) });
    }

    case 'name': {
      if (!user || !form) return redirect('?p=home');
      // השם מוקרא בקו, ולכן רק אותיות, רווחים ומירכאות
      const name = f('name').replace(/[^\p{L} '"״׳]/gu, '').trim().slice(0, 30);
      if (name) await env.DB.prepare(`UPDATE accounts SET display_name = ? WHERE id = ?`).bind(name, user.id).run();
      return redirect('?p=home');
    }

    case 'addphone': {
      if (!user || !form) return redirect('?p=home');
      const phone = normPhone(f('phone'));
      const label = f('label').replace(/[<>]/g, '').trim().slice(0, 20) || 'טלפון';
      if (!phone) return page('הוספת טלפון', `<div class="card"><p class="bad">מספר הטלפון לא תקין.</p><a class="btn" href="?p=home">חזרה</a></div>`, { user });
      if (!user.display_name) return page('הוספת טלפון', `<div class="card"><p class="bad">קודם כתבו את השם שלכם. הוא יוקרא בטלפון לפני האישור.</p><a class="btn" href="?p=home">חזרה</a></div>`, { user });
      if (await tooManyCodes(env, phone)) return page('הוספת טלפון', `<div class="card"><p class="bad">נוצרו יותר מדי קודים למספר הזה בשעה האחרונה.</p></div>`, { user });
      const { code } = await newCode(env, { purpose: 'link', phone, account_id: user.id, label });
      return page('הוספת טלפון', `<div class="card"><h1>הוספת ${esc(label)}</h1><p>כדי שאף אחד לא ינהל טלפון של אדם אחר, המספר מתחבר רק אחרי אישור בשיחה ממנו.
בשיחה יוקרא השם <b>${esc(user.display_name)}</b>, ובעל הטלפון יאשר במקש 1.</p></div>` + callBox(code, phone) + `<p><a class="btn" href="?p=home">סיימתי, חזרה לחשבון</a></p>`, { user });
    }

    case 'phone': {
      const ph = await ownedPhone(env, user, url.searchParams.get('n'));
      if (!ph) return redirect('?p=home');
      return phonePage(env, user, ph, now, url.searchParams.get('m'));
    }

    case 'keys': {
      const ph = form && await ownedPhone(env, user, f('n'));
      if (!ph) return redirect('?p=home');
      const stmts = [], errors = [];
      for (let slot = 1; slot <= 5; slot++) {
        const code = digits(f('s' + slot), 5);
        if (!code) { stmts.push(env.DB.prepare(`DELETE FROM saved_stops WHERE phone = ? AND slot = ?`).bind(ph.phone, slot)); continue; }
        const st = await stopName(code, ilDate(now)).catch(() => null);
        if (!st) { errors.push(`מקש ${slot}: לא נמצאה תחנה ${code}`); continue; }
        let label = f('l' + slot);
        if (!LABELS.includes(label)) label = `תחנה ${clean(st.name)}`;
        stmts.push(env.DB.prepare(`INSERT OR REPLACE INTO saved_stops (phone, slot, stop_code, label, ts) VALUES (?, ?, ?, ?, ?)`).bind(ph.phone, slot, code, label, Date.now()));
      }
      if (stmts.length) await env.DB.batch(stmts);
      return redirect(`?p=phone&n=${ph.id}&m=${encodeURIComponent(errors.length ? errors.join(' · ') : 'המקשים נשמרו')}`);
    }

    case 'trip': {
      const ph = form && await ownedPhone(env, user, f('n'));
      if (!ph) return redirect('?p=home');
      if (f('del')) {
        await env.DB.prepare(`DELETE FROM trips WHERE phone = ?`).bind(ph.phone).run();
        return redirect(`?p=phone&n=${ph.id}&m=${encodeURIComponent('הנסיעה נמחקה')}`);
      }
      const t = { line1: digits(f('line1'), 3), stop1: digits(f('stop1'), 5), transfer_stop: digits(f('transfer'), 5), line2: digits(f('line2'), 3),
        min_transfer: Math.min(15, Math.max(1, +digits(f('min'), 2) || 3)) };
      if (!t.line1 || !t.stop1 || !t.transfer_stop || !t.line2) return redirect(`?p=phone&n=${ph.id}&m=${encodeURIComponent('יש למלא את כל השדות של הנסיעה')}`);
      await env.DB.prepare(`INSERT OR REPLACE INTO trips (phone, line1, stop1, transfer_stop, line2, min_transfer, ts) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .bind(ph.phone, t.line1, t.stop1, t.transfer_stop, t.line2, t.min_transfer, Date.now()).run();
      return redirect(`?p=phone&n=${ph.id}&m=${encodeURIComponent('הנסיעה נשמרה. בטלפון מקישים 5 כדי לשמוע אותה')}`);
    }

    case 'unlink': {
      const ph = form && await ownedPhone(env, user, f('n'));
      if (ph) await env.DB.prepare(`DELETE FROM account_phones WHERE id = ?`).bind(ph.id).run();
      return redirect('?p=home');
    }

    case 'letter': {
      if (!user) return redirect('?p=login');
      const rep = await env.DB.prepare(`SELECT r.* FROM reports r JOIN account_phones p ON p.phone = r.phone WHERE r.id = ? AND p.account_id = ?`)
        .bind(+url.searchParams.get('r') || 0, user.id).first();
      if (!rep) return redirect('?p=home');
      return letterPage(rep, user);
    }

    case 'stop': return stopPage(env, ctx, user, url, now);
    case 'board': return boardPage(env, ctx, user, url, now);
    case 'privacy': return page('פרטיות', privacyText(), { user });
    default: return redirect('?p=home');
  }
}

function landing() {
  return `<div class="card"><h1>זמני אוטובוסים בבני ברק, מכל טלפון</h1>
<p>מתקשרים ל־<span class="phone">${LINE_NUMBER}</span> ושומעים מתי האוטובוס מגיע לתחנה, מה השתנה היום בקווים, ואם אוטובוס עבר בלי לעצור: בדיקה מול נתוני המיקום, עם מספר הרכב לתלונה.</p>
<p>הקו עובד לבד, גם בטלפון כשר. האתר הוא תוספת לבני משפחה, לגבאים ולמשגיחים:</p>
<ul><li>להגדיר להורים תחנות על מקשים מהירים ונסיעה קבועה עם החלפה, בלי שיצטרכו לזכור מספרים</li>
<li>לראות את הדיווחים שלהם ולהדפיס מכתב תלונה מוכן</li>
<li>להדפיס דף ללוח המודעות בבית הכנסת, עם הקווים, השינויים והאמינות בתחנות הקרובות</li></ul>
<p><a class="btn" href="?p=login">כניסה בעזרת הטלפון</a> <a class="btn light" href="?p=stop">חיפוש תחנה, בלי כניסה</a></p></div>
<div class="card"><h2>מה מקישים בקו</h2><table>
<tr><td><b>1</b></td><td>זמני האוטובוסים בתחנה: לפי הלוח, והערכה לפי מיקום האוטובוס או האיחור של האוטובוס הקודם</td></tr>
<tr><td><b>2</b></td><td>מה השתנה היום בתחנה לעומת אותו יום בשבוע שעבר</td></tr>
<tr><td><b>3</b></td><td>אוטובוס עבר בלי לעצור: הדיווח נשמר</td></tr>
<tr><td><b>4</b></td><td>תוצאות הבדיקה של הדיווחים, עם שעה ומספר רכב</td></tr>
<tr><td><b>5</b></td><td>הנסיעה הקבועה עם החלפה: מתי לצאת, מתי תגיעו לתחנת ההחלפה, ומתי יוצא הקו השני</td></tr>
<tr><td><b>9</b></td><td>חיבור לחשבון באתר, ושמיעה מי מנהל את המספר</td></tr></table>
<p class="muted">מספר התחנה כתוב על השלט בתחנה. אחרי שמיעת זמני ההגעה אפשר לשמור את התחנה על מקש מהיר מ־1 עד 5.</p></div>`;
}

async function accountHome(env, user) {
  const { results: phones } = await env.DB.prepare(`SELECT * FROM account_phones WHERE account_id = ? ORDER BY verified_ts`).bind(user.id).all();
  const nameForm = `<form method="post" action="?p=name" class="row"><label>השם שלכם, כפי שיוקרא בטלפון: <input type="text" name="name" value="${esc(user.display_name || '')}" maxlength="30" required></label><button>שמירה</button></form>`;
  const rows = [];
  for (const ph of phones) {
    const [k, t, r] = await Promise.all([
      env.DB.prepare(`SELECT COUNT(*) AS n FROM saved_stops WHERE phone = ?`).bind(ph.phone).first(),
      env.DB.prepare(`SELECT line1, line2 FROM trips WHERE phone = ?`).bind(ph.phone).first(),
      env.DB.prepare(`SELECT COUNT(*) AS n FROM reports WHERE phone = ?`).bind(ph.phone).first(),
    ]);
    rows.push(`<tr><td><b>${esc(ph.label || 'טלפון')}</b><br><span class="muted" dir="ltr">${esc(maskPhone(ph.phone))}</span></td>
<td>${k.n} מקשים מהירים</td><td>${t ? `קו ${esc(t.line1)} ואחריו ${esc(t.line2)}` : 'אין נסיעה קבועה'}</td><td>${r.n} דיווחים</td>
<td><a class="btn" href="?p=phone&n=${ph.id}">ניהול</a></td></tr>`);
  }
  return page('החשבון שלי', `<div class="card"><h1>שלום${user.display_name ? ' ' + esc(user.display_name) : ''}</h1>${nameForm}</div>
<div class="card"><h2>הטלפונים שאתם מנהלים</h2><table>${rows.join('') || '<tr><td>אין עדיין טלפונים</td></tr>'}</table></div>
<div class="card"><h2>הוספת טלפון</h2><p>למשל הטלפון של אבא, או הטלפון הקווי בבית של סבא וסבתא. עד שלושה חשבונות לכל מספר.</p>
<form method="post" action="?p=addphone" class="row"><label>מספר <input type="tel" name="phone" required inputmode="numeric"></label>
<label>שם <input type="text" name="label" placeholder="אבא" maxlength="20"></label><button>קבלת קוד לאישור</button></form></div>
<div class="card"><h2>דף ללוח המודעות</h2><form method="get" class="row"><input type="hidden" name="p" value="board">
<label>מספרי תחנות, מופרדים בפסיק <input type="text" name="c" placeholder="4239,4240" required></label><button>יצירת דף להדפסה</button></form></div>`, { user });
}

async function phonePage(env, user, ph, now, msg) {
  const [{ results: keys }, trip, { results: reps }] = await Promise.all([
    env.DB.prepare(`SELECT * FROM saved_stops WHERE phone = ? ORDER BY slot`).bind(ph.phone).all(),
    env.DB.prepare(`SELECT * FROM trips WHERE phone = ?`).bind(ph.phone).first(),
    env.DB.prepare(`SELECT * FROM reports WHERE phone = ? ORDER BY ts DESC LIMIT 30`).bind(ph.phone).all(),
  ]);
  // בדיקת דיווחים שממתינים (עד שלושה בכל צפייה, כי המאגר איטי)
  let checked = 0;
  for (let i = 0; i < reps.length && checked < 3; i++) {
    if (reps[i].status !== 'pending' || now - reps[i].ts < VERIFY_AFTER_MIN * 60000) continue;
    checked++;
    try { reps[i] = await checkReport(reps[i], env, now.getTime()); } catch (e) { /* בפעם הבאה */ }
  }
  const byslot = Object.fromEntries(keys.map(k => [k.slot, k]));
  const keyRows = [1, 2, 3, 4, 5].map(n => {
    const k = byslot[n];
    const opts = [`<option value="">לפי שם התחנה</option>`, ...LABELS.map(l => `<option${k?.label === l ? ' selected' : ''}>${esc(l)}</option>`)].join('');
    return `<tr><td><b>${n}</b></td><td><input type="text" name="s${n}" value="${esc(k?.stop_code || '')}" inputmode="numeric" placeholder="מספר תחנה"></td>
<td><select name="l${n}">${opts}</select></td><td class="muted">${k ? esc(k.label) : ''}</td></tr>`;
  }).join('');
  const statusText = r => ({ pending: now - r.ts < VERIFY_AFTER_MIN * 60000 ? 'ממתין לנתונים' : 'ממתין לבדיקה', passed: 'עבר ולא נקלטה עצירה', stopped: 'נקלטה עצירה',
    not_arrived: 'לא עבר אוטובוס', no_data: 'אין נתוני מיקום', no_line: 'הקו לא אמור היה לעבור', no_stop: 'תחנה לא נמצאה' }[r.status] || r.status);
  const repRows = reps.map(r => `<tr><td>${esc(ilDate(new Date(r.ts)))} ${esc(ilHM(new Date(r.ts)))}</td><td>קו ${esc(r.line)}</td><td>${esc(r.stop_name)}</td>
<td class="${['passed', 'not_arrived'].includes(r.status) ? 'bad' : r.status === 'stopped' ? 'ok' : 'muted'}">${esc(statusText(r))}${r.vehicle ? `<br><span class="muted">רכב ${esc(r.vehicle)}</span>` : ''}</td>
<td>${['passed', 'not_arrived', 'no_data'].includes(r.status) ? `<a class="btn light" href="?p=letter&r=${r.id}">מכתב תלונה</a>` : ''}</td></tr>`).join('');
  return page(ph.label || 'טלפון', `${msg ? `<div class="card ok">${esc(msg)}</div>` : ''}
<div class="card"><h1>${esc(ph.label || 'טלפון')} <span class="muted" dir="ltr">${esc(maskPhone(ph.phone))}</span></h1>
<p class="muted">כל מה שמוגדר כאן אפשר להגדיר גם בטלפון עצמו. בעל הטלפון שומע בכל עת מי מנהל אותו (מקש 9 ואחר כך 0), ויכול לנתק.</p></div>
<div class="card"><h2>מקשים מהירים</h2><p>בשיחה, במקום מספר התחנה, מקישים ספרה אחת וסולמית. השם שנבחר הוא מה שיוקרא: "לתחנת הבית הקישו 1 וסולמית".</p>
<form method="post" action="?p=keys"><input type="hidden" name="n" value="${ph.id}"><table><tr><th>מקש</th><th>מספר תחנה</th><th>שם להקראה</th><th>עכשיו</th></tr>${keyRows}</table>
<p><button>שמירת המקשים</button> <span class="muted">מחיקת מספר התחנה מוחקת את המקש.</span></p></form></div>
<div class="card"><h2>נסיעה קבועה עם החלפה (מקש 5)</h2>
<p>בשיחה שומעים: מתי יוצא הקו הראשון, מתי מגיעים לתחנת ההחלפה, ומתי יוצא הקו השני אחרי זה.</p>
<form method="post" action="?p=trip"><input type="hidden" name="n" value="${ph.id}">
<div class="row"><label>קו ראשון <input type="text" name="line1" value="${esc(trip?.line1 || '')}" inputmode="numeric" style="width:5em"></label>
<label>תחנת עלייה <input type="text" name="stop1" value="${esc(trip?.stop1 || '')}" inputmode="numeric" style="width:7em"></label></div>
<div class="row"><label>תחנת החלפה <input type="text" name="transfer" value="${esc(trip?.transfer_stop || '')}" inputmode="numeric" style="width:7em"></label>
<label>קו שני <input type="text" name="line2" value="${esc(trip?.line2 || '')}" inputmode="numeric" style="width:5em"></label>
<label>זמן מינימלי להחלפה <input type="text" name="min" value="${esc(trip?.min_transfer || 3)}" inputmode="numeric" style="width:4em"> דקות</label></div>
<p><button>שמירת הנסיעה</button> ${trip ? '<button class="light" name="del" value="1">מחיקת הנסיעה</button>' : ''}</p></form>
${trip ? `<p><a class="btn light" href="?p=stop&c=${esc(trip.stop1)}">זמנים עכשיו בתחנת העלייה</a> <a class="btn light" href="?p=stop&c=${esc(trip.transfer_stop)}">בתחנת ההחלפה</a></p>` : ''}</div>
<div class="card"><h2>דיווחים "לא עצר"</h2><table><tr><th>מתי</th><th>קו</th><th>תחנה</th><th>תוצאת הבדיקה</th><th></th></tr>${repRows || '<tr><td colspan="5">אין דיווחים</td></tr>'}</table>
<p class="muted">מדווחים בטלפון במקש 3. הבדיקה מול נתוני המיקום אפשרית כ־12 דקות אחרי הדיווח.</p></div>
<form method="post" action="?p=unlink" class="card noprint"><input type="hidden" name="n" value="${ph.id}"><button class="danger">הסרת הטלפון מהחשבון שלי</button>
<span class="muted"> ההגדרות בטלפון נשארות.</span></form>`, { user });
}

function letterPage(rep, user) {
  const when = new Date(rep.ts);
  const date = `${hebDate(rep.ts)} (${ilDate(when).split('-').reverse().join('.')})`;
  const what = {
    passed: `לפי נתוני המיקום של משרד התחבורה, אוטובוס של הקו עבר בתחנה בסביבות השעה ${esc(rep.pass_time)}, ולא נקלטה עצירה בתחנה.${rep.vehicle ? ` מספר הרכב לפי הנתונים: ${esc(rep.vehicle)}.` : ''}`,
    not_arrived: 'לפי נתוני המיקום של משרד התחבורה, אוטובוס של הקו לא עבר בתחנה ב־45 הדקות שלפני הדיווח, אף שלפי לוח הזמנים היה אמור לעבור.',
    no_data: 'לפי לוח הזמנים הקו היה אמור לעבור בתחנה, אך לא נמצאו נתוני מיקום לנסיעה. ייתכן שהנסיעה לא יצאה.',
  }[rep.status] || esc(rep.verdict || '');
  return page('מכתב תלונה', `<p class="noprint"><a class="btn" href="javascript:print()">הדפסה</a> <a class="btn light" href="?p=home">חזרה</a></p>
<div class="letter"><p>${esc(date)}</p><p>לכבוד<br>הרשות הארצית לתחבורה ציבורית, משרד התחבורה<br>מוקד פניות הציבור</p>
<p><b>הנדון: אוטובוס של קו ${esc(rep.line)} לא עצר בתחנה ${esc(rep.stop_name)} (מספר ${esc(rep.stop_code)})</b></p>
<p>ביום ${esc(date)}, בשעה ${esc(ilHM(when))}, המתנתי בתחנה ${esc(rep.stop_name)} (מספר תחנה ${esc(rep.stop_code)}) לאוטובוס של קו ${esc(rep.line)}.</p>
<p>${what}</p>
<p>הדיווח נרשם בזמן אמת בשיחה מהטלפון שלי לקו הנוסע, והבדיקה נעשתה מול נתוני המיקום הפתוחים של משרד התחבורה (דרך המאגר של הסדנא לידע ציבורי).
נתוני המיקום נדגמים בערך פעם בדקה, ולכן אני מבקש לבדוק את הנסיעה בנתונים המלאים שבידי המשרד והמפעיל, ולהשיב לי על תוצאות הבדיקה.</p>
<p>בכבוד רב,<br><br>שם: ______________________ &nbsp; טלפון: ______________________</p>
<p class="muted">אפשר להגיש בטלפון במוקד ‎*8787, או בטופס המקוון של הרשות הארצית לתחבורה ציבורית באתר gov.il.</p></div>`, { user });
}

// נתונים לדף תחנה: לוח היום, שינויים מהשבוע שעבר, אמינות לפי קו
async function stopSummary(code, env, ctx, now, withLive) {
  const date = ilDate(now);
  const day = await todayWithGaps(code, date, ctx);
  if (!day) return null;
  const [arr, chg, rel] = await Promise.all([
    withLive ? arrivals(code, now, env, ctx).catch(() => null) : null,
    changes(code, now).catch(() => null),
    Promise.race([reliability(code, date, env, ctx), new Promise(r => setTimeout(() => r(null), 12000))]),
  ]);
  const lines = {};
  for (const r of day.rides) {
    const x = (lines[r.line] ??= { line: r.line, dest: r.dest, n: 0, first: r.t, last: r.t, prev: r.prev });
    x.n++; x.first = Math.min(x.first, r.t); x.last = Math.max(x.last, r.t);
  }
  for (const [line, hours] of Object.entries(rel || {})) {
    if (!lines[line]) continue;
    let p = 0, s = 0;
    for (const h of Object.values(hours)) { p += h.p; s += h.s; }
    if (p >= 5) lines[line].rel = Math.round(100 * s / p);
  }
  const sorted = Object.values(lines).sort((a, b) => (parseInt(a.line) || 999) - (parseInt(b.line) || 999) || String(a.line).localeCompare(b.line));
  return { name: day.name, code, lines: sorted, arr, chg, relReady: !!rel };
}
const relCell = x => x.rel === undefined ? '<span class="muted">—</span>' : `<span class="${x.rel >= 95 ? 'ok' : x.rel >= 85 ? 'warn' : 'bad'}">${x.rel}%</span>`;

async function stopPage(env, ctx, user, url, now) {
  const code = digits(url.searchParams.get('c'), 5);
  const search = `<form method="get" class="card row noprint"><input type="hidden" name="p" value="stop"><label>מספר תחנה (כתוב על השלט) <input type="text" name="c" value="${esc(code)}" inputmode="numeric" required></label><button>הצגה</button></form>`;
  if (!code) return page('חיפוש תחנה', search, { user });
  let s;
  try { s = await stopSummary(code, env, ctx, now, true); } catch (e) {
    return page('תחנה', search + `<div class="card bad">המאגר של התחבורה הציבורית לא ענה כרגע. רעננו את הדף בעוד דקה.</div>`, { user });
  }
  if (!s) return page('תחנה', search + `<div class="card bad">לא נמצאה תחנה שמספרה ${esc(code)}.</div>`, { user });
  const arr = s.arr?.rows?.length ? `<table><tr><th>קו</th><th>לכיוון</th><th>לפי הלוח</th><th>הערכה</th></tr>${s.arr.rows.map(r => `<tr><td><b>${esc(r.line)}</b></td><td>${esc(r.dest)}${r.prev ? ' <span class="muted">(לפי לוח השבוע שעבר)</span>' : ''}</td>
<td>${esc(ilHM(new Date(r.t)))}</td><td>${r.passed ? '<span class="muted">כבר עבר</span>' : r.est !== null && r.est !== undefined ? `בעוד כ־${r.est} דק׳` : ''}<br><span class="muted">${esc(r.note || '')}</span>${r.warn ? `<br><span class="warn">${esc(r.warn)}</span>` : ''}</td></tr>`).join('')}</table>`
    : `<p>${esc((s.arr?.text || ['אין נתונים כרגע']).slice(-1)[0])}</p>`;
  const chg = s.chg ? `<ul>${s.chg.text.slice(1).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="muted">לא זמין כרגע</p>';
  const lines = `<table><tr><th>קו</th><th>לכיוון</th><th>נסיעות היום</th><th>ראשון–אחרון</th><th>נראו בכביש בשבוע שעבר</th></tr>${s.lines.map(x => `<tr><td><b>${esc(x.line)}</b></td><td>${esc(x.dest)}</td><td>${x.n}</td>
<td>${esc(ilHM(new Date(x.first)))}–${esc(ilHM(new Date(x.last)))}</td><td>${relCell(x)}</td></tr>`).join('')}</table>
${s.relReady ? '' : '<p class="muted">חישוב האמינות עוד רץ. רעננו את הדף בעוד דקה.</p>'}`;
  return page(`תחנה ${s.name}`, search + `<div class="card"><h1>${esc(s.name)} <span class="muted">תחנה ${esc(code)}</span></h1>
<p class="muted">בטלפון: <b>${LINE_NUMBER}</b>, מקש 1, ואז ${esc(code)} וסולמית.</p></div>
<div class="card"><h2>האוטובוסים הקרובים</h2>${arr}</div>
<div class="card"><h2>מה השתנה היום לעומת השבוע שעבר</h2>${chg}</div>
<div class="card"><h2>הקווים בתחנה</h2>${lines}<p class="muted">"נראו בכביש": כמה מהנסיעות שתוכננו בשבוע שעבר נקלטו בנתוני המיקום. נסיעה שלא נקלטה כנראה לא יצאה, או שהמכשיר באוטובוס לא שידר.</p></div>
<p class="noprint"><a class="btn light" href="?p=board&c=${esc(code)}">דף ללוח המודעות</a></p>`, { user });
}

async function boardPage(env, ctx, user, url, now) {
  const codes = [...new Set(String(url.searchParams.get('c') || '').split(/[^\d]+/).filter(Boolean))].slice(0, 4);
  if (!codes.length) return redirect('?p=stop');
  const sums = await Promise.all(codes.map(c => stopSummary(c, env, ctx, now, false).catch(() => null)));
  const sheets = sums.map((s, i) => !s ? `<div class="sheet"><p class="bad">תחנה ${esc(codes[i])} לא נמצאה, או שהמאגר לא ענה.</p></div>` : `<div class="sheet">
<h2>${esc(s.name)} · תחנה ${esc(s.code)}</h2>
<table><tr><th>קו</th><th>לכיוון</th><th>נסיעות היום</th><th>נראו בכביש בשבוע שעבר</th></tr>
${s.lines.map(x => `<tr><td><b>${esc(x.line)}</b></td><td>${esc(x.dest)}</td><td>${x.n}</td><td>${relCell(x)}</td></tr>`).join('')}</table>
${s.chg && s.chg.text.length > 2 ? `<p><b>שינויים היום:</b></p><ul>${s.chg.text.slice(1, -1).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
<div class="call">מתי האוטובוס מגיע? מכל טלפון, גם כשר: <b>${LINE_NUMBER}</b> · מקש 1 · ${esc(s.code)} וסולמית</div></div>`).join('');
  return page('דף ללוח המודעות', `<p class="noprint"><a class="btn" href="javascript:print()">הדפסה</a> <span class="muted">עד ארבע תחנות בדף. נכון ל${esc(hebDate(now.getTime()))}.</span></p>
<h1>קו הנוסע · זמני אוטובוסים בטלפון</h1><p class="muted">נכון ל${esc(hebDate(now.getTime()))}. הנתונים: לוח הזמנים הרשמי ונתוני המיקום של משרד התחבורה.</p>${sheets}`, { user });
}

function privacyText() {
  return `<div class="card"><h1>פרטיות</h1><ul>
<li>נשמרים רק: מספר הטלפון, התחנות והנסיעה שהוגדרו, הדיווחים ויומן שיחות קצר. לא נשמרים שם או כתובת של הנוסע. שם נשמר רק לבעל חשבון באתר, כדי להקריא אותו לפני אישור.</li>
<li>טלפון מתחבר לחשבון רק אחרי שיחה מאותו מספר ואישור במקש. בעל הטלפון שומע בכל עת מי מנהל אותו (מקש 9 ואחר כך 0), ומנתק בהקשה.</li>
<li>באתר מוצגות רק שלוש הספרות האחרונות של כל מספר.</li>
<li>אין פרסומות, אין סקריפטים של צד שלישי ואין עוגיות מעקב. העוגייה היחידה היא עוגיית הכניסה.</li>
<li>שום מידע על נהגים: רק מספר רכב ושעה, כפי שמופיעים בנתונים הפתוחים של משרד התחבורה.</li></ul></div>`;
}

// ---------- כניסה לאתר (מהשרת שבדוקר) ----------
export async function handleWeb(request, env, ctx) {
  DB = env.DB;
  const url = new URL(request.url);
  try { return await web(request, env, ctx, url); } catch (e) {
    console.log('web error', e && (e.stack || e.message));
    return page('תקלה', '<p>אירעה תקלה. נסו שוב בעוד רגע.</p><p><a href="?p=home">לדף הבית</a></p>', { status: 500 });
  }
}
export { ensureSchema };
