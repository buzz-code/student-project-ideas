# Review flagship-032

Result: 12 kept, 4 removed, 3 rewritten. Median final score of kept ideas: 7.5 (five at 8, seven at 7). Sizes: 6 L, 6 M. validate.py: 0 errors.

| id | usefulness line (who opens it, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| driving-school-test-readiness | School secretary, weekly: decides who goes to the test from teachers' notebooks and WhatsApp photos of forms | 8 | 8 | keep |
| driving-lesson-maneuver-routes | Driving instructor, daily: picks each lesson route from memory, always the same streets. Sibling of driving-instructor-day-routes (flagship-011), which schedules the day, not the route | 7 | 7 | keep |
| private-tutor-mastery-plan | Private maths tutor, weekly: recalls from memory what each of 25 students missed and copies questions from PDFs | 7 | 7 | keep |
| leave-requests-team-coverage | HR person in a small company, weekly: checks balance in Excel and asks the manager. Closest tools (payroll systems, HiBob) lack coverage rules | 6 | 7 | rewrite: payroll-bureau context, first MVP step checks calculated balances against the existing sheet |
| saas-accounts-roster-diff | Office manager who is also IT, weekly report and each join or leave: opens and closes accounts in 15 services from memory. Torii and Zluri target larger firms | 7 | 7 | keep |
| ci-failure-cause-triage | Build-cop of a 40-developer team, daily: opens long logs and guesses infra, flaky or real. Closest: BuildPulse, Trunk. Gap: log-signature classification plus automatic bisect. Day-one data from public GitHub Actions logs | 8 | 8 | keep |
| code-reviewer-routing | Team lead, several times a day: assigns reviewers by hand from stale CODEOWNERS. Closest: GitHub auto-assignment (load only). Gap: learned familiarity and single-expert areas | 7 | 7 | keep |
| oncall-alert-noise-digest | On-call engineer, weekly handover: recalls the week from memory. Closest: PagerDuty analytics. Gap: threshold backtest on metric history | 6 | 7 | rewrite: MVP runs on exported history, so day one needs no live connection |
| recall-notices-store-stock | Owner of a four-shop grocery chain, several times a week: hears about recalls from the news and checks shelves from memory. Day-one catalog from price-transparency files | 8 | 8 | keep |
| nursing-home-inspection-reports | Geriatric-ward social worker, weekly: recommends a nursing home by personal knowledge because inspection reports are long PDFs | 8 | 8 | keep |
| reading-fluency-from-recording | Remedial-reading teacher, weekly with 20 students: counts words and errors by hand with a stopwatch. Tech overlaps first-grade-reading-practice (parent at home, daily), different role and job | 7 | 7 | rewrite: model runs locally on the school computer, so recordings of children never leave it |
| planned-roadworks-shuttle-routes | Shuttle dispatcher, weekly: finds out about closures when a driver calls at 06:10. No tool crosses published works with fleet routes | 8 | 8 | keep |

## Removals

- recruiting-inbox-source-ledger: already-solved. Comeet, Workable and Lever already unify candidate sources and detect duplicates. The one unique pain, an agency fee dispute, happens a few times a year.
- hybrid-office-desks-parking: already-solved. Robin, Skedda, Deskbird and Officely do desk and parking booking. A 30-person office with 18 desks is too small for the solver to matter.
- ci-pipeline-time-analyzer: duplicate. Same job (find the CI time sink) as ci-critical-path, ci-time-sink, ci-slowdown-bisect and ci-runner-whatif in other batches, and Datadog CI Visibility and Develocity already show critical paths.
- code-migration-campaigns: already-solved. Sourcegraph Batch Changes, Moderne and Codemod do exactly this for the same platform-team role.
