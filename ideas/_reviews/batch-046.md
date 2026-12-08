# batch-046 review

| id | clever | day1 | data | build | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| van-stop-order-loader | 1 | 1 | 2 | 0 | 2 | 6 | 8 | rewrite |
| bakery-route-cutoff | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| cold-chain-log | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| pick-path-slotting | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| dock-door-queue | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| rebar-cut-plan | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| supplier-delay-drift | 2 | 1 | 2 | 2 | 2 | 9 | 9 | keep |
| stock-count-mismatch | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| delivery-stop-forecast | 2 | 0 | 2 | 2 | 2 | 8 | 8 | rewrite |
| trail-sunset-start | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| shabbat-trip-check | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| exif-travel-diary | 1 | 2 | 2 | 1 | 2 | 8 | 8 | rewrite |
| tour-script-pacing | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| name-spelling-check | 2 | 2 | 2 | 1 | 2 | 9 | 9 | rewrite |
| book-club-splitter | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| translation-aligner | 1 | 1 | 2 | 0 | 2 | 6 | 7 | rewrite |
| clippings-idea-graph | 1 | 2 | 2 | 2 | 1 | 8 | 8 | keep |
| poem-meter-scan | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| zine-imposition | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| tariff-from-meter | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| drip-pressure-check | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| transit-hour-reach-map | 1 | 1 | 2 | 0 | 2 | 6 | - | removed |
| trip-debt-settle | 0 | 2 | 2 | 2 | 2 | 8 | - | removed |
| story-timeline-check | 1 | 0 | 2 | 0 | 2 | 5 | - | removed |

## Removals
- transit-hour-reach-map: generic (Mapnificent/TravelTime-like isochrone tools exist; Rust+WASM RAPTOR too big)
- trip-debt-settle: generic (Splitwise-style)
- story-timeline-check: thin-value (writers will not annotate markup; L advanced Tauri)
