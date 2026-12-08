# Review flagship-008

12 ideas in, 10 kept (4 rewritten), 2 removed. Median final score of kept: 7.

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| public-event-permits-coordination | Municipal events coordinator, weekly: emails 5 departments per request and tracks replies in Excel | 8 | 8 | kept |
| community-center-discount-requests | Community-center secretary, weekly (peak at enrollment): types payslip sums into Excel, computes per-capita income by hand | 7 | 7 | rewritten (day-one data is de-identified files plus a synthetic payslip generator, not raw family documents) |
| volunteer-shift-cancellation-fill | Evening coordinator of a food NGO, daily: asks a 300-person WhatsApp group "who can tomorrow?" | 7 | 7 | rewritten (added WhatsApp Business opt-in and approved templates, a real platform limit) |
| donated-furniture-matching | Furniture-charity coordinator, weekly: remembers donations from WhatsApp photos, sets truck order by phone | 7 | 7 | kept |
| attendance-sheets-funder-reports | Youth-program coordinator, weekly sheets and a quarterly week of retyping for 4 funders | 7 | 7 | kept |
| urban-tree-pruning-cycles | Municipal gardening manager, weekly: picks where 2 pruning crews go from an Excel survey and 106 calls | 7 | 7 | kept |
| waste-contractor-billing-check | Sanitation budget manager: weekly weigh tickets, monthly invoice sign-off with a manual sample | 6 | 7 | rewritten (weekly ingest and flagging in the week the anomaly happens, not only at month end) |
| day-center-transport-routes | Transport coordinator of a senior day center, daily at 07:00: re-plans 4 minibus routes by phone | 8 | 8 | kept |
| community-center-payments-reconcile | Community-center bookkeeper, weekly: matches hundreds of bank lines to registrations by hand | 7 | 7 | kept |
| mentoring-pairs-matching | Volunteer coordinator of a mentoring NGO, weekly: re-matches mentors, reads unread Google Form reports | 6 | 7 | rewritten (150 labelled pairs is too few for a trained model, so the early warning is a transparent trend model checked on last year) |

## Removed

- municipal-notices-translation-memory: already-solved. Translation memory with a glossary and fuzzy match is what CAT tools such as MateCat already do for free. The gap is only a thin phone-approval and poster layer. A year of clean parallel translations also probably does not exist, because the translations sit in WhatsApp chats.
- sidewalk-seating-clearance: no-data. The core needs sidewalk polygons, poles and trees as GIS layers. Open data and OSM mostly have sidewalks as lines, and a pilot city's layers are not a given. After that the only hard part is one clearance-width geometry computation.

## Notes

No duplicates inside the batch. The three community-center ideas serve different roles (secretary, bookkeeper, youth coordinator) and different jobs.
Remaining risk: most ideas need a partner's real export. Each one has a synthetic-data fallback in the MVP or a public source (OSM, data.gov.il).
