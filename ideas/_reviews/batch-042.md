# Review batch-042

Columns: clever, day-one value, named user/data, buildable, demo.

| id | clever | value | user/data | build | demo | before | after | action |
|---|---|---|---|---|---|---|---|---|
| reverse-raptor-last-bus | 2 | 1 | 2 | 1 | 2 | 8 | 8 | rewrite (mvp narrowed to one agency, no Rust) |
| trail-water-gaps | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| trip-photo-journal | 1 | 2 | 2 | 2 | 2 | 9 | 9 | keep |
| shabbat-flight-check | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| trip-weather-odds | 1 | 2 | 2 | 2 | 2 | 8 | 9 | rewrite (platform to web-app) |
| recipe-scaler-ext | 1 | 2 | 2 | 2 | 1 | 7 | 8 | rewrite (Hebrew parsing focus, concrete tagline) |
| challah-proof-planner | 2 | 2 | 2 | 2 | 1 | 9 | 9 | keep |
| shabbat-meal-critical-path | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| one-ingredient-unlock | 1 | 1 | 2 | 2 | 1 | 7 | 7 | keep |
| supermarket-unit-price | 1 | 1 | 2 | 1 | 2 | 6 | 8 | rewrite (size L to M, web-app, single manual file) |
| hebrew-echo-finder | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| hebrew-author-fingerprint | 1 | 1 | 2 | 1 | 2 | 7 | 7 | keep |
| essay-source-closeness | 1 | 2 | 2 | 1 | 1 | 7 | 8 | rewrite (desktop, DOCX/TXT only) |
| prose-diff-moves | 1 | 2 | 2 | 2 | 1 | 8 | 8 | keep |
| quote-checker-tanakh | 2 | 2 | 2 | 1 | 2 | 8 | 9 | rewrite (Torah only, size L to M) |
| card-fx-fee-audit | 2 | 2 | 2 | 2 | 2 | 9 | 10 | rewrite (static-site for non-technical user) |
| wiki-surprise-spikes | 1 | 2 | 2 | 2 | 1 | 8 | 8 | keep |
| layover-city-orienteer | 2 | 1 | 2 | 1 | 2 | 8 | 8 | rewrite (walking only, size L to M) |
| hebrew-prefix-notes-search | 1 | 1 | 2 | 1 | 1 | 6 | 8 | rewrite (FTS5, desktop UI, size M) |
| hebrew-bidi-doctor | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |
| quote-link-cite | 0 | 1 | 1 | 2 | 1 | 5 | - | removed |
| recipe-qr-card | 1 | 1 | 1 | 1 | 1 | 5 | - | removed |
| desert-dark-nights | 2 | 2 | 2 | 2 | 2 | 10 | 10 | rewrite (removed unverifiable integration) |
| error-budget-notebook | 2 | 2 | 2 | 2 | 2 | 10 | 10 | keep |

## Removals

- quote-link-cite: generic (many existing citation and text-fragment extensions, such as Zotero Connector).
- recipe-qr-card: thin-value (a QR code with a URL does the same job, and 410 bytes does not stay readable at 3 cm).
