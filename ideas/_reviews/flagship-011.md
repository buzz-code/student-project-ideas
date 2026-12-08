# Review flagship-011

| id | usefulness line (who opens it, how often, what they do today) | before | after | action |
|---|---|---|---|---|
| driving-instructor-day-routes | Independent driving instructor, every evening and each cancellation morning; today WhatsApp plus a notebook | 8 | 8 | kept |
| driving-lesson-voice-log | Driving instructor, after each lesson; today a notebook or memory | 6 | 6 | removed |
| tutoring-center-weekly-board | Tutoring-center manager, weekly; today Excel plus WhatsApp move requests | 7 | 7 | kept |
| tutor-homework-mistake-log | Private math tutor, before each lesson; today a phone gallery | 6 | 6 | removed |
| tutor-hebrew-math-board | Private tutor, every lesson; today Zoom whiteboard, OneNote or handwriting on a tablet | 6 | 6 | removed |
| community-center-instructor-pay | Community-center programs manager, monthly payroll plus continuous session approvals; today WhatsApp, paper and Excel | 7 | 7 | kept |
| class-season-makeup-planner | Community-center programs manager, when a session is cancelled; today an Excel count | 6 | 6 | removed |
| summer-camp-groups-rotation | Camp coordinator, once or twice a year; today notes on a table plus WhatsApp | 6 | 6 | removed |
| registration-forms-family-records | Community-center secretary, each season; today manual typing | 5 | 5 | removed |
| tutorial-groups-swap-desk | Head TA of a large course, intensely in the first two weeks of a semester; today email plus Excel | 6 | 6 | removed |
| hebrew-open-answers-grouping | TA or lecturer in a large course, every week; today reading answers one by one in Moodle | 7 | 7 | kept, repaired (day-one input is the Moodle export file, not Web Services) |
| course-struggling-students-radar | Course coordinator, weekly; today manual spreadsheet review before exams | 6 | 6 | removed |

## Removals

- driving-lesson-voice-log: utility. Whisper plus one extraction prompt over a closed skill list, about two days of real work. The instructor does not need it every day, and it does not beat the notebook enough.
- tutor-homework-mistake-log: no-data. Handwritten Hebrew and formula OCR on phone photos is not reliable enough to give value on day one. Without OCR the idea shrinks to a manual tagging form.
- tutor-hebrew-math-board: already-solved. Zoom whiteboard, OneNote, Desmos and GeoGebra cover the lesson. Typing formulas is slower than writing them. A real-time collaborative editor is also too big for the value.
- class-season-makeup-planner: utility. It is a session counter with a small makeup suggestion. The need peaks at season start, and an Excel column does most of the job.
- summer-camp-groups-rotation: not-useful. The coordinator uses it once or twice a year, and nobody opens it weekly.
- registration-forms-family-records: no-data. Handwritten Hebrew form OCR does not reach a usable accuracy on day one. Most community centers also move registration online.
- tutorial-groups-swap-desk: not-useful. The need is concentrated in two weeks per semester, and Moodle group-choice plugins already cover the common case.
- course-struggling-students-radar: policy. A per-student risk ranking from activity logs is monitoring of people. It also needs labeled data from earlier semesters of the same course, and 500 students is too little for a reliable model.
