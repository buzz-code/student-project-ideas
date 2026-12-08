# Review flagship-049

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| gan-aide-morning-substitutes | רכזת סייעות ברשות, כל בוקר, היום טלפונים ו-Excel | 8 | 8 | kept |
| gan-enrichment-operator-schedule | מפעילת חוגים בגנים, כל שבוע, היום Excel ווואטסאפ | 8 | 8 | kept |
| gan-photos-by-consent | גננת, כל שבוע, היום מיון ידני של תמונות | 7 | 7 | kept |
| gan-snack-allergen-check | גננת, כמה פעמים בשבוע, היום רשימה על הקיר | 5 | - | removed |
| gan-safety-faults-rounds | מנהלת מחלקת גנים ואנשי אחזקה, כל יום, היום וואטסאפ וטלפון | 7 | 7 | kept |
| tzaharon-meal-portions-forecast | רכזת הזנה ברשת צהרונים, כל בוקר, היום ספירות בוואטסאפ והזמנה לפי רשומים | 7 | 7 | rewritten: size L to M (team 2), wow marked as a replay on sample data |
| shelter-adoption-pipeline | רכזת אימוצים בעמותה, כל שבוע, היום ראש ו-Excel | 7 | 7 | rewritten: post-adoption follow-up folded in as an extension, Facebook integration removed (no API for this use) |
| shelter-dog-walk-board | אחראית משמרת ומתנדבים במקלט, כל יום, היום לוח מחיק | 7 | 7 | rewritten: kennel placement by constraints added as the first extension |
| shelter-kennel-assignment | מנהלת תפעול במקלט, כמה פעמים בשבוע, היום זיכרון | 6 | - | removed |
| lost-found-pet-matcher | פקידת קבלה במקלט, כמה פעמים בשבוע, היום פייסבוק ותיקיית תמונות | 6 | - | removed |
| shelter-inquiries-triage-bot | מתנדבות במקלט, כל יום, היום מענה אישי בערב | 6 | - | removed |
| shelter-food-meds-stock | מנהלת מקלט, כל שבוע, היום הערכה בעין | 5 | - | removed |
| school-vacation-coverage-planner | הורים לילדים, בעיקר לפני חגים, היום וואטסאפ ויומן | 5 | - | removed |
| coparent-child-expenses-agreement | הורה פרוד, כל שבוע, היום קבלות בוואטסאפ ו-Excel | 7 | 7 | rewritten: bit integration removed (no public API) |
| shelter-listings-all-channels | מתנדבת פרסום בעמותה, כל שבוע, היום העתקה ידנית | 5 | - | removed |
| post-adoption-followup | רכזת אימוצים, כל שבוע, היום שיחות ידניות | 6 | - | removed |

## Removals

- gan-snack-allergen-check: utility. One screen (scan a package, get an answer), a few times a week per kindergarten. Open Food Facts plus an allergen list already covers most of it. A reader of one document, not a system.
- shelter-kennel-assignment: duplicate. The same role and the same floor as the dog walk board. A single solver screen is small alone, so it moved to the dog walk board as an extension.
- lost-found-pet-matcher: no-data. Matches need owners to file lost reports, and no real reports exist to test on. Image re-identification of pets without data is not provable, and the need is a few cases a week.
- shelter-inquiries-triage-bot: duplicate. The adoption pipeline already ingests and classifies WhatsApp inquiries. The rest is a thin wrapper around a model, and the real 500 messages are not available to a team.
- shelter-food-meds-stock: utility. Days of cover is simple arithmetic, and generic inventory tools do the job. Weak hard parts.
- school-vacation-coverage-planner: not-useful. Families plan around holidays a few times a year, not weekly. Calendar apps already cover most of it.
- shelter-listings-all-channels: duplicate. The job is posting text to channels, and the channel APIs are closed to this use. It is a small extension of the adoption pipeline, not a product.
- post-adoption-followup: duplicate. The same coordinator and the same data as the adoption pipeline. Moved there as an extension.

Kept 8, removed 8, rewritten 4. Median final score of kept ideas: 7.
