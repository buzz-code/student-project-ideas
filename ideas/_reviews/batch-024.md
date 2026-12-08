# Review batch-024

| id | A | B | C | D | E | before | after | action |
|---|---|---|---|---|---|---|---|---|
| apartment-sound-check | 2 | 1 | 1 | 2 | 2 | 8 | 8 | kept |
| floorplan-net-area | 2 | 2 | 1 | 1 | 2 | 6 | 8 | rewritten |
| mortgage-track-lang | 2 | 2 | 2 | 2 | 2 | 8 | 10 | rewritten |
| committee-vote-receipts | 0 | 1 | 1 | 2 | 1 | 5 | - | removed |
| moveout-photo-diff | 2 | 2 | 1 | 1 | 2 | 7 | 8 | rewritten |
| tile-cut-planner | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| deal-price-check | 2 | 2 | 2 | 1 | 2 | 9 | 9 | kept |
| contract-clause-diff | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| parking-turn-check | 2 | 2 | 1 | 2 | 2 | 6 | 9 | rewritten |
| knit-pattern-linter | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| nikud-collision-check | 2 | 2 | 1 | 1 | 2 | 8 | 8 | kept |
| weaving-draft-viewer | 1 | 2 | 1 | 2 | 1 | 7 | 7 | kept |
| pottery-tap-test | 1 | 1 | 1 | 2 | 2 | 7 | 7 | kept |
| calligraphy-consistency | 2 | 1 | 1 | 1 | 2 | 6 | 7 | rewritten |
| stencil-bridge-maker | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| mosaic-from-inventory | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| paper-model-net | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| micrography-filler | 2 | 2 | 1 | 1 | 2 | 7 | 8 | rewritten |
| dst-test-cases | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| rtl-bidi-lint | 2 | 2 | 1 | 1 | 2 | 8 | 8 | kept |
| visual-hebrew-fixer | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| cron-holiday-check | 2 | 2 | 2 | 2 | 2 | 10 | 10 | kept |
| collation-order-test | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| israeli-form-fuzzer | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |

Tests: A clever/useful, B day-one value, C user+moment+data, D buildable, E demo shows core.

## Removals
- committee-vote-receipts: thin-value (the chair enters the votes, so a receipt proves nothing about honest entry; a Merkle tree is overkill for a building committee)

Rewrites: floorplan-net-area (click-to-fill rooms, size M), mortgage-track-lang (form instead of DSL, new title), parking-turn-check (web-app, one ramp, M), calligraphy-consistency (line-level, M), micrography-filler (horizontal lines, M), moveout-photo-diff (one wall pair).
