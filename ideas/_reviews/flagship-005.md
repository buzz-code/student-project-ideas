# Review: flagship-005

| id | usefulness line | before | after | action |
|---|---|---|---|---|
| field-service-dispatch-board | Owner or dispatcher of a 5-technician plumbing/electrical business, daily; WhatsApp, phone and a notebook. Closest: Jobber, ServiceTitan (no Hebrew intake, costly). | 8 | 8 | kept |
| supplier-pricelist-quotes | Independent electrician, several quotes a week; copies items by hand from 3 supplier PDFs. | 7 | 7 | kept |
| periodic-maintenance-route-planner | Owner of a fire-safety business with 600 customers, weekly; Excel dates. Different job from daily dispatch (recurring compliance cycle). | 7 | 7 | kept |
| lab-sample-lineage-tracker | Biology lab of 12 grad students, weekly sample search; personal Excel files. Gap vs Benchling/LabCollector: no per-tube manual entry. | 6 | 7 | rewritten: handwriting is matched against the box's expected list (feasible), not read as free text; Benchling named as closest tool |
| core-facility-booking-billing | Core-facility manager, daily; calendar + logs + Excel. | 5 | - | removed (already-solved) |
| ta-grading-consistency | Course head with 6 graders, weekly in semester; Excel allocation, appeals at the end. | 7 | 7 | kept |
| cbs-tables-tidy-library | Student or analyst, once per research project, not weekly. | 6 | - | removed (utility) |
| knesset-protocols-research-corpus | NGO tracker, data journalist, PhD student; weekly topic checks by reading Word protocols. | 7 | 8 | rewritten: user and value sharpened to weekly trackers; day-one data is public Knesset data |
| research-group-reading-radar | Research group of 8, weekly; Scholar alerts. | 5 | - | removed (already-solved) |
| downstream-breakage-radar | Maintainer of a popular Python library, releases a few times a month; waits for bug reports. Analog: Rust crater. | 7 | 7 | kept |
| maintainer-triage-queue | OSS maintainer, daily; GitHub notifications. | 5 | - | removed (already-solved) |
| gabbai-aliyot-rotation | Synagogue gabbai, weekly; notebook and memory. | 7 | 7 | kept |

## Removals

- core-facility-booking-billing: already-solved. iLab, PPMS and Calpendo already do booking, certification and log-based billing. The rest is CRUD.
- cbs-tables-tidy-library: utility. A parser and converter library, needed per project and not weekly.
- research-group-reading-radar: already-solved. Semantic Scholar feeds, Zotero feeds and Scholar alerts cover it. The ranking part is technique-first.
- maintainer-triage-queue: already-solved. Octobox, GitHub inbox and Dosu cover notification triage and duplicate detection.
