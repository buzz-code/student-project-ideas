# Review flagship-026

Kept 13, removed 3, rewritten 1. Median final score of kept ideas: 7. validate.py: 0 errors for this file. Size mix of kept ideas: 6 M, 7 L.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| exhibit-bundle-builder | Litigation secretary or intern, several times a week. Builds exhibit bundles by hand in Word and Acrobat, which do not build a right-to-left table of contents or track references in the pleading. | 7 | 7 | keep |
| discovery-review-hebrew | Litigator in a small commercial firm, daily while a discovery stage is open. Opens files one by one and tracks them in Excel, because Relativity is costly and weak in Hebrew. | 7 | 7 | keep |
| realestate-deal-file | Real estate lawyer and secretary, weekly across dozens of open deals. Run deal steps and deadlines on printed checklists and Excel. | 8 | 8 | keep |
| labor-claim-from-payslips | Labor lawyer, per new client, several a month. Retypes 40-80 payslips into Excel and computes entitlements, about one day per case. | 8 | 8 | keep |
| office-brief-memory | Lawyer drafting a motion, weekly. Asks in the office WhatsApp group or searches file names. | 7 | 7 | keep |
| incoming-mail-to-case | Law-office secretary, daily. Opens each letter, scan and email, finds the case and files it by hand. | 7 | 7 | keep |
| hebrew-legal-templates | Secretary and lawyers, daily. Copy old Word files and fix gender and number by hand. | 7 | 7 | keep |
| ward-patient-assignment | Charge nurse, every shift. Splits 36 patients among nurses on a whiteboard from memory. | 8 | 8 | keep |
| discharge-blockers-board | Ward discharge coordinator, daily. Chases blockers by whiteboard, phone calls and notes. | 6 | 7 | rewritten: prediction by a model needs ward history that does not exist on day one. Day one now uses coordinator-defined rules, and the model replaces them after weeks of logging. Unsupported "2 hours earlier" claim removed from value |
| ward-cart-expiry | Ward nurse in charge of equipment, weekly. Checks resuscitation carts and cabinets drawer by drawer on paper forms. | 7 | 7 | keep |
| hospital-porter-dispatch | Ward clerk or coordinating nurse, several times per shift, and the porter dispatcher. Phone the control room, who searches by radio for a free porter. | 7 | 7 | keep |
| nurse-training-compliance | Ward training coordinator, weekly. Tracks 40 staff members' mandatory training in Excel and sends WhatsApp reminders. | 7 | 7 | keep |
| school-library-hebrew | Elementary school librarian, daily. Manages 8,000 books and 500 readers in Excel or old single-PC software. | 7 | 7 | keep |
| ward-procedures-ack | Nurse searching for a procedure, and the head nurse chasing signatures, a few times a month. Use the hospital portal and a signature sheet. | 6 | - | removed: already-solved |
| library-topic-kits | School librarian, weekly. Builds topic book kits from memory. | 6 | - | removed: no-data |
| mobile-library-route | Regional council mobile-library coordinator, weekly. Plans a route and stock in Excel. | 6 | - | removed: not-useful |

## Removals

- ward-procedures-ack: already-solved. Hospitals already have document-control and e-learning systems, a few uses per month do not justify a new product, and the hard parts (Hebrew search, version diff) are modest.
- library-topic-kits: no-data. Hebrew children's book catalogs have almost no open summaries or topics, so the enrichment that the idea depends on has no day-one data. It is also an extension of school-library-hebrew.
- mobile-library-route: not-useful. Only a handful of councils run a mobile library, and routing 20 stops is a trivial problem, so the product reaches few users and its hard part is weak.
