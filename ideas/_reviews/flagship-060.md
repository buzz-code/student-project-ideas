# Review flagship-060

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| emergency-store-expiry-checks | רכז לוגיסטיקה של צוות חירום יישובי, בדיקות ותוקף כמה פעמים בשנה, היום Excel ומחברת | 5 | - | removed |
| resident-notices-household-ack | דוברת צוות החירום או מזכירות היישוב, הודעות שבועיות, היום קבוצת וואטסאפ בלי ידיעה מי קרא | 6 | 7 | rewritten: user widened to the secretariat with a weekly notice flow, WhatsApp step now says approved templates |
| settlement-house-map-links | מזכירות או מוקדן ביישוב בלי שמות רחובות, כמה פעמים בשבוע, היום הכוונה בטלפון ומפת PDF | 7 | 7 | kept |
| power-dependent-residents-outages | רכזת רווחה ביישוב או ברשות, בדיקת הפסקות מתוכננות שבועית, היום רשימה בכתב יד | 7 | 7 | kept |
| incident-debrief-from-whatsapp | מנהל חירום במועצה אזורית, תחקיר כמעט כל שבוע, היום גלילה בקבוצה וסיכום ב-Word | 7 | 7 | kept |
| experiment-registry-analysis | אנליסטית מוצר, 2-3 ניסויים בשבוע, היום שאילתה ו-Excel | 5 | - | removed |
| column-impact-lineage | אנליסט BI, שינוי עמודה שבועי, היום grep | 5 | - | removed |
| weekly-exec-report-pipeline | אנליסט בחברה בינונית, דוח הנהלה כל יום ראשון (3 שעות), היום שאילתות, Excel והדבקה למצגת | 6 | 7 | rewritten: day-one data is CSV or Excel files, not company warehouse access |
| holiday-aware-metric-alerts | אנליסטית תפעול בחברת הפצה, בדיקת מדדים כל בוקר, היום התראות שבוע מול שבוע | 6 | 7 | rewritten: day-one input can be daily CSV files |
| hebrew-locality-street-normalizer | אנליסטית בביטוח או בקופת חולים, קובץ לקוחות שבועי, היום ניקוי ידני ב-Excel | 5 | - | removed |
| survey-open-answers-codebook | אנליסטית חוויית לקוח או חוקר, מאות תשובות פתוחות בשבוע, היום קריאה וסימון ב-Excel | 7 | 7 | kept |
| vitals-from-device-photo | מטפלת ומשפחה, מדידה יומית, היום מחברת | 6 | - | removed |
| home-meds-supplies-runout | בן משפחה של קשיש, ניהול תרופות שבועי, היום זיכרון ווואטסאפ | 6 | - | removed |
| caregiver-hebrew-home-routine | מטפלת זרה ומשפחה, שיעור יומי, היום פתקים ותרגום בטלפון | 6 | 7 | rewritten: pronunciation feedback is per word, not per syllable, so it works on day one |
| wheelchair-daily-walk-routes | מטפלת עם קשיש בכיסא גלגלים, יציאה יומית, היום אותו סיבוב קבוע | 5 | - | removed |

## Removals

- emergency-store-expiry-checks: not-useful. The weekly check round is invented. Expiry and inventory checks happen a few times a year, and Excel or a generic inventory app does the job. The sync and ordering parts are decoration.
- experiment-registry-analysis: already-solved. GrowthBook, Statsig and Eppo already give a registry, sequential tests, SRM checks and variance reduction.
- column-impact-lineage: already-solved. Datafold, SQLMesh and dbt already compute column-level lineage and show PR impact.
- hebrew-locality-street-normalizer: utility. It is one function that cleans one column. Government geocoders and RapidFuzz already cover the core.
- vitals-from-device-photo: utility. Typing three numbers takes seconds, so the photo reading is the whole idea and adds little. The rules engine is thin.
- home-meds-supplies-runout: already-solved. HMO apps already renew chronic prescriptions, and pill apps already track refills. The consumption model is simple arithmetic.
- wheelchair-daily-walk-routes: no-data. Ramp, slope and sidewalk data in OSM is sparse, and city layers exist only for a few cities. The daily loop is a mild need.

Kept 8, removed 7, rewritten 4. Median final score of kept ideas: 7.
