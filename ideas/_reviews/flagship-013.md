# Review flagship-013

Kept 7, removed 5, rewritten 2. Median final score of kept: 7.

| id | usefulness line (who, how often, instead of what) | before | after | action |
|---|---|---|---|---|
| municipal-hotline-triage | מנהלת מוקד 106 עירוני, כל בוקר, מיון ידני ב-Excel של כ-400 פניות | 8 | 8 | keep |
| bulky-waste-pickup-routes | רכז פינויים במחלקת תברואה, כל שבוע, Excel וטלפון | 8 | 8 | keep |
| playground-safety-inspections | פקח בטיחות בגני משחקים, כל שבוע, טופס נייר ו-Excel | 7 | 7 | keep |
| business-licensing-casework | פקידת רישוי עסקים ברשות, מדי יום, מיילים וטלפונים | 7 | 7 | keep |
| youth-branch-treasury | גזבר ורכזת סניף בתנועת נוער, כל שבוע, צילומי מסך של ביט מול Excel | 7 | 7 | rewritten: day-one data is the bank CSV (Bit transfers appear in it), PayBox export claim and decorative OCR removed |
| community-center-room-booking | מנהלת תפעול במתנ״ס, כל שבוע, Excel ויומן גוגל | 7 | 7.5 | keep |
| event-day-run-of-show | רכזת הפקה, 3-4 אירועים בשבוע, הדפסה וקבוצת וואטסאפ | 6 | 7 | rewritten: delivery moved from Web Push (unreliable without install) to WhatsApp links, closest tools named (Shoflo, Rundown Studio) and the gap stated |
| public-buildings-accessibility-plan | רכזת נגישות ברשות, החלטת התקציב פעם בשנה, שאלות מתושבים לפי הצורך | 6 | - | removed |
| park-irrigation-planner | מנהל השקיה, כל שבוע, בקרים ידניים | 6 | - | removed |
| teen-worker-payslip-check | נער עובד, תלוש פעם בחודש | 6 | - | removed |
| bagrut-study-replanner | תלמידת י״ב, תכנון אישי | 5 | - | removed |
| event-hall-headcount-forecast | מנהל אולם אירועים, 4-6 בשבוע | 5 | - | removed |

## Removals

- public-buildings-accessibility-plan: not-useful. The core decision (budget split) happens once a year, and building surveys are one-time documents with different formats, so day-one extraction is unreliable.
- park-irrigation-planner: already-solved. Central irrigation controllers (Rain Bird, Netafim) already schedule by evapotranspiration, and the allocation step is a small linear program.
- teen-worker-payslip-check: not-useful. A payslip comes once a month, teens will not log shifts daily, and no group returns weekly.
- bagrut-study-replanner: utility. One student plans about 40 slots, which is a trivial solver problem, and study planners (Notion, Shovel, Google Calendar) already exist with poor retention.
- event-hall-headcount-forecast: no-data. The RSVP replies sit with the hosts, not the hall, and the hall has roughly 140 events a year, too few to train a model that beats the "plus 10%" rule.
