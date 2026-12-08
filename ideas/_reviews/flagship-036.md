# Review of flagship-036

Reviewer: fresh critic. Bar: usefulness first, product not utility, real hard parts, day-one data, sizes M/L.

| id | usefulness line (who, how often, today) | before | after | action |
|---|---|---|---|---|
| msp-renewals-calendar | Owner of a small IT firm, weekly, Excel and calendar. Domain and SSL expiry trackers already exist | 6 | - | removed |
| telecom-bills-audit | IT-firm technician, weekly batch of supplier invoices, reads PDFs by hand only on complaint | 6 | 7 | rewritten: day-one data is invoices from a partner firm, blurred |
| privacy-regs-client-file | IT-firm compliance owner, weekly across clients, Word templates per client | 7 | 7.5 | rewritten: day-one evidence from a demo tenant |
| dmarc-multi-client | IT-firm technician, monthly at best, reads XML by hand. dmarcian, EasyDMARC and others solve it | 5 | - | removed |
| promises-followup-desk | Editor of a local weekly, weekly editorial meeting, memory and diary today | 7 | 7 | rewritten: archive source made concrete (WordPress export or public archive) |
| newsroom-photo-archive | Graphic editor, daily, Drive search. CLIP search exists in Immich and DAM tools, rights part is thin | 6 | - | removed |
| weekly-paper-distribution | Distribution manager of a free weekly, weekly, Excel and WhatsApp | 8 | 8 | rewritten: demo data generator added for day one |
| council-video-search | Local reporter or neighborhood committee, every council session, watches 4-hour videos | 8 | 8 | kept |
| ward-shift-handover | Nurses on a ward, three times a day, oral handover and printed sheet | 7 | 7 | kept (demo data is synthetic, in MVP) |
| float-nurse-allocation | Hospital supervisor, three times a day, phone calls. Assignment of 4 nurses is a tiny solve, no data for a student | 5 | - | removed |
| family-update-calls | Ward charge nurse, daily, phone. Mostly CRUD plus translation, needs hospital approval | 6 | - | removed |
| ward-diet-orders | Ward nurse and kitchen, daily. Hospital diet modules already exist, needs hospital approval | 6 | - | removed |
| ward-supplies-par | Ward supply nurse, twice weekly, paper count. Par-level inventory tools exist, models are simple | 5 | - | removed |
| msp-whatsapp-service-queue | Owner and technicians of a small IT firm, daily, WhatsApp chats. Helpdesks with WhatsApp channels lack asset matching and SLA by contract | 7 | 7 | kept |
| right-of-reply-desk | Editor and reporters of a local weekly, weekly, WhatsApp and email, legal risk | 7 | 7 | kept |
| ward-nurse-roster | Head nurse, monthly build plus weekly swaps, three evenings in Excel | 8 | 8 | kept |

## Removals

- msp-renewals-calendar: already-solved (domain and SSL trackers and PSA tools cover it, the invoice extraction is covered better in telecom-bills-audit).
- dmarc-multi-client: already-solved (dmarcian, EasyDMARC, Valimail).
- newsroom-photo-archive: already-solved (Immich and DAM tools with CLIP search, thin rights layer).
- float-nurse-allocation: no-data (occupancy exports do not exist for a student, the optimization is tiny).
- family-update-calls: utility (CRUD, OTP and translation, no hard core).
- ward-diet-orders: already-solved (hospital diet-ordering modules).
- ward-supplies-par: utility (barcode count and a simple par model).
