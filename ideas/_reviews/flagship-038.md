# Review flagship-038

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| issue-triage-duplicates | מתחזק פרויקט קוד פתוח, שבועי, היום קריאה וחיפוש ידני | 6 | - | removed |
| backport-planner-lts | מנהל שחרורים או מתחזק עם כמה גרסאות נתמכות, שבועי, היום זיכרון וגיליון | 7 | 7 | rewritten: user widened to release managers in companies, not only open source |
| reachable-vuln-alerts | מתחזק או ראש צוות קטן, שבועי עם כל סבב התראות, היום התעלמות מהכול | 7 | 7 | kept |
| rtl-visual-regression | צוות פרונט ישראלי, בכל שינוי בממשק, היום בדיקה ידנית לפני גרסה | 7 | 7 | kept |
| benchmark-regression-ci | מתחזק ספרייה, בכל שינוי, היום הרצה ידנית והשוואה בעין | 6 | - | removed |
| community-garden-plots-rota | רכזת גינה קהילתית, שבועי, היום גיליון ווואטסאפ | 7 | 7 | kept |
| harvest-day-plan | מגדל עם כמה חלקות, יומי בעונה, היום ראש ושיחות | 7 | 7 | rewritten: wow no longer claims a real farm, day-one is a sample-farm generator |
| frost-heat-plot-alerts | מגדל מטעים, כל לילה בעונת הקרה, היום תחזית וקבוצת וואטסאפ | 7 | 7 | rewritten: day-one calibration from station pairs at different heights when no plot data exists, wow tied to station data |
| shared-farm-machinery | רכז מיכון במושב, שבועי, היום טלפון ויומן נייר | 7 | 7 | rewritten: manual entry fallback for the hour-meter photo |
| wholesale-price-sell-decision | מגדל ירקות, שבועי, היום שיחות לסוחרים וחשבון חודשי | 6 | 7 | rewritten: core is real net per kg per trader from the grower's own invoices vs the public price list, price forecast is the layer on top |
| symptom-diary-visit-report | אדם עם מחלה כרונית, יומי, היום פתקים (ומפסיק אחרי שבוע) | 6 | - | removed |
| adhd-coach-client-week | מאמנת קשב, שבועי, היום וואטסאפ ופנקס | 6 | - | removed |
| recurring-charges-late-fees | מבוגר עם הפרעת קשב, שבועי, היום מעבר ידני על פירוט אשראי | 6 | - | removed |
| hebrew-voice-task-inbox | מבוגר עם הפרעת קשב, יומי, היום הודעות קוליות לעצמו | 6 | - | removed |
| clinic-followup-between-visits | אחות במרפאת קשב, שבועי, היום טלפונים ודף | 7 | 7 | rewritten: day-one uses a simulated patient cohort, no real patient data |

## Removals

- issue-triage-duplicates: already-solved. GitHub suggests similar issues itself, and hosted triage assistants (for example Dosu) do duplicate matching and missing-info requests for open source.
- benchmark-regression-ci: already-solved. Bencher and CodSpeed already track benchmarks per commit with statistical thresholds. The interleaved runs are a nice idea but not a big enough gap.
- symptom-diary-visit-report: already-solved. Bearable, Migraine Buddy and similar apps cover symptom logs with reports. The problem text itself says users quit after a week, and no real patient data exists for the team.
- adhd-coach-client-week: utility. Mostly a two-sided CRUD app with simple statistics. It has one real hard part (privacy permissions), not two, and coaching platforms already cover scheduling and messages.
- recurring-charges-late-fees: already-solved. Israeli budget apps (for example Riseup) and card-company apps detect recurring charges. The file-only local version is a small gap, and weekly use is doubtful.
- hebrew-voice-task-inbox: already-solved. Todoist, Google Tasks and Hebrew voice assistants already create reminders from speech. A Hebrew date parser is a nice exercise, and personal to-do apps lose their users within weeks.

Kept 10, removed 6, rewritten 6. Median final score of kept ideas: 7.
