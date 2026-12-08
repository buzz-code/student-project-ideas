# Review of flagship-021

Reviewer: fresh strict critic. Result: 14 kept (7 M, 7 L), 2 removed, 3 rewritten. Median final score of kept ideas: 7.

| id | who opens it, how often, what they do today | before | after | action |
|---|---|---|---|---|
| clinic-session-planner | Speech therapist, every Thursday for 25 children, searches scanned worksheets in Drive by hand | 7 | 7 | keep |
| clinic-whatsapp-inbox | Clinic secretary, 80 WhatsApp messages a day, copies each into the calendar by hand | 7 | 7 | rewrite: day-one data is a chat export, the business API comes later |
| clinical-placement-hours | Clinical training coordinator, weekly, WhatsApp photos of signed hour sheets plus Excel | 8 | 8 | keep |
| therapy-voice-notes | Private physiotherapist, daily, writes notes from memory in the evening | 8 | 8 | rewrite: Hebrew-tuned Whisper (ivrit.ai) named for the local transcription |
| hebrew-aac-board | Speech therapist for non-speaking children, weekly board updates in English-first apps | 8 | 8 | keep |
| lab-grant-budget | Lab manager with six grants, weekly Excel reconciliation against the finance export | 7 | 7 | keep |
| lab-chem-permit-inventory | Lab manager, every shipment, Excel plus a week of counting before an inspection | 7 | 7 | keep (closest tool ChemInventory lacks the Israeli permit thresholds) |
| core-facility-queue | Sequencing core manager, about 30 submissions a week by email and Excel | 8 | 8 | keep |
| plate-layout-results | PhD student, 3-5 plates a week, layout in Excel and copy-paste of reader output | 7 | 7 | keep |
| lab-gpu-queue | Student in charge of GPU servers, daily WhatsApp "who is on gpu2" | 7 | 7 | keep (Slurm is the closest tool, the gap is setup cost for a 12-student lab) |
| lab-data-catalog | Imaging lab manager, asked several times a week where an experiment's files are | 7 | 7 | keep (OMERO needs upload and import, this scans in place) |
| helsinki-consent-tracker | Clinical research coordinator with 15 studies, weekly deadlines in Excel and binders | 7 | 7 | rewrite: day-one data is approval letters without participant details from a partner coordinator |
| issue-repro-bisect | Open-source maintainer, about 20 reports a week, 20 minutes each to reproduce by hand | 8 | 8 | keep |
| rtl-visual-checks | Front-end team of an Israeli company, every PR, someone checks RTL screens by eye | 7 | 7 | keep (Chromatic and Percy compare pixels and do not know what must mirror) |
| maintainer-review-queue | Maintainer of three projects, daily, sorts 140 GitHub notifications by hand | 6 | - | remove: already-solved |
| bench-regression-watch | Library maintainer, per release, compares benchmark numbers by eye | 6 | - | remove: already-solved |

## Removals

- maintainer-review-queue: already-solved. Octobox, the GitHub notification inbox and Graphite already give a triage inbox. The only gap is risk ranking, which is too thin for a product, and the audience of multi-repo maintainers is small.
- bench-regression-watch: already-solved. CodSpeed, Bencher, asv and github-action-benchmark are free for open source and handle CI noise. The paired-run and change-point idea does not give a clear enough gain over them.
