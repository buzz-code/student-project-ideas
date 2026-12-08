# Review flagship-015

Kept 8, removed 4, rewritten 3. Median final score of kept ideas: 7. validate.py: 0 errors.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| council-decisions-followup | Local reporter, weekly. Searches scanned council PDFs by hand and phones the spokesperson. Gap vs the municipal site: no search, no link from decision to budget and tender. | 8 | 8 | keep |
| local-events-listings-desk | Local paper editor, weekly. Retypes date, time, place and price from WhatsApp poster images and checks duplicates. | 8 | 8 | keep |
| committee-resident-issues | Neighborhood committee chair, weekly. Reads dozens of WhatsApp reports, tracks 106 numbers in a sheet. Gap vs the 106 app: merges duplicate reports and shows what is open. | 7 | 7 | keep |
| tree-felling-permit-alerts | Tree-protection activist or committee, weekly. Reads PDF permit tables by hand and misses the 14-day appeal window. | 7 | 7 | rewritten: user sharpened to activist groups and committees who check weekly |
| emergency-team-hourly-coverage | Emergency team commander, weekly. Keeps a volunteer sheet and cannot see who covers each sector by hour. | 8 | 8 | keep |
| volunteer-tutor-matching | Tutoring NGO coordinator, weekly. Assigns pairs in a sheet and WhatsApp, finds replacements by hand. | 7 | 7 | keep |
| phone-friendship-call-notes | Phone-friendship coordinator, weekly. Gets notes in WhatsApp or not at all, signals get buried. | 7 | 7 | rewritten: the volunteer dictates their own summary, the senior is not recorded |
| handyman-volunteer-dispatch | Volunteer coordinator of a home-repair NGO, weekly. Dispatches by WhatsApp, volunteers drive across the city. | 6 | 7 | rewritten: added tools, parts-stop, volunteer-resident fit and two-person jobs as real routing constraints |
| municipal-data-story-desk | Local reporter, weekly leads. Anomaly feeds exist for only a few cities and anomalies are often not stories. | 6 | - | removed: no-data |
| planned-outage-vulnerable-calls | Welfare coordinator, a few times a month. The IEC already notifies registered medically-dependent customers. | 5 | - | removed: already-solved |
| tabletop-exercise-runner | Emergency commander, once a month. Authoring scenarios is the barrier and the user base is small. | 6 | - | removed: not-useful |
| volunteer-ulpan-groups | Ulpan coordinator, weekly. The adaptive test needs 200 calibrated student answers and a 150-question bank that do not exist on day one. Grouping solver duplicates tutor matching. | 6 | - | removed: no-data |

## Removals

- municipal-data-story-desk: no-data. Open 106, permit and parking data exist for a handful of cities only, and weekly anomaly counts per neighborhood are noisy.
- planned-outage-vulnerable-calls: already-solved. The IEC keeps a register of medically-dependent customers and informs them. Planned outages hit one town only a few times a month.
- tabletop-exercise-runner: not-useful. Monthly use, tiny group, and writing scenarios in a DSL is a barrier no volunteer commander will cross.
- volunteer-ulpan-groups: no-data. The IRT calibration data and item bank do not exist on day one, and without them the idea reduces to the same assignment solver as volunteer-tutor-matching.
