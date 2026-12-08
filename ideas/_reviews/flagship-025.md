# Review flagship-025

Kept 12, removed 4, rewritten 3. Median final score of kept ideas: 7. validate.py: 0 errors for this file. Size mix of kept ideas: 6 M, 6 L.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| payroll-inputs-monthly-intake | Payroll clerk at a bookkeeping office with 40 small employers, daily in the last week of the month. Retypes photos, WhatsApp messages and Excel files into the payroll software. | 8 | 8 | keep |
| accounting-office-deadline-load | Office manager with 180 clients, weekly. Splits work among four bookkeepers by feel in Excel. | 7 | 7 | keep |
| invoice-coding-from-office-history | Bookkeeper, daily. Types hundreds of client invoices and remembers per-client rules by heart. Scanning tools do not know the client ledger. | 8 | 8 | keep |
| ledger-audit-before-vat | Bookkeeper before each VAT filing, weekly across clients. Scans ledgers by eye, and the software only checks that entries balance. | 7 | 7 | keep |
| payslip-extension-order-check | Volunteer at a workers' rights organization, weekly. Checks payslips by hand against long extension-order PDFs, two hours per worker-year. | 8 | 8 | keep |
| yeshiva-returned-debits-followup | Yeshiva secretary with 1,200 standing orders, monthly file and weekly call queue. Cross-matches bank returns to donors by hand and reaches only half. | 7 | 7 | rewritten: a learned model on one yeshiva's thin history replaced by rule weights tuned from that history |
| yeshiva-shiur-archive-search | Students and lecturers of a yeshiva, weekly. Listen through hours of recordings to find one point. Existing archives search by title only. | 7 | 7 | keep |
| yeshiva-shabbat-hosting-placement | Hosting coordinator, weekly. Phones 45 families from Tuesday, notes capacity on paper, and re-places guests after Friday cancellations. | 8 | 8 | keep |
| yeshiva-memorial-dates-desk | Office secretary, weekly. Looks up yahrzeits in old cards and a legacy file, prepares lists and letters by hand. | 7 | 7 | rewritten: the date engine now builds on hebcal with explicit edge-case rules, since a from-scratch engine is not a hard part. The hard part is card extraction and family merging |
| pharmacy-shortage-waitlist-substitutes | Pharmacist, daily. Checks three wholesaler portals, picks generics from memory, and keeps a notebook of waiting customers. | 7 | 7 | rewritten: day-one data is uploaded stock files or manual entry, not portal scraping. Allocation now accounts for pack size, dose and days of supply left |
| pharmacy-refill-readiness-deliveries | Pharmacy staff for about 300 chronic customers, weekly plan. Customers phone when out, and a courier makes three trips to one area. | 7 | 7 | keep |
| pharmacy-wholesaler-order-optimizer | Independent pharmacy owner, daily. Orders from memory, mostly from one wholesaler, and misses promotion tiers. | 8 | 8 | keep |
| tax-rulings-search-desk | Accountant at a small firm, weekly. Uses Google, paid databases and now general LLMs. | 6 | - | removed: already-solved |
| beit-midrash-library-catalog | Librarian, once per institution. Catalogs 15,000 volumes once, then rarely rescans. | 6 | - | removed: not-useful |
| pharmacy-expiry-returns-planner | Pharmacy staff, monthly shelf pass. The plan relies on GS1 2D codes with batch and expiry that Israeli packaging does not reliably carry. | 5 | - | removed: no-data |
| pharmacy-whatsapp-orders-board | Pharmacy team, daily. Shared WhatsApp inboxes already exist and the medicine reading is mostly one vision-model call. | 6 | - | removed: already-solved |

## Removals

- tax-rulings-search-desk: already-solved. Paid databases (Takdin, Nevo), gov.il search and general LLM tools cover this need, and the claim that small firms give up is weak. The product is also a retrieval corpus with little else around it.
- beit-midrash-library-catalog: not-useful. Cataloging a library is a one-time project per yeshiva. After it, nobody comes back weekly, so adoption is a single use per institution.
- pharmacy-expiry-returns-planner: no-data. Israeli medicine packages are not reliably marked with GS1 2D codes for batch and expiry, so the day-one scan flow has no data to read. Reading printed dates is a different and weaker product.
- pharmacy-whatsapp-orders-board: already-solved. Shared WhatsApp inbox tools already give assignment and status, and the extra step (naming a medicine from a photo) is close to one vision-model call. The real-time board is routine.
