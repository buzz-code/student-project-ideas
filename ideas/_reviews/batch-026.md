| id | יחס | ערך | שימוש | ניתנות לבנייה | דמו | לפני | אחרי | פעולה |
|---|---|---|---|---|---|---|---|---|
| missed-transfer-finder | 2 | 1 | 2 | 1 | 2 | 8 | 8 | keep |
| class-crossword-fill | 1 | 2 | 1 | 1 | 2 | 7 | 7 | keep |
| log-template-miner | 1 | 1 | 1 | 1 | 1 | 5 | 5 | remove |
| road-roughness-map | 1 | 1 | 2 | 1 | 2 | 7 | 7 | keep |
| algebra-step-checker | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| link-treasure-hunt | 1 | 2 | 2 | 1 | 2 | 7 | 8 | rewrite |
| route-crash-exposure | 2 | 2 | 2 | 1 | 2 | 9 | 9 | keep |
| green-per-resident | 1 | 1 | 2 | 2 | 1 | 7 | 7 | keep |
| gov-table-tidy | 2 | 2 | 2 | 1 | 1 | 8 | 8 | keep |
| circular-to-calendar | 1 | 2 | 2 | 1 | 2 | 8 | 8 | keep |
| power-bill-baseline | 2 | 2 | 2 | 2 | 1 | 9 | 9 | keep |
| photo-burst-cleaner | 1 | 2 | 1 | 2 | 1 | 6 | 7 | rewrite |
| trail-turnaround-time | 2 | 2 | 1 | 2 | 2 | 9 | 9 | keep |
| il-chat-redactor | 1 | 1 | 1 | 2 | 2 | 7 | 7 | keep |
| small-cell-guard | 2 | 2 | 1 | 1 | 2 | 8 | 8 | keep |
| word-ladder-daily | 1 | 2 | 1 | 2 | 1 | 7 | 7 | keep |
| times-table-heatmap | 1 | 2 | 0 | 1 | 1 | 5 | 5 | remove |
| sms-link-lookalike | 1 | 2 | 2 | 1 | 2 | 8 | 8 | keep |
| rtl-flip-audit | 2 | 2 | 1 | 1 | 2 | 7 | 8 | rewrite |
| gedcom-sanity | 1 | 2 | 2 | 2 | 1 | 8 | 8 | keep |
| gov-csv-encoding-fix | 1 | 2 | 1 | 2 | 1 | 7 | 7 | keep |
| open-data-change-bot | 1 | 1 | 2 | 2 | 2 | 8 | 8 | keep |
| knesset-committee-feed | 2 | 2 | 2 | 2 | 1 | 9 | 9 | keep |
| city-chain-solver | 1 | 2 | 1 | 2 | 2 | 8 | 8 | keep |

Removals:
- log-template-miner: generic (Drain3 already does this; CLI value is thin).
- times-table-heatmap: generic (adaptive times-table drills are common; no real data).

Columns: practitioner appeal, day-one value, named user and data, buildable, demo. Rewrites: link-treasure-hunt (size M, level intermediate), photo-burst-cleaner (desktop browser, title and tagline fixed), rtl-flip-audit (size M).
