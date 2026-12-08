# Review flagship-033

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| school-iep-goals-tracker | רכזת שילוב בבית ספר יסודי, איסוף מדידות שבועי, היום וואטסאפ וקובצי Word | 6 | 7 | rewritten: the hard parts were a thin vector search and standard permissions; now Word import with goal decomposition (baseline, criterion, measure, date) and a measurability check come first |
| eligibility-committee-file-tracker | רכזת חינוך מיוחד, שבועי בעונת הוועדות, היום Excel וקלסרים | 6 | - | removed |
| reading-intervention-groups | רכזת שילוב, החלטה שבועית על קבוצות תגבור, היום Excel ותחושה | 7 | 7 | rewritten: fake Mashov and Google Classroom integrations removed (Mashov is an Excel export) |
| multidisciplinary-team-meeting-log | רכזת חינוך מיוחד, ישיבה שבועית, היום מחברת | 6 | - | removed |
| hebrew-aac-class-boards | מחנכת וקלינאית תקשורת, עדכון שבועי של לוחות, היום הדפסה וניילון | 8 | - | removed |
| school-hours-medication-log | סייעת ורכזת בבית ספר לחינוך מיוחד, יומי, היום קלסר ודפי נייר | 7 | 7 | rewritten: Mashov integration replaced by Excel export |
| special-ed-work-placements | רכזת הכנה לחיי עבודה, שבועי, היום טלפונים ומחברת | 7 | 7 | rewritten: WhatsApp Business API (needs business approval) replaced by wa.me links and paste-back of the employer reply |
| social-stories-niqqud-symbols | מורה בכיתת תקשורת, סיפור חברתי כמעט כל שבוע, היום מצגת וניקוד ידני | 6 | 7 | rewritten: first hard part is context-aware symbol matching (prefix split, lemma, word sense) and a nikud step that learns from teacher corrections; library search demoted to a supporting part, 30 seed stories as day-one data |
| compounding-pharmacy-batch-records | רוקחת בבית מרקחת עם הכנות רוקחיות, יומי, היום כרטיסיות ויומן נייר | 7 | 7 | kept |
| pharmacy-hmo-claims-reconciliation | בעל בית מרקחת פרטי, בדיקה שבועית של דוחות קופות, היום תדפיסים | 6 | 7 | rewritten: wow no longer claims real HMO data; day-one data is a synthetic generator with injected gaps, real format taken from a partner pharmacy |
| weekly-dose-pack-planner | רוקח בבית מרקחת שכונתי, הכנת אריזות שבועית ל-60 מטופלים, היום העתקה ידנית | 8 | 8 | kept |
| drug-recall-stock-matcher | רוקחת אחראית, כמה פעמים בשבוע, היום קריאת PDF והליכה למדפים | 7 | 7 | kept |
| torah-scrolls-rolling-plan | גבאי בבית כנסת עם כמה ספרי תורה, כמה שבתות בשנה, היום פתק וזיכרון | 6 | - | removed |
| prayer-times-rules-publisher | גבאי, לוח שבועי כל יום חמישי, היום חישוב ידני והקלדה ל-Word | 7 | - | removed |
| gemach-loan-fund-manager | מנהל גמ״ח הלוואות מתנדב, שבועי, היום Excel ודף בנק | 8 | 8 | kept |
| community-meal-rota-families | רכזת ועדת חסד, סבב ארוחות כמעט כל שבוע, היום סקר וואטסאפ ורדיפה | 7 | 8 | rewritten: browser chat simulator added so day one does not depend on a verified WhatsApp business account |

## Removals

- eligibility-committee-file-tracker: no-data. Real diagnoses are private, so a student team cannot test Hebrew scan extraction on them, and sending them to a cloud model is a privacy problem. Without the scans, what remains is a document and expiry tracker. The same idea was removed for the same reason in the flagship-002 review.
- multidisciplinary-team-meeting-log: utility. The ranking is a weighted score, real-time writing is an off-the-shelf library (Yjs), and per-student sections are simple. It is a task list with a shared note, and Google Docs plus a spreadsheet cover most of it. The carry-over of decisions fits better as an extension of the IEP tracker.
- hebrew-aac-class-boards: duplicate. Same job, same role and same hard parts (Hebrew inflection from a symbol sequence, offline sync, usage log) as hebrew-aac-board in flagship-021, which is already in the catalog.
- torah-scrolls-rolling-plan: not-useful. Multi-scroll rolling matters in a few weeks of the year and only in the few synagogues with several scrolls. Hebcal already gives the reading calendar, and the optimization over about 30 readings is small. A gabbai does it from memory without real pain.
- prayer-times-rules-publisher: duplicate. weekly-shul-bulletin-builder in flagship-018 already covers weekly prayer times by community rules, with location and rounding rules, plus print and WhatsApp output. The remaining gap, a rule language, is technique first.

Kept 11, removed 5, rewritten 6. Median final score of kept ideas: 7.
