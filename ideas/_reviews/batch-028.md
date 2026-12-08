# Review batch-028

| id | clever | day-one | named data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| dog-walk-shade-loop | 2 | 1 | 1 | 1 | 2 | 7 | 7 | kept |
| stray-cat-complaint-hotspots | 1 | 1 | 2 | 2 | 1 | 7 | 7 | kept |
| cat-colony-feeding-sync | 2 | 2 | 1 | 0 | 1 | 5 | 7 | rewritten |
| aquarium-nitrogen-cycle-forecast | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| dog-food-price-per-kg | 1 | 2 | 2 | 1 | 2 | 7 | 8 | rewritten |
| smart-meter-tariff-replay | 2 | 2 | 2 | 1 | 1 | 7 | 8 | rewritten |
| window-airing-bot | 1 | 1 | 2 | 2 | 1 | 7 | 7 | kept |
| heatwave-open-cool-places | 2 | 2 | 2 | 2 | 2 | 9 | 10 | kept |
| first-of-season-sightings | 1 | 2 | 1 | 2 | 1 | 7 | 7 | kept |
| solar-boiler-evening-bot | 2 | 1 | 1 | 1 | 2 | 7 | 7 | kept |
| wheelchair-friendly-treasure-hunt | 2 | 1 | 1 | 0 | 2 | 5 | 7 | rewritten |
| photo-nonogram-no-guess | 2 | 2 | 1 | 1 | 2 | 8 | 8 | kept |
| hebrew-root-detective | 1 | 2 | 1 | 2 | 1 | 6 | 7 | rewritten |
| ear-memory-game-staircase | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| colorblind-gate-for-games | 1 | 2 | 1 | 1 | 2 | 7 | 7 | kept |
| ci-pipeline-escape-room | 1 | 1 | 1 | 1 | 1 | 4 | 5 | removed |
| gentle-pace-quiz-night | 1 | 2 | 1 | 0 | 2 | 5 | 7 | rewritten |
| bidi-visual-lint | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| easy-hebrew-notice-bot | 1 | 2 | 1 | 2 | 1 | 7 | 7 | rewritten |
| dog-garden-walk-coverage | 1 | 2 | 2 | 1 | 2 | 8 | 8 | kept |
| hebrew-text-adventure-engine | 1 | 2 | 1 | 1 | 2 | 6 | 7 | kept (day-one value: ARIA output works with any screen reader) |
| young-tree-thirst-list | - | - | - | - | - | 6 | 6 | removed |
| bus-line-stop-reader | - | - | - | - | - | 6 | 6 | removed |
| appliance-load-curve-detective | - | - | - | - | - | 6 | 6 | removed |

## Removals
- young-tree-thirst-list: thin-value. Value is thin after repair (no real need or no real data signal).
- bus-line-stop-reader: thin-value. Value is thin after repair (no real need or no real data signal).
- appliance-load-curve-detective: thin-value. Value is thin after repair (no real need or no real data signal).
- ci-pipeline-escape-room: too-big. A faithful workflow simulator stays under 7 even after narrowing.
