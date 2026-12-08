# Review flagship-035

Kept 12, removed 4, rewritten 3. Median final score of kept: 7.
Size mix of kept: 6 M, 6 L.

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| attendance-weekly-close | HR manager of a 30-person firm, weekly and at month end, fixes clock exports by hand and chases workers on WhatsApp | 5 | - | removed (already-solved) |
| employee-lifecycle-tasks | HR manager, a few hires or exits per month in a 30-person firm, Word checklist plus WhatsApp | 5 | - | removed (not-useful) |
| payroll-change-roundtrip | HR manager, monthly, Excel to the payroll bureau and eyeball check of PDF payslips | 5 | - | removed (already-solved) |
| fleet-fines-tolls | Office manager with 12 vehicles, weekly, folder plus Excel to match fines to drivers | 7 | 7 | kept |
| volunteer-intake-pipeline | Volunteer coordinator, about 15 new applicants per week, colored Excel sheet | 7 | 7 | kept |
| rights-clinic-evening | Evening coordinator of a community rights center, twice a week, paper list plus binders | 6 | 7 | rewritten: day-one deadline extraction from a photographed decision letter replaces similar-case search, which has no data on day one (moved to extensions) |
| corporate-volunteer-days | Group coordinator of a food warehouse, 5-8 requests per week, email plus Excel | 6 | 7 | rewritten: added attendance forecast from the org's own history and re-planning with minimal changes (two real hard parts) |
| learning-center-handover | Evening coordinator of a tutoring center, nightly, coordinator notebook | 7 | 7 | kept |
| funder-prospecting-graph | Fundraiser of a mid-size nonprofit, weekly, opens Guidestar nonprofit by nonprofit and reads scanned reports | 8 | 8 | kept |
| cold-route-load-plan | Warehouse manager of a dairy and frozen distributor, every morning, memory and fixed routes | 9 | 9 | kept |
| pick-waves-walk-path | Picking team lead of a small web shop, every day, one printed order per pick walk | 7 | 7 | kept |
| driver-day-offline | Dispatcher of an 8-driver haulage firm, daily, WhatsApp photos of delivery notes | 6 | - | removed (already-solved) |
| box-and-courier-choice | Packer and ops manager of a web shop, 120 parcels per day, box chosen by eye | 6 | 7 | rewritten: removed the courier-label claim (needs a courier API), now prints a packing sheet |
| import-shipments-landed-cost | Purchasing manager of a small importer, daily, supplier and broker PDFs by email plus Excel | 8 | 8 | kept |
| storage-billing-ledger | Manager of a small 3PL warehouse with 15 clients, daily scans and monthly billing, paper plus Excel | 8 | 8 | kept |
| gtfs-changes-municipal | Transport coordinator of a regional council, weekly, phone calls to the operator and rider apps | 8 | 8 | kept |

## Removals

- attendance-weekly-close: already-solved. Meckano and Synerion already flag missing punches and overtime and have approval flows. The sick-note OCR is the only gap and it is decoration.
- employee-lifecycle-tasks: not-useful. A 30-person firm has a few hires or exits per month, and task templates in Monday or Asana already cover it. The hard parts are weak.
- payroll-change-roundtrip: already-solved. The payroll bureau portals (Hilan, Michpal) already hold change requests and approvals. Real payslip PDFs are also hard for a student team to obtain.
- driver-day-offline: already-solved. Track-POD, Onfleet and Routific already give small fleets driver apps with proof of delivery and route insertion.
