# Review flagship-014
12 ideas in, 8 kept (3 rewritten), 4 removed. Median final score of kept ideas: 7.

| id | usefulness line | before | after | action |
|---|---|---|---|---|
| urban-renewal-residents-room | Tenant committee rep in a TAMA 38 / pinui-binui project, weekly for 1-3 years; today WhatsApp group, PDFs and a lawyer's summary | 7 | 7 | keep |
| building-faults-vendor-sla | Building committee member or management-company manager (30 buildings), weekly; today WhatsApp group and phone calls to the vendor | 6 | 7 | rewrite: removed the Business API bot (cannot join a normal group), uses chat export; added the management-company user and cross-building report |
| common-area-electricity-watch | Committee treasurer, once per two-month bill; today reads the bill | 5 | - | remove (not-useful) |
| building-cleaning-route-planner | Small cleaning contractor with 40 buildings, plans every week and collects monthly; today notebook, phone and bank transfers | 7 | 7 | keep |
| archive-photos-research-organizer | History doctoral student on archive day weekly, 400 photos a day; today one folder of 15,000 photos (closest tool: Tropy, no Hebrew OCR or auto-grouping) | 7 | 7 | keep |
| thesis-numbers-provenance | Psychology master's student with SPSS plus Word, weekly during thesis; today manual copy of numbers (closest tool: Quarto/papaja, R only) | 6.5 | 7 | rewrite: day-one data is SPSS HTML export plus public OSF scripts, not proprietary SPV |
| advisor-comments-across-drafts | Doctoral student every two weeks, and the advisor with ~10 students every week; today a manual Excel list of comments | 6 | 7 | rewrite: added the advisor view over all students, which makes it a weekly tool |
| greenhouse-trial-photo-measures | Agriculture graduate student, twice a week, hours per round; today ImageJ by hand (closest: PlantCV, no phone workflow or scheduling) | 7.5 | 7.5 | keep |
| employment-center-job-matching | Placement coordinator with 120 participants, weekly job postings; today Excel and memory | 7.5 | 7.5 | keep |
| job-search-pipeline-dedupe | Job seeker, 15 applications a week; today a spreadsheet | 6 | - | remove (already-solved) |
| shift-hours-commute-job-map | Job seeker without a car, per search; today guesses | 6 | - | remove (utility) |
| career-switch-skills-map | Career switcher or counselor, once per switch; today gut feeling | 5.5 | - | remove (not-useful) |

## Removals
- common-area-electricity-watch: not-useful. The bill comes once per two months, most common-area meters are not smart meters yet, and separating the lift from the pump at 15-minute resolution on one aggregate meter is not reliable.
- job-search-pipeline-dedupe: already-solved. Huntr, Teal and Simplify track applications. The Hebrew boards and recruiter reposts are a real gap, but it is one hard part (entity matching).
- shift-hours-commute-job-map: utility. It is one query (is there a way home at 23:00). The same hard part already sits inside employment-center-job-matching, and the data needs scraping of job boards.
- career-switch-skills-map: not-useful. Each person uses it once per career switch. ESCO has no Hebrew, and the data needs scraping of job boards.
