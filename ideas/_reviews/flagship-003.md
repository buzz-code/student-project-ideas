# Review flagship-003

| id | who opens it, how often, what they do today | before | after | action |
|---|---|---|---|---|
| homeroom-student-checkin-board | מחנכת כיתה, כל יום ראשון; היום מחברת ומעבר ידני בין מסכי משו״ב | 6 | 7 | rewritten (runs locally on the teacher's laptop, so privacy and day-one data are solved; synthetic data allowed for the demo) |
| multilingual-class-announcements | מחנכת כיתה, כל שבוע; היום וואטסאפ, Google Translate ושיחות טלפון | 6 | - | removed (already-solved) |
| school-maintenance-triage | מנהל אחזקת מוסדות חינוך ברשות, מדי יום; היום וואטסאפ, מייל וטלפון | 7 | 7 | rewritten (WhatsApp chat export as day-one input, removed non-existent 106 integration) |
| bookkeeper-client-docs-inbox | מנהלת חשבונות עם 120 לקוחות, כל שבוע ובמיוחד לפני ה-15; היום רדיפה בוואטסאפ ובטלפון והתאמה ידנית של דפי בנק | 8 | 8 | rewritten (removed open-banking claim, files only) |
| freelancer-tax-setaside | עצמאי, שבועי; היום ניחוש ושאלה לרואה החשבון פעם ברבעון | 6 | - | merged into freelancer-cash-desk |
| freelancer-late-payment-desk | עצמאי, שבועי; היום תזכורות בוואטסאפ בלי ריבית | 6 | - | removed (duplicate, merged into freelancer-cash-desk) |
| freelancer-cash-desk (new, merges the two above) | עצמאי עם עשרות לקוחות, כל שבוע; היום בדיקת בנק מול חשבוניות ב-Excel, תזכורות בוואטסאפ וניחוש מה זמין | - | 7 | rewritten (one product: bank-to-invoice matching, late-payment law interest, tax engine, cash-flow simulation; closest tools Morning and iCount track invoices but do not match the bank or set aside tax) |
| absorption-coordinator-caseboard | רכזת קליטה ברשות, כל שבוע; היום Excel וטלפון | 7 | 7 | kept |
| ulpan-leveled-reading | מורת אולפן, כל שבוע; היום פישוט ידני של טקסטים | 6 | - | removed (already-solved) |
| food-bank-basket-allocation | רכזת עמותת מזון, כל שבוע; היום Excel וזיכרון | 8 | 8 | kept |
| csa-farm-weekly-boxes | חקלאית במשק מנויים, כל שבוע; היום Excel ווואטסאפ | 7 | 7 | rewritten (removed Waze integration) |
| volunteer-medical-rides | רכזת עמותת הסעות, מדי יום; היום שיחות טלפון וקבוצת וואטסאפ | 8 | 8 | rewritten (day-one data is a WhatsApp group export, without passenger details) |
| olim-job-matching-desk | יועצת תעסוקה לעולים, כל שבוע; היום חיפוש ידני באתרי דרושים | 6 | - | removed (no-data) |

## Removals
- multilingual-class-announcements: already-solved. ClassDojo, Smart School and Google Translate already translate parent messages, and the added back-translation check is a thin layer over an LLM API.
- freelancer-late-payment-desk: duplicate. Same role and same job (collecting and knowing what is owed) as freelancer-tax-setaside. Its per-client lateness ML has too little data per freelancer, so it was merged as a simple history into freelancer-cash-desk.
- ulpan-leveled-reading: already-solved. The core job, simplifying a text to a known word list, is covered by a general LLM prompt with the list. The market is small, and the weekly gain is limited.
- olim-job-matching-desk: no-data. The job listings have no open API, and scraping the job sites breaks their terms. The quality of matching cannot be shown on day one without real CVs.
- freelancer-tax-setaside: duplicate (merged). Alone it is a tax calculator with a forecast, so its parts were moved into freelancer-cash-desk.

Median score of kept: 7. Kept 8, removed 4 (plus one merged), rewritten 6.
