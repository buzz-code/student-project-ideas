# Review: flagship-046

Result: 16 reviewed, 15 kept (3 rewritten), 1 removed. Median final score of kept ideas: 7.

| id | Who opens it, how often, what they do today | Before | After | Action |
|---|---|---|---|---|
| stale-flag-sweeper | Team lead of a large repo, weekly flag review; greps five services and asks in Slack for the owner. Closest tool: Uber Piranha (needs the flag named by hand). Gap: the "safe to remove" decision from production state, and PRs split by owner. | 7 | 7 | keep |
| ci-minutes-ledger | Platform engineer, weekly; reads a CSV with one sum per repo. Closest: Datadog CI Visibility (no cost per team or per step). | 7 | 7 | keep |
| migration-rollout-pilot | Backend developer, several times a week at night; watches the run and updates Slack. Closest: squawk, pgroll (no table size, no throttled backfill). | 7 | 7 | keep |
| staging-env-queue | Developers and testers, daily; ask in a Slack channel who holds which environment. | 7 | 7 | keep |
| env-config-drift | Ops engineer, before each weekly release; compares Helm files of 40 services by hand. Closest: Argo CD diff, dyff (same environment only). | 7 | 7 | keep |
| tracking-plan-guard | Product analyst, weekly metrics meeting; plan sits in an unmaintained sheet. Closest: Avo, Segment Protocols (cost, runtime only). | 7 | 8 | keep |
| common-utility-split | Property manager of six buildings; bills of a different building arrive almost every week; Excel with a different key per building. | 6 | 7 | rewrite (monthly framing changed to the real staggered weekly flow) |
| quotes-and-owner-vote | Property manager, weekly; quotes arrive as PDF, photo and WhatsApp, copied to Excel; decision stalls in the building group. | 7 | 8 | keep |
| building-access-lists | Property manager, weekly tenant change; updates gate, intercom and WhatsApp lists by hand. | 6 | removed | no-data |
| rental-handover-protocol | Property manager with 80 apartments, weekly in summer; paper form and phone gallery. Closest: English inspection apps. | 8 | 8 | rewrite (size M to L: offline sync plus image alignment) |
| renovation-moving-coordination | Property manager, weekly; WhatsApp coordination of work hours, elevator and dumpster. | 7 | 7 | keep |
| teen-shift-pay-check | Working teens 15-18, weekly shift logging, monthly payslip check; notes in the phone. | 7 | 7 | keep |
| youth-summer-jobs-desk | Youth employment coordinator of a municipality; 600 applications and 90 employers in a Google Form and Excel. | 8 | 8 | keep |
| mechina-tryout-calendar | School preparation coordinator, weekly September-March; Excel sheet that ages every week. | 7 | 7 | keep |
| homework-load-board | Grade coordinator, weekly; hears about overload only from complaints. | 6 | 7 | rewrite (day-one data from Google Classroom or an Excel file, not only a Mashov export that may not exist) |
| family-budget-mentor-file | Volunteer financial mentor, weekly or biweekly; two hours of Excel typing before each meeting. | 8 | 8 | keep |

## Removals

- building-access-lists: no-data. Day-one data needs the import and export formats of gate and intercom controllers, and a student team cannot get them without a vendor partner. The sync diff and the permission links are thin next to that.
