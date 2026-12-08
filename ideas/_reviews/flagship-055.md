# Review of flagship-055

16 ideas in, 7 kept (5 rewritten or sharpened, 2 unchanged), 9 removed. Median final score of kept ideas: 7.

| id | who opens it, how often, what they do today | before | after | action |
|---|---|---|---|---|
| library-branch-holds-transfers | Library lending coordinator, daily; phones branches and a notebook | 5 | - | removed (already-solved) |
| class-reading-sets-rotation | School librarian, weekly in term; Excel | 5 | - | removed (not-useful) |
| mobile-library-route-stock | Mobile-library librarian, daily; memory and paper | 6 | - | removed (not-useful) |
| homebound-readers-delivery | "Book to home" coordinator, every two weeks; paper cards and WhatsApp | 4 | - | removed (not-useful) |
| course-reading-lists-holdings | College reserve librarian, bursts each semester; Excel | 6 | - | removed (already-solved) |
| grade-appeals-propagation | Course TA, weekly in term; email and Moodle | 6 | - | removed (already-solved) |
| course-materials-errata | Lecturer who writes in LaTeX, weekly in term; WhatsApp and forum | 6 | - | removed (already-solved) |
| course-staff-hours-budget | Lecturer, weekly; Excel for nine staff | 4 | - | removed (not-useful) |
| assignment-tests-health | Intro-programming course staff, weekly in term; tests written by feel, regrade wave after publishing | 7 | 8 | kept, day-one data made concrete (past submissions or Project CodeNet) |
| exemption-requests-precedents | Department exemption committee, two bursts a year; manual syllabus comparison | 6 | - | removed (not-useful) |
| degree-audit-catalog-rules | Academic advisor, weekly; manual check of grade sheet against the catalog in Excel | 7 | 8 | kept, day-one data made concrete (public catalog booklet, test-data CSV) |
| school-outing-dossier | Deputy principal, weekly; paper forms, WhatsApp, printed timetable | 6 | 7 | rewritten: centre is now the cover and lost-lesson solver, M size, team 2, OR-Tools |
| curriculum-pacing-replan | Subject coordinator, weekly meeting; shared file that ignores cancelled lessons | 6 | 7 | kept, day-one input made concrete (Mashov export or Excel) |
| teaching-lab-rotation-makeups | Teaching-lab coordinator, weekly in term; Excel and mail threads | 7 | 7 | kept, six lab groups added to explain the station arithmetic |
| weekly-concept-gaps | Course TA, weekly in term; Moodle success rate per question only | 6 | 7 | kept as is |
| student-group-transfers-solver | School timetable coordinator, weekly, peak after each report card; Shahaf printouts and WhatsApp | 8 | 8 | kept as is |

## Removals

- library-branch-holds-transfers: already-solved. The library system (Agron, Aleph, Alma) already handles holds and transit between branches. The remaining gap, free-text WhatsApp requests, is too thin.
- class-reading-sets-rotation: not-useful. One school librarian, 14 sets, one yearly plan. Excel is enough, and the CP-SAT part runs once a year.
- mobile-library-route-stock: not-useful. A handful of mobile libraries in the country. The offline sync is real, but the user group is too small.
- homebound-readers-delivery: not-useful. 60 readers is too little data for a real recommender, and the rest is a volunteer rota.
- course-reading-lists-holdings: already-solved. Alma course reserves and Leganto cover the job. The need comes in semester bursts, and the team cannot get real syllabi and catalog data.
- grade-appeals-propagation: already-solved. Gradescope rubric regrading already propagates a fix to all submissions. Without rubric-level grading data there is nothing to run on day one.
- course-materials-errata: already-solved. Hypothesis-style PDF annotation with fuzzy re-anchoring plus GitHub issues cover most of it. The LaTeX mapping serves a small group.
- course-staff-hours-budget: not-useful. One lecturer and nine people. Excel is enough, and the solver is a simple balancing problem.
- exemption-requests-precedents: not-useful. A burst twice a year per department, not weekly, and the team cannot get past decisions and other institutions' syllabi.
