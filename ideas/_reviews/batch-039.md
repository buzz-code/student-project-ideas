# batch-039 review

Columns: clever, day-one value, user/data, buildable, demo (after repair), total before, total after.

| id | clever | day1 | user/data | build | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| plain-hebrew-letter-checker | 2 | 1 | 2 | 2 | 2 | 9 | 9 | keep |
| one-button-scan-keyboard | 2 | 1 | 1 | 1 | 2 | 7 | 7 | keep: dropped unrelated integration |
| fitts-hand-lab | 1 | 1 | 1 | 2 | 2 | 5 | 7 | rewrite: named user (designers for seniors), concrete value |
| apartment-wheelchair-fit | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| gov-site-tab-count | 1 | 1 | 2 | 2 | 2 | 8 | 8 | keep |
| reading-settings-finder | 1 | 1 | 1 | 1 | 2 | 6 | 7 | keep: borderline, 12 comparisons demo is concrete |
| bus-service-year-calendar | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| bike-network-gaps | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| sunset-accident-shift | 2 | 1 | 2 | 2 | 2 | 9 | 9 | keep |
| car-ui-glance-lab | 1 | 1 | 1 | 2 | 2 | 6 | 7 | rewrite: named user, built-in demo screens |
| transit-45min-reach | 2 | 1 | 2 | 1 | 2 | 7 | 8 | rewrite: TypeScript RAPTOR, one city, 2 transfers |
| learner-driver-junction-map | 0 | 1 | 1 | 2 | 1 | 5 | 5 | removed (thin-value) |
| lease-clause-checker | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| mortgage-history-replay | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| move-in-evidence-log | 1 | 2 | 2 | 1 | 2 | 8 | 8 | rewrite: level intermediate |
| buses-under-my-window | 2 | 1 | 2 | 1 | 2 | 8 | 8 | rewrite: size M, SQLite+Shapely instead of PostGIS |
| parents-apartment-then-now | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| building-maintenance-fund | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| cache-locality-lab | 2 | 1 | 1 | 1 | 2 | 7 | 7 | rewrite: mvp narrowed to nested for loops |
| hebrew-string-inspector | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| sql-window-playground | 1 | 1 | 2 | 2 | 2 | 8 | 8 | keep |
| race-interleaving-lab | 2 | 1 | 1 | 2 | 2 | 8 | 8 | keep |
| vat-rounding-checker | 1 | 1 | 2 | 2 | 1 | 5 | 8 | rewrite: CLI to web-app for accountants, new demo |
| israel-dst-bug-finder | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |

## Removals

- learner-driver-junction-map: thin-value (counting junction types near a test center does not tell a learner which route to practice).
