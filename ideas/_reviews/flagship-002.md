# Review flagship-002

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| special-ed-aide-coverage | רכזת שילוב בבית ספר, שיבוץ שבועי ותיקון כל בוקר של היעדרות, היום Excel ווואטסאפ | 8 | 8 | rewritten: source of the timetable is an Excel file, fake Shachaf integration removed |
| exam-adaptations-rooms | רכזת התאמות בתיכון, כל שבוע בתקופת מבחנים, היום טלפונים ו-Excel | 7 | 7 | rewritten: Mashov is an Excel export, not an API |
| eligibility-committee-files | יועצת או רכזת חינוך מיוחד, שבועית בעונת הוועדות, היום תיקיות Drive והעתקה ידנית | 6 | - | removed |
| worksheet-adaptation-profiles | מורת כיתה משלבת, כל שבוע, היום הקלדה מחדש ב-Word | 7 | 7 | rewritten: Word and PDF upload first, photo OCR as a hard part on top |
| behavior-abc-log | צוות כיתת חינוך מיוחד, רישום יומי וישיבה שבועית, היום נייר ווואטסאפ | 7 | 7 | rewritten: fake Mashov and Supabase integrations replaced by Excel and Sheets export |
| special-ed-transport-routes | רכזת הסעות ברשות מקומית, תיקון שבועי, היום Excel וטלפונים לקבלן | 8 | 8 | rewritten: day-one data is a synthetic benchmark built from real streets and public school data, wow no longer claims real authority data |
| elder-meds-stock | בן משפחה או מטפלת, שבועי, היום מחברת וטלפונים | 6 | - | removed |
| caregiver-payroll-ledger | משפחה שמעסיקה מטפלת, קבלות שבועיות ותלוש חודשי, היום מחברת ו-Excel | 7 | 7 | rewritten: wow no longer states an unverified holiday payment figure |
| elder-diet-grocery | משפחה של אדם מבוגר עם דיאטה, שבועי, היום ניחוש וסופר אונליין | 6 | - | removed |
| guide-day-replanner | מורה דרך או מפיקת סיורים, כמה סיורים בחודש, היום מפה וטלפונים | 6 | 7 | rewritten: from one-day replanner to multi-day tour planner for operators (day partitioning plus routing plus live repair), safety check and excavation cards moved to extensions |
| excavation-reports-for-guides | מורה דרך, הכנת סיור שבועית, היום גוגל וספרים | 6 | - | removed |
| school-trip-safety-check | רכזת טיולים בחברה קטנה, שבועי בעונה, היום בדיקה ידנית מול חוזר | 6 | - | removed |

## Removals

- eligibility-committee-files: no-data. Real psychological diagnoses are private, a student team cannot get them to test Hebrew scan extraction, and sending them to a cloud model is a privacy problem. A document tracker with expiry dates is also a small part of a general file system.
- elder-meds-stock: already-solved. HMO apps (Clalit, Maccabi) already order and renew prescriptions, and Medisafe tracks refills. The run-out forecast is simple arithmetic, and HMO sites have no export.
- elder-diet-grocery: already-solved. Menu planners with macro targets and grocery lists (for example Eat This Much) exist, and the real gap, price comparison across chains, is a different and well-known product. Medical diet advice also carries liability.
- excavation-reports-for-guides: not-useful. A guide looks for finds near a stop a few times a year, not weekly, and geo-linking old reports from place names gives sparse results. Kept only as an extension of the tour planner.
- school-trip-safety-check: utility. It is a rules checker for one circular, used by few small companies. Kept only as an extension of the tour planner.

Kept 7, removed 5, rewritten 7. Median final score of kept ideas: 7.
