# Review flagship-018

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| family-week-pickup-planner | שני הורים לילדים במוסדות שונים, כל שבוע וכל שינוי, היום וואטסאפ ויומן | 7 | 7 | kept |
| two-homes-parenting-ledger | הורים גרושים עם שני בתים, שבועי וחודשי, היום וואטסאפ ו-Excel (הלוח העברי והמדד חסרים בכלים כמו OurFamilyWizard) | 7 | 7 | kept |
| first-grade-reading-practice | מורת כיתה א' והורים, יומי, היום דף חתימות נייר | 8 | 8 | kept |
| gan-observations-notebook | גננת, יומי, היום פתקים והודעות קוליות לעצמה | 7 | 7 | kept |
| daycare-ratio-shift-planner | מנהלת רשת מעונות, שבועי ובכל בוקר של היעדרות, היום Excel וטלפונים | 7 | 7 | kept |
| synagogue-pledges-dues-ledger | גבאי בית כנסת, שבועי, היום Excel והתאמה ידנית לדף בנק | 7 | 7 | kept |
| weekly-shul-bulletin-builder | מזכיר קהילה, כל שבוע, היום Word והעתקה מוואטסאפ | 6 | 7 | rewritten: intake by form or pasted WhatsApp text on day one, because a WhatsApp Cloud API bot needs business approval; fake API dependency removed |
| weekday-minyan-assurance | גבאי, יומי, היום סקר בוואטסאפ וטלפונים | 6 | 7 | rewritten: history comes from a WhatsApp chat export so the model has day-one data, and the model must beat a simple average baseline in a backtest |
| eruv-weekly-inspection | בודק עירוב במועצה דתית, שבועי, היום וואטסאפ ותמונות | 8 | 8 | kept |
| museum-object-offers-intake | אוצרת אוסף, כמה הצעות בחודש, היום מיילים וחיפוש ידני | 6 | - | removed |
| bar-mitzvah-reading-practice | מלמד בר מצווה ותלמידיו, שבועי ויומי, היום הקלטות וואטסאפ | 8 | 8 | kept |
| museum-group-visits-flow | רכזת הזמנות במוזיאון, יומי, היום Excel וטלפונים | 7 | 7 | kept |
| small-museum-collection-registry | רשמת אוסף, שבועי, היום Excel וכרטיסיות (כלים קיימים חלשים בעברית) | 7 | 7 | kept |
| exhibition-labels-workflow | מפיקת תערוכות, שבועי רק בחודשי ההכנה, היום Word ומיילים | 6 | - | removed |
| museum-visitor-forecast-staffing | מנהל תפעול באתר מבקרים, שבועי, היום תחושה ונתוני שנה קודמת | 6 | 7 | rewritten: widened from a forecast alone to forecast plus a shift optimizer under demand uncertainty, for any visitor site, size M to L |
| heritage-site-damage-rounds | אחראי שימור באתר מורשת, סבב שבועי, היום גלריית טלפון ו-Excel | 7 | 7 | kept |

## Removals

- museum-object-offers-intake: not-useful. A small museum gets a few offers per month, not per week. The similarity search and entity extraction work on the same collection data as small-museum-collection-registry and fit there as an extension.
- exhibition-labels-workflow: not-useful. The need is intense but bursty. It appears only in the few months before each exhibition, a few times a year, and tools such as Crowdin cover translation status. The unique part, mixed-direction layout, is a small niche.

Kept 14, removed 2, rewritten 3. Median final score of kept ideas: 7.
