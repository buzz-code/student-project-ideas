# Research: the patent registry office concept

Short research pass before the build. Each source has one move to borrow, and the place in the prototype that uses it.

## A. Real patent conventions

| Convention | Source | What the prototype borrows |
|---|---|---|
| INID codes: numbers in brackets that label each field of a front page, the same in every language. (21) application number, (51) classification, (54) title, (56) prior-art documents, (57) abstract, (71) applicant. | [WIPO ST.9](https://wipo.int/documents/d/standards/docs-en-03-09-01.pdf), [INID codes (Wikipedia)](https://www.wikipedia.com/wiki/INID_codes) | The idea page is a front page. Every field carries its real INID code. The code is the label, so the page needs no other headings. |
| Front page shows one representative figure. | Any granted patent, e.g. [US 6,049,811](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6049811) | Fig. 1 sits on the front page beside the abstract. |
| Reference numerals with lead lines: the same numeral names the same part in every view and in the text. A lead line connects the numeral to the part and must not cross important detail. | [37 CFR 1.84](https://www.law.cornell.edu/cfr/text/37/1.84), [MPEP 507](https://www.uspto.gov/web/offices/pac/mpep/s507.html) | Each demo component gets a numeral (102, 104 ...) and a curved lead line. The "brief description of the drawings" list uses the same numerals. Hover or focus on a numeral lights up the part. |
| Drawing sheets: no frame, wide margins, "Sheet 1 of 3", figure label "FIG. 1" under the drawing, black line art only. | [37 CFR 1.84](https://www.bitlaw.com/source/37cfr/1-84.html) | The demo screens are redrawn as line art on separate sheets. |
| Claims: one sentence each. Preamble, the open transition "comprising", then the elements. A dependent claim refers back ("according to claim 1"), uses "the", and only adds limits ("further comprising"). | [Patent claim (Wikipedia)](https://EN.wikipedia.com/wiki/Patent_claim), [IPWatchdog: anatomy of a claim](https://ipwatchdog.com/2016/12/10/patent-drafting-anatomy-patent-claim/), [WIPO drafting manual](https://wipo.int/edocs/mdocs/aspac/en/wipo_ip_kul_17/wipo_ip_kul_17_5.pdf) | Claim 1 = the MVP: "1. מערכת „...", הכוללת: (א) ...; (ב) ...; ו־(ג) ...". Claims 2+ = the extensions: "2. המערכת לפי תביעה 1, הכוללת גם ...". |
| Patentability criteria: novelty, inventive step, industrial applicability. | General patent law | The examiner's margin notes map `wow` to "חידוש" and `value` to "תועלת". |
| The examiner's search history (USPTO EAST/WEST): numbered query lines L1, L2 ... with the hit count for each, and later lines build on earlier ones. | Examiner search reports attached to US file wrappers | The catalog filter state is written as a numbered search log. Each change adds a line with its hit count. A click on an old line returns to it. |
| The USPTO public search room kept paper copies in "shoes": boxes filed by class and subclass. | History of the USPTO search room | The 38 domains are drawers in a classification cabinet, each with a class code (A01 ... H38) and a count. |
| Rubber filing stamp with date. | Any file wrapper | The one red accent: the stamp that files an idea in "my docket". |

## B. Websites with an unusual look or behaviour

| Site | Known for | The one move to steal |
|---|---|---|
| [Library of Babel](https://libraryofbabel.info/browse.cgi) | Every book has a physical address: hexagon, wall, shelf, volume, page. | Navigation by address. Each idea gets an application number and a class code that are shown everywhere and work as its address. |
| [Gwern.net](https://gwern.net/design) | Sidenotes in the margin, link popups, margin notes that summarize paragraphs. | Margin notes beside the main text (the examiner's notes) instead of more boxes in the main column. |
| [Stripe Press](https://stripe.press/) ([review](https://tdavis.bitweb1.nwtc.edu/wfed2/website-reviews/stripe-press/index.html)) | Books shown as physical objects on a shelf, browsing feels like a library. | The catalog is one object (a drawer cabinet), not a grid of cards. |
| [Every Noise at Once](https://en.wikipedia.org/wiki/Every_Noise_at_Once) | 6000 genres in one dense typographic map; density is the point. | Show all 38 classes at once with their counts. No "show more". |
| [Radio Garden](https://dutchdesignawards.nl/en/gallery/radio-garden) | You browse by turning one physical control (a globe); the control is the content. | The drawer is both the filter and the picture of the catalog. |
| [Bloomberg, "What Is Code?"](https://coolhunting.com/tech/understand-code-in-38000-words/) | A long document with live examples in it, and a certificate of completion at the end. | The document can be acted on: the stamp at the top of the application. |
| [Awwwards: unusual navigation](https://www.awwwards.com/websites-with-unusual-navigation-patterns.html) | Collection of risky navigation patterns; most fail on usability. | A warning: the non-standard part is the metaphor and the labels. Controls stay native (checkboxes, select, search field). |
| [Cooper Hewitt collection](https://collection.cooperhewitt.org/objects/18305607) | Every object page leads with its accession number and a "cite this object" line. | The application number leads each entry in the gazette list. |

## C. Decisions that follow

1. Not a blueprint. The print process is the 1960s spirit duplicator (ditto / hectograph): violet ink on cream paper, manila folders. One red, only for the stamp and for what the user selected.
2. The catalog has three parts: the classification cabinet (domain), the examiner's search form and search log (the other filters and the text search), and the gazette (results).
3. The idea page is a patent document: front page with INID codes, examiner margin notes, claims, drawing sheets with lead lines, related applications.
