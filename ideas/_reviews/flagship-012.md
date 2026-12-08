# Review flagship-012

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| shelter-catchment-readiness | רכז לוגיסטיקה בצוות חירום יישובי, סבב בדיקות שבועי ותכנון שיבוץ, היום PDF וטופס נייר | 6 | 7 | rewritten: day-one data is a shelter list (Excel or PDF) plus OSM buildings with population estimated from CBS density, no GovMap, wow marked as a sample neighborhood |
| drill-debrief-timeline | ראש צוות חירום, תחקיר פעם בחודש, היום זיכרון וקבוצות וואטסאפ | 5 | - | removed |
| emergency-volunteer-shifts | רכזת מתנדבים ביישוב או בעמותה, סידור שבועי, היום סקרי וואטסאפ ו-Excel | 6 | 7 | rewritten: from emergency-only to weekly volunteer rota with emergency as a mode, gap versus SignUpGenius stated, domain nonprofit-volunteering |
| metric-definition-conflicts | אנליסטית או ראש צוות נתונים, שאלת "למה המספרים שונים" כל שבוע, היום פתיחת שאילתות ישנות ביד | 7 | 7 | rewritten: day-one data is an open sample warehouse with injected query variants, gap versus dbt semantic layer stated, wow no longer claims real queries |
| kpi-drop-root-cause | אנליסט בחברת מסחר, כל יום ראשון, היום טבלאות ציר אחת אחרי השנייה | 7 | 7 | rewritten: synthetic generator with injected drop as day-one data, wow marked as synthetic, Olist added |
| analytics-request-desk | ראש צוות נתונים, בקשות יומיות, היום הודעות פרטיות ומייל | 5 | - | removed |
| support-ticket-topic-coding | אנליסטית חוויית לקוח, דוח שבועי, היום סימון ידני של מדגם ב-Excel | 6 | 7 | rewritten: day-one data is Hebrew app reviews from Google Play plus the company CSV, wow marked as test data |
| cbs-tables-to-series | אנליסט בחברה או ברשות, שימוש בנתוני הלמ״ס אולי פעם בחודש, היום ניקוי ידני של Excel | 5 | - | removed |
| medication-refill-planner | משפחה עם אב מבוגר, שבועי, היום וואטסאפ ובית מרקחת | 4 | - | removed |
| caregiver-dayoff-coverage | ארבעה אחים ומטפלת, יום חופש שבועי, היום קבוצת וואטסאפ | 4 | - | removed |
| appraiser-comparable-deals | עוזרת במשרד שמאות, כמה שומות ביום, היום חיפוש באתר נדל״ן והעתקה ל-Excel | 8 | 8 | rewritten: GovMap and permit-derived fields removed from day one, only fields in the public transaction data are used, interpretable hedonic model, elevator and parking moved to extensions |
| plot-irrigation-planner | חקלאי עם כמה חלקות, תכנון שבועי, היום טבלאות הדרכה וטלפון | 7 | 7 | rewritten: Open-Meteo as fallback for IMS token, FAO-56 crop coefficients, wow marked as replay on historical weather |

## Removals

- drill-debrief-timeline: not-useful. A debrief happens once a month at best, and the core is one LLM classification prompt over exported chat. It stays at most as an extension of the volunteer rota.
- analytics-request-desk: already-solved. Jira Service Management and Slack workflows already make tickets from requests, and the search over old queries is a standard RAG setup. The effort estimate from a few closed tickets is weak, and the wow figure of 31% was invented.
- cbs-tables-to-series: utility. It is a cleaning library, and an analyst pulls a CBS table rarely, not weekly. The CBS site also offers an API for its main series.
- medication-refill-planner: already-solved. The HMO apps (Clalit, Maccabi, Meuhedet, Leumit) already show active prescriptions and renew them, and Medisafe tracks refills. The same idea (elder-meds-stock) was removed in flagship-002. Health data sent to a cloud model is also a privacy problem.
- caregiver-dayoff-coverage: utility. The group is four siblings, and the schedule is one slot per week, so the solver is decoration. Lotsa Helping Hands and a shared calendar already do the job.

Kept 7, removed 5, rewritten 7. Median final score of kept ideas: 7.
