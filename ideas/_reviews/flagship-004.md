# Review flagship-004

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| reservist-student-extensions | מתרגלת ראשית או מרצה, עשרות בקשות בשבוע בסמסטר, היום מייל, וואטסאפ ו-Excel | 7 | 7 | rewritten: test pack comes from public university procedures, not "real cases" the team cannot get |
| scanned-homework-grading-groups | מתרגלים, בדיקה שבועית, היום נייר או PDF ללא קיבוץ | 6 | - | removed |
| course-forum-answer-memory | מתרגלים, שבועי, היום חיפוש בפורום ותשובה ידנית | 6 | - | removed |
| office-hours-topic-queue | מתרגל וסטודנטים, שבוע לפני הגשה, היום תור במסדרון או בזום | 5 | - | removed |
| quiz-item-bank-analysis | מרצה, בניית בוחן שבועי, היום תחושה וסטטיסטיקת מודל | 6 | - | removed |
| guide-coop-assignment | רכזת קואופרטיב מדריכים, שבועי ותיקון בכל ביטול, היום Sheets וטלפונים | 8 | 8 | rewritten: WhatsApp as a ready link (no paid Business API), wow marked as simulation |
| group-trip-payments-rooming | מארגנת טיולים קטנה, טיול בכל שבוע או שבועיים, היום התאמה ידנית של דוח בנק ורשימת חדרים | 7 | 7 | rewritten: bank Excel/CSV export as the day-one source, Bit has no export or API |
| tour-quote-day-builder | בעלת עסק טיולים, כמה פניות בשבוע, היום Excel וטלפונים | 6 | - | removed |
| food-bank-fair-baskets | רכזת בנק מזון, שבועי, היום Excel | 6 | - | removed |
| distribution-time-slots | רכזת חלוקה ומתנדבי כניסה, שבועי, היום רשימה מודפסת ותור ברחוב | 6 | 7 | rewritten: focus on offline multi-station sync with duplicate resolution and live waitlist backfill, wow no longer claims invented numbers, size L |
| soup-kitchen-menu-from-stock | טבח בבית תמחוי, יומי, היום אלתור | 5 | - | removed |
| charity-overlap-private-check | רכזות בכמה עמותות, לפני חגים, היום טלפונים | 4 | - | removed |

## Removals

- scanned-homework-grading-groups: already-solved. Gradescope already groups similar answers and applies a rubric to the whole group. Handwritten Hebrew and math scans are also data a student team cannot get. The consistency job for the same role is kept in flagship-005 (ta-grading-consistency).
- course-forum-answer-memory: already-solved. Piazza, Ed and many university RAG assistants already suggest similar questions and draft answers. The only gap, marking answers that match an old assignment version, is too small for a product.
- office-hours-topic-queue: already-solved. Office-hours queue tools exist and are free (for example Berkeley OH Queue). Grouping similar questions is one technique on top of a queue, and the real-time part is easy.
- quiz-item-bank-analysis: already-solved. Moodle's quiz statistics report already gives difficulty, discrimination and distractor analysis. The cross-semester bank and the assembly are an add-on for lecturers who author a few quizzes.
- tour-quote-day-builder: duplicate. Same role and job as guide-day-replanner (flagship-002) and supplier-pricelist-quotes (flagship-005). A day with five stops is also not a hard routing problem, and the price tiers are arithmetic.
- food-bank-fair-baskets: duplicate. Same role and job as food-bank-basket-allocation (flagship-003), which already has expiry dates and a rolling fairness score. Its unique parts (kashrut level, no-names packing lists, scarce-item balance) should move there as extensions.
- soup-kitchen-menu-from-stock: no-data. Most donations are fresh produce and crates with no barcode or expiry label, and the kitchen has no structured recipe base. The core input does not exist on day one.
- charity-overlap-private-check: not-useful. The need comes before a holiday, not weekly. It depends on five organizations that must trust one another and share lists. A hash with a shared key can be broken for low-entropy ID numbers, and the legal basis for sharing recipient lists is unclear.

Kept 4, removed 8, rewritten 4. Median final score of kept ideas: 7.
