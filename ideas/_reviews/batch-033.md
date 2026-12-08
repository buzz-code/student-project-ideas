# Review batch-033

| id | clever | day1 | data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| food-bank-van-loader | 2 | 1 | 1 | 1 | 2 | 7 | 7 | keep |
| shelf-order-lis | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| clinic-waiting-room-sim | 1 | 1 | 1 | 1 | 2 | 6 | 6 | keep |
| clinic-room-colorer | 1 | 2 | 1 | 1 | 2 | 7 | 7 | keep |
| exam-seating-solver | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| building-cost-shapley | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| cipher-trail-generator | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| hebrew-crossword-filler | 1 | 2 | 1 | 1 | 2 | 7 | 7 | keep |
| hash-chain-fund-ledger | 1 | 1 | 1 | 2 | 2 | 5 | 7 | rewritten |
| kindergarten-place-lottery | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| preschool-yard-shade | 2 | 1 | 1 | 1 | 2 | 7 | 7 | keep |
| meal-delivery-route | 1 | 1 | 1 | 1 | 2 | 6 | 6 | keep |
| tiny-cpu-pantry-game | 1 | 2 | 1 | 1 | 2 | 7 | 7 | rewritten |
| library-title-dedupe | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| timetable-change-diff | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| kitchen-batch-scaler | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| fire-drill-door-flow | 2 | 1 | 1 | 1 | 2 | 5 | 7 | rewritten |
| street-quiz-volunteers | 1 | 2 | 1 | 2 | 1 | 7 | 7 | keep |
| grundy-class-duel | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| whatsapp-order-counter | 2 | 2 | 1 | 1 | 2 | 7 | 8 | rewritten |
| shamir-word-cards | 1 | 1 | 1 | 1 | 2 | 6 | - | removed |
| schulze-committee-vote | 1 | 1 | 1 | 2 | 2 | 7 | - | removed |
| clinic-no-show-model | 1 | 0 | 1 | 1 | 2 | 5 | - | removed |
| library-cart-route | 1 | 1 | 1 | 2 | 2 | 7 | - | removed |

## Removals
- shamir-word-cards: generic (ssss and similar tools exist; no official Hebrew word list)
- schulze-committee-vote: generic (Condorcet/Schulze voting sites exist)
- clinic-no-show-model: no-data (a small clinic CSV is too small to train a useful model)
- library-cart-route: thin-value (a small library cart route saves seconds)
