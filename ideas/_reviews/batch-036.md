# Review batch-036

Sub-scores (after repair): clever, day-one value, named user and real data, buildable, demo.

| id | sub-scores | before | after | action |
|---|---|---|---|---|
| rsvp-reply-parser | 2/2/2/1/2 | 9 | 9 | kept (platform fix) |
| hall-echo-check | 2/1/2/1/2 | 8 | 8 | rewritten |
| alarm-tone-notifier | 2/1/1/1/2 | 6 | 7 | rewritten |
| flash-flood-route-check | 2/1/2/1/2 | 8 | 8 | kept |
| weather-warning-relay | 1/1/2/2/1 | 7 | 7 | kept |
| field-report-structurer | 2/1/1/1/2 | 6 | 7 | rewritten |
| price-file-diff | 2/1/2/1/2 | 7 | 8 | rewritten |
| bundle-miner | 1/1/2/1/2 | 6 | 7 | rewritten |
| bank-invoice-matcher | 2/1/2/1/2 | 8 | 8 | kept (platform fix) |
| sms-segment-trimmer | 2/2/2/2/1 | 8 | 9 | rewritten |
| ceremony-run-of-show | 2/1/2/1/2 | 8 | 8 | kept |
| gate-queue-whatif | 1/1/1/2/2 | 7 | 7 | kept (platform fix) |
| ics-weather-annotator | 2/1/2/1/2 | 8 | 8 | kept (platform fix) |
| step-free-route-check | 2/1/1/1/2 | 8 | 8 | kept (platform fix) |
| box-packer-api | 1/1/2/1/2 | 6 | 7 | rewritten |
| offline-pos-sync | 2/1/1/1/2 | 6 | 7 | rewritten |
| offline-gate-tickets | 1/1/1/1/2 | 7 | 7 | kept |
| date-finder-hebrew-calendar | 2/2/2/2/1 | 8 | 8 | rewritten |
| phone-tree-builder | 1/1/1/2/2 | 7 | 7 | kept (platform fix) |
| hebrew-catalog-search-wasm | 2/1/1/1/2 | 6 | 7 | rewritten |
| volunteer-shifts-fair | 1/1/2/2/1 | 7 | 7 | kept (platform fix) |
| talk-pace-coach | 1/1/1/2/2 | 7 | 7 | kept (platform fix) |
| klm-tap-timer | 1/1/1/2/1 | 6 | 6 | removed |
| stairwell-evacuation-timer | 1/1/0/1/2 | 6 | 6 | removed |

## Removals
- klm-tap-timer: generic (KLM calculators exist, wrong domain)
- stairwell-evacuation-timer: thin-value (no real data, no day-one use for a building committee)
