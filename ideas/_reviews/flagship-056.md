# Review flagship-056

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| culture-basket-scheduling | רכזת סל תרבות ברשות, תכנון שנתי ותיקון בכל ביטול, היום Excel וטלפונים | 7 | 7 | kept |
| contractor-guarantees-insurance | רכזת התקשרויות, מעקב שבועי, היום קלסרים ו-Excel | 8 | 8 | kept |
| foi-requests-deadlines-redaction | ממונה חופש מידע, כמה בקשות בשבוע, היום Word, יומן והשחרה ידנית | 8 | 8 | kept |
| disabled-parking-requests | רכזת ועדת תנועה, בקשות שבועיות, היום ניירת וסיור | 6 | 7 | rewritten: added reconciliation of physical spaces against valid permits and medical-document privacy, so it is not only a form plus a map |
| plain-hebrew-municipal-letters | רכזת נגישות, כמה מכתבים בחודש, היום כתיבה ידנית | 5 | - | removed |
| waste-bin-inventory-survey | מפקח תברואה, סקר ותחזוקה יומיים, היום Excel שלא תואם את השטח | 7 | 7 | kept |
| street-cleaning-contract-audit | מפקח ניקיון, שבועי, היום תחושה ווטסאפ | 7 | 7 | kept |
| sanitarian-inspection-planner | תברואן רשותי, שבועי, היום נייר ו-Word | 7 | 7 | kept |
| family-budget-volunteer-mentoring | רכזת ליווי כלכלי בעמותה, כל שבועיים ל-60 זוגות, היום הקלדה ל-Excel | 8 | 8 | kept |
| class-dropout-call-list | רכזת חוגים במתנ״ס, שבועי, היום מגלה עזיבה כשמבקשים ביטול | 6 | 7 | rewritten: rule-based risk works on day one, the ML model comes after history exists and is backtested |
| community-mediation-scheduling | רכזת מרכז גישור, 5-10 תיקים בשבוע, היום טלפונים ו-Excel | 7 | 7 | kept |
| sidewalk-seating-permits | רכזת היתרים ופקח, שבועי, היום שרטוט ביד וסרט מדידה | 6 | 7 | rewritten: day-one geometry source is GovMap or OSM sidewalk line, poles and trees marked by the applicant and verified by the inspector |
| construction-waste-vs-permit | רכזת פסולת בניין, שבועי, היום ספירה ידנית של תעודות | 7 | 7 | kept |
| parks-weekly-work-plan | מנהל עבודה בגנים ונוף, שבועי, היום לוח מחיק וזיכרון | 7 | 7 | kept |
| local-services-directory-referrals | רכזת מוקד סיוע ומתנדבי משמרת, יומי, היום PDF, Excel וזיכרון | 6 | 7 | rewritten: verification by personal link and email instead of the WhatsApp Business API, which needs approval the team cannot get on day one |
| event-accessibility-arrangements | רכזת נגישות, 3-8 אירועים בשבוע, היום טלפונים | 5 | - | removed |

## Removals

- plain-hebrew-municipal-letters: utility. The core is one rewrite prompt plus a check that numbers and dates match. The need appears a few letters per month.
- event-accessibility-arrangements: utility. A decision table plus a keyword check on a flyer. One prompt solves most of it, and no second hard part remains.
