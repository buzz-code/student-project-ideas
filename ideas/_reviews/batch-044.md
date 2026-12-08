# Review batch-044

| id | clarity | day-one | real data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| plate-reader-csv-guard | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| serial-dilution-minimizer | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| qpcr-plate-randomizer | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| hplc-peak-lab | 2 | 2 | 1 | 1 | 2 | 8 | 8 | kept |
| lab-unit-checker | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| calibration-curve-guard | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| microscope-scale-bar | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| gel-ladder-sizer | 2 | 2 | 1 | 1 | 2 | 8 | 8 | kept |
| heat-safe-walk-window | 1 | 2 | 2 | 2 | 2 | 9 | 9 | kept |
| noise-dose-meter | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| health-export-sleep-midpoint | 2 | 2 | 2 | 1 | 2 | 9 | 9 | kept |
| walk-cadence-coach | 1 | 2 | 1 | 1 | 2 | 6 | 7 | rewritten |
| typing-break-gaps | 1 | 2 | 2 | 2 | 2 | 9 | 9 | kept |
| window-air-hours | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| tube-paint-mixer | 1 | 2 | 1 | 1 | 2 | 6 | 7 | rewritten |
| hebrew-font-nikud-check | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| pdf-print-preflight | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| artist-palette-timeline | 1 | 2 | 2 | 2 | 2 | 9 | 9 | kept |
| fabric-cut-layout | 2 | 2 | 2 | 1 | 2 | 9 | 9 | kept |
| mosaic-tile-inventory | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| paste-secret-guard | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| csv-schema-drift | 1 | 2 | 2 | 2 | 1 | 7 | 8 | rewritten |
| tariff-on-my-data | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| hebrew-regex-lint | 1 | 2 | 2 | 2 | 2 | 8 | 9 | rewritten |

Removals: none.

Notes: repaired walk-cadence-coach (screen must stay on), tube-paint-mixer (explicit model, user-measured colors), csv-schema-drift (user is data engineer), hebrew-regex-lint (Python \w matches Hebrew, so rule narrowed to JS/TS).
