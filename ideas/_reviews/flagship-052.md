# Review of flagship-052

| id | who opens it, how often, what they do today | before | after | action |
|---|---|---|---|---|
| hw-similarity-casebook | Course TA, after every assignment; runs a similarity tool and reads hundreds of pairs, tracks cases by email | 8 | 8 | keep |
| frontal-check-slots | Course coordinator, every two weeks; sign-up sheet, paper marking sheets | 7 | 7 | keep |
| course-week-pipeline | Lecturer in charge, weekly; shared sheet and WhatsApp, dates moved by hand | 7 | 7 | keep |
| course-outreach-list | Course staff, weekly; contact only students who ask for help | 6 | 7 | rewritten: day-one training data is the public OULAD dataset |
| site-entry-bookings | Tour operations coordinator, weekly; copies site confirmations into Excel | 7 | 7 | keep |
| guesthouse-room-turnover | Guesthouse manager, daily; handwritten sheet | 5 | - | removed: already-solved |
| airport-pickup-dispatch | Transfer company dispatcher, daily; flight board and phone calls | 7 | 7 | rewritten: rule-based exit-time estimate from day one, history model later |
| voucher-channel-settlement | Attraction owner, daily redemption and monthly reconciliation in Excel | 7 | 7 | keep |
| guest-reviews-fix-first | Small hotel owner, weekly; reads reviews on four sites | 5 | - | removed: already-solved |
| regional-availability-desk | Tourism association call desk, daily; phones owners one by one | 6 | 7 | rewritten: one-tap WhatsApp availability answer for owners without iCal |
| rooming-list-versions | Tour operations coordinator, before every departure; Excel versions by email | 7 | 7 | keep |
| agency-fair-share-orders | Food bank logistics coordinator, weekly; WhatsApp file and phone orders | 8 | 8 | keep |
| pallet-offer-decision | Donations manager, weekly; decides by phone from gut feeling | 7 | 7 | keep |
| inkind-donation-valuation | Charity bookkeeper, weekly; types delivery notes and guesses prices | 8 | 8 | keep |
| produce-tithe-batches | Kashrut supervisor at a produce-rescue charity, daily; paper notes on crates | 7 | 7 | keep |
| hike-by-bus-planner | Hiking club coordinator, weekly; tries bus lines by hand in a transport app | 8 | 8 | keep |

## Removals

- guesthouse-room-turnover: already-solved. Hotel PMS and housekeeping apps (for example Flexkeeping and the housekeeping modules of Cloudbeds and Beds24) already assign rooms and track status. A 30-room assignment is a small optimization problem, so there is no second hard part.
- guest-reviews-fix-first: already-solved. ReviewPro, TrustYou and Revinate already group review topics. The first version is mostly one LLM prompt over a review export, and the booking sites do not give the reviews through an open API.
