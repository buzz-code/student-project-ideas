# Review flagship-047

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| exhibition-wall-texts-pipeline | צוות תערוכה (אוצרת, עורכת, מתרגמים, מעצב), יומי בחודשיים שלפני פתיחה, היום קובצי Word במייל | 7 | 7 | kept |
| gallery-climate-log-reports | משמרת אוספים במוזיאון, שבועי, היום קובצי CSV מאוגרים שונים ו-Excel | 7 | 7 | kept |
| hands-on-exhibit-faults-priority | מדריכי רצפה ומנהל אחזקה במוזיאון מדע, יומי, היום קבוצת WhatsApp וטבלה | 7 | 7 | kept |
| archive-scan-batch-qa | מנהלת ארכיון וסורקות, יומי, היום Excel ובדיקת מדגם בעין | 8 | 8 | kept |
| oral-testimony-index | רכזת ארכיון עדויות בבית מורשת, שבועי, היום רשימת Excel והאזנה ידנית | 8 | 8 | kept |
| museum-loan-kits-schools | רכזת חינוך במוזיאון, שבועי, היום Excel וטלפון | 6 | - | removed |
| preservation-list-permit-watch | רכז מחוז במועצה לשימור אתרים, שבועי, היום מעבר ידני על סדרי יום של ועדות | 8 | 8 | kept |
| volunteer-handwriting-transcription | רכזת מתנדבים בארכיון מורשת, שבועי, היום הקלדה ב-Word ומייל | 7 | 7 | kept |
| olim-letters-inbox | משפחת עולים ומלווה מתנדבת, שבועי, היום צילום לתרגום אוטומטי ו-WhatsApp | 6 | - | removed |
| community-interpreters-dispatch | רכזת בעמותה לעולים, יומי, היום קבוצת WhatsApp של 120 מתנדבים וטלפונים | 7 | 7 | kept |
| municipal-notices-olim-digest | רכז קליטה ברשות מקומית, שבועי, היום העתקה ותרגום ידני | 6 | 7 | rewritten: Facebook scraping and Graph API removed (not available without page ownership), sources are the site, PDFs, a dedicated mailbox and screenshots; size L to M, team 2 |
| hebrew-subtitle-qc-desk | עורכת בקרה במשרד כתוביות להרצאות וקורסים, יומי, היום בדיקה בעין ב-Subtitle Edit | 7 | 7 | kept |
| translation-agency-job-assignment | מנהלת פרויקטים במשרד תרגום קטן, יומי, היום Excel ו-WhatsApp | 7 | 7 | kept |
| revision-feedback-quality-log | עורך במשרד תרגום ומנהלת המשרד, שבועי, היום קובצי Word מסומנים והתרשמות | 6 | 7 | rewritten: added the hard parts that beat generic LQA scorecards, namely client-glossary violation detection and a classifier that learns each editor's taste versus real errors |
| book-translation-consistency | מתרגמת ספרים והעורך בהוצאה, יומי בזמן התרגום, היום קובץ הערות ב-Word וחיפוש ידני | 7 | 7 | kept |
| hebrew-ui-strings-ci-check | מתרגמת לוקליזציה ומפתח בצוות מוצר, בכל בקשת מיזוג, היום בדיקה ידנית באפליקציה | 7 | 7 | kept |

## Removals

- museum-loan-kits-schools: utility. A museum lends about 40 kits and roughly 4 to 5 loans a week, so the routing and OR-Tools solver are decoration: a spreadsheet plus a checklist already does the job, and the wow figures (310 to 190 km) are not credible at that scale.
- olim-letters-inbox: already-solved. A photo to a general multimodal assistant (Google Lens, Gemini, ChatGPT) already explains a letter and extracts the deadline, so the product is a thin wrapper, and the real gap (a case tracker for the volunteer companion) is a different, smaller product.

Kept 14, removed 2, rewritten 2. Median final score of kept ideas: 7.
