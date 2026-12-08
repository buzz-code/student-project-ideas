# Review flagship-022

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| van-stock-restock-planner | בעל עסק אינסטלציה עם כמה רכבים, חוסר פריט כמעט כל יום, היום זיכרון העובד ותעודות בתא הכפפות | 8 | 8 | kept |
| electrical-install-test-reports | חשמלאי בודק, כמה דוחות בשבוע, היום דף ליד הלוח והקלדה ל-Word | 8 | 8 | kept |
| parts-warranty-claims | מנהלת משרד בעסק מיזוג ודודים, כמה קריאות חוזרות בשבוע, היום אף אחד לא בודק אחריות ספק | 7 | 7 | kept |
| leak-detection-insurer-reports | מאתר נזילות, ארבעה דוחות ביום, היום Word בלילה מ-30 תמונות | 8 | 8 | kept |
| renovation-trades-scheduler | קבלן שיפוצים עם שש דירות, תיאום יומי, היום שיחות טלפון כל ערב | 8 | 8 | kept |
| waste-collection-frequency-balancer | מנהל תברואה, פניות שבועיות אבל תכנון סבבים מחדש רק לעיתים רחוקות, היום לפי מי שצועק | 6 | - | removed |
| accessibility-deficiency-budget-plan | ממונת נגישות ברשות, שאלות שבועיות על מבנים ותוכנית רבעונית, היום Excel חלקי מוקלד ביד | 7 | 7 | kept |
| sidewalk-repair-work-packages | מפקח דרכים, הרכבת רשימת קבלן כל יום חמישי, היום ידנית בלי תמחור | 7 | 7 | kept |
| public-garden-water-anomalies | מנהל מחלקת גנים, בדיקה שבועית של 180 מדים, היום מגלה בחשבון הדו-חודשי | 7 | 7 | rewritten: solution now says the corporation files hold hourly readings, so the weekly loop has real data (a bi-monthly reading would not) |
| excavation-permit-conflict-board | רכז תיאום תשתיות, כ-30 בקשות בשבוע, היום Excel וזיכרון | 7 | 7 | kept |
| street-light-fault-circuits | אחראי מאור בעירייה, פניות יומיות מהמוקד, היום פנייה נפרדת לכל פנס | 7 | 7 | kept |
| pest-bait-station-rounds | מדביר עם מפעלי מזון ומחסנים, סבבים שבועיים, היום קלסר בכתב יד אצל הלקוח | 7 | 7 | kept |
| technician-fault-knowledge-search | טכנאי מיזוג, שאלה בכמה ימים בשבוע, היום קבוצת וואטסאפ וחוברת סרוקה | 6 | 7 | rewritten: closing a job in the log links error code to part replaced, so the ranking learns what really fixed the fault. This separates it from a general chatbot over PDFs |
| classroom-seating-groups-planner | מחנכת, סידור כל שבועיים וקבוצות כמעט בכל שבוע, היום דף וזיכרון | 7 | 7 | kept |
| homeroom-weekly-parent-digest | מחנכת, מכתב בכל יום שישי, היום איסוף ידני ממשו״ב ומשמונה מורים | 7 | 7 | rewritten: student names become codes before any model call, because school data cannot leave to an outside API |
| municipal-pdf-accessibility-queue | רכזת נגישות בעירייה, 40 מסמכים חדשים בשבוע, היום חמישה בשבוע לפי תלונות | 8 | 8 | kept |

## Removals

- waste-collection-frequency-balancer: no-data. The signal is complaint timing, and complaints reflect who calls, not how full a bin is. The inputs (call-center log, bin inventory, round plan) come from one municipality and a student cannot get them on day one. Redesign of rounds happens rarely, and contractor routing tools already cover that part.

Kept 15, removed 1, rewritten 3. Median final score of kept ideas: 7. Size mix after review: 8 M, 7 L.
