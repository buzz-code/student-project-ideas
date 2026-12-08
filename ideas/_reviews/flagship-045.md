# Review flagship-045

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| student-union-academic-desk | רכזת אקדמיה באגודת סטודנטים, כל שבוע, היום וואטסאפ וגיליון | 8 | 8 | kept |
| shared-flat-bills-ledger | שותפים לדירה, כל שבוע או חודש, היום וואטסאפ וגיליון | 6 | - | removed |
| cohort-notes-by-syllabus | סטודנטי שנתון ואחראי הדרייב, לפני כל בוחן, היום שאלה בקבוצה | 7 | 7 | rewritten: handwriting is read with a vision model and unread pages are reported (Surya alone is weak on Hebrew handwriting) |
| event-florist-stem-orders | מעצבת פרחים לאירועים, כל שבוע, היום Excel ווואטסאפ | 7 | 7 | kept |
| weekly-market-stall-allocation | מנהלת יריד שבועי, כל שבוע, היום וואטסאפ, Excel ושרטוט מודפס | 8 | 8 | rewritten: day-one confirmation through personal wa.me links (Business API needs company verification, so it moved to an extension), Bit integration removed (no public API) |
| conference-program-clash-solver | מפיקת כנסים, כמעט כל יום בשבועות ההכנה, היום גיליון צבעוני | 7 | 7 | kept |
| wedding-planner-relative-timeline | מפיקת חתונות עצמאית, כל יום, היום גיליונות וקבוצות וואטסאפ | 6 | - | removed |
| event-safety-file-evacuation | יועץ בטיחות לאירועים, כמה פעמים בשבוע בעונה, היום גיליון ו-Word | 8 | 8 | kept |
| condo-assembly-votes-by-law | מנהלת לקוחות בחברת ניהול בניינים, כל שבוע, היום ייפויי כוח בנייר ו-Excel | 8 | 8 | rewritten: wrong claim about the Land Registrar removed, vote types approved by the company's lawyer |
| tower-moves-renovation-slots | אב בית במגדל, כמה פעמים בחודש, היום וואטסאפ וטלפון | 5 | - | removed |
| garage-ev-charging-billing | גזבר ועד, פעם בחודש, היום Excel | 6 | - | removed |
| building-expenses-open-book | מנהלת חשבונות בחברת ניהול בניינים, כל שבוע, היום הקלדה ל-Excel לפי בניין | 6 | 7 | rewritten: user moved from a volunteer treasurer (a few invoices a month) to a management-company bookkeeper with 40 buildings, building assignment added as a hard part, Bit removed |
| seminar-reading-shared-glossary | סטודנטי סמינר ומרצה, כל שבוע, היום PDF פרטי ודיון בכיתה | 6 | - | removed |
| team-project-contribution-log | צוות סטודנטים ומנחה בקורס פרויקט, כל שבוע, היום סטטוס מהזיכרון | 7 | 7 | kept |
| free-event-noshow-waitlist | רכזת תרבות בספרייה, כמה פעמים בשבוע, היום טופס Google וטלפונים | 7 | 7 | rewritten: confirmation by a personal link through WhatsApp, SMS or email, so day one does not depend on a verified Business account |
| building-renovation-levy-cashflow | יושב ראש ועד, שבועי אבל פעם בכמה שנים לבניין, היום Excel ווואטסאפ | 5 | - | removed |

## Removals

- shared-flat-bills-ledger: already-solved. Splitwise and Tricount already split bills and simplify debts. The real gaps are day-based proration and bill extraction, and both are thin. Most Israeli bills now arrive as email PDFs, so photo OCR is a small part.
- wedding-planner-relative-timeline: already-solved. Generic planners (Notion, Monday, HoneyBook, Trello automations) cover templates and relative dates. Hebrew-calendar skipping is a small rule, and the WhatsApp extraction is one model call with a confirm step.
- tower-moves-renovation-slots: already-solved. BuildingLink and Condo Control already book move-in elevators and deposits. The scheduling is simple interval booking, and the real volume is a few requests a month, not 5 to 10 a week.
- garage-ev-charging-billing: already-solved. Charging-operator platforms (Monta, Enel X, EVBox-style back offices) already do load management and per-user billing. Without OCPP the scheduler only simulates, so day one delivers a billing sheet.
- seminar-reading-shared-glossary: already-solved. Perusall already gives shared annotation with confusion tracking for the lecturer. The only gap is the Hebrew term glossary, which alone would be a utility.
- building-renovation-levy-cashflow: not-useful. A building runs one levy every few years, and the core (installment schedule plus bank matching) fits a spreadsheet. The forecast is simple arithmetic. The same management-company user is better served by the invoice idea.
