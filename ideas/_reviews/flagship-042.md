# Review flagship-042

Kept 10 of 16 (3 rewritten: 1 repaired for platform and wording, 1 platform fix, 1 resized). Median final score of kept: 8.
Size mix after review: 5 M, 5 L.

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| pharmacy-returns-credit-chase | Owner of an independent pharmacy, weekly shelf pass plus monthly ledger check; today a notebook and PDF ledgers | 8 | 8 | keep (M) |
| pharmacy-supervised-drugs-register | Responsible pharmacist, weekly count against the safe; today a handwritten register | 6 | - | removed (utility) |
| pharmacy-group-stock-balancing | Purchasing manager of a 4-branch pharmacy group, daily; today phone calls between branches | 6 | - | removed (no-data) |
| pharmacy-plain-language-med-sheets | Pharmacist at the counter, daily; today marker on the box and the leaflet PDF | 6 | - | removed (utility) |
| parapharm-price-positioning | Independent pharmacy owner pricing 3,000 items, weekly; today cost plus fixed percent and a clerk photographing shelves | 8 | 8 | keep (M) |
| foodbank-intake-expiry-allocation | Food bank warehouse manager, several pallets a week; today marker dates on cartons and memory | 8 | 8 | rewritten: size M to L (OCR, offline sync and allocation together are 2-3 weeks) |
| foodbank-basket-completion-buying | Food bank manager, weekly purchase decision; today feel plus two calls to a wholesaler | 7 | 7 | keep (L) |
| pantry-network-surplus-board | Managers of 8 food charities in one city, several times a week; today one noisy WhatsApp group | 6 | 7 | rewritten: WhatsApp Cloud API cannot read a group, so the offer is pasted or shared into a PWA, and the board notifies only matching charities |
| aid-lists-private-coordination | Welfare coordinator, monthly; today phone calls family by family | 4 | - | removed (no-data) |
| social-grocery-points-checkout | Coordinator of a social grocery with 250 families, twice a week; today paper cards and hand arithmetic | 8 | 8 | keep (L) |
| soup-kitchen-food-safety-log | Soup kitchen manager, daily; today whiteboard forms filled late | 6 | - | removed (already-solved) |
| craft-consignment-shops-ledger | Ceramicist with 7 consignment shops, about twice a week; today a notebook and WhatsApp photos | 6 | - | removed (not-useful) |
| whatsapp-group-orders-desk | Home baker selling through a 400-member WhatsApp group, weekly; today scrolling, copying to a sheet, matching Bit screenshots | 7 | 7 | rewritten: platform chatbot to web-app (works on chat export or pasted messages), dropped the Cloud API group claim |
| hebrew-shop-search-service | Small online shop owner, daily search traffic and a weekly zero-result report; today the built-in search and manual keywords | 8 | 8 | keep (L) |
| supplier-pricelist-catalog-sync | Online shop owner with 9 suppliers, weekly price lists; today manual row-by-row updates | 8 | 8 | keep (M) |
| shop-accessibility-fix-queue | Small online shop owner or the agency that serves several shops, weekly scan; today an overlay plugin and 900-error reports | 7 | 7 | keep (L) |

## Removals

- pharmacy-supervised-drugs-register: utility. The hash chain is easy, the explanation heuristic is thin, and the legal status of an electronic register in place of the paper one is unclear. Only one real hard part.
- pharmacy-group-stock-balancing: no-data. It needs live sales exports from four branches and enough history for per-item forecasts of slow pharmacy items. A student team cannot get that on day one, and the group size is very small.
- pharmacy-plain-language-med-sheets: utility. It is an explainer of leaflets built on LLM calls, with medical-safety liability that a student team cannot carry. A strong version needs pharmacist review that does not exist at the start.
- aid-lists-private-coordination: no-data. Real family lists cannot be used, the need is monthly and not weekly, and charities would not adopt a cryptographic tool on trust.
- soup-kitchen-food-safety-log: already-solved. HACCP logging apps exist, and the rule engine is simple. Offline sync is the only hard part.
- craft-consignment-shops-ledger: not-useful. A small user group, low frequency per user, and the sales-report reading is mostly one vision-model call.
