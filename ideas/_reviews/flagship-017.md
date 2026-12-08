# Review flagship-017

Kept 9, removed 3, rewritten 3. Median final score of kept ideas: 7. validate.py: 0 errors.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| caregiver-agency-visits-placements | Coordinator at a private caregiving agency, weekly. Builds the visit list and tracks visa and permit dates in Excel, finds replacements by phone. | 8 | 8 | keep |
| parent-referrals-documents-timeline | Adult children caring for an elderly parent, weekly. Scroll the family WhatsApp group for referrals and forms. Gap vs HMO apps: they do not ingest photos from the group or warn on an expired form before an appointment. | 7 | 7 | keep |
| law-trust-account-ledger | Bookkeeper at a small law firm, weekly. Matches the bank statement to an Excel sheet per client file. | 7 | 7 | keep |
| collection-files-next-action | Collection firm lawyer and two secretaries, daily. Pick the day's files from case-software lists by memory. | 8 | 8 | keep |
| gazette-insolvency-watch | Intern at a commercial law firm, weekly. Searches long Gazette PDFs by hand for client, supplier and debtor names. | 7 | 7 | keep |
| hearing-coverage-assignment | Office manager of a large litigation firm or an insurer legal department, weekly. Assigns 80-100 hearings in Excel and WhatsApp. A firm of five lawyers was too small for a real solver, so the user is now a 20-lawyer team. | 6 | 7 | rewritten: user scaled to 20 lawyers and 90 hearings, size L, team 3 |
| kollel-stipend-attendance | Kollel secretary, weekly typing and monthly payout. Types signature sheets into Excel, formulas break when a rule changes. | 8 | 8 | keep |
| yeshiva-shabbat-buses | Transport coordinator at a yeshiva, weekly. Collects sign-ups in WhatsApp, calls the bus company, builds routes by hand. | 7 | 8 | rewritten: added coordinator typing on behalf of students without WhatsApp (many use kosher phones) |
| yeshiva-kitchen-order-forecast | Kitchen manager at a yeshiva, twice weekly. Orders by feel, food is thrown away. | 6 | 7 | rewritten: gradient boosting on one year of data replaced by Hebrew-day-type baseline with weekly trend, day-one data gap filled by a short form |
| caregiver-texture-menu-planner | Daughter of an elderly diabetic parent, weekly. One family at a time, and texture level per recipe does not exist as data. | 6 | - | removed: utility |
| land-registry-extract-check | Real-estate lawyer, a few times a month. Parsing one structured PDF and diffing two of them is one hard part, not two. | 6 | - | removed: utility |
| gemach-loans-guarantors | Gemach treasurer, monthly. 120 loans fit in a sheet, exposure per guarantor is a join, and ready gemach software exists. | 6 | - | removed: utility |

## Removals

- caregiver-texture-menu-planner: utility. A constraint menu planner for one household, with no adopting organization and no texture data per dish.
- land-registry-extract-check: utility. It reads and compares one document type, with no case system around it and a single real hard part.
- gemach-loans-guarantors: utility. CRUD plus Masav files, and the guarantor graph is a simple query over a small sheet.
