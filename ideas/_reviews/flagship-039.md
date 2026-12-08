# Review: flagship-039

Result: 8 kept (4 rewritten lightly), 8 removed. Median final score of kept ideas: 7.0.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| data-request-desk-query-memory | Analyst at a mid-size company, daily; gets data requests in Slack, mail and the hallway and rewrites old SQL from memory | 7 | 7 | kept |
| column-impact-lineage-bi | Analyst or data owner, on each schema change; greps column names in Metabase by hand | 6 | - | removed |
| branch-excel-intake-validation | Analyst at a 40-branch chain, weekly; fixes branch Excel files by hand and mails branches about missing rows | 7.5 | 7.5 | kept |
| report-gap-reconciler | Analyst answering the VP, weekly; VLOOKUP between CRM and accounting exports for half a day | 7 | 7 | kept |
| hebrew-customer-entity-resolution | Analyst, before each weekly report; merges Hebrew and English customer spellings by hand | 6.5 | 7 | rewritten (day-one data from the companies registry with spelling variants; weekly moment stated) |
| budget-workbook-semantic-diff | Finance analyst, weekly; compares budget file versions by eye | 6.5 | - | removed |
| forecast-override-tracking | Demand planner at a distributor, weekly; Excel forecast for 800 items, sales overrides never measured | 7.5 | 7.5 | rewritten (size M to L, team 3: hierarchical forecast, Hebrew calendar and value-added report are more than a week) |
| client-network-map-diff | MSP technician, weekly; remembers client networks or keeps a stale Excel | 6 | - | removed |
| pc-provisioning-profiles | MSP technician, 2-5 PCs a week; installs from a remembered list | 6 | - | removed |
| msp-software-exposure-weekly | MSP owner, weekly; does not know which PCs run a vulnerable version | 6.5 | - | removed |
| client-internet-outage-evidence | MSP technician, 3-4 clients a week; phones the ISP without data | 6.5 | - | removed |
| shared-files-exposure-review | MSP owner, weekly and after each employee leaves; checks Drive folder by folder | 7 | 7 | rewritten (day-one MVP can run on a test Drive account) |
| driving-lesson-map-replay | Driving instructor, each lesson; pads notes or nothing | 6 | - | removed |
| tutor-students-exam-calendar | Private tutor with 25 students, weekly; learns of tests two days before | 6.5 | - | removed |
| driving-school-lead-matching | School secretary, daily; asks 12 instructors in a WhatsApp group who is free | 7 | 7 | kept |
| tutor-voice-lesson-updates | Private tutor, six lessons a day; sends rushed voice notes to some parents and forgets the rest | 7 | 7 | rewritten (exam-calendar idea folded in as an extension) |

## Removals

- **column-impact-lineage-bi** -- already-solved. OpenMetadata, DataHub and sqllineage already build column-level lineage from Metabase and SQL. The gap is small and the need arises only on a schema change.
- **budget-workbook-semantic-diff** -- already-solved. Microsoft Spreadsheet Compare, xlCompare and Synkronizer already diff workbooks. The remaining gap, row alignment, does not carry a product.
- **client-network-map-diff** -- already-solved. Domotz, Lansweeper and Auvik already discover devices and show change lists for MSPs.
- **pc-provisioning-profiles** -- already-solved. Winget configuration files, Ninite Pro and Chocolatey already give declarative, repeatable PC setup. The product is a thin wrapper over them.
- **msp-software-exposure-weekly** -- already-solved. Action1 (free tier), NinjaOne and Vulners already match installed software to CVEs and rank by known exploitation.
- **client-internet-outage-evidence** -- already-solved. PingPlotter, SmokePing and Uptime Kuma already log outages and produce ISP evidence. The cross-client correlation needs many probes and is not enough alone.
- **driving-lesson-map-replay** -- not-useful. The instructor gains almost nothing weekly, nobody asks for the replay, and it is a demo more than a tool.
- **tutor-students-exam-calendar** -- duplicate. Same role and same parent-communication flow as the tutor lesson updates. Folded in as an extension there, because the extraction step alone is a utility.
