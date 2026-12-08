# Review batch-030

| id | clever | day-one value | named user/data | buildable | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| migration-lock-estimate | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| bidi-string-preview | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| payslip-check-bot | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| offer-commute-compare | 2 | 1 | 2 | 0 | 2 | 7 | 7 | rewritten:mvp narrowed to one region and 2 offers |
| draft-number-provenance | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| ask-csv-with-n | 1 | 2 | 2 | 1 | 2 | 8 | 8 | keep |
| excel-total-audit | 2 | 2 | 2 | 2 | 2 | 10 | 9 | rewritten:platform cli->web-app |
| simpson-split | 1 | 1 | 1 | 2 | 2 | 7 | 7 | rewritten:platform notebook->web-app |
| money-rounding-fuzz | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| promo-stack-solver | 2 | 1 | 2 | 0 | 2 | 7 | 7 | rewritten:cli+Z3 ->web-app, brute force, size M |
| calendar-focus-map | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| pdf-hebrew-flip | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| submission-zip-check | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| log-line-locator | 2 | 1 | 2 | 0 | 2 | 7 | 8 | rewritten:Python only, size M |
| il-dst-tests | 2 | 1 | 2 | 2 | 2 | 9 | 9 | keep |
| visual-diff-element | 2 | 1 | 2 | 0 | 2 | 7 | 8 | rewritten:DOM boxes, size M |
| screenshot-contrast-scan | 1 | 2 | 2 | 0 | 2 | 7 | 7 | rewritten:auto detect on solid backgrounds + manual boxes |
| product-photo-qa | 1 | 2 | 2 | 2 | 1 | 8 | 8 | keep |
| who-knows-this-file | 1 | 2 | 2 | 2 | 1 | 8 | 7 | rewritten:domain->developer-tools |
| customer-list-dedupe | 1 | 2 | 2 | 1 | 2 | 8 | 8 | keep |
| card-size-photo | 2 | 1 | 1 | 0 | 2 | 6 | 7 | rewritten:size L->M, one parcel category, wow claim fixed |
| il-test-data-gen | 0 | 1 | 1 | 2 | 1 | 5 | - | removed |
| trace-blame | 1 | 1 | 2 | 2 | 0 | 6 | - | removed |
| supplier-price-diff | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |

Median final score 8.0. 24 in, 22 kept, 2 removed, 9 rewritten.

Removals:
- il-test-data-gen: generic (Faker has an Israeli locale; thin value over it)
- trace-blame: generic (thin value, IDEs already link stack frames to blame)
