# Review: flagship-037

Result: 16 reviewed, 11 kept (1 repaired), 5 removed. Median final score of kept ideas: 7.

| id | Usefulness line (who, how often, what they do today) | Before | After | Action |
|---|---|---|---|---|
| affected-tests-ci | Developers in a team with a large repo, on every merge request. Today: run the full 40-minute suite, or buy Launchable or Develocity. | 8 | 8 | keep (L) |
| dev-db-subset-mask | Backend developer reproducing a bug, several times a week. Today: a stale sample file, or a full production copy on the laptop. Gap versus Jailer and Tonic: Hebrew PII (ID check digit, phones) and one command. | 7 | 7 | keep (L) |
| plan-quantity-takeoff | Small electrical contractor, 2-3 plans a week. Today: print, highlighter, ruler, Excel, one evening per apartment. Closest tools (Bluebeam, PlanSwift) are English and click-per-symbol. | 8 | 8 | keep (L) |
| site-work-diary | Site foreman of a small renovation or building contractor, every day. Today: a notebook filled on Thursday, photos in WhatsApp. Closest tools (Fieldwire, Procore) are for large firms and English. Domain changed from legal-civic to real-estate-housing. | 8 | 8 | keep (L), domain fixed |
| panel-design-electrician | Independent electrician, weekly. Today: calculator, paper, hand-drawn diagram, equipment list from memory. Manufacturer software is heavy and English. | 7 | 7 | keep (L) |
| seasonal-service-recall | HVAC or solar-heater technician, weekly. Today: waits for the phone, history spread over invoices and WhatsApp. Hard parts: Hebrew line-item extraction, customer merge, area grouping. | 7 | 7 | keep (M) |
| grid-connection-requests | Contractor secretary doing solar and connection upgrades, every morning, about 20 open requests. Today: reads emails and the portal request by request. | 7 | 7 | keep (M) |
| multiday-experiment-planner | Researchers and lab manager, weekly. Today: paper calendar, swaps by request, experiments discarded when a step lands on Shabbat or the instrument is busy. Real constraint solving plus Hebrew calendar. | 8 | 8 | keep (L) |
| lab-qc-trending | Analytical lab manager, every run. Today: copy to Excel, chart when there is time, drift found late. Gap versus vendor QC modules: one tool across instruments, change-point detection. Needs real export files from a partner lab. | 7 | 7 | keep (L) |
| teaching-lab-prep | School lab technician, weekly, 10-15 lessons. Today: WhatsApp messages from teachers, manual dilution maths, shortages found at the cupboard. Repaired: added extraction of lesson, experiment and group count from pasted teacher WhatsApp messages (a real Hebrew-text hard part), and nlp in se_areas. | 6 | 7 | rewritten (M) |
| protocol-versions-deviations | Researchers and lab manager, every experiment. Today: Word files named "final 3 fixed", no record of which version failed. Size raised from M to L (Word parsing, step-level diff, phone execution mode and outcome correlation are about three weeks). | 7 | 7 | keep, size and team fixed (L) |

## Removals

- deprecation-campaigns: already-solved. Sourcegraph Batch Changes, OpenRewrite and Moderne already find a syntactic pattern across repos, rewrite it and open pull requests. The remaining gap (per-team board, CI guard) is small. A platform team runs such a campaign a few times a year.
- debt-hotspots-board: already-solved. CodeScene does hotspot ranking and change coupling, and code-maat is open source. The Jira link is the only gap.
- bug-customer-impact: no-data. It needs the per-customer configuration of a B2B SaaS with hundreds of customers. A student team cannot get that on day one. A severe bug that needs the lookup comes about monthly, not weekly.
- slow-query-weekly: already-solved. pganalyze, Datadog DBM and pgBadger cover the job. HypoPG index testing is a nice step but the product is a thin layer over pg_stat_statements.
- calibration-maintenance-log: already-solved. It is an asset and maintenance register (CMMS: Fiix, UpKeep, Gaugetrack, or Excel with reminders). The OCR of calibration certificates is one hard part, not two. It also overlaps in role with lab-qc-trending and multiday-experiment-planner.

## Counts

kept 11, removed 5, rewritten 1 (teaching-lab-prep), plus small fixes to site-work-diary and protocol-versions-deviations.
Size mix of kept ideas: 3 M, 8 L. The L share is higher than half because the M candidates in the batch were the ones that failed the usefulness or already-solved test.
