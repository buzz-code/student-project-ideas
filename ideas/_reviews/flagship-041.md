# Review flagship-041

Batch theme: hospital wards, special-education schools, animal shelters. 16 ideas in, 14 kept, 2 removed, 4 rewritten. Median final score of kept: 7.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| daycare-infusion-chair-planner | Head nurse of a day-care ward, daily: schedules 45 patients on 14 chairs in Excel and re-plans by phone | 8 | 8 | keep |
| ward-room-isolation-placement | Shift charge nurse, every shift: places 6-10 admissions on a whiteboard under isolation and gender rules | 7 | 7 | keep |
| wound-photo-round-tracker | Wound-care nurse, weekly round of 25 patients: paper ruler plus private-phone photos | 7 | 7 | keep |
| nurse-shift-swap-chains | Ward head nurse, weekly: checks 10-20 swap requests by hand against rest and staffing rules | 8 | 8 | keep |
| ward-shared-equipment-locator | Charge nurse, most shifts: phones other wards for a free pump | 5 | - | removed (already-solved) |
| ward-procedures-diff-ack | Ward head nurse, weekly: prints circulars, asks staff to read in WhatsApp, no read record | 7 | 7 | keep |
| special-ed-shuttle-morning-board | Transport coordinator, every school morning at 06:30: dozens of WhatsApp messages and phone calls | 8 | 8 | keep |
| exam-accommodations-room-planner | Inclusion coordinator, weekly: matches 140 students' accommodations to tests, rooms and free teachers | 6 | 7 | rewritten (framed as weekly planning of all tests, not only exam weeks) |
| age-21-transition-rights-tracker | Transition coordinator, weekly: 20-30 families in binders and Excel, missed deadline costs money or a placement | 7 | 7 | keep |
| adapted-materials-team-library | Special-ed teachers, weekly: rebuild adapted worksheets because scanned files are not searchable | 7 | 7 | keep |
| school-shelter-buddy-assignment | School security coordinator, daily: printed buddy list valid only when everyone is present | 7 | 7 | keep |
| shelter-adoption-applications-matcher | Adoption coordinator, weekly: 30-50 forms, phones every applicant, matches by memory | 6 | 7 | rewritten (ranking calibrated on the shelter's own past adoptions and returns) |
| shelter-intake-legal-timeline | Intake worker, daily: 5-10 animals on paper cards, legal clocks kept in memory | 7 | 7 | rewritten (removed neutering wording, content policy) |
| shelter-sponsors-bank-reconcile | Donor coordinator, weekly: matches 600 recurring donors to bank, card and Bit exports by hand | 7 | 7 | keep |
| adoption-day-loadout-planner | Adoption-day organizer, weekly: picks 12-15 dogs and cars in a WhatsApp group | 5 | - | removed (utility) |
| shelter-voice-behavior-notes | Shelter trainer, twice a week: dozens of voice messages nobody listens to for 80 dogs | 8 | 8 | rewritten (a bot cannot sit in a WhatsApp group, so volunteers forward to a dedicated number and the old history is imported from the group export) |

## Removals

- ward-shared-equipment-locator: already-solved. It is QR scanning plus a board, a standard asset-tracking pattern. Its only hard part (offline merge) is small, the forecast is weak, and it needs every nurse to scan every transfer.
- adoption-day-loadout-planner: utility. Choosing 14 dogs and 4 cars is a 20-minute weekly task. The lead capture is plain CRUD, and the dog-compatibility constraints are tiny.

## Notes

- Five ideas in this batch share the shelter setting, but each serves a different role (adoption coordinator, intake, donors, trainer), so none was dropped as a duplicate.
- Scores for wound-photo-round-tracker and age-21-transition-rights-tracker stay at 7 because of the data risk (wound segmentation without training data, legal rule table) and are kept for their weekly use by a named role.
