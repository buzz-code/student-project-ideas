# Review flagship-027

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| building-outage-notices | מנהל אחזקה של 12 בניינים, בדיקת אתרים פעמיים בשבוע, היום גלישה ידנית ושיחות מדיירים | 7 | 7 | kept |
| apartment-leak-case-file | מנהל נכסים, 3-5 נזילות בשבוע, היום וואטסאפ ותמונות מפוזרות | 7 | 7 | kept |
| building-capital-plan | מנהל נכסים או ועד, החלטה על כל תקלה והצעה חדשה, היום Excel לכל בניין | 6 | 7 | rewritten: problem sentence now anchors on the weekly decision per new fault or quote, not the yearly plan |
| building-rounds-photo-report | מנהל אחזקה, ביקור שבועי בכל בניין, היום צילום לוואטסאפ וזיכרון | 7 | 7 | kept |
| common-area-utility-bills | מנהל של 15 בניינים, חשבונות כל חודשיים, היום משלם בלי לבדוק | 6 | - | removed |
| teacher-break-duty-roster | סגנית מנהלת, בניית סידור פעמיים בשנה ותיקון כל בוקר, היום Excel ווואטסאפ | 7 | 7 | kept |
| school-hours-allocation | מנהלת ובעלת סגנית, חלוקת שעות עונתית ממרץ עד ספטמבר, היום Excel גדול | 6 | - | removed |
| bagrut-eligibility-tracker | רכזת בגרויות, מיזוג ייצואים כל שבוע, היום Excel ידני | 7 | 7 | kept |
| gefen-catalog-budget | סגנית מנהלת, חיפוש תוכניות כמה פעמים בשנה ומעקב תקציב, היום אתר המשרד ו-Excel | 6 | - | removed |
| delivery-notes-invoice-match | מנהלת בית קפה, 6-10 אספקות ביום וחשבונית חודשית, היום חתימה בלי בדיקה | 8 | 8 | kept |
| delivery-platform-payout-check | בעל מסעדה, דוח תשלום שבועי מכל פלטפורמה, היום לא בודק או ערב ב-Excel | 7 | 7 | rewritten: Cibus (not a delivery platform) removed from integrations |
| tips-split-payroll | אחראי משמרת, חלוקה כל לילה, היום דף ו-Excel | 7 | 7 | kept |
| recipe-cost-menu-margin | בעלת ביסטרו, עדכוני מחירים שבועיים, היום תחושה וחישוב Excel שנשבר | 7 | 7 | kept |
| kashrut-alerts-product-match | משגיח ומנהל מטבח כשר, קריאה שבועית של עדכוני הרבנות, היום PDF והשוואה מהזיכרון | 7 | 7 | kept |
| bakery-production-oven-plan | מנהלת מאפייה, תוכנית ייצור כל ערב, היום סיכום ידני בוואטסאפ ו-Excel | 8 | 8 | kept |
| municipal-tenders-match | בעל חברת גינון או מנהלת המשרד, סריקה שבועית של אתרי רשויות, היום גלישה ידנית ומאגרים בתשלום | 7 | 7 | kept |

## Removals

- common-area-utility-bills: not-useful. The bills arrive every two months, and nobody checks them by hand today, so no weekly job gets replaced. Anomaly detection on six points per meter per year also gives few reliable alerts.
- school-hours-allocation: already-solved. The hours roster in Shachaf already holds the staff-and-hours model, the work peaks only from March to September, and the collective-agreement tables would need a legal source the team cannot verify. The gap over the existing system is not clear.
- gefen-catalog-budget: not-useful. A vice principal searches the catalog a few times a year, and the rest is a budget tracker in a sheet. This is close to a utility over one public catalog.

Kept 13, removed 3, rewritten 2. Median final score of kept ideas: 7.
