# Review flagship-044

Kept 14, removed 2, rewritten 1. Median final score of kept: 7. Size mix after review: 7 M, 7 L.

| id | usefulness line (who, how often, instead of what) | before | after | action |
|---|---|---|---|---|
| olim-form-desk-fill | Volunteer at an aid center for olim, daily reception of about 8 families; copies the same details by hand into Hebrew forms | 8 | 8 | keep |
| olim-entitlement-clock | Counselor at an olim NGO, weekly over about 30 families; computes entitlement windows in her head and Excel | 8 | 8 | keep |
| ulpan-real-text-practice | Ulpan teacher, weekly worksheets for 22 mixed-level olim; types words into Quizlet by hand | 7 | 7 | keep |
| olim-license-recognition-cases | Coordinator with about 120 professional-recognition cases, weekly; tracks documents and expiry in Excel | 7 | 7 | keep |
| olim-group-answer-base | Three volunteer admins of a French-speaking olim WhatsApp group, daily; re-type the same answers | 6 | 7 | rewrite: WhatsApp Cloud API cannot join a group, so the bot became a paste-a-question search screen with a copy button |
| craft-fair-offline-till | Independent ceramicist selling at fairs almost weekly in season; paper notebook, manual site stock update | 7 | 7 | keep |
| consignment-shop-settlement | Jewelry designer with 9 consignment shops, weekly settlement evening in Excel from mixed reports | 7 | 7 | keep |
| ceramics-kiln-queue | Studio owner, 2-3 firings a week for 60 students; decides the kiln load by eye | 7 | 7 | keep |
| fabric-cutting-nesting | Small bag studio owner, cuts twice a week; places pattern pieces by eye and chalk | 7 | 7 | keep |
| gan-enrichment-rounds | Enrichment operator with 6 instructors across 58 kindergartens, weekly schedule plus cancellations by hand | 8 | 8 | keep |
| daycare-weekly-menu-allergies | Daycare director and cook, weekly menu for 78 children with 9 allergies; Word table and memory | 7 | 8 | keep, safety rule check adds a real hard part |
| gan-shift-handoff-incidents | Kindergarten and after-care staff, daily handoff at 14:00; fridge note and staff WhatsApp group | 7 | 7 | keep |
| corporate-gift-order-split | Gift-shop owner, corporate orders of 40-200 recipients several times a month, weekly before holidays; retypes recipients | 7 | 7 | keep |
| maker-wholesale-order-desk | Soap and candle maker with 25 wholesale shops, weekly orders by WhatsApp; stale PDF price list | 7 | 7 | keep |
| gan-multilingual-parent-notes | Kindergarten teacher, daily; asks a parent to translate | 5 | - | removed |
| multi-channel-listing-editor | Small shop owner syncing 250 items across 3 channels | 5 | - | removed |

## Removals

- gan-multilingual-parent-notes: already-solved. Parent apps such as ClassDojo and Kindergarten apps already translate messages and track read receipts. What remains is mostly one translation call plus a status table.
- multi-channel-listing-editor: already-solved. Etsy-WooCommerce and Shopify multichannel tools and feed managers already do the sync. The Israeli marketplace in the problem has no API, so the day-one data is missing for one of the three channels.
