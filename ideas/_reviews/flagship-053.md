# סקירת flagship-053

16 רעיונות נבדקו. 10 נשארו (1 תוקן), 6 הוסרו. ציון חציוני סופי: 7.

| id | מי פותח, כמה פעמים, מה עושים היום | לפני | אחרי | פעולה |
|---|---|---|---|---|
| asbuilt-wall-records | קבלן שיפוצים סוגר קירות כל שבוע ופותח קיר ישן כשלקוח מתקשר; היום תמונות בגלריה בלי קנה מידה | 7 | 7 | נשאר |
| solar-fleet-yield-watch | בעל עסק תחזוקה סולארית, כל בוקר, עובר בין שלושה פורטלים של יצרני ממירים | 8 | 8 | נשאר |
| trade-lead-cost-reconcile | אינסטלטור עצמאי, בערך חודשי, משווה ביד דוח חיובי לידים ליומן שיחות | 6 | - | הוסר |
| smart-home-install-file | מתקין KNX בקריאות שירות; מעט מאוד חברות בישראל | 6 | - | הוסר |
| backflow-test-rounds | בודק מז״חים מוסמך, כל שבוע, Excel וטופס נייר שמוקלד מחדש לתבנית של כל תאגיד מים | 7 | 7 | נשאר |
| docs-examples-rot-check | מתחזק ספרייה בקוד פתוח, שבועי, מקבל דיווחי דוגמה שבורה | 6 | - | הוסר |
| contributor-funnel-weekly | צוות מתחזקים, שבועי, מחליט למי לענות לפי תחושה | 6 | - | הוסר |
| osm-israel-changeset-review | מתנדבי OSM ישראל, שבועי, עוברים ידנית על מאות ערכות שינויים; OSMCha לא מכיר עברית | 7 | 7 | נשאר |
| civic-scraper-health-board | מתנדבי מידע ציבורי (למשל הסדנא לידע ציבורי), ערב שבועי, מגלים סורק שבור חודשים אחרי | 7 | 7 | נשאר |
| regression-bisect-bot | מתחזק ספרייה, כמה פעמים בשבוע, מריץ git bisect ביד שעתיים | 7 | 7 | תוקן: גרסה ראשונה לספריות Python בלבד, כדי שנעילת תלויות לפי תאריך תעבוד ביום הראשון |
| lab-paper-triage | סטודנט במעבדה, שבועי, ממיין התראות מאמרים | 6 | - | הוסר |
| study-participant-payments | מנהלת מעבדה, שבועי, Excel ותעודות זהות ליד נתוני הניסוי וטפסים סרוקים | 7 | 7 | נשאר |
| hebrew-manuscript-collation | דוקטורנט במדעי היהדות, כמעט יומי, משווה 5-20 כתבי יד בטבלת Word; CollateX לא מכיר כתיב עברי | 8 | 8 | נשאר |
| hebrew-scales-bank | סטודנט תואר מתקדם, כמה פעמים בשנה, מחפש שאלון ומקליד אותו מחדש | 6 | - | הוסר |
| law-review-cite-check | חברי מערכת בכתב עת משפטי, שבועי בעונת עריכה, בודקים הערות שוליים ב-Excel ו-Word | 7 | 7 | נשאר |
| dig-finds-register | רשמי שטח בחפירה (יומי בעונה) ומעבדה (שבועי כל השנה), נייר ו-Access | 7 | 7 | נשאר |

## הסרות

- trade-lead-cost-reconcile: utility. הצורך חודשי ולא שבועי, והחלק הקשה היחיד הוא התאמה מטושטשת של רשומות.
- smart-home-install-file: not-useful. קהל של כמה חברות התקנה בישראל, וגם ETS מפיק תיעוד ופרוייקט השוואה בסיסי.
- docs-examples-rot-check: already-solved. mktestdocs, pytest-markdown-docs, Sphinx doctest ו-runme מכסים את רוב המקרים.
- contributor-funnel-weekly: already-solved. CHAOSS, Augur, Orbit ו-Bitergia כבר נותנים מדדי תורמים ו-bus factor.
- lab-paper-triage: already-solved. Zotero, Semantic Scholar, Scholar Inbox ו-Elicit כבר מדרגים לפי דמיון לספרייה.
- hebrew-scales-bank: not-useful. סטודנט נוגע בשאלון כמה פעמים בשנה, כך שאין חזרה שבועית של הקבוצה.
