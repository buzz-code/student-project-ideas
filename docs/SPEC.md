# Requirements: project-idea catalog

Status: version 3 (version 2 added tags and semantic search, sections 9 and 10; version 3 adds content worlds, interface modes and agent access, sections 11-13). `docs/CONTRACT.md` and `docs/TAXONOMY.md` are fixed inputs to this document. This document adds requirements and does not change them.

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
- F2. Filter by tags, `domain`, `se_areas`, `platform`, `size`, `level`, `team` and `tech`. Values in one filter combine with OR. Filters combine with AND. Tags are the exception: several tags combine with AND, and the reader can switch them to OR (section 9).
- F3. Show a count beside each filter value. The count is the number of ideas the list holds when that value is selected.
- F4. Free-text search over the Hebrew text of every idea. Search ignores niqqud, final-letter forms and one-letter prefixes. Every search word must match. The semantic search (section 10) adds ideas that are close in meaning and do not hold the words.
- F5. Sort by: mixed order, title, length (both directions), level (both directions), team size. With a search text, the mixed order ranks by the blended score of section 10.
- F6. "Random idea" opens a random idea from the current result list.
- F7. Show the active filters as removable chips, and offer "clear all".
- F8. Offer a card view and a compact list view.
- F9. Keep the filter, search, sort and view state in the URL hash, so a filtered list is a shareable link.

Idea page:

- F10. Each idea has its own URL: `#/idea/<id>`.
- F11. Show every contract field: title, tagline, problem, solution, domain, se_areas, platform, tech, interests, size, level, team, mvp, wow, value, extensions, integrations, hardware and the demo.
- F12. Each taxonomy value, technology and tag on the page links to the catalog filtered by that value. The page shows the tags of the idea. When a tag replaced an interest, the page also shows the interests as the author wrote them.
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

- F22. `scripts/build.py` reads `ideas/*.jsonl` and `docs/tags.json`, and writes `site/data/ideas.json`, `site/data/index.json`, `site/data/stats.json` and, when it can run the model, `site/data/embeddings.bin`. It leaves out ideas that break the contract.
- F23. `scripts/validate.py` checks every idea against the contract, reports near-duplicates, and exits with code 1 when a contract error exists.
- F24. `scripts/coverage.py` prints the distributions and the empty `domain` × `se_area` pairs.
- F25. `scripts/tags_report.py` lists the interests that `docs/tags.json` does not cover, the rare tags, and mistakes in the file.

## 6. Content policy

From `docs/CONTRACT.md`. The catalog is suitable for a general Israeli audience, including religious users.

- No projects about: TV, movies or streaming; sports; pop music or singers; celebrities or gossip; dating; gambling; other religions; sexuality or reproduction; weapons; surveillance of people; content that argues against faith.
- No special hardware: no Arduino, robots, sensors or VR headsets.
- `validate.py` gives a warning for a short list of keywords. The warning is a prompt for a human review and is not a full check.

## 7. Non-functional requirements

- N1. Static site. Plain HTML, CSS and JavaScript modules. No framework, no CDN, no web fonts, no server code. The one library is ONNX Runtime Web in `site/vendor/ort/`, and the page loads it only for the semantic search.
- N2. No build server is necessary. The only build step is `python3 scripts/build.py`. It uses the Python standard library only, except for the idea vectors of the semantic search, which need `numpy` and `onnxruntime`. Without these packages the build still succeeds, and the site searches by words only.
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
- A10. At 390px and at 1440px: a click on a tag in the cloud, on a card and on an idea page filters the catalog. Two tags narrow the list, and the switch to OR widens it.
- A11. The query "עזרה לקשישים" and the query "elderly care" both show ideas of the elderly-care domain in the first results. The first page load requests no file of `site/model/` or `site/vendor/`.

## 9. Tags

The contract field `interests` is free text, so batches spell one subject in different ways ("קשישים", "טיפול בקשישים", "עזרה לקשישים"). The site shows tags instead. The contract and the files in `ideas/` do not change: `build.py` computes the tags.

- T1. `docs/tags.json` is the tag vocabulary. `synonyms` maps one tag name to the other spellings and to narrower names. `derived` adds tags from the `domain`, from topical `se_areas` (for example `nlp`, `geospatial`, `security`) and from technologies (for example Leaflet gives "מפות"). A technology key that ends with `*` matches by prefix.
- T2. Two spellings are the same tag when they are equal after this change: no niqqud, no quote marks, final letters folded, lowercase, and hyphens read as spaces. Thus "נדל״ן", "נדל"ן" and "נדלן" are one tag with no entry in the file.
- T3. An interest that the file does not list becomes a tag under its own name. A new batch never loses a tag and never breaks the build.
- T4. `scripts/tags_report.py` is the tool to extend the file. It lists each unmapped interest with its count, the closest known tags and one idea id. It lists the rare tags, and it exits with code 1 only when the file has a mistake.
- T5. The tags of an idea are ordered: its own interests first, then the tags from the domain, the se_areas and the tech. A card shows the first 3.
- T6. The sidebar shows a tag cloud: the 28 most common tags, each with a count, a search box and a "more" button. The count is the number of ideas that the list holds after a click on that tag. A tag that would empty the list is hidden.
- T7. Several tags combine with AND, because a reader who adds a tag wants a narrower list. When 2 tags or more are selected, a switch offers OR ("at least one of them"). The switch is in the sidebar and in the row of active filters. The URL holds `tag=a,b` and `tagmode=any`.
- T8. A click on a tag of a card adds the tag to the current filters, or removes it when it is selected. A tag on an idea page opens the catalog with only that tag.
- T9. An old link with `interest=` and a link with a synonym open the tag that the name maps to.
- T10. The related ideas of an idea page and the search text use the tags.

## 10. Semantic search

Requirement: the query "עזרה לקשישים" finds ideas about elderly people that do not hold these words, and an English query finds Hebrew ideas. Limits: GitHub Pages only, no server, no paid API, no CDN.

### 10.1 What was chosen

- S1. Model: `paraphrase-multilingual-MiniLM-L12-v2`, the int8 ONNX export (12 layers, 384 dimensions). `scripts/make_model.py` keeps the word vectors of 33,500 of its 250,002 tokens: every Hebrew token, every token of 1 or 2 letters, and the tokens that two lists of common English words (50,000 and 20,000 entries) and the catalog use. The transformer layers do not change. The file shrinks from 118 MB to 35 MB, and for Hebrew and English text the vector is equal to the vector of the full model (cosine 1.0 on the test texts).
- S2. Build time: `build.py` runs the same file with `onnxruntime` and writes one vector per idea to `site/data/embeddings.bin` (int8, 384 bytes per idea). The text of an idea is its title, tagline, tags and domain name in Hebrew and English. One idea takes about 6 ms.
- S3. Browser: `site/js/semantic-worker.js` runs the same file with ONNX Runtime Web (WebAssembly, one thread) in a worker. It holds its own tokenizer (SentencePiece unigram, about 60 lines), so transformers.js and its 17 MB `tokenizer.json` are not necessary. `scripts/semantic_lib.py` holds the same tokenizer for the build.
- S4. Lazy load: the first page load requests none of these files. The first search starts the download. A status line shows the progress, and the word results show at once. When the reader's browser asks to save data (`Save-Data`), the site asks before the download.
- S5. Blend: score = word score + meaning score. The word score is 0.5 for an idea that holds every query word, up to 1.0 when the words are in the title. The meaning score is the cosine similarity scaled from 0.15–0.60 to 0–1. An idea without the words joins the results only when its cosine is ≥ 0.35 and is ≥ 2.5 standard deviations above the mean of this query, and at most 24 such ideas join. Its card has the label "קרוב במשמעות".
- S6. Fallback: when the model files are absent, the browser has no Worker or WebAssembly, or the download fails, the search works by words as before. A failure is a console warning and a status line, not an error.

### 10.2 Size and speed (measured)

| Part | Size |
|---|---|
| `site/model/minilm-he-en.int8.onnx` | 35.2 MB |
| `site/vendor/ort/ort-wasm-simd-threaded.wasm` | 14.8 MB (3.8 MB with gzip) |
| `site/model/vocab.json` | 0.63 MB |
| ONNX Runtime JavaScript, `semantic.js`, `semantic-worker.js` | 0.09 MB |
| `site/data/embeddings.bin` | 0.13 MB for 348 ideas, 0.58 MB for 1500 |
| Total for the first search | 51 MB before compression, one time. The browser cache keeps it. |

Measured with headless Chromium on a local server, at 390px and at 1440px: first cards in 0.2–0.5 s with no model file requested. The model is ready 1.0–1.6 s after the first search (download time on a real network comes on top: about 40 s at 10 Mbit/s). One query takes 18 ms (median) and 35 ms (maximum of 19 queries). The browser and the Python build give the same token ids and the same scores to within 0.013.

### 10.3 Options that were compared

The test: 20 queries in Hebrew and English on the catalog (238 ideas at that time). An idea counted as correct by its domain or by a keyword in its text. The number is the share of correct ideas in the first 10 results.

| Option | Result | Decision |
|---|---|---|
| `multilingual-e5-small`, int8, full description of the idea | 0.58 | Rejected. The scores of all ideas are close together (standard deviation 0.014), so a threshold cannot separate a match from noise. |
| `multilingual-e5-small`, int8, domain name first | 0.74 | Rejected for the same reason. |
| `multilingual-e5-small`, float32 (470 MB) | 0.72 | Rejected. No gain over int8. |
| `paraphrase-multilingual-MiniLM-L12-v2`, int8, full description | 0.66 | Rejected. This model was trained on short sentences. |
| `paraphrase-multilingual-MiniLM-L12-v2`, int8, title + tagline + tags + domain | 0.80 | Chosen. |
| The full model files with transformers.js | not built | Rejected. The model file is 118 MB, above the 100 MB file limit of GitHub, and `tokenizer.json` adds 17 MB. |
| Character n-gram TF-IDF with a Hebrew/English synonym map | not built | Not necessary, because the model works here. It needs a hand-made map for each concept and each language, and it cannot match a paraphrase. The word search stays as the fallback. |

### 10.4 Trade-offs and limits

- The first search downloads 51 MB. This is acceptable on Wi-Fi and slow on a mobile network. The word results do not wait for it.
- A nearest-neighbour search always finds a nearest idea. For a subject that the catalog does not hold (for example "recycling" when no such idea exists), a few unrelated ideas can pass the threshold. The label on the card tells the reader that the words are not there.
- A Latin string that the tokenizer breaks into single letters ("xqzv") gets no semantic results. Hebrew nonsense is not detected.
- Text in other scripts, and accented Latin letters, lose detail: the kept vocabulary has Hebrew and plain Latin tokens only. An accented letter is read as its base letter.
- The model reads the title, the tagline, the tags and the domain, not the full description. A detail that is only in the `solution` text is found by the word search, not by the semantic search.
- The model is committed to the repository (35 MB) and the WebAssembly runtime too (15 MB). To change the model, run `scripts/make_model.py` again (see its header), then `build.py`.

## 11. Content worlds, detail and links between worlds

Version 3 adds these sections. The contract does not change: `build.py` computes every new value.

- W1. `docs/worlds.json` groups the 38 domains into 9 content worlds, such as "בית ומשפחה" and "כסף, זכויות ומדינה". Every domain is in exactly one world. Seven worlds are marked `everyday`: their ideas serve a private person in daily life. `work` and `tech` are not.
- W2. Every idea gets `world`, `depth`, `near` and `bridges`.
- W3. `depth` (0-100) measures how fully the idea is described: the length of `problem`, `solution`, `wow`, `value`, `mvp` and `extensions`. An idea with `depth` ≥ 60 is "detailed". The catalog has a "detail" filter, and the sort "המפורטים קודם".
- W4. `near` holds the 4 closest ideas in meaning (cosine of the model vectors of section 10; without the model, the overlap of tags, technologies and se_areas). The idea page shows them as related ideas.
- W5. `bridges` holds up to 3 close ideas from other worlds, each from a different world. The idea page shows them under "גשרים לעולמות אחרים", with the tags the two ideas share. The aim: a solution in one world often fits a problem of another world.
- W6. `stats.json` holds `by_world` and `world_links`, the number of bridges from each world to each other world.

## 12. Interface modes

The reader chooses one of five interfaces in the mode bar under the header. The choice is kept in `localStorage` and opens again on the next visit; `?ux=<mode>` in the address sets it too. The theme of the chosen mode also colors the idea page and the map.

| Mode | Address | Layout | Navigation and input | Density | Look |
|---|---|---|---|---|---|
| כרטסת (catalog) | `#/` | sidebar of filters, grid of cards | facets, tag cloud, search, sort | medium | paper, vermilion |
| מדריך (guide) | `#/guide` | one centered column, one question per screen | answer buttons, then 6 recommendations with reasons | low | large type, cream, teal, round |
| עולמות (worlds) | `#/worlds` | spatial map of the worlds beside a list | choose a world, open an idea, travel by its bridges; a trail keeps the path | spatial | night blue, amber |
| חפיסה (deck) | `#/deck` | one idea fills the screen, with its full text | keep or skip: buttons, arrow keys, S, or a swipe | one idea at a time | heavy black frames, green |
| טבלה (table) | `#/table` | dense sortable table | keyboard: j/k or arrows, Enter opens, Space expands; CSV and JSON download | high | grey, small type, blue |

- U1. Every mode reads the same data and uses the same search (words and meaning). The header search box searches inside the current mode.
- U2. "My list" (`localStorage`) is shared: an idea saved in the deck is saved on the idea page and in the guide too.
- U3. Each mode works with the keyboard, at 390px and at 1440px, with no horizontal page scroll, and with reduced motion.
- U4. A mode is a module in `site/js/ux/<mode>.js` with `mount(root, core)` that returns `{show(), query(text)}`. `site/js/core.js` holds the shared data. A new mode is one module, one entry in `MODES` and its theme in `css/modes.css`.

## 13. Agents

- AG1. `build.py` writes files for agents: `data/api/catalog.json`, `data/api/ideas/<id>.json` and `.md`, `data/ideas.jsonl` and `data/llms-full.txt`. `site/llms.txt` explains them. `#/agents` shows the same for people.
- AG2. `mcp/server.py` is an MCP server (protocol 2025-06-18) with the Python standard library only. Transports: stdio, and Streamable HTTP with JSON replies (`--http PORT`, local origins only). Source: `site/data/` of the repository (it runs `build.py` when the files are missing) or the published site (`--source URL`). Tools: `search_ideas`, `get_idea`, `recommend_ideas`, `related_ideas`, `explore_world`, `list_facets`, `random_idea`. Resources: `ideas://catalog`, `ideas://idea/{id}`. Prompt: `choose_project`. With numpy and onnxruntime it also searches by meaning with the model of section 10.
- AG3. The page exposes `window.ideasCatalog` for agents that drive a browser, and registers the same tools with WebMCP when `navigator.modelContext` exists.
