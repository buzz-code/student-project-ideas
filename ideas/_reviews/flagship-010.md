# Review: flagship-010

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| shelter-medical-rounds | טכנאית וטרינריה במקלט, כל בוקר, לוח מחיק ו-Excel ווואטסאפ | 8 | 8 | keep |
| foster-network-matching | רכזת אומנה בעמותה, שבועי, זוכרת בראש ומעתיקה דיווחי משקל מוואטסאפ ל-Excel | 6 | 7 | rewritten: חילוץ משקל ותרופות מהודעות עבריות חופשיות הוא עכשיו חלק קשה שני, גודל L |
| street-cat-tnr-campaign | וטרינרית עירונית ורכזת TNR, שבועי, קבוצת וואטסאפ ותורים לפי מי שהתקשר | 6 | 7 | rewritten: הקלט הוא ייצוא הקבוצה, לא אפליקציה שמאכילות צריכות לאמץ. זיהוי חתול מתמונה הועבר להרחבות |
| shelter-adoption-applications | רכזת אימוץ, שבועי, קוראת 80 טפסים ומתקשרת | 6 | - | removed |
| bookkeeper-bank-reconciliation | מנהלת חשבונות במשרד, שבועי, שורה מול שורה ב-Excel וחשבשבת | 8 | 8 | keep |
| tax-authority-letters-triage | מזכירת משרד הנהלת חשבונות, שבועי, ממיינת דואר ורושמת מועדים | 7 | 7 | keep |
| vat-report-precheck | מנהלת חשבונות, פעם בחודש, בדיקה ידנית לפני ה-15 | 6 | - | removed |
| accounting-office-workload | בעלת משרד, לפני כל מועד, לפי תחושה | 6 | - | removed |
| excel-report-sql-migration | אנליסטית ביחד עם מעבר למחסן נתונים, פרויקט חד-פעמי | 5 | - | removed |
| ab-test-review-desk | אנליסט, שבועי, סיכום ניסויים ידני | 5 | - | removed |
| supermarket-price-files-series | אנליסטית תמחור אצל ספק מזון, שבועי, קונה דוח או שולחת עובד לצלם מדפים | 8 | 8 | keep |
| analyst-extract-pii-check | אנליסטית וממונה פרטיות בביטוח או בבית חולים, שבועי, בדיקה בעין | 6 | 7 | rewritten: שער שיתוף עם מדד k-אנונימיות ויומן אישורים במקום כלי שורת פקודה לסריקה |

## Removals

- shelter-adoption-applications: utility. החלק הקשה הוא חילוץ מטופס פתוח ודירוג, כלומר בעיקר קריאת מודל שפה. אחרי תיקון הוא עדיין מתחת ל-7 וחופף לעולם של שאר הרעיונות בתחום.
- vat-report-precheck: utility. בדיקת כפילויות וחריגות עונתיות, פעם בחודש. תוכנות הנהלת חשבונות כבר מזהות כפילויות, והפער קטן.
- accounting-office-workload: no-data. אין לסטודנט יומני שעות של משרד אמיתי. בלי נתונים כאלה המתזמן הוא קישוט, והשוק של בעלות משרד קטנות מצומצם.
- excel-report-sql-migration: not-useful. מעבר למחסן נתונים קורה פעם בכמה שנים בארגון. כלי טכני חכם, אבל אף תפקיד לא עושה זאת מדי שבוע.
- ab-test-review-desk: already-solved. Eppo, Statsig ו-Optimizely כבר כוללים בדיקת SRM ובדיקות רציפות, והנתונים האמיתיים של ניסויים לא זמינים לצוות סטודנטים.
