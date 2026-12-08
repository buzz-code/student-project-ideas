# Review flagship-030

Kept 14, removed 2, rewritten 2. Median score of kept: 7.5. Size mix: 7 M, 7 L.
validate.py: no errors in flagship-030.jsonl. The one remaining error is in flagship-024 (pest-scouting-map), outside this batch.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| event-guest-shuttle-planner | Event producer, 3-4 events a week, counts shuttle riders in Excel and orders buses by guess | 8 | 8 | keep |
| event-crew-staffing | Staffing coordinator, daily, WhatsApp group of 200 workers plus a table | 8 | 8 | keep |
| event-rental-stock-calendar | Warehouse manager, daily, checks availability in Excel and memory | 8 | 8 | keep |
| catering-weekly-production-plan | Catering chef, weekly, notebook calculations and phone calls to suppliers | 8 | 8 | keep |
| event-quotes-budget-settlement | Independent producer with 8-10 parallel events, copies PDF quotes into Excel | 7 | 7 | keep |
| event-backplan-templates | Production office manager, daily, per-event files | 6 | removed | already-solved (Asana/Monday templates with dependencies cover it) |
| speech-assessment-report-builder | Speech therapist, 2-4 reports a week, norm tables plus Word by hand | 7 | 7 | keep, size L to M (DSL, calculation engine and report template fit about a week) |
| child-development-intake-file | Clinic secretary and therapist, 8-10 new families a week, paper questionnaires and scans | 7 | 7 | keep |
| physio-home-program-adherence | Private physiotherapist, 40 patients a week, printed sheets and WhatsApp videos | 6 | removed | already-solved (Physitrack and similar tools do the same job) |
| class-cancellation-makeup-planner | Community center class coordinator, 3-5 cancellations a week, WhatsApp and a table | 7 | 7 | keep |
| grant-calls-radar | Program manager at a community center or nonprofit, weekly, searches ministry and foundation sites for PDFs | 8 | 8 | keep |
| class-dropout-early-warning | Program manager, weekly, learns of a dropout only when parents ask for a refund | 5 | 7 | rewrite: the model trained on past attendance, but attendance is on paper. Now it calibrates on registration, payment and refund exports, and the wow is a backtest on those |
| community-center-parent-inquiries-bot | Community center secretary, daily, 60-100 WhatsApp messages | 6 | 7 | rewrite: day one on a website chat widget, and the 150-question test set comes from the secretary's exported WhatsApp history (no WhatsApp Business API approval needed to start) |
| live-hebrew-captions-hall | Culture coordinator, 3-4 lectures a week, hard-of-hearing audience, live typist only for big events | 8 | 8 | keep |
| program-budget-vs-actual | Program coordinator, monthly closing and weekly balance check, accounting export copied to Excel | 7 | 7 | keep |
| medical-equipment-lending-branches | Gemach branch volunteer, daily, notebook and phone calls between branches | 8 | 8 | keep |

## Removals
- event-backplan-templates: already-solved. A task template with relative dates and dependencies is a standard feature of Monday, Asana and similar tools. The Hebrew holiday skipping does not justify a product.
- physio-home-program-adherence: already-solved. Physitrack and Rehab My Patient already give exercise programs, adherence tracking and pain reports. The offline sync does not close a real gap.
