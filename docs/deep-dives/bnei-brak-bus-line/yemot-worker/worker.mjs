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
  ]);
}

// ---------- קלט ----------
const readMenu = prompt => reply(`read=${prompt}=M,no,1,1,10,No,yes,no,,1234,2,Ok,NONE,,no`);
// מספר תחנה: עד 5 ספרות; סולמית בלבד = התחנה השמורה (ערך NONE)
const readStop = prompt => reply(`read=${prompt}=S,no,5,1,15,Digits,yes,no,,,2,Ok,NONE,,no`);
const readLine = prompt => reply(`read=${prompt}=L,no,3,1,15,Number,yes,yes,,,2,Ok,NONE,,no`);
const readAgain = prompt => reply(`read=${prompt}=R,no,1,1,8,No,yes,no,,12,1,Ok,NONE,,no`);

const BACK = 'לחזרה לתפריט הראשי הקישו 1. לסיום הקישו 2';
function finish(text) {
  return readAgain(say(text, BACK));
}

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
  for (const r of rides) {
    const mins = Math.round((r.t - now) / 60000);
    let s = `קו ${r.line} לכיוון ${r.dest}`;
    if (r.prev) s += ', לפי לוח השבוע שעבר';
    const group = live?.[r.ref] || [];
    const mine = group.find(x => Math.abs(x.planned - r.t) <= 90000);
    // האיחור של האוטובוס האחרון בקו שכבר עבר בתחנה
    const lastPass = group.filter(x => x.passed).sort((a, b) => b.passT - a.passT)[0];
    const late = lastPass ? Math.round((lastPass.passT - lastPass.planned) / 60000) : null;
    if (mine && mine.passed) {
      s += `. לפי הנתונים האוטובוס של ${ilHM(new Date(r.t))} כבר עבר בתחנה`;
    } else if (mine && mine.moved) {
      const ago = Math.max(0, Math.round((now - mine.last.t) / 60000));
      const road = mine.last.m * ROAD_FACTOR;
      const est = Math.max(1, Math.round(road / METERS_PER_MIN - ago));
      s += `, צפוי בערך ${minutesWord(est)}. לפי הלוח ${minutesWord(mins)}. לפני ${ago} דקות האוטובוס היה במרחק של כ ${road >= 1000 ? (Math.round(road / 500) / 2 + ' קילומטר').replace('.5', ' וחצי') : Math.round(road / 100) * 100 + ' מטר'} נסיעה מהתחנה`;
    } else if (late !== null && late >= 3) {
      s += `, צפוי בערך ${minutesWord(mins + late)}. לפי הלוח ${minutesWord(mins)}, אבל האוטובוס הקודם בקו הזה עבר כאן באיחור של ${late} דקות`;
    } else {
      s += `, לפי הלוח ${minutesWord(mins)}`;
      if (late !== null) s += '. האוטובוס הקודם בקו הזה עבר כאן בזמן';
    }
    const st = rel && rel[r.line] && rel[r.line][ilParts(new Date(r.t)).hour];
    // אמינות נאמרת רק כשיש בעיה, כדי לקצר את השיחה
    if (st && st.p >= 2 && st.s < st.p) s += `. שימו לב: בשבוע האחרון בשעה הזו נראו בכביש רק ${st.s} מתוך ${st.p} נסיעות`;
    text.push(s);
  }
  return { ok: true, name: day.name, text };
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

async function myReports(phone, env, now) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM reports WHERE phone = ? AND ts > ? ORDER BY ts DESC LIMIT 3`).bind(phone, now - 3 * 864e5).all();
  if (!results.length) return ['אין לכם דיווחים בשלושת הימים האחרונים'];
  const text = [];
  for (const rep of results) {
    const head = `דיווח על קו ${rep.line} בתחנה ${rep.stop_name}, בשעה ${ilHM(new Date(rep.ts))}`;
    if (rep.status === 'pending') {
      if (now - rep.ts < VERIFY_AFTER_MIN * 60000) {
        text.push(`${head}: הנתונים עוד לא הגיעו. נסו שוב בעוד ${Math.ceil(VERIFY_AFTER_MIN - (now - rep.ts) / 60000)} דקות`);
        continue;
      }
      try {
        const v = await verify(rep);
        await env.DB.prepare(`UPDATE reports SET status = ?, verdict = ?, vehicle = ?, pass_time = ?, checked_ts = ? WHERE id = ?`)
          .bind(v.status, v.verdict, v.vehicle || null, v.pass || null, now, rep.id).run();
        rep.verdict = v.verdict;
      } catch (e) {
        console.log('verify error', rep.id, e && (e.stack || e.message));
        text.push(`${head}: הבדיקה נכשלה כרגע. נסו שוב מאוחר יותר`);
        continue;
      }
    }
    text.push(`${head}. ${rep.verdict}`);
  }
  text.push('לתלונה במשרד התחבורה חייגו כוכבית 8787, ומסרו את מספר הקו, התחנה, השעה ומספר הרכב');
  return text;
}

// ---------- ראשי ----------
export default {
  async fetch(request, env, ctx) {
    const params = await readYemotParams(request);
    if (isHangup(params)) return reply('ok');
    await ensureSchema(env.DB);
    DB = env.DB;

    const phone = params.get('ApiPhone') || 'unknown';
    const M = params.get('M'), S = params.get('S'), L = params.get('L'), R = params.get('R');
    const now = new Date();
    const t0 = Date.now();

    if (R === '1') return reply(`go_to_folder=${SELF}`);
    if (R !== null) return reply('id_list_message=t-תודה ולהתראות&go_to_folder=hangup');

    if (M === null || M === 'NONE') {
      if (M === 'NONE') return reply('id_list_message=t-לא נקלטה הקשה, להתראות&go_to_folder=hangup');
      return readMenu(say(
        'שלום, הגעתם לקו הנוסע',
        'לזמני האוטובוסים בתחנה שלכם הקישו 1',
        'לשינויים בקווים היום בתחנה שלכם הקישו 2',
        'אם אוטובוס עבר בלי לעצור הקישו 3',
        'לתוצאות הבדיקה של הדיווחים שלכם הקישו 4'));
    }

    if (M === '4') return finish(await myReports(phone, env, now.getTime()));

    // שאר הפעולות צריכות תחנה
    const fav = await env.DB.prepare(`SELECT stop_code, stop_name FROM favorites WHERE phone = ?`).bind(phone).first();
    if (S === null) {
      const favText = fav ? `לתחנה השמורה, ${fav.stop_name}, הקישו סולמית בלבד` : '';
      return readStop(say('הקישו את מספר התחנה שעל שלט התחנה, ובסיום סולמית', favText));
    }
    let code = S === 'NONE' ? fav?.stop_code : S.replace(/\D/g, '');
    if (!code) return finish('לא נקלט מספר תחנה, ועדיין אין לכם תחנה שמורה');

    if (M === '3' && L === null) return readLine(say('הקישו את מספר הקו שלא עצר, ובסיום סולמית'));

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
    ctx?.waitUntil?.(env.DB.prepare(`INSERT INTO calls (phone, action, stop_code, ok, ms, ts) VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(phone, M, code, result.ok ? 1 : 0, Date.now() - t0, Date.now()).run());
    return finish(result.text);
  },
};
