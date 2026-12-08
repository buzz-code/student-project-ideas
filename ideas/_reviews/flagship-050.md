# Review flagship-050
16 ideas in, 11 kept (4 rewritten), 5 removed. Median final score 7.

| id | who opens it, how often, what they do today | before | after | action |
|---|---|---|---|---|
| sped-eligibility-committee-files | Integration coordinator in a primary school, weekly, binders + Excel + WhatsApp chasing | 8 | 8 | rewritten (wow uses synthetic files, not "real" ones) |
| sped-team-meetings-scheduler | Special-ed coordinator, weekly, WhatsApp and phone to schedule 5-8 meetings | 7 | 7 | kept |
| visual-day-schedule-live | Communication-class teacher, daily, prints and tapes symbol schedules | 7 | 7 | rewritten (day-one input is the teacher's Excel/Sheet, not a system pull) |
| community-outing-planner | Special-ed teacher, weekly outing, checks lines by phone | 6 | - | removed (no-data) |
| municipal-sped-class-placement | Municipal special-ed department head, weekly Mar-Aug, Excel | 7 | 7 | kept |
| therapy-sessions-delivered-vs-entitled | School coordinator, weekly, paper sign sheets counted monthly | 7 | 7 | kept |
| caregiver-handover-manual | Relief-caregiver service coordinator, weekly, oral instructions and fridge notes | 6 | 7 | rewritten (adopter is the service coordinator, not a single family) |
| caregiver-agency-permits-tracker | Agency coordinator, daily, Excel + binders for 300 files | 8 | 8 | kept |
| caregiver-family-matching | Placement coordinator, weekly, memory + WhatsApp lists | 6 | - | removed (no-data) |
| doctor-visit-without-family | Family of an elderly person, about monthly, phone call from the hallway | 5 | - | removed (not-useful) |
| tour-day-preflight-check | Tour guide / small tour office, before every tour, phone calls and INPA site | 7 | 7 | kept |
| guide-source-library | Tour guide, weekly prep, Drive folders and binders | 6 | - | removed (already-solved) |
| tour-supplier-settlement | Incoming-tourism accountant, weekly, 15-25 invoices vs Excel | 7 | 7 | kept |
| kosher-group-meals-on-route | Organizer of religious group tours, per tour, phone calls to restaurants | 6 | 7 | rewritten (capacity is a manual call list, not a fake dataset) |
| regional-open-this-week | Regional tourism association coordinator, weekly, calls 80 businesses | 7 | 7 | rewritten (day-one: paste replies by hand before WhatsApp API approval) |
| verified-accessible-rooms | Small accessible-travel agent, weekly inquiries, WhatsApp photos | 6 | - | removed (no-data) |

## Removals
- community-outing-planner: no-data. Step-free sidewalk and accessible-stop data is missing or patchy in OSM and GTFS, so the routing core cannot work on day one. Without it the rest is a checklist form.
- caregiver-family-matching: no-data. An agency has a few hundred past placements, which is too little to train a ranking model. With only the hard filters left, a coordinator does it in a spreadsheet filter.
- doctor-visit-without-family: not-useful. A household needs it about once a month, it requires recording doctors, and medical-ASR errors carry real risk.
- guide-source-library: already-solved. A personal archive with OCR and search is covered by Drive search and NotebookLM-type tools, and a guide does not adopt a new one for that gap. tour-day-preflight-check serves the same role better.
- verified-accessible-rooms: no-data. The room database starts empty and needs the agency's own hotel visits first, so day one has no value.

Counts: 6 M, 5 L. validate.py: 0 errors for this file.
