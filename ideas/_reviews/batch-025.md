# Review batch-025

| id | tests (clever/day-one/data/feasible/demo) | before | after | action |
|---|---|---|---|---|
| net-income-cliff-curve | 2/1/2/2/2 | 8 | 9 | rewritten (platform cli to web-app) |
| knesset-bill-funnel | 2/2/2/1/2 | 9 | 9 | kept |
| il-address-normalizer | 1/2/2/1/2 | 8 | 8 | kept |
| gov-csv-hebrew-fixer | 1/2/2/2/2 | 9 | 9 | kept |
| verifiable-public-draw | 1/2/2/2/2 | 9 | 9 | kept |
| move-in-evidence-notary | 2/2/2/1/2 | 9 | 9 | kept |
| hebrew-llm-output-linter | 1/1/2/1/2 | 7 | 7 | rewritten (gender rule narrowed to 30 verbs) |
| hebrew-token-cost-lab | 1/2/1/2/2 | 8 | 8 | kept |
| bidi-step-debugger | 2/2/2/1/2 | 9 | 9 | rewritten (size S to M) |
| law-section-blame | 2/1/1/1/2 | 7 | 7 | kept |
| har-what-if-replay | 1/1/2/1/2 | 7 | 7 | kept |
| regex-backtrack-lab | 1/1/2/1/2 | 7 | 7 | kept |
| agent-context-xray | 2/2/2/2/2 | 10 | 10 | kept |
| il-business-days-api | 1/2/2/2/2 | 9 | 9 | kept |
| legal-citation-verifier | 2/1/1/1/2 | 7 | 7 | kept |
| hebrew-date-phrase-parser | 1/2/2/1/2 | 8 | 8 | kept |
| contract-clause-variants | 1/1/1/1/2 | 6 | 7 | rewritten (mvp narrowed to MinHash only) |
| gov-pdf-hebrew-extractor | 1/2/2/1/2 | 8 | 8 | kept |
| cron-dst-trap-finder | 2/2/2/2/2 | 10 | 10 | kept |
| law-reference-graph | 0/1/2/1/2 | 6 | - | removed |
| seat-allocation-sensitivity | 2/2/2/2/2 | 10 | 10 | kept |
| pii-shield-for-chat | 2/2/2/1/2 | 9 | 9 | kept |
| interleaving-explorer | 1/1/1/1/2 | 6 | 7 | rewritten (wow and demo number fixed: 18 of 20) |
| checkdigit-error-lab | 1/2/1/2/2 | 8 | 8 | rewritten (typo fix) |

## Removals

- law-reference-graph: thin-value (a graph of cross-references is a curiosity with no concrete user moment).

Median final score of kept ideas: 8
