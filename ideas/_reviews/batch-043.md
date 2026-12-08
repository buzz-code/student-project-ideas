# Review batch-043

Sub-scores: C = clever/useful, D = day-one value, U = named user and real data, B = buildable, S = demo shows the core moment.

| id | C | D | U | B | S | before | after | action |
|---|---|---|---|---|---|---|---|---|
| fridge-power-cut-clock | 2 | 1 | 2 | 1 | 2 | 8 | 8 | rewritten (removed unrelated Open-Meteo integration) |
| school-shelter-reach | 2 | 1 | 2 | 1 | 2 | 7 | 8 | rewritten (mvp narrowed to one floor, simpler stack) |
| outage-tabletop | 1 | 2 | 1 | 2 | 1 | 7 | 7 | kept |
| camp-roll-call | 1 | 2 | 2 | 1 | 2 | 7 | 8 | rewritten (size S to M, CRDT sync is not S) |
| library-flood-order | 1 | 1 | 2 | 1 | 2 | 7 | 7 | kept |
| hall-capacity | 1 | 2 | 1 | 2 | 1 | 7 | 7 | kept |
| donation-message-parser | 2 | 1 | 2 | 1 | 2 | 8 | 8 | kept |
| allergen-menu-check | 1 | 2 | 2 | 2 | 1 | 8 | 8 | rewritten (domain to food-cooking) |
| food-sort-training | 1 | 2 | 1 | 2 | 1 | 7 | 7 | kept |
| hebrew-proof-game | 1 | 2 | 1 | 2 | 1 | 7 | 7 | kept |
| nonprofit-year-game | 0 | 1 | 1 | 2 | 1 | 5 | removed | removed: generic |
| library-shelving-puzzle | 0 | 1 | 1 | 2 | 1 | 5 | removed | removed: thin-value |
| hebrew-numbers-lib | 2 | 2 | 1 | 2 | 1 | 8 | 8 | kept |
| library-peers | 1 | 2 | 2 | 2 | 1 | 8 | 8 | kept |
| food-bank-gap-map | 1 | 1 | 2 | 1 | 2 | 6 | 7 | rewritten (size L to M, CBS cluster data only) |
| budget-story-finder | 1 | 1 | 2 | 1 | 2 | 6 | 7 | rewritten (one authority file, size M, level intermediate) |
| claim-check | 2 | 1 | 2 | 1 | 2 | 6 | 8 | rewritten (size M, percent claims only) |
| pallet-parcels | 2 | 2 | 1 | 1 | 2 | 7 | 8 | rewritten (size S to M) |
| night-baseload | 1 | 2 | 2 | 2 | 1 | 8 | 8 | kept |
| roster-diff | 1 | 2 | 2 | 1 | 2 | 8 | 8 | kept |
| bank-audit | 1 | 2 | 1 | 2 | 1 | 7 | 7 | kept |
| donor-lapse | 2 | 2 | 2 | 2 | 1 | 9 | 9 | kept |
| hebrew-text-difficulty | 1 | 1 | 2 | 1 | 2 | 6 | 7 | rewritten (size M, frequency-only mvp) |
| scout-hunt | 1 | 2 | 2 | 1 | 2 | 8 | 8 | kept |

## Removals
- nonprofit-year-game: generic (a budget decision game with invented events, no difference from existing nonprofit simulators)
- library-shelving-puzzle: thin-value (a sorting puzzle; the value for a real volunteer is small after the first play)

Median of final scores of kept ideas: 8
