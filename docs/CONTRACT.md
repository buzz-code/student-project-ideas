# Idea contract (fixed — generators and the site both depend on it)

Each idea is one JSON object on its own line in `ideas/<batch-id>.jsonl` (UTF-8). All user-facing text is Hebrew.

| Field | Type | Rule |
|---|---|---|
| `id` | string | lowercase ascii slug, unique across the repo, e.g. `bus-crowd-forecast` |
| `title` | string | Hebrew, 2–6 words |
| `tagline` | string | Hebrew, one sentence, ≤ 120 chars, concrete, no hype words |
| `problem` | string | Hebrew, 1–3 sentences: who has what problem |
| `solution` | string | Hebrew, 2–4 sentences: what the software does |
| `domain` | string | one value from `docs/TAXONOMY.md` → domains |
| `se_areas` | string[] | 1–3 values from TAXONOMY → se_areas |
| `platform` | string | one value from TAXONOMY → platforms |
| `tech` | string[] | 2–6 concrete technologies (e.g. "React", "FastAPI", "SQLite", "WebAudio", "D3") |
| `interests` | string[] | 1–3 free Hebrew tags (תחומי עניין) |
| `size` | "S"\|"M"\|"L" | S ≤ 1 week, M ≤ 2 weeks, L ≤ 1 month — for one student working with AI tools |
| `level` | "beginner"\|"intermediate"\|"advanced" | |
| `team` | int 1–4 | |
| `mvp` | string[] | Hebrew, 3–6 features of the first working version |
| `wow` | string | Hebrew, one sentence: what makes it interesting in its field |
| `value` | string | Hebrew, one sentence: who benefits and how, fast |
| `extensions` | string[] | Hebrew, 2–4 later improvements |
| `integrations` | string[] | 0–4 existing services/APIs/datasets it connects to (real names) |
| `hardware` | "none" | always "none": no special hardware beyond a computer/phone |
| `demo` | object | see below |
| `pain` | object, optional | only for ideas born from real user complaints ("רעיונות מהשטח"); see below |

## demo (code-generated visual; the site renders it and plays it as an animated walkthrough)

```json
{"frame":"phone|desktop|terminal",
 "screens":[{"title":"...","components":[ ... ]}]}
```
2–4 screens. Component kinds (all text Hebrew unless code):
`{"k":"header","t":""}` `{"k":"text","t":""}` `{"k":"input","p":"placeholder","v":"typed value"}`
`{"k":"button","t":""}` `{"k":"list","items":[""]}` `{"k":"card","t":"","s":""}`
`{"k":"stat","l":"label","v":"value"}` `{"k":"chart","kind":"bar|line|pie","labels":[""],"data":[0]}`
`{"k":"table","cols":[""],"rows":[[""]]}` `{"k":"chat","msgs":[{"from":"user|bot","t":""}]}`
`{"k":"code","lang":"","lines":[""]}` `{"k":"term","lines":["$ cmd","output"]}`
`{"k":"progress","l":"","v":0-100}` `{"k":"timeline","items":[{"t":"","s":""}]}`
`{"k":"kanban","cols":[{"t":"","items":[""]}]}` `{"k":"map","pins":[{"x":0-100,"y":0-100,"l":""}]}`
`{"k":"graph","nodes":[""],"edges":[[0,1]]}` `{"k":"grid","w":int,"h":int,"cells":"string of . # o x chars, row-major"}`
`{"k":"tags","items":[""]}`

## pain (optional: an idea born from real complaints)

```json
{"summary":"Hebrew, 1–2 sentences (10–300 chars): the pain in our words",
 "who":"Hebrew, 2–80 chars: who suffers it, e.g. \"הורים לילדים בגן\"",
 "count":3,
 "sources":[{"url":"https://...","title":"short title (≤ 120 chars)","site":"short site name (≤ 40 chars)"}]}
```
`count` is an int ≥ 1: how many separate complaints were seen. `sources` holds 1–6 entries, each `url` an
`https://` address (≤ 500 chars, unique within the idea). No other keys. Quote nobody by name; describe the pain
in our own words. The site shows these ideas first, with a "מהשטח" badge and a "מה עלה בשטח" section.

## Content policy
Suitable for a general Israeli audience including religious users. No projects about: TV/movies/streaming, sports, pop music/singers, celebrities or gossip, dating, gambling, other religions, sexuality/reproduction, weapons, surveillance of people, content that argues against faith. No special hardware (no Arduino/robots/sensors/VR headsets).
