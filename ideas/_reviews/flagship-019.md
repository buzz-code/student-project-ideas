# Review flagship-019

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| energy-budget-week-planner | אדם עם תשישות כרונית, החלטה יומית ותכנון שבועי, היום מחברת ו-Excel | 7 | 7 | rewritten: Apple Health and Google Fit integrations removed (a PWA cannot read them, Google Fit is retired), manual export import moved to extensions |
| real-duration-morning-routine | מבוגר עם הפרעת קשב, כל בוקר, היום שעונים מעוררים ו-Tiimo או Routinery עם זמנים מנוחשים | 6 | 7 | rewritten: hard part made concrete (duration distribution per weekday and household, handling missing and stopped steps), closest tools named |
| adhd-semester-plan-support-center | מדריכת אסטרטגיות למידה עם 40 סטודנטים, שבועי, היום טבלת Word ו-Moodle | 8 | 8 | kept |
| elimination-diet-dietitian | דיאטנית קלינית עם 30 מטופלים, שבועי, היום יומני וואטסאפ וקריאה ידנית | 7 | 7 | rewritten: price-transparency integration removed (those files hold no ingredients), Google Calendar added for appointments |
| patient-helpline-answer-bank | מתנדבי קו תמיכה של עמותת חולים, יומי, היום גלילה בצ'אט ישן ושאלה למתנדבת ותיקה | 7 | 7 | kept |
| chronic-meds-stock-planner | חולה כרוני או בן משפחה, שבועי, היום קופסת כדורים ואפליקציית הקופה | 5 | - | removed |
| hebrew-aware-translation-memory | מתרגמת עצמאית, יומי, היום OmegaT בלי מורפולוגיה או חיפוש ידני ב-Word | 8 | 8 | kept |
| hebrew-lecture-subtitles | כותבת כתוביות במכללה או בעמותה, כמה בשבוע, היום Subtitle Edit ותזמון ידני | 7 | 7 | kept |
| certificate-translation-layout | מתרגמת מסמכים רשמיים, 15 עד 20 סריקות בשבוע, היום בנייה מחדש ב-Word | 8 | 8 | rewritten: Tesseract added to the stack because Hebrew OCR in PaddleOCR is weak, PaddleOCR kept for layout |
| sign-language-interpreter-dispatch | רכזת מוקד תרגום לשפת סימנים, יומי, היום וואטסאפ ו-Excel | 7 | 7 | kept |
| live-captioning-classroom | קלדנית תמלול במרכז נגישות, כמה פעמים בשבוע, היום Google Docs משותף | 7 | 7 | kept |
| multilingual-pages-change-tracking | רכזת תוכן בעמותה, שבועי, היום Google Docs ווואטסאפ | 6 | 7 | rewritten: second hard part added (classify an edit as cosmetic or substantive so only meaningful changes go to translators), Crowdin and Weblate gap named |
| council-settlement-status-picture | קצין חירום של מועצה אזורית, שבועי בשגרה ויומי באירוע, היום וואטסאפ והעתקה ל-Excel | 8 | 8 | rewritten: wow no longer claims a real council export, it is a simulated event built from real message examples |
| tzachi-resident-registry-merge | ראש מכלול אוכלוסייה בצח״י, כמה פעמים בחודש ובאירוע, היום ארבעה קובצי Excel | 7 | 7 | rewritten: wow marked as test data, no claim about a real settlement |
| settlement-infrastructure-offline-map | צוות אחזקה של קיבוץ או מושב, כמה פעמים בשבוע, היום מפת PDF וידע של ותיק | 6 | 7 | rewritten: closest tools QField and Mergin Maps named, gap is a non-GIS operator and the "what is disconnected" query |
| residents-questions-info-desk | אחראית מידע בצח״י, שבועי, היום תשובות אחת-אחת בוואטסאפ | 6 | - | removed |

## Removals

- chronic-meds-stock-planner: utility. The run-out forecast is date arithmetic, Medisafe and the HMO apps already track refills and renewals, and the trip-merging step is a very small optimization. It has fewer than two genuinely hard parts.
- residents-questions-info-desk: utility. It is clustering of questions plus an approval step and a board, a thin layer over embeddings. WhatsApp Business quick replies, broadcast lists and Channels cover the sending side. The WhatsApp Cloud API also cannot join resident groups, so the day-one flow as written does not work.

Kept 14, removed 2, rewritten 9. Median final score of kept ideas: 7.
