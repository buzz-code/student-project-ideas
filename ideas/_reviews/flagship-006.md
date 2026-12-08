# Review of flagship-006

Result: 12 ideas in, 6 kept (1 repaired), 6 removed. Median final score of kept ideas: 7.

| id | who opens it, how often, what they do today | before | after | action |
|---|---|---|---|---|
| lab-instrument-booking-quota | Lab manager, daily/weekly: WhatsApp for conflicts, shared Google Calendar, Excel for monthly billing per grant. Closest tools: iLab, PPMS. Gap: quota solver plus use-vs-booking check from instrument logs | 8 | 8 | keep |
| lab-supplier-quote-orders | Lab manager, weekly: PDF and email quotes, manual copy of catalog numbers into the university purchase form. Closest: Quartzy, Benchling inventory. Gap: Hebrew/English extraction, cross-supplier item matching | 7 | 7 | keep |
| research-assistant-hours-grants | Lab head with about 12 assistants, monthly close: WhatsApp, forms, Excel | 5 | - | removed |
| past-exam-bank-ocr | Students of one course, every exam period (several times a semester): Drive folder of scans, WhatsApp questions. Closest: Studocu, union Drive. Gap: topic search over scanned Hebrew math | 6 | 7 | repaired: day-one value no longer depends on student-uploaded solutions (practice-exam builder in MVP, uploads moved to extensions) |
| lecture-hebrew-transcript-search | Students, including deaf/hard-of-hearing and ADHD students, weekly: Moodle/Panopto recordings with weak Hebrew captions. Gap: term-adapted ASR plus slide-aligned search | 8 | 8 | keep |
| course-group-answer-finder | Teaching assistant of a 300-student course, daily: WhatsApp and Moodle forum answers | 6 | - | removed |
| hebrew-thesis-citations | Thesis and seminar writers, a few weeks per semester: Zotero/Mendeley plus manual fixes | 5 | - | removed |
| capstone-project-matching | Capstone course coordinator, once per term for matching and weekly during the term for monitoring: Excel preference form, late discovery of stuck teams. Gap: constrained stable matching with explanation, GitHub-based risk board | 7 | 7 | keep |
| payroll-attendance-law-check | HR manager of a 30-person company, monthly: attendance export in Excel | 5 | - | removed |
| reserve-duty-coverage-claims | HR manager of a small company, continuously since reserve call-ups: WhatsApp certificates, Excel absence sheet, forgotten National Insurance claims. Gap: certificate OCR, compensation and refund calculation, coverage solver | 7 | 7 | keep |
| employee-rights-balance-bot | HR manager of a 30-person company, weekly: WhatsApp questions answered from the handbook | 4 | - | removed |
| plate-layout-randomizer | Bench researcher, several times a week: Excel plate maps, copy of reader output | 6 | - | removed |

## Removals

- research-assistant-hours-grants: not-useful. The grant tracking is a monthly ritual for a narrow group, and the output depends on a university-specific payroll format a team cannot get. The rules engine plus cost split is thin for M.
- course-group-answer-finder: already-solved. Course forums such as Piazza and generic course RAG bots cover the job. The thread reconstruction from WhatsApp is the only hard part and it does not carry a product by itself. Its job also overlaps with `course-forum-past-answers` in flagship-007 (seen in the id listing, not reviewed here).
- hebrew-thesis-citations: already-solved. Zotero with Hebrew CSL styles covers most of it. What remains is bidi fixing in citations, which is a rule-specific utility used a few weeks per term.
- payroll-attendance-law-check: already-solved. Attendance and payroll packages (Synel, Hilan, Merav) already compute overtime and holiday pay. The anomaly model is decoration, and the check runs monthly.
- employee-rights-balance-bot: utility. It is a handbook RAG chatbot plus a balance calculation. A generic HR bot or any RAG tool does the same, and the hard parts are thin.
- plate-layout-randomizer: utility. A single-researcher notebook. Block randomization and a 4PL fit are real but small, and plate-reader software, GraphPad Prism and the R `plater` package already cover them.

## Checks

- `python3 scripts/validate.py`: 0 errors. The only warning is in batch-035, not in this file.
