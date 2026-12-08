# Review batch-045

| id | clever | day-one | data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| rent-clause-diff | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| court-recess-deadlines | 2 | 2 | 2 | 1 | 2 | 9 | 10 | rewrite wow (43 days) |
| redact-il-ids | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| bader-ofer-lab | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| move-in-photo-ledger | 1 | 1 | 2 | 1 | 2 | 7 | 8 | size L->M |
| bill-graveyard | 1 | 2 | 2 | 1 | 2 | 8 | 8 | keep |
| lost-pet-search-zone | 1 | 1 | 2 | 1 | 1 | 6 | 8 | narrow mvp to cats, size L->M, rewrite wow |
| aquarium-cycle-lab | 1 | 1 | 2 | 1 | 2 | 7 | 8 | rewrite wow/tagline to rules-based status |
| cat-weight-trend | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| pet-food-label-parser | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| dog-marker-timing | 0 | 1 | 1 | 2 | 1 | 5 | - | removed |
| hot-pavement-walk | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| sms-segment-lib | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| bidi-playground | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| message-xray | 2 | 2 | 2 | 2 | 2 | 10 | 10 | fix integrations |
| mail-auth-whatif | 2 | 1 | 2 | 1 | 2 | 8 | 9 | narrow to SPF+DMARC, size L->M |
| chatbot-hebrew-fuzz | 2 | 1 | 1 | 1 | 2 | 7 | 8 | narrow to HTTP endpoint, size L->M |
| ivr-tree-analyzer | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| evidence-timeline-checker | 1 | 1 | 1 | 1 | 2 | 6 | 7 | narrow to manual pins and OSRM travel time only (no rewrite of fields) |
| bus-last-departure | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| index-whatif | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |
| vat-invoice-lib | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| prompt-guard-lab | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| vacation-bridge | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |

## Removals
- dog-marker-timing: thin-value (a tap cannot measure when the dog acted without video; no real data)
