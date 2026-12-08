# Review batch-029
Before 24, kept 24, removed 0, rewritten 15. Median score 8.
Sub-scores are in order: clever, day-one value, data, buildable, demo. Totals are after repair.

| id | clever | day1 | data | build | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| flaky-bisect | 2 | 1 | 2 | 1 | 2 | 8 | 8 | kept |
| ci-time-sink | 1 | 2 | 2 | 2 | 2 | 9 | 9 | kept |
| shoresh-grep | 2 | 1 | 2 | 1 | 2 | 6 | 8 | rewritten (mvp: one book, fixed list of 300 roots) |
| recipe-scaler | 1 | 2 | 2 | 2 | 1 | 7 | 8 | rewritten (wow: wrong portion wording) |
| kitchen-timeline | 2 | 2 | 2 | 1 | 2 | 8 | 9 | rewritten (tech: greedy scheduler, no OR-Tools WASM) |
| unit-price | 2 | 2 | 2 | 1 | 1 | 7 | 8 | rewritten (platform: cli to web-app for shoppers) |
| gitgut | 1 | 2 | 2 | 2 | 1 | 8 | 8 | kept |
| clock-skew | 2 | 1 | 1 | 1 | 2 | 6 | 7 | rewritten (mvp: one log format, two servers) |
| docker-layer-order | 2 | 2 | 2 | 1 | 2 | 9 | 9 | kept |
| lint-by-example | 2 | 1 | 1 | 1 | 2 | 7 | 7 | kept (already limited to single expressions) |
| icu-hebrew-plural | 2 | 2 | 2 | 1 | 2 | 9 | 9 | kept |
| vocab-coverage | 1 | 2 | 1 | 1 | 2 | 6 | 7 | rewritten (mvp: precomputed 5,000-word list, fixed prefixes; typo) |
| bidi-debug | 2 | 2 | 2 | 2 | 1 | 9 | 9 | kept |
| nusach-diff | 1 | 2 | 2 | 1 | 2 | 7 | 8 | rewritten (mvp: only texts with two Sefaria versions) |
| commit-archaeology | 1 | 2 | 2 | 2 | 2 | 8 | 9 | rewritten (wow: numbers now match the demo) |
| ghost-todo | 1 | 2 | 2 | 2 | 1 | 8 | 8 | kept |
| cron-collision | 1 | 2 | 2 | 2 | 1 | 7 | 8 | rewritten (wow: 6 moves needed for peak 3) |
| merge-conflict-gym | 1 | 2 | 1 | 2 | 2 | 8 | 8 | rewritten (typo only) |
| dst-tester | 2 | 2 | 2 | 2 | 1 | 9 | 9 | kept |
| opendata-row-watch | 1 | 2 | 2 | 2 | 1 | 7 | 8 | rewritten (user: terminal-using data analyst, not journalist) |
| sql-diff-fuzzer | 2 | 1 | 1 | 1 | 2 | 6 | 7 | rewritten (mvp: one table, WHERE and ORDER BY only) |
| kv-crash-lab | 2 | 1 | 1 | 1 | 2 | 6 | 7 | rewritten (level beginner to intermediate; tagline typo) |
| readme-runner | 1 | 2 | 2 | 2 | 1 | 8 | 8 | kept |
| state-machine-infer | 1 | 1 | 2 | 1 | 2 | 6 | 7 | rewritten (tech list: removed "pm4py ideas") |

Removed: none. No idea stayed under 7 after repair. No two ideas share a mechanic, user and data.
Note: the batch is almost all developer-tools and CLI. That is fine for the named users, but the site mix is weak here.
