# Review: flagship-043

Result: 10 kept (4 rewritten lightly), 6 removed. Median final score of kept ideas: 7.25.

| id | usefulness line (who, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| msp-backup-morning-check | Technician at a small IT-services firm, every morning; reads dozens of Veeam/Synology/Acronis mails by eye and never notices a job that went silent | 7 | 7.5 | kept |
| msp-retainer-hours-ledger | Owner of a small IT firm, weekly approval and monthly invoicing; rebuilds hours from memory, calendar and AnyDesk history | 7 | 7 | rewritten (weekly approval screen added to MVP) |
| msp-license-resale-recon | Owner of a small IT firm, once a month; compares distributor invoice to Excel | 6 | - | removed |
| msp-hardware-refresh-plan | IT provider, per client once a quarter or year; answers "what to replace" from gut feeling | 6 | - | removed |
| suspicious-mail-desk | MSP technician, daily; checks forwarded suspicious mails by hand and answers after hours | 7 | 7 | rewritten (day-one test corpus made concrete) |
| network-config-history | MSP technician, weekly; reads raw config diffs | 6 | - | removed |
| access-request-approvals | MSP technician, daily; gets "give Dana access" on WhatsApp and executes without approval trail | 7 | 7 | kept |
| parent-referrals-appointments | Adult child who manages a parent's medical care, weekly; referrals in a photo gallery, expired referrals found late | 7.5 | 8 | kept |
| parent-medical-refunds | Adult child who handles a parent's claims, weekly receipts and monthly claims; receipts in a bag, claims filed late | 6.5 | 7 | rewritten (gap vs insurer apps stated in the problem) |
| parent-weekly-groceries | Daughter of an elderly mother, weekly; types the voice-message list into the supermarket site | 6 | - | removed |
| job-search-pipeline-board | Job seeker, daily during a search; Excel that goes stale, duplicate applications through placement agencies | 7.5 | 7.5 | rewritten (target-company watch folded in as an extension) |
| target-company-openings-watch | Job seeker, several times a week; refreshes 60 career pages by hand | 6.5 | - | removed |
| cv-achievement-bank | Career changer, weekly; copies and edits a CV file per application | 6 | - | removed |
| hebrew-interview-rehearsal | Career counselor at a college with 60 graduates, weekly; one mock interview per graduate | 7 | 7 | kept |
| retraining-demand-compass | Career counselor at a guidance center, daily; picks a retraining course from brochures and gut feeling | 7.5 | 7.5 | kept |
| graduate-placement-desk | Placement coordinator at a retraining college, daily; matches graduates from memory, chases employment proofs for conditional payment | 7.5 | 8 | kept |

## Removals

- **msp-license-resale-recon** -- already-solved. The job happens once a month, and distributor billing tools (Pax8 and Partner Center billing reports) already reconcile license counts. The fuzzy matching is a small part of the product. It also overlaps with the retainer ledger for the same role (MSP owner, billing).
- **msp-hardware-refresh-plan** -- already-solved. Lifecycle and QBR tools (ScalePad Lifecycle Manager, Lifecycle Insights) already give risk ranking and budget plans per client. The remaining gap, Hebrew ticket-to-device linking, is too small to carry a product. Each client needs it only once a quarter or a year.
- **network-config-history** -- already-solved. Oxidized, RANCID and Unimus already store config history, and Batfish already does semantic analysis of configs. The product would rebuild both.
- **parent-weekly-groceries** -- utility. The core is one voice message turned into a list plus product matching. Day-one purchase history is hard to get from supermarket sites. It serves one family at a time and no group adopts it.
- **target-company-openings-watch** -- duplicate. Same user and same flow as the job pipeline board. Greenhouse, Lever and Comeet expose public job feeds, so discovery is a thin scraper plus one scoring call. It was folded into the pipeline board as an extension.
- **cv-achievement-bank** -- utility. A document builder with an LLM ranking step. Many CV builders exist, and a single prompt does the tailoring. The Hebrew bidi gap is real but too narrow to carry a product.
