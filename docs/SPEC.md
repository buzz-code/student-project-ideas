# Requirements: project-idea catalog

Status: version 1. `docs/CONTRACT.md` and `docs/TAXONOMY.md` are fixed inputs to this document. This document adds requirements and does not change them.

## 1. Goals

- G1. Give software-development students a Hebrew site that helps them choose a project.
- G2. Hold 1000 or more ideas that differ in size, software-engineering area, technology, platform and interest area.
- G3. Show each idea well enough to start work: the problem, the first version, later extensions, existing services to connect to, and a visual demo.
- G4. Offer many ways to browse: filters, search, sort, a random idea, related ideas and a coverage map.

## 2. Audience

- Primary: students of software development who work with AI coding tools, alone or in a team of up to 4.
- Secondary: teachers who look for project topics.
- The audience is general Israeli, including religious users. Section 6 follows from this.

## 3. Idea quality bar

An idea is accepted only if all of these are true.

| # | Requirement | How it is checked |
|---|---|---|
| Q1 | It is interesting in its field. The `wow` field says why in one sentence. | Review |
| Q2 | It adds value for a real person. The `value` field names who benefits and how. | Review |
| Q3 | The first version (`mvp`, 3–6 features) gives that value. A student with AI tools can build it fast. | Review |
| Q4 | The whole project takes one month or less. `size` is S (≤ 1 week), M (≤ 2 weeks) or L (≤ 1 month). Smaller is better. | `validate.py` |
| Q5 | It needs no special hardware. `hardware` is `"none"`. | `validate.py` |
| Q6 | It lists 2–4 `extensions` and 0–4 real `integrations`. | `validate.py` |
| Q7 | It has a demo of 2–4 screens that uses only the component kinds of the contract. | `validate.py` |
| Q8 | The text is Hebrew, concrete and without hype words. | `validate.py` (warning) and review |
| Q9 | It obeys every field rule of `docs/CONTRACT.md`. | `validate.py` |

## 4. Diversity requirements

The targets apply when the catalog holds 1000 ideas or more. `scripts/coverage.py` reports the current numbers.

| # | Dimension | Target |
|---|---|---|
| D1 | Total | ≥ 1000 valid ideas |
| D2 | `domain` (38 values) | Every domain has ≥ 15 ideas. No domain has more than 6% of the ideas. |
| D3 | `se_areas` (27 values) | Every area appears in ≥ 25 ideas. No area appears in more than 20% of the ideas. |
| D4 | `platform` (11 values) | Every platform has ≥ 30 ideas. `web-app` has at most 35% of the ideas. |
| D5 | `size` | S 35–45%, M 35–45%, L 15–25% |
| D6 | `level` | beginner 30–40%, intermediate 35–45%, advanced 20–30% |
| D7 | `team` | Team of 1: 40–60%. Each of 2, 3 and 4 has ≥ 5%. |
| D8 | `domain` × `se_area` (1026 pairs) | ≥ 55% of the pairs hold an idea. |
| D9 | Demo frame | Each of `phone`, `desktop` and `terminal` has ≥ 15% of the ideas. |
| D10 | Technology | No single `tech` value appears in more than 25% of the ideas. |

Near-duplicates:

- D11. Two ideas are near-duplicates when the Jaccard similarity of their word shingles is ≥ 0.5. The text is `title` + `tagline` + `solution`. The default shingle is 2 words.
- D12. The text is normalized first: lowercase, no niqqud, final letters folded, and the prefixes ה ו ב ל מ ש כ removed from words longer than 3 letters.
- D13. Two ideas with the same set of title words are also near-duplicates.
- D14. The catalog holds 0 near-duplicate pairs. When a pair exists, the weaker idea is rewritten or removed.

## 5. Functional requirements for the site

Catalog:

- F1. Show all ideas as a grid of cards. A card shows the title, tagline, domain, platform, size, level, team and a thumbnail of the first demo screen.
- F2. Filter by `domain`, `se_areas`, `platform`, `size`, `level`, `team`, `tech` and `interests`. Values in one filter combine with OR. Filters combine with AND.
- F3. Show a count beside each filter value. The count is the number of ideas the list holds when that value is selected.
- F4. Free-text search over the Hebrew text of every idea. Search ignores niqqud, final-letter forms and one-letter prefixes. Every search word must match.
- F5. Sort by: mixed order, title, length (both directions), level (both directions), team size. With a search text, the mixed order ranks title matches first.
- F6. "Random idea" opens a random idea from the current result list.
- F7. Show the active filters as removable chips, and offer "clear all".
- F8. Offer a card view and a compact list view.
- F9. Keep the filter, search, sort and view state in the URL hash, so a filtered list is a shareable link.

Idea page:

- F10. Each idea has its own URL: `#/idea/<id>`.
- F11. Show every contract field: title, tagline, problem, solution, domain, se_areas, platform, tech, interests, size, level, team, mvp, wow, value, extensions, integrations, hardware and the demo.
- F12. Each taxonomy value, technology and interest on the page links to the catalog filtered by that value.
- F13. Show up to 4 related ideas, and links to the previous and next idea of the current result list.
- F14. An unknown id shows a "not found" message and a link to the catalog.

Demo player:

- F15. Draw the demo inside a phone, desktop or terminal frame, by the `frame` field.
- F16. Draw every component kind of the contract. Charts, maps and graphs are inline SVG. A grid is a set of cells.
- F17. "Play" runs a walkthrough: screens advance, inputs type their `v` value letter by letter, terminal lines type, a pointer moves to the last button of the screen and clicks it, charts grow.
- F18. The reader can stop the playback and step to any screen with buttons.
- F19. With `prefers-reduced-motion: reduce` there is no playback. The reader steps through the screens with buttons.
- F20. An unknown component kind is skipped and does not break the page.

Coverage map:

- F21. `#/map` shows the distribution per size, level, team, platform, domain and se_area, and a `domain` × `se_area` table. Each number links to the filtered catalog.

Tooling:

- F22. `scripts/build.py` reads `ideas/*.jsonl` and writes `site/data/ideas.json`, `site/data/index.json` and `site/data/stats.json`. It leaves out ideas that break the contract.
- F23. `scripts/validate.py` checks every idea against the contract, reports near-duplicates, and exits with code 1 when a contract error exists.
- F24. `scripts/coverage.py` prints the distributions and the empty `domain` × `se_area` pairs.

## 6. Content policy

From `docs/CONTRACT.md`. The catalog is suitable for a general Israeli audience, including religious users.

- No projects about: TV, movies or streaming; sports; pop music or singers; celebrities or gossip; dating; gambling; other religions; sexuality or reproduction; weapons; surveillance of people; content that argues against faith.
- No special hardware: no Arduino, robots, sensors or VR headsets.
- `validate.py` gives a warning for a short list of keywords. The warning is a prompt for a human review and is not a full check.

## 7. Non-functional requirements

- N1. Static site. Plain HTML, CSS and JavaScript modules. No framework, no CDN, no web fonts, no server code.
- N2. No build server is necessary. The only build step is `python3 scripts/build.py`, which uses the Python standard library only.
- N3. GitHub Pages can serve `site/` as is, also under a sub-path (`/<repo>/`). All paths are relative.
- N4. Hebrew first: `lang="he"`, `dir="rtl"`, a system font stack that draws Hebrew well. Code and terminal text stay left-to-right.
- N5. Text contrast is at least 4.5:1.
- N6. Every control works with the keyboard and has a visible focus ring. A skip link goes to the content.
- N7. The site honors `prefers-reduced-motion`.
- N8. The layout works at 390px and at 1440px width, with no horizontal page scroll.
- N9. Performance with 1500 ideas: the first cards appear in less than 1 second on a local server, and a filter change takes less than 100 ms. Cards are added while the reader scrolls. Thumbnails are drawn only near the viewport.
- N10. Design: one accent color, used only on things the reader acts on. No purple or indigo gradients, no glass effects, no emoji icons, no hype copy.

## 8. Acceptance criteria

- A1. `python3 scripts/validate.py` exits with code 0.
- A2. `python3 scripts/validate.py` reports 0 near-duplicate pairs.
- A3. `python3 scripts/coverage.py` shows that targets D1–D10 hold.
- A4. `python3 scripts/build.py` writes the three data files, and the site loads them with no error in the browser console.
- A5. At 390px and at 1440px: the catalog, the filters, an idea page and the coverage map are usable and have no horizontal page scroll.
- A6. A demo of each frame plays from the first screen to the last. With reduced motion, the play button is absent and the step buttons work.
- A7. The samples in `ideas/_samples.jsonl` use every component kind, and each kind draws correctly.
- A8. A link with filters in the hash opens the same filtered list. A link to an idea opens that idea.
- A9. A review of a random sample of 50 ideas finds no idea that breaks Q1–Q3 or section 6.
