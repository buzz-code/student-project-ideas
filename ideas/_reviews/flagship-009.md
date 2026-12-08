# Review flagship-009

| id | usefulness line (who, how often, instead) | before | after | action |
|---|---|---|---|---|
| soup-kitchen-menu-forecast | מנהלת מטבח בבית תמחוי, כל שבוע; היום תחושה ודפי נוכחות ב-Excel | 7 | 7 | kept |
| purchase-contract-redline-review | עורכת דין לרוכשי דירות, כל שבוע; היום קריאה מלאה והשוואת Word | 7 | 7 | kept |
| welfare-referrals-eligibility | רכזת עמותת מזון, כל שבוע; היום הקלדה ל-Excel מהפניות סרוקות | 7 | 7 | kept |
| hot-meal-home-delivery-routes | רכזת בית תמחוי עם נהגים מתנדבים, כל יום; היום רשימות מודפסות ווואטסאפ | 8 | 8 | kept |
| school-break-childcare-planner | הורים לשני ילדים, כמה פעמים בשנה; היום וואטסאפ ויומן משותף | 5 | - | removed (not-useful) |
| family-afternoon-pickup-chain | משפחה אחת עם שלושה ילדים, כל שבוע; היום וואטסאפ, ובעיה קטנה שאדם פותר בראש | 5 | - | removed (already-solved) |
| after-school-dismissal-board | צוות צהרון של 60 ילדים, כל יום; היום הודעות בשלושה טלפונים וזיכרון בשער | 8 | 8 | kept |
| court-deadline-docketing | מזכירת משרד עורכי דין, כל יום; היום קריאת החלטות וחישוב ימי פגרה ידני | 8 | 8 | kept |
| law-office-time-reconstruction | עורכי דין במשרד קטן, כל יום; היום רישום מהזיכרון בסוף שבוע. תוקן: הוסר מקור "יומן שיחות" בלי נתונים ביום הראשון, הוא עבר להרחבה | 6 | 7 | rewritten |
| law-office-conflict-check | מנהלת משרד עורכי דין, כמה פעמים בשבוע; היום חיפוש ב-Excel. תוקן: קשרי חברה בת מוזנים ידנית כי רשם החברות הפתוח לא מכיל אותם | 6 | 7 | rewritten |
| client-case-status-bot | מזכירת משרד עורכי דין, כ-20 שיחות ביום; היום פתיחת תיק והסבר בטלפון | 7 | 7 | kept |
| court-exhibits-binder-check | מתמחה במשרד קטן, לפני כל הגשה גדולה; היום ממספר ובודק ידנית | 6 | - | removed (utility) |

## Removals
- school-break-childcare-planner: not-useful. Tool for one family a few times a year, and the solver is trivial for 23 days.
- family-afternoon-pickup-chain: already-solved. Cozi, FamilyWall, shared calendars and WhatsApp cover it, and a family routing problem is too small for a solver.
- court-exhibits-binder-check: utility. Renumbering and checking exhibit references plus PDF assembly is one narrow tool that Word cross-references and Acrobat mostly cover.

Median score of kept: 7 (9 kept).
