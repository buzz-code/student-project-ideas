# Review flagship-054

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| lab-plasmid-primer-registry | מנהלת מעבדה לביולוגיה מולקולרית, שבועי (הזמנת אוליגו וחיפוש פריימרים), היום Excel אישי ותיקיות. Gap vs Benchling/LabCollector: no per-item manual entry, sequence-aware duplicate check | 7 | 7 | rewritten: day-one data made concrete (public Addgene GenBank files plus synthetic Excel), Benchling gap stated, unverified "2023" and quota claims removed |
| field-sampling-campaign | מנהלת מעבדה לאקולוגיה או הידרולוגיה, שבועי בעונה, היום Excel, מפה מודפסת ודף. Gap vs KoBoToolbox/Epicollect5: planned-vs-received at lab intake, labels, holding time | 6 | 7 | rewritten: route order now respects the maximum time from sampling to cooling (hard part), KoBo named as closest tool |
| cohort-test-pool | סטודנטים בקורס תכנות, שבועי, היום קובצי בדיקות בוואטסאפ | 5 | - | removed |
| lab-measurement-notebook | סטודנטים במעבדת פיזיקה וכימיה ורכז המעבדה, דוח כל שבוע, היום Excel. Gap vs Jupyter+uncertainties: no code, lab-wide templates | 6 | 7 | rewritten: adopter is the lab coordinator who defines templates, day-one data is the team's own measurement tables, Jupyter named as closest tool |
| dept-project-hosting | מתרגל או מנהל מערכות במחלקה למדעי המחשב, שבועי (הדגמה למנחה), היום שכבות חינם ומכונות ידניות. Gap vs Dokku/Coolify: course roster, per-team quotas, scale to zero | 7 | 7 | rewritten: Dokku/Coolify claim softened (no "single owner" claim), roster comes from a Moodle CSV |
| ta-help-queue | מתרגלים בשעות קבלה, שבועי, היום ידיים מורמות ורשימה על הלוח | 5 | - | removed |
| small-company-recruiting | מנהלת משאבי אנוש בחברה קטנה, גיוס לכמה משרות בכל רגע, היום מייל, וואטסאפ ו-Excel | 5 | - | removed |
| employment-dates-entitlements | מנהלת משאבי אנוש יחידה בחברה של 30, מועדי ותק ואישורים, היום Excel | 5 | - | removed |
| employee-expense-claims | מנהלת משרד וצוותי שטח, שבועי, היום קבלות בוואטסאפ ו-Excel | 6 | - | removed |
| hr-policy-assistant | עובדים ומנהלת משאבי אנוש, יומי, היום שאלות בוואטסאפ | 6 | - | removed |
| hybrid-office-desks | מנהלת משרד בחברה היברידית, שבועי, היום Google Sheets והודעות | 6 | - | removed |
| cell-culture-lineage-log | חוקרים ומנהלת מעבדה בחדר תרביות משותף, יומי (רישום) ובכל זיהום (עקיבה), היום טוש על הבקבוק ומחברת. Gap vs Benchling/eLabFTW: contact tracing and risk ranking | 7 | 7 | rewritten: size L to M (team 2), because the first version is scan, lineage graph and exposure ranking without heavy ML. Cellosaurus name check added to day-one import. Overlaps in topic with flagship-005 (freezer samples), but the job differs (daily culture log and contamination trace) |
| lab-duty-roster | מנהלת מעבדה של 15 חוקרים, חודשי, היום טבלה ווואטסאפ | 5 | - | removed |
| cohort-deadline-board | נציגת מחזור של 120 סטודנטים, שבועי, היום גיליון Google Sheets ידני. Gap vs Moodle calendar: announcements, syllabus PDFs, contradictions | 7 | 7 | rewritten: day-one source is the Moodle calendar export link each student already has |
| handwritten-notes-search | סטודנטים למדעים והנדסה, שבועי ובעונת מבחנים, היום דפדוף ב-PDF. Gap vs GoodNotes/OneNote: Hebrew handwriting and formulas | 6 | 7 | rewritten: ML feasibility fixed (vision model for first pass plus a personal corrections lexicon, instead of training a recognizer from scratch) |
| attendance-gaps-payroll | מנהלת משאבי אנוש בחברה של 30, חודשי, היום רדיפה בוואטסאפ ו-Excel | 6 | - | removed |

## Removals

- cohort-test-pool: no-data. The product works only when many classmates run the tool on the same assignment, and the team has no way to produce that crowd on day one. Output sharing also raises academic-integrity questions.
- ta-help-queue: already-solved. Office-hours queue tools are common in universities (for example Berkeley's OH Queue), and Moodle and Zoom handle the waiting room. Question clustering alone is a small gap.
- small-company-recruiting: already-solved. Comeet (Israeli) and other applicant tracking systems with free or cheap small-company plans cover CV intake, stages and interview scheduling. Hiring for 3 roles is not a weekly job all year.
- employment-dates-entitlements: duplicate. The tenure-based entitlement engine is the same job that flagship-032 (leave-requests-team-coverage) already holds, and payroll systems already accrue by tenure. Events for 30 employees come about once a month.
- employee-expense-claims: already-solved. Expensya, Zoho Expense and Israeli accounting tools already read receipts, route approvals and export to accounting software. The thermal-receipt OCR gap is small.
- hr-policy-assistant: already-solved. A retrieval chatbot over policy documents is a generic pattern that Microsoft Copilot, Gemini and HR suites already offer. The permission layer is the only hard part.
- hybrid-office-desks: already-solved. Desk-booking tools (Deskbird, Robin, Envoy) already offer team anchor days and release of unused desks. A 30-person company can run on a sheet.
- lab-duty-roster: duplicate. The same fairness-aware rota job exists in the repo for teachers (teacher-break-duty-roster), volunteers and wards. A 15-person lab publishes the roster once a month.
- attendance-gaps-payroll: already-solved. Time-clock and payroll systems (Hilan, Synel) already compute 125% and 150% overtime and holiday rules. The remaining manual job is chasing employees, which happens monthly.

Kept 7, removed 9, rewritten 7. Median final score of kept ideas: 7. Size mix after review: 4 L (plasmid, field sampling, project hosting, handwritten notes) and 3 M (measurement notebook, culture log, deadline board).
