# Review batch-020

| id | clever | day-one | real data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| notebook-replay-check | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| dataframe-row-flow | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| chart-alt-text-nb | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| error-slice-finder | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| slide-search-local | 2 | 1 | 2 | 1 | 1 | 7 | 8 | rewritten: size L->M, Python stack instead of Tauri/Rust, level |
| flaky-same-sha | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| log-clock-skew | 2 | 2 | 1 | 1 | 2 | 8 | 8 | rewritten: tech Python instead of Rust |
| sqlite-loop-queries | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| pytest-order-slowness | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| tab-stop-counter | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| bidi-string-linter | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| pr-reading-order | 1 | 2 | 1 | 2 | 1 | 7 | 7 | keep |
| download-folder-learner | 1 | 1 | 2 | 1 | 2 | 6 | 7 | rewritten: tech fixed to real library |
| easy-hebrew-check | 1 | 2 | 2 | 2 | 1 | 8 | 8 | keep |
| offline-count-crdt | 2 | 1 | 1 | 0 | 2 | 7 | 8 | rewritten: size L->M, single QR instead of multi-frame, G-Counter only |
| chat-shifts-parser | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| door-to-door-access | 2 | 1 | 1 | 1 | 2 | 7 | 8 | rewritten: size L->M, level, one fixed city |
| a4-cheatsheet-fit | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| monday-context-restore | 1 | 2 | 1 | 1 | 2 | 7 | 8 | rewritten: size S->M, level, dropped terminal history |
| retry-amplifier | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| seed-noise-check | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| org-name-linkage | 2 | 1 | 2 | 1 | 1 | 7 | 8 | rewritten: size L->M, dropped Splink, two-source MVP |
| monthly-csv-unit-drift | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| cache-size-curve | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |

Sub-scores are before repair; the buildable test rose by 1 for each rewritten row except download-folder-learner (clever 1->2 after tech fix). No removals.
