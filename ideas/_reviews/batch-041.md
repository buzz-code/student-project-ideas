# Review batch-041

| id | clever | day-one | named user/data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| shaded-paw-route | 2 | 1 | 2 | 1 | 2 | 7 | 8 | rewritten |
| dog-name-collision | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| pet-food-unit-price | 2 | 1 | 2 | 1 | 2 | 8 | 8 | kept |
| balcony-birds-forecast | 2 | 2 | 1 | 2 | 2 | 9 | 9 | kept |
| dog-label-check | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| mbox-response-times | 1 | 2 | 2 | 2 | 1 | 7 | 8 | rewritten |
| unanswered-questions-chat | 2 | 1 | 2 | 1 | 2 | 8 | 8 | kept |
| slack-thread-for-line | 1 | 1 | 2 | 1 | 2 | 6 | 7 | rewritten |
| gmail-clip-check | 1 | 2 | 2 | 2 | 2 | 9 | 9 | kept |
| israel-us-meeting-window | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| shabbat-calendar-guard | 2 | 2 | 2 | 2 | 1 | 9 | 9 | kept |
| subscription-spotter | 1 | 1 | 2 | 2 | 1 | 7 | 7 | kept |
| card-fx-fee | 1 | 1 | 2 | 2 | 2 | 8 | 8 | kept |
| rent-index-linkage | 2 | 2 | 2 | 2 | 1 | 9 | 9 | kept |
| electricity-plan-fit | 2 | 1 | 2 | 2 | 1 | 8 | 8 | kept |
| pension-fee-lens | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| bus-leave-now | 1 | 2 | 2 | 1 | 2 | 8 | 8 | kept |
| frost-window | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| arnona-budget-split | 1 | 1 | 2 | 1 | 2 | 5 | 7 | rewritten |
| bidi-fixer | 2 | 2 | 2 | 1 | 1 | 7 | 8 | rewritten |
| lost-dog-radius | 1 | 2 | 1 | 2 | 2 | 8 | 8 | kept |
| solar-payback-il | 2 | 1 | 2 | 1 | 2 | 7 | 8 | rewritten |
| llm-call-cost-lens | 1 | 1 | 1 | 1 | 2 | 6 | - | removed (thin-value) |
| ledger-fx-vscode | 1 | 1 | 1 | 1 | 1 | 5 | - | removed (thin-value) |

## Removals
- llm-call-cost-lens: thin-value (static token estimate fails on dynamic prompts, stays under 7 after narrowing)
- ledger-fx-vscode: thin-value (hledger freelancers are a tiny group, and hledger already has price tooling)
