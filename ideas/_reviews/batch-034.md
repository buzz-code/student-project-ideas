# Review batch-034

| id | clever | day-one | real data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| stroke-order-letters | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| hebrew-cipher-wheel | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| unique-math-worksheets | 1 | 2 | 2 | 2 | 1 | 8 | 8 | keep |
| color-hunt-hue | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| picture-sudoku-4x4 | 1 | 2 | 1 | 1 | 2 | 7 | 7 | keep |
| handwritten-answer-check | 2 | 2 | 2 | 1 | 2 | 7 | 9 | rewrite |
| hebrew-root-finder | 2 | 2 | 1 | 2 | 2 | 7 | 9 | rewrite |
| leaf-damage-tracker | 2 | 2 | 2 | 2 | 2 | 8 | 10 | rewrite |
| bed-rotation-planner | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| balcony-sun-table | 2 | 2 | 2 | 2 | 2 | 9 | 10 | rewrite |
| garden-frost-bot | 2 | 1 | 2 | 2 | 2 | 9 | 9 | keep |
| orlah-calculator | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| orchard-chill-hours | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| plain-letter-checker | 1 | 2 | 2 | 2 | 2 | 9 | 9 | rewrite |
| hmo-sms-to-calendar | 2 | 2 | 2 | 2 | 2 | 9 | 10 | rewrite |
| family-emergency-cards | 1 | 2 | 1 | 2 | 2 | 8 | 8 | rewrite |
| reading-comfort-tuner | 1 | 2 | 1 | 2 | 1 | 7 | 7 | keep |
| tap-guard-lib | 1 | 0 | 1 | 1 | 1 | 4 | - | removed |
| rollator-bench-route | 2 | 1 | 1 | 1 | 2 | 6 | 7 | rewrite |
| envgap-cli | 0 | 2 | 1 | 2 | 1 | 6 | - | removed |
| log-redactor-local | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| flakehunt-cli | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| bidilint-cli | 2 | 2 | 2 | 2 | 2 | 10 | 10 | rewrite |
| hebrew-kinship-gedcom | 2 | 2 | 2 | 2 | 2 | 9 | 10 | rewrite |

## Removals
- tap-guard-lib: thin-value (OS touch-assist already filters tremor; value for developers only, no day-one use)
- envgap-cli: generic (dotenv-linter and similar tools already do this)

Median final: 9.0
