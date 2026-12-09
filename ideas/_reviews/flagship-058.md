# Review flagship-058

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| shelter-pen-placement-exposure | מנהלת מקלט, שיבוץ תאים כל בוקר, היום לוח מחיק וזיכרון | 7 | 7 | rewritten: size L to M (solver plus exposure graph is about one week), wow marked as a simulated shelter |
| shelter-municipal-holding-billing | מנהלת מקלט אזורי, חיוב חודשי לרשויות, היום Excel | 6 | - | removed |
| shelter-intake-waitlist-capacity | רכזת קליטה במקלט, יומי, היום מחברת | 6 | - | removed |
| post-adoption-followup-bot | רכזת אימוצים, שבועי, היום טלפונים ו-Excel | 6 | - | removed |
| municipal-vet-field-calls-route | פקח וטרינרי ומוקדנית עירונית, יומי, היום טלפון ורשימה | 7 | 7 | rewritten: day-one data is a generated call export on real OpenStreetMap streets, wow says so |
| shelter-lost-found-photo-match | מזכירת מקלט, יומי, היום זיכרון ובקבוצות פייסבוק | 6 | - | removed |
| accounting-office-client-chat-desk | מנהלת חשבונות במשרד, עשרות הודעות ביום, היום וואטסאפ פרטי | 7 | 7 | rewritten: wow marked as a simulated client file |
| israel-invoices-allocation-audit | מנהלת חשבונות, לפני כל דיווח מע״מ, היום בדיקה בעין | 6 | - | removed, its check moved into card-charges-missing-invoices |
| postdated-checks-cashflow-ledger | מנהלת חשבונות בעסק סיטונאי, שבועי, היום מגירה ו-Excel | 7 | 7 | rewritten: size L to M, wow uses generated check images, not real ones |
| payslip-extension-order-audit | חשבת שכר במשרד, כל חודש, היום תוכנת שכר בלי בדיקת צו | 7 | 7 | rewritten: wow uses simulated payslips |
| card-charges-missing-invoices | מנהלת חשבונות במשרד, סגירה חודשית לכל לקוח, היום מרקר על פירוט כרטיס | 7 | 7 | rewritten: merged with the allocation-number check, scope is digital PDF invoices, OCR moved to extensions |
| workbook-version-diff-audit | אנליסטית כספים, כל שבוע גרסה חדשה, היום פתיחה זו לצד זו (Spreadsheet Compare לא מסביר מי הזיז את התוצאה) | 7 | 7 | kept |
| hebrew-address-stat-area-enrichment | אנליסט נתונים, בקשה מדי פעם, היום ניקוי ב-Excel | 5 | - | removed |
| hebrew-calendar-period-comparison | אנליסטית קמעונאות, שבועי, היום הערות שוליים ידניות | 6 | - | removed |
| sales-commission-plan-engine | אנליסט תפעול מכירות, חישוב חודשי וערעורים, היום Excel מקונן | 8 | 8 | rewritten: wow uses simulated deals |
| call-center-interval-staffing-forecast | אנליסטית מוקד ומנהלת משמרות, כל שבוע, היום Excel וממוצע ארבעה שבועות | 8 | 8 | rewritten: day-one data is a public call-center dataset or a simulation |

## Removals

- shelter-municipal-holding-billing: not-useful. The job comes once a month, few regional shelters have it, and the core is a rules table plus a PDF, which is a utility.
- shelter-intake-waitlist-capacity: no-data. A shelter has too little intake history to train a vacancy forecast, and the ranking is a form with rules.
- post-adoption-followup-bot: utility. It is a scheduler plus an LLM classifier, almost one prompt, and it has no data to learn from on day one.
- shelter-lost-found-photo-match: no-data. There is no public data of the same dog photographed twice, and generic image embeddings do not tell dogs apart reliably, so the wow cannot be shown. Six shelter ideas in one batch also overlap in role.
- israel-invoices-allocation-audit: duplicate. Same role and same job as card-charges-missing-invoices (chase missing invoices before the VAT report). On its own it is a linter for one rule. The check now lives in the merged idea.
- hebrew-address-stat-area-enrichment: already-solved. Govmap and Google geocoding already handle Hebrew addresses, and the statistical-area join is one spatial query, so it is a utility.
- hebrew-calendar-period-comparison: utility. A holiday-type mapping plus a baseline in a library. The call-center forecast already covers the holiday effect inside a full product.

Kept 9, removed 7, rewritten 8. Median final score of kept ideas: 7.
