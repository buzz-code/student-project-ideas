# Review flagship-016

| id | who opens it, how often, what they do today | before | after | action |
|---|---|---|---|---|
| home-care-visit-scheduler | Care-agency coordinator, daily and weekly; Excel, WhatsApp and phone calls to five caregivers each morning | 8 | 8 | kept |
| clinic-referral-authorizations | Secretary of a private child-therapy clinic, daily and monthly; copies scanned HMO approvals into Excel | 7 | 7 | kept |
| therapy-slots-waitlist | Clinic manager, every cancellation (several a week); phones parents from memory | 6 | 7 | rewritten: the ranking model is logistic regression with a rule-based fallback until the clinic has enough history |
| speech-practice-word-builder | Speech-language therapist, weekly per child; searches word lists by hand and photographs worksheets | 7 | 7 | kept |
| therapy-goals-progress-reports | Occupational therapist, weekly notes and quarterly reports; copies from dozens of Word summaries | 7 | 7 | kept |
| discharge-letter-med-reconciliation | Adult child caring for an elderly parent, weekly pill-box filling and after each letter; paper letters and a phone note | 6 | 7 | rewritten: added the weekly pill-box sheet from the approved list, so the product is used every week and not only after a hospitalization |
| guardian-parent-accounts | Son or daughter who is the guardian, monthly closing and an annual report; receipt box and Excel | 6 | 7 | rewritten: added monthly closing with missing receipts and a read-only view for siblings |
| elderly-day-center-attendance | Day-center administrator, every morning; phone calls, WhatsApp to drivers, paper attendance | 8 | 8 | kept |
| physio-home-exercise-reps | Physiotherapist, weekly; paper exercise sheet and "did you practice?" | 6 | removed | removed |
| official-letters-deadline-desk | Adult with ADHD, weekly mail; piles of letters | 5 | removed | removed |
| adhd-coach-client-checkins | ADHD coach with about 15 clients, daily; WhatsApp scrolling | 4 | removed | removed |
| ot-handwriting-progress | Occupational therapist, per treatment; visual check of worksheets | 6 | removed | removed |

## Removals

- physio-home-exercise-reps: already-solved. Kemtai (Israeli) and Physitrack already count repetitions from a phone camera. The gap, on-device privacy, is too thin to carry a month of work.
- official-letters-deadline-desk: utility. It is an OCR plus language-model wrapper that turns one letter into a task list. The 150 labelled real government letters do not exist as a data set the team can get.
- adhd-coach-client-checkins: not-useful. About a few hundred coaches in Israel, and patterns over 15 clients and a few weeks are statistical noise. It is a WhatsApp bot plus a dashboard.
- ot-handwriting-progress: no-data. It needs scans of children's handwriting with consent and manual measurements for validation. A team cannot get this on day one, and touching-letter segmentation is a research problem.

Kept 8, removed 4, rewritten 3. Median final score of kept: 7.
