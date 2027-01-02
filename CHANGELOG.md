# Changelog

Semantic versioning (`major.minor.patch`). One version for all of customBrain: the root `package.json`, plus `extension/manifest.json` because Chrome requires its own. Since 0.39.1 `server/package.json` and `client/package.json` carry no `version` field.

## 0.80.0 — 2027-01-02

**One topic, one spelling.**

- **Why:** nothing checked whether a topic already existed in another spelling, so 1714 entries held 8023 distinct topics, among them five spellings of `HINT-map`. The background chunking also rewrote topics without applying the aliases in `Topics/`.
- **`server/names.js`:** topics that differ only in case, accents or separators are one topic. The name in `Topics/` wins, then the most used spelling. Plurals and Hungarian-English pairs are not merged; those belong in the `aliases:` of a `Topics/` file.
- Capture, refresh, the background chunking, `suggest_metadata_fix` and `update_thought` apply it. `quick_lookup` finds the kept spelling from any other one. The spellings in use are part of the vault context, so a new one is known within about five minutes.
- **`scripts/merge-topic-spellings.js`:** the same rule for the stored entries. Dry run by default; `--apply <code>` writes only the list the dry run showed and records the old topics of each entry under `state/` right before it writes it, `--undo <file>` takes those back.

## 0.79.1 — 2027-01-02

**`quick_lookup`: a topic alias no longer hides the topics that carry the word itself.**

- **Why:** `MCP` and `Claude Code` were aliases of the topic `AI agents`, and the lookup replaced the question with the canonical name. "mcp", "claude code" and "AI agents" all returned the same 37 entries, while 100 entries with MCP in a topic were missing.
- **Fix:** the topic filter matches the word that was asked and its canonical name (`topicMatcher` in `server/names.js`).
- **`Topics/` on Drive:** six aliases removed, because they are narrower topics and not other names of the same thing: MCP, Claude Code, second brain, médiamix, kampányindítás, AI offsite.

## 0.79.0 — 2027-01-02

**A session report is a kind of document, not a topic.**

- **Why:** session reports start with "Session-riport: <repo> — <date>", and the metadata extraction turned that line into a topic on 298 of 721 reports. `session-riport` was the largest topic and linked unrelated entries in the graph.
- **`server/session-report.js`:** a text whose first line names a session report gets `type: session-report`, and topics naming one are dropped. The code decides, not the model. Capture, refresh, the background chunking and `update_thought` all apply it. `quick_lookup` with `type: session-report` lists the reports.
- **`scripts/migrate-session-reports.js`:** the same rule for the stored entries, plus the project of 16 BEX reports (Nexus) and 2 confAi2 reports (ConfAI). Dry run by default; `--apply` records the old values of each entry under `state/` right before it writes it, `--undo <file>` takes those back.

## 0.78.7 — 2026-12-29

**The repo states the Node version it needs, and the lockfiles are in git. No behaviour change beyond one new field.**

- **Node 24:** the three `package.json` files say `"engines": { "node": ">=24" }`. Production has run Node 24 since 2026-11-24; the repo never said so. npm only warns on an older Node.
- **`/stats`** also returns `node`, the Node version that runs the server. The MCP `brain_stats` tool is unchanged.
- **`Dockerfile` deleted**, with the `server` service in `docker-compose.yml`. Production never used it, and it could not start: it left out `agent/`, which `server/mcp.js` imports. `docker compose up -d` now starts Qdrant only.
- **Lockfiles in git:** the root and `server/` ones are the files production was installed from, the `client/` one is from the Mac, where the client is built. Until now `.gitignore` excluded them, so an install could bring other packages than the ones that run.
- **Lockfile clean-up:** `youtube-transcript` is out of the root lockfile; no `package.json` asks for it and no code uses it. No other package version changed. The deploy steps say `npm ci` instead of `npm install`, so an install follows the lockfile and never rewrites it.

## 0.78.6 — 2026-12-29

**The old stateful MCP handler is gone. No behaviour change.**

- `handleMcpHttp` and its in-memory session map `httpTransports` are removed from `server/mcp.js`, with the unused import in `server/index.js`. They were kept unmounted since 0.50.0 as the rollback; `/mcp/http` and `/mcp/http-stateless` both use `handleMcpHttpStateless`, as before.
- Going back to protocol sessions now means reverting this release.

## 0.78.5 — 2026-12-29

**Candidate recency rules for the recall probe, and one file per task under `tasks/`. The ranking agents get is unchanged.**

- **Why:** the measurements of 2026-11-23 showed that age outweighs the match. On question probes, an entry 91–365 days old comes first in 5% of the cases with today's rule and in 60% without age. Before the default changes, the candidate rules are measured.
- **`server/rescore.js`:** the rules `floor`, `bonus`, `rank` and `exact` beside today's `default` and `off`, read by `parseRecency`. Only the recall probe names a rule; every caller in the server gets the default, whose arithmetic is the same.
- **`scripts/recall-probe.js --decay <rule>`**, e.g. `floor:0.9`, and **`--part tuning|held-out`**: a rule is chosen on the tuning part, and the held-out part is looked at once, for the chosen rule. Not yet run against the live store.
- **`tasks/`:** `todo.md` is split into one file per task in `tasks/todo/`, `tasks/done/` and `tasks/backlog/`.
- **`server/repo-docs.js`:** the daily sync also reads `tasks/todo/*.md` and `tasks/backlog/*.md` of every synced repo (open items only), so these plans can appear in search results.

## 0.78.4 — 2026-11-23

**Question probes for the recall measurement: the same entries, asked the way a person would ask. No behaviour change.**

- **Why:** a verbatim probe rewards exact-word matching (118 of the 124 found came through the keyword leg). Before a new recency formula is chosen, the measurement needs queries that do not share the entry's words.
- **`scripts/recall-probe.js --import-questions < answers.json`** (on the server): reads `[{ probe_id, source_id, question }]`, written by an agent that read the entries, pairs each question with its verbatim probe and saves the set to `state/recall-probes-questions.json`. Nothing is saved if a question quotes its entry: the whole title (two words or more), or four words in a row from the title or the text. An existing set is replaced only with `--force`.
- **`--questions`** runs the question set instead of the verbatim one, with the same `--limit` and `--no-decay` switches. The table header says `(questions)` and the run file records the kind of the set.
- **`server/recall-probes.js`:** `buildQuestionSet`, `longestSharedRun` and `quotesTitle` as pure functions, with 5 new tests. A question probe inherits the right answers, the groups and the held-out flag of the verbatim probe, so the two kinds can be compared entry by entry.
- **Known bias:** the first 59 questions were written by a model: 12–19 words, mostly in two parts. More anchor words make the search easier, so the number will be an upper estimate.
- The questions hold private text and stay out of git. Not yet run against the live store: the import and the two runs (with and without the recency factor) follow the deploy.

## 0.78.3 — 2026-11-23

**The first recall measurement, and a switch to measure search without age. The default ranking is unchanged.**

- **Baseline** (0.78.2 on the server, 150 verbatim probes, two matching runs): Hit@1 33.3%, @3 46.0%, @10 82.7%. By the age of the entry, Hit@10 is 100% up to 30 days, 93.1% for 31–90 days and 64.7% for 91–365 days, where Hit@1 is 2.9%. Source, length and the position of the excerpt make little difference. 118 of the 124 found came through the keyword leg.
- **`server/rescore.js`:** the recency rule and the dossier weights moved out of `server/routes/search.js` into a pure module with tests, numbers unchanged. `searchThoughts` and `searchThoughtsMulti` take an optional `{ recency }`; no caller passes it, so every caller gets the old behaviour.
- **`scripts/recall-probe.js --no-decay [--limit 60]`:** runs the same frozen probe set without the recency factor, to tell whether age is what pushes old entries down. A diagnosis, not what agents get.
- **The target is written down as a `todo` test:** an old hit that is first on both legs should outrank a fresh hit that is twentieth on one. It fails today by design and becomes a plain test when the default changes.

## 0.78.2 — 2026-11-23

**A recall probe that needs no human judge: does `search` find an entry when asked with its own words? No behaviour change.**

- **`scripts/recall-probe.js`** (run by hand on the server, read-only): `--build` samples the store once, stratified by source and length, and freezes 150 probes, a third of them held out. A probe is a verbatim 12–20 word excerpt from the start, the middle or the end of an entry's original text, never from its stored summary. The right answer is the entry it came from, plus any other entry that holds the same words. A run sends each probe through the real `searchThoughts` (hybrid search, chunk roll-up, time decay, dossier boost) and prints Hit@1 / @3 / @10 with Wilson intervals, by source, length, position and age. No LLM call; one query embedding per probe.
- **`server/recall-probes.js`** holds everything the script computes as pure functions; 12 tests in `tests/recall-probes.test.mjs` run them on made-up entries.
- **Private data stays out of git:** the probe set quotes mails and meetings, so it and the run files live under `state/`. Only the printed table, which has no entry text, goes into the repo.
- **Known limit:** an excerpt rewards exact-word matching. The number is a floor for the index ("can every part of the stored text be found"), not a measure of real questions, and it says nothing about `map` or `spider` yet.
- Not yet run against the live store: the first measurement follows the deploy of this version.

## 0.78.1 — 2026-11-23

**Three rules that only attention kept now have a check that runs by itself. No behaviour change.**

- **`npm test`** (Node's built-in runner, no new dependency, no server needed), 17 tests in `tests/`:
  - **Collections:** every exported collection name is in `BACKED_UP` or in the new, explicit `NOT_BACKED_UP` list (empty today), and only `server/collections.js` may type a live collection name. Three one-shot scripts of 2026-05 are listed as historical.
  - **MCP registrations:** `server/mcp.js` and `server/mcp-stdio.js` register the same tools with the same text, and every tool has a `TOOL_SCOPES` row. The test went red on two descriptions that had drifted (`find_overconnected`, `rebuild_obsidian_vault`); `mcp-stdio.js` now carries the `mcp.js` wording.
  - **`AGENTS.md` size:** all `AGENTS.md` files together stay under the limit the hook states (26 000 bytes; Codex reads project docs only up to 32 768).
- **Collection name imported, not typed,** in four scripts, among them `scripts/backfill-chunks.js`, which cron runs every ten minutes. It is the pattern that made the backup snapshot a dead collection for 118 nights (fixed in 0.41.2). The value is unchanged, so nothing changes on the server until a collection is renamed.
- **Pre-commit hook** (`.githooks/pre-commit`; enable once per clone with `git config core.hooksPath .githooks`): besides the `AGENTS.md` size gate it now runs `scripts/check-public-repo.js` on the added lines. This repo is public: an IP address, ssh data or a server path stops the commit. The patterns are generic; real values go into an untracked denylist inside the git folder. A false alarm can be bypassed for one commit with `PUBLIC_REPO_CHECK=off`.
- **`AGENTS.md` trimmed** from 27 784 to about 25 000 bytes earlier the same day: history and inventory moved out, six statements brought in line with the code, no rule removed.

## 0.78.0 — 2026-11-01

**A misspelt name left spider with an empty page, and the Graph drew 2400+ cross-layer edges in every view.**

- **Typo-tolerant anchors (`matchAnchors`, so search, map and spider alike).** "ParlamanetAI" matched no name, and its 10 search hits (9 of them ParlementAI) were all `weak_semantic`, which spider does not accept as starts since 0.73.3: 0 starts, 0 steps, a blank result. A word nothing else recognised now matches a name part at one typo (7–8 letters) or two (9+), with the same first letter, only if the nearest parts belong to ONE name and the word looks like a name (capitalised or 9+ letters). A person goes to `candidates` only.
- **Spider no longer stops at zero starts.** With no qualifying start it starts from the best search hits and says so (`start_quality: weak`); with no hits at all it says that instead of showing an empty page. Whenever a real start exists, the 0.73.3 exclusion is unchanged.
- **Cross-layer edges are drawn only in Ontológia mode,** as their legend label always said. Since 0.70.0 the layers load in every grouping, so these 2413 edges were drawn in Project view too, and the footer count did not include them. A selected node's side panel still lists them. The footer now counts the links actually shown.
- **The cosine slider now spans 0.50–1.00 with the edge count under it.** It was 0.70–0.90 while the server sent nothing below 0.75 and the median score is 0.89, so it could neither thin nor widen much. The server now also sends semantic edges down to 0.50, marked `visual_only`: clusters, degree, hubs, orphans and the spider walk ignore them, so those behave as before.

## 0.77.1 — 2026-10-18

**Capture no longer sends the ~75k-char Haiku prompt back to every caller.**
- `extractMetadata` used to attach the full metadata prompt (vault context included) as `metadata._prompt`, and `captureThought` returned it to everyone: the `capture_thought` MCP tool, `manage_drafts approve`, the crons and the webhook. One MCP capture produced a 75,005-char response.
- The prompt now travels beside the metadata (`{ metadata, prompt }`), is built once instead of twice, and `captureThought` returns it only with `returnPrompt: true`. Only the `/capture` route asks for it, for the capture UI's "Haiku prompt" panel (`result.prompt`).

## 0.77.0 — 2026-10-12

**Graph: an "arcs" switch in the 2D header draws edges as great-circle arcs.**
- The flat layout is read as the top view of a sphere. Each node is lifted to z = √(R²−x²−y²), and each edge is the great-circle arc between its two lifted points, projected back down. Long edges near the rim bow outward; short central edges stay almost straight.
- R tracks the orbit ring every tick: 1.15 × ring radius, or the farthest node if that is larger.
- It is drawn with force-graph's own `linkCurvature`, per link and per frame (`sphereCurvature` in `Graph.jsx`). The quadratic's midpoint lands exactly on the projected arc's midpoint. Arrows and particles follow the curve.
- 2D only: 3D already has real depth. The choice is saved in the view prefs (`arcs`).

## 0.76.0 — 2026-10-10

**Search: only a dossier the query names gets the dossier boost; a unique name word is enough to name one.**
- **Boost:** `applyTimeDecay` (search) gives ×1.5 only to a dossier that `matchAnchors` recognises in the query. An unnamed dossier is context and is weighted ×0.5 (`UNNAMED_DOSSIER`, hand-set), roughly like an average-aged thought.
  - **Before:** every dossier got ×1.5 and no decay. Dossiers took 25% of the top-10. The named ones were relevant; the siblings that only shared a word ("Bird" → ERSTE Market, Hitelkártya, Vállakozók) were judged irrelevant, and on "ERSTE SZA" 7 of the top 10 were dossiers.
  - **Why not plain decay:** decaying unnamed dossiers by their file date was simulated and barely helped, because dossier files are touched often.
- **Naming** (`matchAnchors`, moved to `server/names.js`; brain-map re-exports it). A project/topic word that belongs to one canonical only (5+ letters) names it on its own, if it looks like a name in the question: capitalised, or 8+ letters. "Országtuning" / "országtuning" → RMT Országtuning, while "ERSTE" (shared by seven dossiers) names none of them alone and "market research" does not name ERSTE Market. map, spider and search all use this.
- **Measured, same 10 questions (0.75 → 0.76):**
  - search: relevant 36 → 40 / 100 (precision 0.36 → 0.40); dossier slots 25 → 12; irrelevant dossiers 4 → 1;
  - map: 99 → 115 relevant (0.18 → 0.22);
  - spider (now 24 steps): 81 / 240 (0.34; it was 0.26 at 36 steps).
  - search "at least useful" fell 0.85 → 0.79. The new irrelevant hits are mostly content added between the runs: today's broad synthesis thought and customBrain plan docs that cite ERSTE examples. The judge varies too.

## 0.75.2 — 2026-10-10

Graph: in People and Project grouping, clicking a group anchor that a dossier folded into still isolates the group, and now also opens the dossier.

## 0.75.1 — 2026-10-10

**Graph: a person or project shows once.** Since 0.70.0 the dossiers appear in every grouping, so in Person and Project grouping each person or project was drawn twice. One node was the group anchor ("ISTVAN HOLLOSI (75)", with its thoughts around it). The other was the dossier node ("person dossier · 87 links · solo"), floating alone because a dossier carries no membership field. Now the dossier folds into its anchor: it is not drawn on its own, its edges (tag, owner, dossier, related) land on the anchor, and a thought already pulled to that anchor gets no second line. The "Person" grouping is renamed **People**.

## 0.75.0 — 2026-10-10

**spider becomes an MCP tool; the three methods' tool descriptions say what to expect, from a measurement.**
- **Measurement** (10 work questions, search vs map vs spider; Haiku judged every returned item relevant / context / off-subject; the result is in `/root/eval-three-methods.json` on the server):
  - search: 36 relevant of 100 (precision 0.36, 85% at least context), ~130k chars per call;
  - map: 99 relevant of 545 lines (0.18), ~13k chars. By section: KÖVETKEZŐ 26%, ELŐZMÉNYEK 20%, HELYZET 19%, HÁTTÉR 18%, KORÁBBI 5%;
  - spider: 93 relevant of 360 (0.26), ~27k chars. By lens: project 27%, source 24%, cluster 20%, ontology 13%;
  - overlap: 151 distinct relevant items in all; map ∩ spider 41, search ∩ map 28.

  The judge varies between runs (Humanody: 6 → 3 relevant), so these numbers give a direction, not an exact value. As Robi notes, "off-subject" lines are often adjacent connections, a place for new ideas, not noise to drop. The descriptions say so.
- **`spider` MCP tool** (brain-read, both surfaces): question plus optional `steps`. It returns the reached items per layer (title, type, date, step, lens, why, link) and the frontier, plus per lens why it stopped. Titles only; follow up with `get_thought`.
- **Configurable step budget:** `spiderWalk(..., { steps })`, default 24 (from 36), clamped to 6–60; `/trace?steps=`. The Search tab gets a 12/24/36/48 selector in spider mode, carried in the URL (`&s=`) and into the graph replay. Steps 25–36 were as often relevant as the first 24 (27% vs 25%), so a smaller budget is a shorter answer, not a cleaner one.
- **Ontology lens damped (×0.6):** it was the least precise lens (13%).
- **`search` and `map` descriptions** now state precision, reach, payload size, which sections to read for what, and when to use which method. CLAUDE.md's retrieval routing says the same.

## 0.74.0 — 2026-10-10

**spider starts from the anchor the question names; dossiers link to their product family.**
- **Anchor first.** When the question names an anchor (matchAnchors, the same as map; "ERSTE SZA" → ERSTE Számlák via its `SZA` alias, plus ERSTE itself), the walk starts there. A search hit then starts only if it is tied to an anchor: the anchor's own dossier, an item tagged with it, or its repo, whose dossier node now carries the project. Untied hits are dropped. On "ERSTE SZA" the top 5 hits used to be five ERSTE dossiers matching the shared word "ERSTE" (Market, VAL, SZK…): siblings, not the thing named. Without an anchor in the question, the top search hits start as before.
- **Dossier edges from the Projects frontmatter** (`buildOntology`): `projects:` wikilinks give the family edge (rel `dossier`, e.g. ERSTE Számlák → ERSTE) and `related:` wikilinks a declared overlap (rel `related`). Only wikilinks count; ERSTE.md's plain child codes do not. spider weights: dossier 0.5, related 0.7. The parsing is the shared `frontmatterLinks()` (`server/project-people.js`).
- **Data (Drive):** ERSTE Számlák lists "Vállalkozói számla" among its products and `related: [[ERSTE Vállakozók]]` (Robi, 2026-10-10).

## 0.73.4 — 2026-10-10

**spider stays on the question's topic, and hover outlines take the chart's colour.**
- **weak_semantic hits stay out of the walk entirely,** neither start nor offer. In 0.73.3 they waited in the frontier at their full search score, and on "confai" the ERSTE/RMT/Anna Bodiss calendar note was stepped in wave 1 (0.436). If such a hit is related, an edge leads there.
- **The topical lenses (source, type and now cluster) are measured against the walk's focus,** the projects of the starting points, not against the parent. On "ERSTE SZA" a bm25 hit on customBrain's ROADMAP (it names "ERSTE SZA") let those lenses step through all ten customBrain docs, because siblings always share a project with each other. Without a project focus the parent rule applies.
- **Measured:**
  - confai: tags ConfAI, Humanody, Barta Attila, Miklos Kun, … — no Anna Bodiss and no customBrain; cluster 4 steps.
  - ERSTE SZA and ERSTE Bird: ERSTE-only tags.
- **Hover:** the outline around the matching results takes the colour of what is hovered — a lens colour (star label, bar, tree node), a layer colour (sunburst) or a tag-kind colour (pill: project, person or topic). Before it was always the accent blue.

## 0.73.3 — 2026-10-10

**spider on "confai": no more ERSTE/RMT drift, and the cluster lens gets its turn.**
- **weak_semantic hits are no longer starting points.** Those are hits only the rank fusion lifted. Such a hit now waits in the frontier and is reached only if the walk leads there. On "confai" the 5th start was a calendar note ("Naptár — szeptember 30 átrendezés") tagged ERSTE, RMT Országtuning and Anna Bodiss. Its high start score put those tags into the cloud and sent steps after them. Now the starts are ConfAI, confAi2, confAi2/CLAUDE.md and two ConfAI threads, and the top tags are ConfAI, Barta Attila, Humanody, Akos Csermely, Miklos Kun.
- **Fair step budget.** When the 36-step budget cannot take every lens in a wave, the lens that has stepped least goes first. In LENSES order the cluster lens came last, so on "confai" it lost the final wave, where it had passed the gate (33%), to the budget. A new diagnostic, "capped", says so in the column.
- **Measured:** cluster steps — confai 2, humanody 5, ERSTE SZA 3, conai 0 (gated; the typo query's bm25 hits lead elsewhere).

## 0.73.2 — 2026-10-10

spider quality panel: the title and the four KPIs sit on one line (label and value side by side), then a rule, then the charts.

## 0.73.1 — 2026-10-10

**spider's cluster lens steps where the walk runs through repo docs and files, without drifting to them.**
- Louvain clusters exist only for thoughts. A file, repo doc, commitment or file bundle now joins the cluster that most of its project's thoughts belong to. On "conai" the walk went mostly into repo docs, so the cluster lens had nothing to step from and was stopped by the gate 7 times out of 7.
- Files, repo docs and file bundles now decay with recency like thoughts, using their modified date, last commit, or newest file. Exempt, they took every cluster step: old files and "Fájlok · …" bundles beat that week's threads. Dossiers and commitments stay undated.
- **Measured with both changes:** cluster steps — humanody 5 (a commitment, the Humanody file bundle, a deck, notes), ERSTE SZA 3 (commitments: Wizz THM fix, Bird mutations, FX creative), conai 0. On conai the lens is still stopped by the gate every wave, and the column says so: its best candidate stays under 30% of the wave's best.
- **UI:**
  - all five quality charts share one body height, so the tag cloud lines up with the SVG charts;
  - scrollbars follow the theme: thin, the border token on a clear track.

## 0.73.0 — 2026-10-10

**Graph: Group by and 2D/3D move into the top bar.** The choices that reshape the whole scene now sit in the top bar (`ShellHeader`). The grouping buttons (Clusters, Project, Person, Type, Source, Ontológia) and the isolated-group chip are by the title; the 2D/3D switch is right-aligned. They use the Search method switch's look. The right toolbar keeps the tuning: search, groups, edges, appearance, hubs; the "Layout" section is gone from it.

## 0.72.1 — 2026-10-10

**spider says why a lens did not step.** The walk records per lens per wave whether it stepped, was stopped by the relevance gate (and its best share of the wave's best), fell under the threshold, or had no candidate at all (`result.lenses[].diag`). An empty column now reads, for example, "nem lépett — 7 hullámból 0 lépés · 7× a relevancia-kapu alatt — legjobb jelöltje a hullám legjobbjának legfeljebb 27%-a (kapu: 30%)", and each column's count carries the same line as a tooltip. Measured on "conai": the walk went mostly into repo docs, which belong to no Louvain cluster (clusters are computed on thoughts), so the cluster lens could only expand from the few thoughts reached and its best candidate stayed at 27%. On "confai" it took 6 steps and on "humanody" 4.
- Tag cloud: the pill menu marker is vertical (⋮), and the cloud scrolls when it overflows instead of cutting tags off (up to 40 tags). The menu stays pinned to the visible bottom.

## 0.72.0 — 2026-10-10

**Fix: the spider page went blank at the end of the replay.** `TypeError: l.topics is not iterable`. The frontier ("ide ment volna még") items appear when the replay ends, and they were bare `{id, title, layer, score, why}`, while the hover matcher reads every item's tags. Fixed at the source: candidates now carry the same line shape as the walked items (`lineOf`: tags, date, type, source, entity, link).
- **Tag cloud as pills:** coloured by kind with the Search chip colours (project purple, person green, topic indigo) and sized by score weight. Hovering a pill still highlights the items carrying it; a small **⋯** at the end of the pill opens the search / map / spider menu.
- **Searches go into the browser history:** every search, method switch and tag search pushes `?q=…&m=search|map|spider`. Back and Forward restore that search, and a link with `?q=` opens straight on the Search page and runs it.

## 0.71.0 — 2026-10-10

**spider page reworked: fixed quality panel, linked hover, tag search, top panels; the search survives a trip to the graph.**
- **Fixed footer strip:** `ShellFooter` portals a page's strip under the content, edge to edge, outside the scroll. The quality panel lives there, so it no longer moves while the lens columns fill.
- **Explanations:** every chart has a short "what it shows" line.
- **Linked hover:** one `hover` is shared by the lists and the charts.
  - bar / tree node → that step;
  - star label → that lens's column;
  - sunburst ring → that layer or type;
  - tag → the items carrying it.

  The matching result rows are outlined above, and hovering a row lights it in the charts.
- **Tag cloud from tags** (topics, projects, people). Clicking a tag opens a menu: search / map / spider on it, run as a new search.
- **Top row, three panels:** Lépések (the stages + summary), Kiindulópontok, Ide ment volna még (5, "more" opens 10). Files and repo docs in the lists link out (Drive / GitHub); thoughts and dossiers open the modal.
- **"Bejárás a gráfon ▶"** moved into the top bar, right-aligned. The Search page stays mounted while another tab shows, so coming back from the graph replay finds the results as they were. Only the active page draws into the header and footer.
- The sunburst no longer collapses a full-circle arc (one-layer walks).
- **repo docs:** task files and the ROADMAP are exempt from the 100 KB cap (only their open items are kept anyway). confAi2's ~2400-line `tasks/todo.md` was being skipped.

## 0.70.0 — 2026-10-10

**Repos and files become sources everywhere.** Plan: `docs/repo-es-fajl-forras-terv-2026-10-10.md`. What matters in a repo is what it says about itself, not its commits or code.
- **Repo docs → Qdrant** (`server/repo-docs.js`, run by the daily `cron/repos-status.js` after the status).
  - **Which repos:** every repo the status could read.
  - **Which files:** root README/ROADMAP/CLAUDE/AGENTS and top-level `tasks/*.md` / `docs/*.md`. Archives are skipped, and so are files over 100 KB (confAi2 has 350–560 KB raw transcripts and programmes: data, not docs).
  - **Points:** one per `#`/`##` section (`kind: 'repo_doc'`, `source: 'repo'`, single `project` field, effective_date = the file's last commit). In task files and the ROADMAP only the open `- [ ]` items are kept.
  - **Change detection:** the git-tree blob sha gates download and re-embedding (`state/repo-docs-manifest.json`, deterministic ids). Files gone from a fully listed tree are deleted.
- **Kept out of the thought lists:** `NOT_CHUNK` (Recent, Stats, export, graph, fingerprint), `buildOntology`'s thought scroll, `quick_lookup` and the People/rechunk scripts now exclude `repo_doc`. Search returns it.
- **`layerOf`:** repo_doc → Tárgy.
- **Graph / ontology:**
  - one `repodoc` node per doc file (its sections listed, edge `doc` to the repo dossier, GitHub link);
  - each project's 10 most recent files as `file` nodes (edge `file` to the project's file bundle);
  - the layers now show in **every** grouping, not only Ontológia. Source gains `repo`/`files`/`vault` groups, Project a project's repo docs and files.
- **map:** HELYZET lists the anchor project's repo docs, open tasks and ROADMAP first (max 8, with the open count and a GitHub link). A search hit on a repo-doc section goes to HELYZET, not ELŐZMÉNYEK.
- **spider:** files, repo docs and commitments join the lens groups (project, source, type), so the walk reaches a project's tasks and files. A search hit on a section starts from its doc node. New edge weights: `doc` 0.6, `file` 0.5.
- `payloadFieldRows(fields, filter)` takes a filter.

## 0.69.0 — 2026-10-10

**spider gets a quality panel pinned to the bottom of the page, animating as the six lens columns fill.** `client/src/components/SpiderStats.jsx` is hand-drawn SVG (no chart library). Every chart is computed from the steps revealed so far, so it grows with the replay, eases between states (CSS transitions on path `d`, bar height/y) and settles when the replay ends; "mind" jumps it to the end state. Collapsible.
- **KPIs:**
  - lencse-egyetértés: the mean number of lenses that reached a step;
  - rétegek: the layers covered, out of 5;
  - átlagos kor: the mean content age of the reached thoughts;
  - fókusz: the share of the most frequent project; low means a scattered walk.
- **Charts:**
  - star: steps per lens;
  - sunburst: layer → type;
  - bars: score per step, lens-coloured, a dot where several lenses agreed;
  - tree: who led to whom from the starting points;
  - word cloud: topics, projects and people of what was reached, score-weighted.
- Lens columns carry the same lens colour as the charts.
- Server: spider result items now also carry `topics`, `people`, `projects`, `from` (the step it came from) and `agree` (how many lenses reached it).

## 0.68.0 — 2026-10-10

**spider walks six lenses in parallel waves, and its result is laid out in six columns. The search bar moves into the top bar.**
- **Lenses** (`LENSES` in `server/spider.js`): the Graph tab's groupings as walkable graphs.
  - ontológia: semantic, supersedes and cross-layer edges;
  - projekt, ember (Me excluded), klaszter (Louvain): the same group;
  - forrás, típus: the same group in the same week, and only to a neighbour sharing a project or a person with where the step came from. Measured on "confai": without that rule the week's gmail and meetings walked into unrelated ERSTE campaigns.

  A group step weighs DECAY / √(group size). A Projects or People dossier opens its own group, which is how the walk crosses from ontology into the project and person lenses.
- **Waves.** Round 0 visits the top 5 search hits and the question's anchor dossiers. After that, every wave lets each lens take its own best unvisited node, so the walk sets off in several directions at once. Each visited node is expanded in all lenses: that is the cross-over. A node reached by several lenses combines their scores as independent evidence, 1 − Π(1 − s); the step says how many lenses agreed. A relevance gate lets a lens step only if its candidate reaches 30% of the wave's best (`GATE`). `MAX_STEPS` 36 (about 5–6 waves).
- The metadata (shared-tag) edges are no longer walked directly: the project and person lenses cover them, without the 20-member fan-out cap.
- Result items carry `lens` and `round`; the result carries `lenses` and `rounds`. map's KORÁBBI uses the same walk.
- **UI.**
  - spider text view: the starting points on top, then **one column per lens** (6 on wide screens, 3 or 2 on narrower ones), revealed step by step, then "Mi állt össze" per layer and the frontier. The Search page is wide (`AppShell wide`); search and map keep the 900 px reading width.
  - The graph replay groups steps by wave ("kiindulópontok", "1. hullám", …).
  - **Search bar in the top bar**: `ShellHeader` portals a page's controls into the content header after the title. Search puts input · `search | map | spider` · Search there; "Bejárás a gráfon ▶" stays above the results.

## 0.67.0 — 2026-10-10

**map shows its progress, and no request waits for the dossier load any more.**
- **Vault context, stale-while-revalidate** (`server/drive-context.js`). A full load reads every People/Projects dossier from Drive, ~20–30 s. With the plain 5-minute TTL the first request after expiry waited for all of it, every 5 minutes; that was the 20–30 s map wait. Now only the very first load is awaited, and the server warms it at start. After that an expired context is served as-is while one background reload replaces it.
- `listWithAliases` no longer swallows a failed folder listing into an empty name list. The load fails instead, so a failed reload keeps the last good context rather than caching "0 people".
- **map stages**: `buildBrainMap({ emit })` reports, each with its time and a note:
  - horgonynevek (the dossiers), keresés, HORGONYOK (the anchors found);
  - HELYZET (repos, files), ELŐZMÉNYEK/HÁTTÉR, KORÁBBI (the parallel spider walk), KÖVETKEZŐ (commitments, calendar).

  The Search tab's map mode now reads `/trace?stream=1` and lists the stages live above the package, like spider. The MCP tool passes no emit, so its output is unchanged.
- `phase`/`stage` helpers moved to `server/phase.js` (shared by trace, spider and map).

## 0.66.0 — 2026-10-10

**Bare first names are resolved from the thought's project, not from the name list.** "Csaba" alone is not a person. In an ERSTE Számlák thread it is Brunner Csaba; in an ERSTE thread "Dávid" may be Porkoláb or Kiricsi Dávid, and only the context can decide which.
- `server/project-people.js` `getProjectPeople(vault)` builds, per project, who belongs to it. Sources: the Projects dossier's `people:` frontmatter, plus everyone tagged with the project on at least 2 thoughts. It reads payload fields only (`payloadFieldRows` in `qdrant.js`, which `graphFingerprintRows` now uses too) and is cached for an hour, like the vault context.
- `names.resolveFirstNames(names, projects, …)`: a one-word name becomes the full canonical name only when exactly one person of the thought's projects carries that word. Otherwise it stays as written, because a wrong guess would be worse than an open first name. Example: ERSTE Számlák "Csaba" → Csaba Brunner; ERSTE "Dávid" stays (two fit).
- Capture (`extractMetadata`): the Haiku prompt gets a "People by project" block with the rule above, and the deterministic resolver runs after it, next to the alias resolution.
- Export (`writeStubs`) no longer creates a People stub for a one-word name. A stub turned the bare name into a canonical "person" for every later capture.
- `scripts/resolve-first-names.js` does the same retroactively: a dry run by default; `--apply` writes a snapshot to `tasks/first-names-<date>.json` first.
- `getVaultContext`'s error fallback now carries `projectDocs: {}`, the same shape as success.

Data (Drive, 2026-10-10): People cleanup round 2 (299 → 240, see ROADMAP); then the 27 one-word stub dossiers (Csaba, Dávid, Andi, Kari, …) were removed, leaving 213.

## 0.65.0 — 2026-10-10

**spider weighs recency; map gains a KORÁBBI section from spider.** This follows the search/map/spider comparison on "humanody" (2026-10-10). There map and spider shared 20 of 25 nodes. spider alone reached five threads older than map's 60-day window, but it had no sense of time. About 15 thoughts reached through one `tag ← Humanody` edge tied at 0.104, so which of them fit into the 25 steps was arbitrary: a May auto-reply got in, while that week's "ConfAI IH éles szál" fell off.
- `recencyFactor()` is now exported from `server/routes/search.js` as the one recency rule, `1 / (1 + days/90)` on effective_date, falling back to created_at. `applyTimeDecay` uses it.
- `spider` multiplies each offer to a thought by it. Dossiers, commitments and file bundles carry no content date and are not decayed. Result items now carry `date`, `type`, `source` and `entity`, the same line shape as map's ELŐZMÉNYEK.
- `map` (MCP tool, `/map`, Search tab) has a new **KORÁBBI** section between ELŐZMÉNYEK and KÖVETKEZŐ. It runs spider from the same question in parallel with its readers, **without recency** (`spiderWalk(q, emit, { recency: false })`, follow-up `0.65.0`: with recency the fresh threads take all 25 steps and KORÁBBI came back empty on "humanody"), and keeps the thoughts spider reached that are older than `days_back` and not already listed, in step order, `MAX.earlier` = 10. Each line's `via` names the step and the edge that led there; in the UI it is the row's tooltip. The MCP description says so. The trace records them as phase `earlier`.

## 0.64.0 — 2026-10-10

**The thought graph is cached and rebuilt off the main thread; spider shows what it is doing.**
- **Cache** (`server/graph-cache.js`): `/graph` and `spider` get the last built graph, so only the first request after a restart waits for a build. A background check runs every 60 s. It compares a cheap fingerprint (`graphFingerprintRows` in `qdrant.js`: ids plus the payload fields buildGraph reads, `updated_at` and `summary_appended_at`, without vectors or text) and rebuilds when it changed. The check polls rather than hooking writes, because crons capture from their own processes. `/graph` now also returns `built_at`.
- **Worker** (`server/graph-worker.js`): the build runs in a worker thread. It measured 2.3 s fetching vectors plus 3.2 s of O(N²) cosine at 632 thoughts, all on the main thread. That froze every request, the MCP ones included, and the next Qdrant call then hit a keep-alive socket Qdrant had closed meanwhile (`UND_ERR_SOCKET`, other side closed — the 0.63.0 spider failure, also reproduced with a plain `buildGraph` + `buildOntology` in sequence). The 0.63.0 follow-up only avoided one such call; this removes the blocking itself.
- **`GET /trace?stream=1`**: NDJSON. A `{type:'phase'}` line is sent as each stage starts and ends, with its time and a note, then one `{type:'result'}` line (or `{type:'error'}`). spider reports the graph (with when it was built), the layers, the search, the anchor names and the walk. map reports the package and the name resolution; search reports the search. nginx buffering is turned off for it (`X-Accel-Buffering: no`). Without `stream`, `/trace` answers as before (the graph replay uses that).
- **Search tab, spider**: the stages are listed live (`SpiderProgress`, … → ✓ with ms). The result then builds up one step at a time (150 ms per step, current row highlighted, a "mind" button shows everything). It is labelled "visszajátszás", because the walk itself has finished by then. Empty layers and the frontier appear when the replay ends.

## 0.63.2 — 2026-10-10

**Menu details after HINT-map.** The version sits above the footer rule. In the collapsed 60 px strip it is turned on its side (`-rotate-90`, the outer box keeps the space), as in HINT-map's rail. With the menu collapsed, the brain logo moves in front of the page title in the content header.

## 0.63.1 — 2026-10-10

**Settings is a dialog, with a tab per section.** The menu footer's Settings opens it over the current page instead of navigating to a Settings page. It is sized like the other large dialogs (90vw × 90vh, max-w-6xl), with square corners and the `ThoughtModal` look. The header holds the title, last-saved time, Save, Save & Restart and close. The tabs are OAuth clients, MCP tokens, then every `settings.json` category in its existing order, and only one section shows at a time. Unsaved edits are one state across tabs, so Save writes them wherever they were typed; a tab with unsaved fields shows a dot. Closing with Esc, ✕ or a backdrop click asks first when there are unsaved edits.

**Fix (0.63.0 follow-up `ee2b730`):** `/trace` builds the ontology name index only when a step refers to something by name (only `map` does). `spider` failed from its second call on with `fetch failed` (`UND_ERR_SOCKET`, other side closed). The extra `buildOntology` scrolled Qdrant right after `buildGraph`'s blocking cosine pass, onto a keep-alive socket Qdrant had already closed. The underlying cause, `buildGraph` blocking the event loop for ~5 s per call, is in ROADMAP.

## 0.63.0 — 2026-10-10

**spider: the third retrieval method, a best-first walk over the brain graph.** Plan: `docs/bejaras-modszerek-terv-2026-10-10.md`, step 3. `server/spider.js` `spiderWalk(question)`:
- **Graph:** the one the Graph tab shows, `buildGraph()` (metadata, semantic, supersedes) plus `buildOntology()` (dossiers, file bundles, commitments, cross-layer edges). Archived nodes are left out.
- **Seeds:** the question's top 10 `searchThoughts` hits, scaled so the best is 1.0 (RRF scores only mean something as an order), and the anchor dossiers `matchAnchors` recognises in the question, at 1.0.
- **Step:** expand the highest-scored unvisited node; offer each neighbour `score × edge weight × DECAY / √degree(parent)`. The √degree is the hub penalty. Edge weights: semantic = cosine, metadata = min(1, shared tags / 3), tag 0.6, source/owner 0.8, repo/files 0.5, supersedes 0.3. Stops after `MAX_STEPS` (25) or when the best offer falls under `MIN_SCORE` (0.05). `DECAY` 0.85. All hand-set constants at the top of the file.
- **Result:** the visited nodes per layer, in step order, each with its score and *why* (the edge kind and the node it came from), plus the 10 best offers left on the frontier.
- No LLM call; one embedding. Not an MCP tool yet: it first has to prove itself against `map` in the UI.

UI: the Search tab's `spider` method is enabled. Its text view (`SpiderResult.jsx`) shows the layers and the "ide ment volna még" frontier. "Bejárás a gráfon ▶" replays the walk; frontier offers stay half-lit and struck through. Both read `GET /trace?method=spider`; there is no separate spider route.

## 0.62.0 — 2026-10-10

**App shell after confAi2's HINT-map.** Plan: `docs/app-shell-terv-2026-10-10.md`. The header + tab row is replaced by `client/src/components/AppShell.jsx`:
- **Left menu**: the former tabs with lucide-react icons (new dependency `lucide-react`). It collapses to a 60 px icon strip from the hamburger; the state persists (`cb_shell_sidebar`), and below 1080 px it starts collapsed. The active row takes the content background.
- **Menu footer**, fixed at the bottom: theme toggle (`ThemeToggle` gained `inline` and a one-button `compact` variant), Settings (moved out of the menu), **Kijelentkezés** (new: clears `ui_secret` and returns to Unlock), version.
- **Content**: a title header, then the page filling the remaining height. Text pages keep the 900 px reading width and scroll inside.
- **Right toolbar**: a page fills it through `<ShellToolbar>` (a portal); a page that renders none has no toolbar. It collapses to a strip; the state persists (`cb_shell_toolbar`). Today only the Graph uses it: its Controls panel moved there, and the panel's own hide/reopen buttons are gone.
- **Graph** now fills the content area instead of the whole window and sizes from its container (ResizeObserver), so it follows menu/toolbar collapse as well as window resizes. Its overlays (timeline, hint, traversal panel) are positioned inside it; the translucent header overlay is gone.

## 0.61.0 — 2026-10-10

**Traversal replay: watch a Search method walk the graph, slowed down.** Plan: `docs/bejaras-modszerek-terv-2026-10-10.md`, step 2.
- The Search tab's method switch reads `search | map | spider` (`spider` disabled until 0.62.0). A "Bejárás a gráfon ▶" button opens the Graph tab on the Ontológia view and replays the method's steps for the submitted question. Each step lights its node, and the edge from the anchor it came through. Steps a section cap cut stay half-lit and struck through. The left-hand panel lists the steps with their phase and *why*, plays at 1×/4×/16× or steps by hand, and ends with "mi állt össze": the nodes reached, per layer.
- New `GET /trace?method=search|map&q=` (`server/routes/trace.js`) returns `{ method, q, result, trace }`. `result` is what the method returns today. `trace` is `[{ step, phase, label, why, cut, node_id, from_id }]`. Name refs (dossiers, repos, file bundles) resolve to graph node ids through `buildOntology`. A step with no node (a calendar event, a person under the 3-thought bar) keeps `node_id: null` and shows in the list only.
- `search`: one step per hit (evidence · score), at the MCP default of 5 hits.
- `map`: `buildBrainMap({ withTrace: true })` records its steps in the order the code takes them: search hits, anchors (and why: in the question / parameter / recurring in hits; bare first names as cut candidates), repo and file bundle per project, ELŐZMÉNYEK/HÁTTÉR lines with the anchor they came through, commitments with the anchor that tied them, calendar events. The MCP tool does not pass `withTrace`, so the agent's package is unchanged.
- The Runs tab is now **MCP log**, after Stats.

## 0.60.0 — 2026-10-10

**Breaking: the retrieval tools drop "brain" from their names.** This is the brain MCP, so the word was redundant. `search_brain` → `search`, `brain_map` → `map`; the planned third method will be `spider` (plan: `docs/bejaras-modszerek-terv-2026-10-10.md`). No alias is kept for the old names: connected clients need a fresh session (some a connector refresh) to see the new tool list, and saved prompts outside this repo that name `search_brain` stop working. Changed together:
- the registrations in `server/mcp.js` and `server/mcp-stdio.js`, their `TOOL_SCOPES` entries (scopes unchanged: both `brain-read`), and the tool descriptions that point to `search` (`quick_lookup`, `reindex_dossiers`);
- the `map` package's TOVÁBB entry now names `search`;
- HTTP: `GET /brain-map` → `GET /map` (`server/routes/map.js`), the SPA wildcard guard, and `client/src/api.js` (`getMap`);
- the Search tab's switch reads `search | map` (default still `map`);
- the `review-commitments` skill, CLAUDE.md and README.

Internal names (`server/brain-map.js`, `buildBrainMap`, the `brain-map__*` CSS classes) stay; they are not part of any interface. History (CHANGELOG, older plans) keeps the old names.

## 0.59.0 — 2026-10-10

**Graph: a new Ontológia mode shows all five layers as bubbles.** It is a new grouping in the existing anchor machinery (`GROUP_MODES` + `layer`). Five layer anchors sit around the BRAIN, and each node is tied to its own layer: Horgony, Történés, Tárgy, Vállalás, Tudás. Cross-layer edges are a new edge kind, `ontology`, with a `rel` subtype, toggled from the Edges panel. `tag` links a thought to a project, person or topic dossier. `source` links a commitment to its source thought (gmail/fireflies `ref` = `source_id`, plus `candidate_refs`). `owner` links a commitment to a person or project dossier. `repo` links a repo to a project. `files` links a file bundle to a project. The extra nodes load the first time the mode is picked, from the new `GET /graph/ontology` (`buildOntology` in `server/routes/graph.js`), so the default graph payload does not grow, and Louvain still runs on thoughts only. Nodes:
- Projects and Topics dossiers.
- People dossiers with at least 3 thoughts. "Me" is left out, since it is on nearly every thought.
- Repos dossiers, with version and drift from `repos-status.json`.
- One file bundle per project (1090 single files would outnumber the 626 thoughts).
- Commitments.

A dossier opens in `ThoughtModal`. A commitment, repo or file bundle shows its details in the side panel.

**One layer rule for everything: `server/ontology.js` `layerOf()`.** Tudás = `source=youtube` or `type ∈ {reference, synthesis, decision}`; a `task` thought stays Történés, because the Vállalás layer is the verified commitments. `brain_map`'s HÁTTÉR now follows the same rule, so it gains `reference` thoughts (they used to land in ELŐZMÉNYEK). Graph thought nodes carry `layer`. Plan: `docs/graph-ontologia-terv-2026-10-10.md`.

## 0.58.0 — 2026-10-10

**MCP call log + a new Runs tab that replays real agent runs.** Every `tools/call` from an HTTP client appends one line to `state/mcp-calls.jsonl` (new store, the same append-only pattern as `anthropic-usage.jsonl`). A line holds: timestamp, caller (the token's name), tool, args (strings over 300 chars clipped, with the length kept), duration, ok or error, result size, and the result's `{id, title}` pairs (up to 50). It stores no full result text. The hook is `applyScopeGate` in `server/mcp-scopes.js`, which already wraps every tool registration in all three files. It now wraps the handler too, so no call site changed. `createMcpServer` takes `{ scopes, caller }`. Stdio does not log: it is local, and a log there would sit on the Mac. A failed log write goes to the pm2 log, and the agent still gets its result: the log is a side record, not the data path.

`GET /agent-runs?days=7` (`server/routes/agent-runs.js`, master UI token only) groups the calls into runs when it reads them. A run is one caller's calls with gaps of at most 10 minutes, because the stateless transport has no session id. The Runs tab (`AgentRuns.jsx`, placed before Graph) shows the run list. An opened run shows its steps on a timeline (`+mm:ss`, tool, args, ms, number of hits); each step expands to its refs, which open in `ThoughtModal`. Playback has play/pause, step back/forward and 1×/4×/16× speed. The real gap between calls is clamped to 0.4–4 s, so a replay neither freezes nor flashes past. In v1, refs that are not thoughts (commitments, files) open as "not found". Plan: `docs/bejaras-visszajatszas-terv-2026-10-10.md`.

## 0.57.0 — 2026-10-10

**Search tab: a new "Csomag" mode shows the `brain_map` package, the same one the agent gets.** One input, a `Csomag | Találatok` switch, Csomag by default. The seven sections render one under another (HORGONYOK · HELYZET · ELŐZMÉNYEK · KÖVETKEZŐ · HÁTTÉR · HIÁNYOK · TOVÁBB). Thought rows open `ThoughtModal`, file rows link to Drive or Gmail, an overdue commitment shows its date in red, an empty section says "nincs adat". The `search_brain` step in TOVÁBB switches to the Találatok mode. Találatok is the old list, unchanged, with the Anatómia button. A submit fetches only the active mode; switching fetches the other mode for the same query the first time it is shown. New route `GET /brain-map?q=&project=&person=` (`server/routes/brain-map.js`, master UI token only, not on the named-token allowlist), added to the SPA wildcard guard. New component `BrainMapPackage.jsx`; its styles reuse the Agenda headers and rows and the Search chip colours. Plan: `docs/search-csomag-ui-terv-2026-10-10.md`.

## 0.56.1 — 2026-10-10

**Search: a chunked dossier now counts as a dossier.** Project dossiers are chunked too (79 chunk points with `parent_source: vault` on the server). When a chunk won the rollup, `rollupChunkHits` rebuilt the parent hit without `kind`. The dossier then lost its 1.5× boost and its decay exemption, and got `weak_semantic` evidence instead of `canonical_dossier`. It surfaced in the first `brain_map` run: dossiers landed in ELŐZMÉNYEK with `type: null`. The chunk branch now carries the parent's `kind`, and the evidence follows from it. Both `search_brain` modes go through the same rollup, so both are fixed.

## 0.56.0 — 2026-10-10

**New MCP tool `brain_map`: the situation package from the ontology spec.** You give it a question, a `project` or a `person`, and it returns seven sections instead of one merged hit list. HORGONYOK: the recognised projects, people and topics, with a note per project on whether a repo and Drive files exist. HELYZET: repo version, last commit and drift from `state/repos-status.json`, plus the project's latest files. ELŐZMÉNYEK: a timeline from `quick_lookup` per anchor and `search_brain`. KÖVETKEZŐ: open, waiting and expired commitments tied to the anchors, plus the upcoming events from the agenda cache. HÁTTÉR: syntheses, decisions, dossiers and YouTube. HIÁNYOK: drift, an unreadable repo, a project without Drive files, an overdue commitment, a stale state file, an empty section. TOVÁBB: the deeper tool call for each section, ready to run. Every item is one line with a ref, with no full texts. The tool only assembles: it makes no LLM call and needs one embedding, and only when a question is given.

How anchors are recognised: word by word, ignoring accents and word order. A name word of 4+ letters also matches the start of an inflected word ("Országtuninggal", "Kun Miklóssal"). A bare first name only becomes a candidate ("Attila" was misfiring before). An all-caps project name must match exactly. When nothing matches, the most frequent project and person in the search hits are used, marked `derived_from: "search_hits"`. The calendar comes from the agenda cache, not live, so the scope is `brain-read`. `server/brain-map.js`, registered in both `mcp.js` and `mcp-stdio.js`. Plan: `docs/brain-map-terv-2026-10-10.md`.

## 0.55.0 — 2026-10-10

**Repo status: daily cron reads every Repos-dossier repo from GitHub into `state/repos-status.json`.** For each `repo:` link in the Repos/ dossiers it records: the default branch, the last commit, the `package.json` version, and for `CLAUDE.md`, `AGENTS.md` and `ROADMAP.md` when each last changed and how many commits came after. A `drift` list flags two things. First, a dossier whose stated version differs from `package.json`. Second, an agent doc with 20 or more commits since its last change (a hand-set start value). The Repos dossiers stay hand-written: the cron never writes into them, so a drift shows instead of being overwritten. A repo the fine-grained token cannot see is reported as unreadable, not skipped. Uses `GITHUB_TOKEN` from Settings (read-only, Contents only). Cron: `cron/repos-status.js`, daily at 04:30. `drive-context.js` gains `fetchRepoDossiers()`, so the cron does not download all ~300 People files.

## 0.54.1 — 2026-10-10

**Settings: `GITHUB_TOKEN` field (GitHub category, masked).** It will hold a fine-grained, read-only token (Contents: Read-only, limited to the repos the Repos dossiers list) for the upcoming repo-status cron. Nothing reads it yet. The field description warns against write scopes because the box is shared by several apps. ROADMAP records the larger key and permission design that the token's blast radius calls for.

## 0.54.0 — 2026-10-10

**Files catalog: a Drive file's project comes from folders the Projects dossiers declare.** Each Projects dossier can now list its Drive folders in a `drive_folder:` frontmatter list (folder links, for checking by hand too). `scripts/build-files-catalog.js` walks a file's parent chain by folder id and takes the deepest declared folder, so renamed folders, typos (`ESRTE SK`) and shared folders outside `Data/` (`Sahar by Attraction`) resolve correctly. One folder can belong to several projects (Sahar = Attraction Productions). This replaces matching the first-level `Data/<folder>` name against project names and aliases. That match assigned all of `Telekom/AI Mesh` to Telekom and none of the four ERSTE country folders to anything. 25 dossiers were filled in on Drive (27 folders), plus a new `BrandBrain` Projects dossier. Rebuilt on the server: Drive files with a project went from 565 to 835 of 3095, and all 201 files under `AI Mesh/Ország tuning` are now RMT Országtuning instead of Telekom. Old files without a declared folder stay unassigned on purpose.

## 0.53.1 — 2026-10-10

**One person, one name: People duplicates stop regrowing, old payloads migrated, `quick_lookup` resolves spellings.** The hourly export's `writeStubs` matched names against existing dossiers and aliases by lowercase only, so every accent or order variant ("Béla Szabó", "Kun Miklos") of an existing person got a fresh `# Name / ## Mentions` stub on Drive. Those stubs then entered the capture-time canonical list and kept the split alive (31 duplicate groups after the 0.13.0 consolidation, six of them created after 0.43.0). It now uses `nameKey` (accent-, order- and case-insensitive), the same key capture resolves with; new people still get a stub. `scripts/migrate-people-names.js` rewrote the `people` array of 161 of 632 thoughts to the canonical dossier name (41 renames, e.g. Beliczki Róbert → Me, Varfi variants → Tamas Varfi). The script runs as a dry run by default, `--apply` writes a before/after snapshot first, and `updated_at` is untouched so the thoughts don't come back as commitment candidates. Six groups that no alias can decide were skipped; merging those dossiers on Drive is a separate, deferred decision. `quick_lookup` now passes person, project and topic queries through the same alias resolver and compares accent-insensitively: "Miklós Kun", "Varfi Tamás" and "Pityesz" return the canonical counts, where before they returned 0 or would have broken after the migration.

## 0.53.0 — 2026-10-10

**Commitment layer: `commitments` collection + three MCP tools.** Thought `action_items` stay what they were — loose candidates extracted at capture — and a second tier holds verified commitments in their own Qdrant collection: one owner, a status with history (`open · waiting · done · dropped`, `expired` derived on read when an open commitment's event has ended), `kind` (`penz · jog · ugyfel · belso`), optional `due` and `event_ref`, and at least one direct source with a verbatim quote. Why a separate tier: a manual pilot over two weeks (97 thoughts, 388 candidates) found the same item in up to five thoughts, other people's tasks, descriptions, and — decisively — lists rewritten on every Gmail refresh, so a status stored on the thought could not survive; the 388 reduced to ~36 real commitments. `list_commitment_candidates` returns unreviewed thoughts' action_items plus the live commitments for dedup; `list_commitments` filters and sorts by urgency (due, then money → legal → client → internal); `save_commitments` writes a batch, rejects items without a source, and stamps `candidates_reviewed_at` on the reviewed thoughts (they return to the list when refreshed). No server-side model call: the session agent proposes, Robi approves — the workflow is the repo skill `.claude/skills/review-commitments/`. No new cron.

**Backup covers both collections.** `server/collections.js` gains `COMMITMENTS` and `BACKED_UP`; the nightly backup loops over `BACKED_UP` (point count logged per collection, local rotation per collection prefix so the small commitments snapshots can't push the thoughts ones out); `scripts/restore-from-snapshot.js` now requires `--collection` and refuses a snapshot whose name belongs to another collection. `npm run init` creates `commitments` with indexes on status, owner, kind, projects, due and event_ref.end.

## 0.52.1 — 2026-10-10

**Docs only: ontology and situation-package spec, commitment-layer decision brief.** `docs/ontologia-es-helyzetcsomag-spec-2026-10-10.md` defines what a search hands the agent: a structured package (anchors · situation · history · next · background · gaps · where to dig) built on an ontology of anchors (project, person, topic) plus four roles — events, objects, commitments, knowledge — with the source as a property, not a category. `docs/vallalas-reteg-dontes-2026-10-10.md` prepares the commitment-layer decision: thought `action_items` stay as loose candidates (a sample of 15 recent thoughts showed duplicates, no closing, other people's tasks, and lists rewritten on every Gmail refresh), verified commitments with a direct source would live separately. ROADMAP gains the spec, the UI to-dos (search shows the agent's package, agenda tab folds into it, traversal simulator, graph as ontology bubbles). Seven `Repos/` dossiers were written on Drive and reindexed (outside the repo).

## 0.52.0 — 2026-10-10

**`find_files` ranks by match strength × recency instead of date alone.** A query now scores each hit by how well it matches (exact name or same `variant_group` 1.0, name prefix 0.8, name substring 0.6, path only 0.3) times the same recency curve as `search_brain` (`1 / (1 + days/90)`). Old files rank lower but never reach zero and stay in `total` and the pages — the past is not the most probable target, but it is not gone. Without a query the order is recency alone, as before. Each hit carries `score` and `age_days`. The weights are hand-set starting values; ROADMAP's AUTORESEARCH item is where they get calibrated per brain instance.

## 0.51.0 — 2026-10-09

**Files catalog + `find_files` MCP tool.** The read-only inventory showed 66k files on Drive (`Docs` 10.8k, `Data` 55.5k, mostly creative assets and archives) and attachments in 142 of 181 `brain/captured` Gmail threads — one dossier per file would drown the index, so the catalog is a single JSON. `scripts/build-files-catalog.js` lists document-type files (decks, docs, sheets, PDFs, markdown, incl. Google-native) owned on My Drive in one paginated query, skipping archives, the vault and notebooks, and walks every `brain/captured` thread for document attachments. Each record carries name, kind, mime, size, modified, Drive path or Gmail thread link, projects (Drive: the `Data/<client>` folder matched against Projects dossiers and aliases, else none; Gmail: the thread's thought), direction (Gmail only), md5 and a `variant_group` that ties "Copy of … - 13 June, 11:29", `.xlsx.xlsx` and `.md.docx` re-exports to one document. Metadata only — no content extraction or embeddings. The script writes `state/files-catalog.json` only after every source was read completely. `find_files` (both MCP surfaces, scope `brain-read`) filters it by name/path, project, source, kind, direction, thread and date, paged.

First run: 3355 records (Drive 3095, Gmail 260). Two script fixes on the way: Gmail's per-user quota (6000 query-cost units/min, shared with the intake cron) was exhausted by parallel full-thread reads, so threads are now read one at a time at a fixed pace; and a Qdrant lookup per thread inside that paced loop hit sockets Qdrant had already closed, so thread projects are now read in one paginated scroll up front.

## 0.50.0 — 2026-10-09

**`/mcp/http` is stateless too.** claude.ai, Claude Code (which inherits the claude.ai connector), Codex and the Grok connector each made a real `tools/call` on `/mcp/http-stateless` in the nginx log, so the main path now uses the same handler: a deploy restart no longer strands any client's session, the in-memory session map no longer grows, and every request is authorised on its own token. The one client still on `/mcp/http` (the Grok bot, `Cursor/1.0.0`) gets the stateless handler without a config change. `/mcp/http-stateless` stays as the URL the verified clients already use. The stateful `handleMcpHttp` remains in the code, unmounted, for one release as the rollback (point `/mcp/http` back at it and redeploy).

## 0.49.2 — 2026-10-09

**Codex still dropped into OAuth on the stateless endpoint after 0.49.1.** The nginx log showed its POSTs succeeding (initialize 200, initialized 202, tools/list 200) and the GET for the server→client stream now answered with a correct 405 — which `codex-mcp-client 0.162.0-alpha` also treats as an auth failure. The spec allows two answers to that GET: 405 or an SSE stream. The stateless endpoint now takes the second: an open `text/event-stream` that never carries a message (there is nothing to push without a session) and only sends keep-alive comments every 25 s. Still no server-side state. Other non-POST methods answer 405.

## 0.49.1 — 2026-10-09

**Codex could not use `/mcp/http-stateless`.** Its POSTs (initialize, tools/list) succeeded, then it opened a GET for the server→client stream; the SDK's stateless transport answered 406, Codex read that as an auth failure and fell into OAuth discovery (all 404) — the "Authenticate" button. The Streamable HTTP spec has a server without a standalone stream answer GET with **405 Method Not Allowed**, which clients treat as "carry on over POST". The stateless endpoint now does that for every non-POST method.

## 0.49.0 — 2026-10-09

**Stateless MCP endpoint, in parallel: `/mcp/http-stateless`.** Each request gets a fresh MCP server + transport (SDK stateless mode, `sessionIdGenerator: undefined`) — no `Mcp-Session-Id`, no in-memory session map, so a deploy restart is invisible to clients, and every request is authorised and scope-gated on its own named/OAuth token (nothing to hijack across sessions). Same auth, raw-body handling and tool set as `/mcp/http`, which stays unchanged as the rollback. Why parallel rather than a switch: 0.32.0 moved *away* from stateless after `tools/call` failed from claude.ai, and the same day a second, independent cause turned up (a dot in the connector name) — whether stateless itself was ever at fault is unproven, so every client (claude.ai, Claude Code, Codex, Grok) must show a real `tools/call` on the new URL in the nginx log before `/mcp/http` changes. This is the current 2025-11-25 protocol in the SDK's stateless mode, not the 2026-07-28 stateless spec (no SDK release implements that yet).

## 0.48.0 — 2026-10-09

**`search_brain` could return more than an agent can read.** Each hit carried its full stored text; two hits came to 121k chars because one was a 107k-char meeting transcript, past the MCP client's tool-result limit — the agent received a file pointer instead of results. Now, on both MCP surfaces, a hit's full text is included only up to 8000 chars. A longer hit comes back as its stored `summary` (or a 2000-char `text_head` if it has none), the `matched_chunk_text` that explains why it matched, and `text_omitted {chars, lines, read_with}` pointing to `get_thought` paging. Short thoughts are unchanged on purpose — agents need the context; only the outliers are capped. The REST `/search` used by the UI is unchanged.

## 0.47.4 — 2026-10-09

**The Gmail retry list kept 18 deleted threads alive forever.** 0.42.0 carries failed threads into the next tick; a thread deleted in Gmail fails with 404 "Requested entity was not found" on every tick, so it never left the list — 16 → 18 ids, all retried every 10 minutes, every run logging `failed=18` (which also hid real failures). A 404 now counts as `gone`, is logged once and dropped. Any thought already captured from such a thread stays in the brain.

## 0.47.3 — 2026-10-09

**Gmail threads stored the quoted history of every reply, plus signatures and link wrappers.** Since 0.45.0 the deterministic cleaner output is what gets stored, and on long Outlook-heavy threads half of it was noise: every reply carries a quoted copy of all earlier messages, and paragraph dedup missed the copies whenever Outlook re-wrapped them or rewrote links (`urldefense`, `safelinks`, `<mailto:…>`, signature images). Measured on two live 45- and 65-message ERSTE threads: 73k and 75k chars cleaned, ~52% and ~61% signatures/quoted headers/link noise.

- **Each message keeps only what it adds** (`newContentOfMessage`): cut at the first reply header — Outlook `From:`/`Sent:` on two lines or one (`*From:* … *Sent:* …`, also with Hungarian dates), Gmail `On … wrote:` (wrapped too), Hungarian `… írta:`, `-----Original Message-----`. Everything after is a copy of messages the thread already has. Not cut: forwards (by `Fw:`/`Fwd:` subject or a forward marker before the header — their content exists nowhere else) and messages that announce inline answers.
- **Links** (`cleanLinks`): security wrappers unwrapped to the real URL, `label<url>` kept once as `label (url)`, `<mailto:…>`, signature images and "reacted via Gmail" lines dropped. Document links are kept — they are content.
- **Regex additions:** WPP-style "Privileged/Confidential … this message" footers, bare `____`/`----` separator lines, and To/Cc recipient lists in one-line headers (From/Sent stay as context).
- Measured, read-only, on eight live threads (272 messages): 179k chars total, ~2% noise left by the same heuristic; the first content line of 251 of 253 messages is present. Stored threads change only when they next refresh.

## 0.47.2 — 2026-10-09

**Real participants were dropped from `people` when the model wrote their name in a different order or without accents.** Alias resolution (duplicated in `metadata.js` and `reprocess-v2.js`) matched names by exact lowercase only, and the hallucination filter checked the text for the exact canonical spelling. In the reprocess A/B the model wrote "Kun Miklos" for the vault's "Miklos Kun", whose meetings say "Miklós Kun": unresolved, then rejected as "not in the text" — a real participant gone. Now one `nameKey` (accents stripped, lowercase, name parts sorted) in `server/names.js` drives a single shared `resolveAliases`, which also maps names spelled differently from a canonical person or project (the vault's people/project lists are passed in, not only the alias map); the verifier compares accent-insensitively, both name orders and every alias. Unknown names still pass through unchanged and absent people are still rejected.

## 0.47.1 — 2026-10-09

**Re-chunking runs on Claude Haiku 5.5 (low effort), and both section prompts get the language and size from code.** A second A/B round on the same six thoughts: given the language as a stated fact (detected in code from the share of Hungarian accented letters), a target section count from the text length, and a self-check list (labels in that language, increasing start lines, no tiny sections), Haiku 5.5 kept Hungarian labels on every Hungarian text (it had translated them to English when left to infer the language) with sensible boundaries in 1.5–3 s per text, at ~1/20 of Sonnet 5.5's price — about $0.50 for the whole backfill instead of ~$9. High effort was slower (up to 21 s) and over-split, not better. The full reprocess (summary + metadata + sections) stays on Sonnet 5.5; it gets the same `sectionGuidance`. Usage ledger prices `claude-haiku-5-5` ($0.10 / $0.50 per MTok up to 100K-token prompts).

## 0.47.0 — 2026-10-09

**Chunking runs on Claude Sonnet 5.5 (low effort for sections, medium for the full reprocess).** Chosen by a read-only A/B on six real thoughts (two 90–100k transcripts, two 35–60k, a 6k email, a 6k video summary) against Sonnet 4.6 and Haiku 5.5:
- Sonnet 4.6 returned an out-of-order section list on 1 of 6; Haiku 5.5 was ~3–5x faster and ~20x cheaper but labelled Hungarian transcripts in English (the prompt forbids translating) and at medium left a 535-line stretch as one section; Sonnet 5.5 kept Hungarian labels, gave the finest sensible boundaries and no invalid output. The 5.5 tokenizer counts ~28% more tokens for the same text.
- Sonnet 5.5 rejects forced `tool_choice`, so both calls now use **structured output** (`output_config.format: json_schema`, `additionalProperties: false` throughout) through one `callClaudeJson` helper. Any stop other than `end_turn` (`max_tokens`, `refusal`) throws instead of indexing half an answer. Server-side refusal fallbacks are not enabled: the fallback model is chosen by the API, and the usage ledger refuses to price an unknown model.
- **Section lists are normalised, not rejected:** boundaries are a set of start lines, so out-of-order, duplicate or out-of-range entries are sorted/dropped and line 1 is always a start. Rejecting left the whole thought unchunked.
- Usage ledger prices `claude-sonnet-5-5` ($2 / $10 per MTok).

## 0.46.1 — 2026-10-09

**Every deploy stranded the claude.ai MCP connector.** After a restart the in-memory session map is empty, so a client's next request carries a session id the server no longer holds. `handleMcpHttp` fell through to creating a fresh, uninitialized transport, which answered **400 "Server not initialized"** — and clients do not recover from a 400. Observed live today right after the 0.46.0 restart: two `search_brain` calls from claude.ai both failed that way. The Streamable HTTP spec requires **404** for an unknown session id, which is the client's signal to re-initialize; that is what it returns now. (Stateless transport, which removes the failure class entirely, is planned separately.)

## 0.46.0 — 2026-10-09

**Long thoughts were mostly invisible to search.** The chunking prompt asked Sonnet to *rewrite* the original text into "2-10 chunks ≤ 2000 chars" — at most ~20k chars, so a 100k-char meeting transcript was condensed into a fraction of itself. The parent point's dense and BM25 vectors are built from the summary, so whatever the chunks dropped reached no index at all. Measured on the live brain (read-only, 2026-10-09): of 389 long thoughts with chunks, 156 had text that no content chunk contained — 104 of 128 Fireflies transcripts; chunk/text length ratio median 0.20 above 60k chars. Not truncation: none of the last 46 chunking calls hit the output cap; the model condensed because the prompt left it no room.

- **The model marks boundaries, the code cuts the text.** `content_chunks` is replaced in the tool schema by `content_sections: [{label, start_line}]` over a line-numbered copy of the text; `sectionsToChunks` slices the original by those lines, so every line lands in a chunk. Sonnet still decides where topics change (LLM-judgment boundaries are kept on purpose); there is no longer a cap on the number of sections. Sections over 4000 chars are split on line boundaries (sentence ends for newline-poor text) so no chunk exceeds what gemini-embedding-001 embeds (2,048 input tokens). Invalid section lists (not starting at 1, non-increasing, out of range, empty) throw instead of producing partial coverage.
- **`stop_reason: max_tokens` now fails the reprocess** instead of being ignored — a cut-off tool call is a partial section list.
- **`scripts/rechunk-content.js`** re-cuts content chunks of existing long thoughts with a sections-only Sonnet call (`markContentSections`, ledger site `rechunk`): no vault context, no summary, no metadata — ~1/5 the cost of a full reprocess, and it leaves curated titles/metadata and summary chunks untouched. Marks done thoughts `content_chunking: 'sections-v1'` (new payload field; also set by the chunking cron on new thoughts). `--dry-run`, `--limit N`, `--ids`.

## 0.45.0 — 2026-10-09

**Long Gmail threads were still cut, just more quietly.** 0.42.0 raised the 6000-char ceiling, but every body over 1500 chars then went through a Haiku "content extractor" whose output *became the stored text* — capped at `max_tokens: 4096`, with no `stop_reason` check. A long thread was rewritten by the model and lost its end once the rewrite hit the cap, with no signal; and even below the cap, model text replaced the source.

- **Haiku only decides, never writes.** `agent/tools/gmail-clean.js` asks Haiku a one-word question (`CONTENT` / `__NO_CONTENT__`, `max_tokens: 16`); the stored body is always the deterministic dedup + regex output. This closes the whole family at once: no cap-truncation, no paraphrase, no dropped sentences. An unexpected verdict throws, so the thread lands on the 0.42.0 retry list instead of being stored wrong. Longer stored bodies are what the summary + chunk pipeline is for. Verified against a fake Anthropic API: an 86k-char thread survives to its last paragraph. The cron log line now prints `haiku=content|no_content|-` instead of a length.
- **Fireflies truncation is logged.** The 180k-char safety ceiling in the webhook used to slice silently; it now warns with the meeting title, as the Gmail cron does.
- **`get_gmail_threads` pages instead of cutting at 10k.** Search results still preview each body up to ~10k chars (now on a line boundary), but every result carries `body_slice {from_line, lines_returned, total_lines, truncated, next_from_line}`; calling with `thread_id` + `from_line` (+ optional `max_lines`) reads the rest — the same window shape as `get_thought`. Verified: paging a 500-line body in 100-line windows reassembles it exactly.
- **Ops decisions closed (no code):** the Grok MCP token stays unrestricted (it researches and writes); the 5 threads pinned at 6000 chars in 0.42.0 will not be re-fetched (obsolete).

## 0.44.0 — 2026-09-29

**Anthropic spend is now visible per call site.** Aug 31 – Sep 12 the brain burned ~7–8M Sonnet tokens a day (~$30/day, ~$400 over the Console's 30-day window) in a loop nobody saw: `backfill-chunks` enriched long dossiers, the hourly dossier reindex (hash gate bypassed, fixed in 0.41.1) overwrote them and wiped `has_v2_summary`, and the next backfill tick re-chunked the same files. 0.41.1 + 0.43.0 closed it. The Console showed the spend but not which of our call sites produced it — nothing in our own logs recorded token usage at all.

- **Token ledger.** `server/anthropic-usage.js` appends one line per Messages API call to `state/anthropic-usage.jsonl`: `ts, site, model, input/output tokens, cache read/write tokens`. One shared file because the calls run in four processes (pm2 server, gmail/youtube/export crons, backfill-chunks). Sites: `extract_metadata`, `check_contradiction`, `suggest_metadata_fix` (Haiku, `server/metadata.js`), `chunking` (Sonnet, `server/reprocess-v2.js`), `gmail_clean` (Haiku, `agent/tools/gmail-clean.js`).
- **Stats tab: "Anthropic API usage".** Last 30 / 60 days totals with a per-site breakdown, plus a daily list. Served on the `/stats` HTTP route only (like `version`); the MCP `brain_stats` shape is unchanged.
- **CLI report.** `node scripts/anthropic-usage-report.js [days]` — per day × site × model.
- Cost is computed on read from one price table (Haiku 4.5 $1/$5, Sonnet 4.6 $3/$15 per MTok), never stored; an unpriced model throws instead of silently counting as $0. History starts at this deploy — earlier spend lives only in the Console.

## 0.43.0 — 2026-09-12

**174 of 274 people were invisible at capture time.** `listWithAliases` in `server/drive-context.js` asked Drive for one page of 100 files and never followed `nextPageToken`. People holds 274 dossiers, so two thirds of them never reached the capture-time Haiku prompt: their aliases could not resolve, and their names never normalised to canonical form. The cron log said `100 people` every run — exactly the page size, which is what a silent cap looks like. `listDossierFiles` carried the same bug at `pageSize: 1000`; today's 311 dossiers fit under it, so it looked healthy.

- **One paginated reader.** `listAllMdFiles` follows `nextPageToken` to the end, and both folder listings route through it — the page cap is now a property of the code rather than of whoever remembers it at the call site. Verified against a fake Drive at 0/1/99/100/101/274/311/1000 files: exact counts, no duplicates, no runaway loop, correct call counts.
- **Reconcile no longer deletes on an incomplete snapshot.** `listDossierFiles` dropped any file whose content fetch threw, and reconcile reads "absent from the list" as "deleted from Drive" — so one transient 5xx could delete a curated dossier's index point, and the next run would have nothing left to notice. Folder membership and successful download are now tracked separately; `fetchDossiers` returns `{dossiers, complete, failures}` and reconcile skips deletion entirely (with a warning naming the unreadable files) unless the snapshot is whole. Indexing still proceeds.
- **The chunk backfill no longer enriches dossiers.** Its filter excluded `kind:'chunk'` but not `kind:'dossier'`, so a long dossier was eligible for thought-enrichment — which rewrites `text` in the index while the Drive original stays put, and the next dossier reindex overwrites the work anyway.
- **Fireflies duplicate-capture race fixed.** `inFlight.has(meetingId)` and `inFlight.set(...)` were separated by `await findBySourceId(...)`, and an await is a yield: two concurrent fires for one meeting both passed the check, both found no existing point, and both captured. The claim now happens in the same synchronous run as the check. Reproduced both orders against a concurrent harness: old order captures twice, new order captures once and acks the second.

**Ops, same day (no code change):** the dead `thoughts` collection was dropped from the Qdrant instance, closing the note left in 0.20.0 ("drop it manually once confident") four months ago. Its continued existence is what made the 0.41.2 backup bug survivable-looking — a wrong collection name still found a real collection. Verified redundant before dropping: of its 596 points, 71 were absent from `thoughts_v2` and **all 71 were chunks whose parent thought is present in v2 and already re-chunked there** — zero non-chunk points missing, so no source content existed only in the old collection. A snapshot was archived outside the rotation window at `backups/archive/thoughts-final-pre-drop-2026-09-12.snapshot.keep` (`rotateLocal` sweeps only `.snapshot` files in the backups root, not subdirectories — confirmed by a later backup run). After the drop: `/stats` 491 thoughts, `/search` returns real hits, the backup cron snapshots `thoughts_v2 (3802 points)`.

## 0.42.0 — 2026-09-12

**Gmail bodies were silently cut at 6000 characters, and failed threads were dropped for good.** Both in `cron/gmail-intake.js`, both there since 0.3.0.

- **`MAX_BODY_CHARS` 6000 → 180000**, matching `MAX_TRANSCRIPT_CHARS` in the Fireflies webhook — a safety ceiling rather than an editorial limit. The old value cut real threads in half, and it cut them at the worst possible place: the decision in a long email thread lives at the END. Truncation is now logged loudly instead of happening in silence, and long text is handled downstream by the summary + chunk pipeline exactly as Fireflies transcripts already are. Measured damage on the live brain: of 149 captured Gmail threads, **5 have a body pinned at exactly 6000 characters, each ending mid-word** — `ERSTE — Erste World Wealth kampány`, `Koordináció vs szubsztrát vita`, `ERSTE Személyi kölcsön — SZK DCO feed frissítés`, `ERSTE — 2026 kampány setup és line itemek`, `ConfAI — Digital-Media Hungary egyeztetés`. Re-fetching those from Gmail is a separate decision: their current text carries prepended summaries that a re-capture would overwrite.
- **Failed threads now survive the tick.** The watermark advanced unconditionally, so a thread that threw was skipped permanently — nothing would mention it again unless it happened to get new activity. `state/gmail-watermark.json` gains `retry_thread_ids`; failures are carried into the next run and logged. The watermark still advances, deliberately: holding it back would stall every later message behind one poison thread, and the history API drops events older than 7 days, so a stalled watermark loses more than it saves. Old-format watermark files (no `retry_thread_ids`) read correctly.

## 0.41.3 — 2026-09-12

**A named token was restricted over REST and unrestricted over MCP.** `NAMED_TOKEN_PATHS` in `server/index.js` limits a token from `state/mcp-tokens.json` to `/capture` and `/search` — and the comment there says a leaked token "can never reach /settings, /mcp-tokens management, /export, or deletes". True for REST, and only REST: the same token on `/mcp/http` received all 22 tools, including direct Gmail, Calendar and Fireflies reads and the mutating brain tools. The middleware validated the token and then dropped the identity, so nothing downstream knew *which* token was calling. Six tokens were live, none scoped, one of them a third-party test connector.

- **`server/mcp-scopes.js`** — four capabilities (`capture`, `brain-read`, `curate`, `live-provider-read`) and a complete tool→scope map. Enforcement is by non-registration: a connection whose token lacks a scope never has that tool registered, so `tools/list` hides it *and* a direct `tools/call` fails as unknown. `applyScopeGate` wraps `server.tool` before any registration runs, so the 22 call sites across `mcp.js`, `mcp-stdio.js` and `agent/register.js` stay untouched — annotating them would mean doing it three times and keeping it in sync. A tool with no mapping **throws at registration**, so a new tool cannot silently inherit full access; that check is what catches `mcp.js` and `mcp-stdio.js` drifting apart.
- **Sessions are bound to the token that opened them.** `httpTransports` was keyed by session id alone, so any valid token could attach to another token's session and inherit its tool set — which would have handed a narrow token a broad one's scopes. Mismatched reuse now returns 403.
- **`PATCH /mcp-tokens/:id`** with `{scopes: [...]}` narrows a token, `{scopes: null}` reopens it. Takes effect on the next MCP connection; an open session keeps the tool set it was built with, so revoke when the change is urgent.
- **Backwards compatible:** `scopes: null` (every pre-0.41.3 token) means unrestricted. Narrowing a token is a deliberate act, not a side effect of upgrading.

Verified: unrestricted registers 22 tools, `['capture','brain-read']` registers 11 with Gmail/Calendar/curate absent, `['brain-read']` registers 9 with `capture_thought` absent; all 22 registered tools have a scope mapping and the two registries have zero drift.

## 0.41.2 — 2026-09-12

**The nightly Qdrant backup had been snapshotting a dead collection for 118 nights.** `cron/qdrant-backup.js` named `thoughts`; the live server reads and writes `thoughts_v2` (since 0.20.0, 2026-05-17). The old collection was kept on the box as a migration rollback net and never dropped, so every run found a real collection, created a real snapshot, uploaded a real 34 MB file to Drive, and logged `=== Done in 8.8s ===`. Verified on Hetzner today: `thoughts` holds 596 points with the pre-hybrid single unnamed vector; `thoughts_v2` holds 3802 points with named `dense` + sparse `bm25`. Every retained backup — 3 local, 14 on Drive — covers the dead one. Live data had zero backups.

`scripts/restore-from-snapshot.js` carried the same wrong name, so a real recovery would have restored 596 stale points over the live collection.

- **`server/collections.js`** — single source of truth for the collection name, imported by `server/qdrant.js`, `scripts/init-collection.js`, `cron/qdrant-backup.js` and `scripts/restore-from-snapshot.js`. No imports, no side effects: cron entry points import it before `dotenv.config()`/`applySettingsToEnv()` run, and a module-level QdrantClient there would capture an unloaded `QDRANT_URL`. One-shot pre-migration scripts under `scripts/` still name `thoughts` literally — those are historical records of a run against that collection, not live paths.
- **Backup logs the point count** before snapshotting, and fails loudly if the collection is unreachable. A wrong-but-existing collection is exactly what stayed invisible; the count is the cheapest detector for the recurrence.
- **`restore-from-snapshot.js --into <collection>`** — rehearse a restore into a scratch collection instead of the live one. A restore never rehearsed is not a backup, and the rehearsal must not be able to overwrite live data.

## 0.41.1 — 2026-09-12

The hourly dossier reindex re-embedded all ~310 dossiers every run — `indexed 310, skipped 0` in every cron log line, ~310 pointless Gemini calls an hour. Root cause: `reconcile:true` (what the cron passes for orphan cleanup) also bypassed the content-hash gate, because one flag carried two unrelated meanings — "delete points for removed files" and "force re-embed everything". Decoupled: the hash gate now applies on every run, `reconcile` only controls orphan deletion + manifest pruning, and a new explicit `force` option covers the legitimate bypass case (e.g. after an embedding-model change). `POST /reindex` and the `reindex_dossiers` MCP tool (both registrations) accept `force`.

Same disease the 0.40.0 export fix cured — a scheduled job rewriting the world when a cheap diff says nothing changed.

## 0.41.0 — 2026-09-12

Two new dossier sections beside People/Projects/Topics: **`Files/`** (one `.md` per delivered/received document — what it is, where it lives on Drive, which task it belongs to) and **`Repos/`** (one `.md` per repository — purpose, stack, deploy, state). Wired into `fetchDossiers()` so the hourly dossier reindex embeds them and `search_brain` finds them; `reindex_dossiers` accepts the new `file` / `repo` types (both MCP registrations). Settings gained `GOOGLE_DRIVE_FILES_FOLDER_ID` / `GOOGLE_DRIVE_REPOS_FOLDER_ID`.

Deliberately NOT built (v1 scope decision): no attachment auto-extraction, no git-API repo analyzer, no capture-time prompt injection. Dossiers are hand/session-authored; the update mechanism for `Repos/` is the session that did the work, not a cron.

## 0.40.0 — 2026-09-12

The hourly vault export stopped rewriting the world. The old `rebuildVault` deleted every `.md` in the Drive folder and recreated all of them on each run — ~2N Drive calls per hour even when nothing had changed, and every local sync client re-downloaded the full vault hourly because each file was, from Drive's point of view, a brand-new object.

**Incremental sync via Drive's own md5Checksum.** Rendering stays global on purpose (a new thought can change *other* thoughts' `Related thoughts` sections, so a content watermark would lie), but the writes are now a diff: the rendered content's md5 is compared against the `md5Checksum` Drive already stores per file. Unchanged → zero API calls. Changed → `files.update` in place, so the fileId stays stable and sync clients see an edit, not a delete + re-download. New → `files.create` with `createdTime`/`modifiedTime` pinned to the thought's own dates, as before. On Drive but not in the render (renamed titles, deleted or archived thoughts) → deleted as orphans. `index.md` rides the same diff. No local manifest — the diff base lives on Drive itself, so a hand-edited file simply differs and gets rewritten on the next run.

Fact-check that preceded this: the "export stamps fresh dates" suspicion was tested and is *not* true — `createdTime`/`modifiedTime` have been set to the thought's dates since 0.8.0, verified now via Drive API metadata and local sync mtimes/birthtimes. The churn, not the dates, was the real cost.

**Filename-collision fix along the way.** Two titles slugifying to the same filename used to silently produce two same-named Drive files; under name-keyed diffing that would mispair, so collisions now get a deterministic suffix (created-at date, then id prefix). Pre-existing same-named relics are cleaned up as orphans on the first run.

Result shape gained `created` / `updated` / `skipped` alongside `deleted`; the Export tab, the cron log line, and the `rebuild_obsidian_vault` MCP descriptions (both `mcp.js` and `mcp-stdio.js`) now speak the same language.

## 0.39.4 — 2026-09-03

The UI locked itself out, and then crashed instead of saying so. Two separate bugs, one visible symptom: a white screen with `l.map is not a function` on the Recent tab.

**Root cause — MCP discovery probes were counted as failed logins.** MCP clients probe OAuth discovery relative to the resource URL, so they request `/mcp/http/.well-known/oauth-protected-resource` and `/mcp/http/.well-known/openid-configuration`. The auth middleware's exemption tested `req.path.startsWith('/.well-known')` — root-anchored, so it missed both — and the MCP branch tests `req.path === '/mcp/http'` exactly, so it missed them too. They fell through to the master-secret branch, arrived without a UI token, and hit `rateLimitBad()`. Eighteen such probes from the user's own IP walked the lockout ladder to level 4 and kept re-arming the 30-minute block; the UI's `/stats` and `/recent` then got 429s from the user's own MCP client. The `/.well-known/` test now matches the segment anywhere in the path. A discovery probe is not a login attempt.

**Second bug — the client rendered error bodies as data.** `recent()` returned `res.json()` unchecked, so the 429's `{ error: … }` object went into `setThoughts`, and `thoughts.map(…)` threw. `Search` had a `try/catch` that never fired because `search()` never threw. Added a `jsonOrThrow()` helper in `client/src/api.js` — it throws on any non-OK status and prefers the server's own message (the rate limiter's says how many seconds remain) over a bare status code — and routed the read/list fetchers through it: `search`, `recent`, `getThought`, `stats`, `healthCheck`, `agenda`, `agendaSync`, `getSettings`. `Recent` gained an error state with a Retry button instead of an uncaught throw. This is the class flagged in 0.39.3; the mutation endpoints (`capture`, `saveSettings`, `deleteThought`, `restartServer`) still return their body unchecked on purpose — their components read `.error` and are user-initiated.

## 0.39.3 — 2026-08-30

The Graph tab's "Open thought" opened a blank modal — a close button and a lone `1 VEKTOR` badge, nothing else.

`getThought()` in `client/src/api.js` only handled 404. Every other non-OK status (429 from the per-IP auth rate limiter, 401, 500) fell through to `res.json()`, and the resulting `{ error: … }` object is truthy — so `ThoughtModal` handed it to `ThoughtView` as if it were a thought. Title, text, metadata and timestamp are all `undefined` there and render nothing; the only thing left painting was `ThoughtFacts`, whose vector badge is unconditional. The actual status code never reached the screen.

Fixed with the same guard its two neighbours in the file already use (`thoughtAnatomy`, `searchExplain`): `if (!res.ok) throw new Error(...)`. `ThoughtModal` already catches and displays it, so a failure now reads `Error: thought HTTP 429` instead of pretending to be an empty thought.

Note: eleven other functions in `api.js` (`recent`, `search`, `capture`, `stats`, `healthCheck`, `deleteThought`, `agenda`, `agendaSync`, `getSettings`, `saveSettings`, `restartServer`) still return `res.json()` unchecked and would render error bodies the same way. Left alone deliberately — a separate decision, not a drive-by.

## 0.39.2 — 2026-08-02

Cleanup after the OAuth migration.

`server/google-auth.js` was printing `[google-auth] client_id=… refresh=…` to stderr on every single client construction — a debug line from the migration that put the first 15 characters of the refresh token into `/var/log/brain-*.log` on every cron tick. Removed. In its place the file now has the same missing-token guard as `drive-context.js`: `getOAuth2Client()` throws when `GOOGLE_DRIVE_REFRESH_TOKEN` is unset instead of handing back a client that fails later with an opaque API error.

Also added `/etc/logrotate.d/custombrain` on Hetzner (daily, keep 7, compress, `copytruncate`, `su root adm` because `/var/log` is `root:syslog`). The cron logs are written by crontab redirects, so pm2-logrotate never touched them — `brain-export.log` had reached 46 MB.

## 0.39.1 — 2026-08-02

One version for all of customBrain. The UI badge was showing `v0.37.1` while the server ran `0.39.0`, because the client baked `client/package.json`'s version into the bundle at build time — so it froze at whatever was current the last time the SPA was rebuilt, and every server-only deploy widened the gap.

The root `package.json` is now the only place a version is bumped. `/stats` (which the client already fetches on mount to validate its token) returns it, and the header reads it from there, so the badge always shows what is actually running. The `version` field is gone from `server/package.json` and `client/package.json` — nothing read them, and leaving them there just invites the drift back. `extension/manifest.json` keeps its own because Chrome requires it.

`getStats()` is untouched: the field is added on the route, so the MCP `brain_stats` response shape doesn't change.

## 0.39.0 — 2026-08-02

Google OAuth migrated to the `grafia-2026` project, and the service account is gone.

**The bug this fixed:** vault reads had been silently dead. The service account belonged to `messagingmatrix` — not to the `custombrain` GCP project as assumed — and that project was deleted, so every Drive call failed with `Project #495467475194 has been deleted`. `getVaultContext()` caught the error and returned an empty context, which the next line logged as `Vault context loaded: 0 people, 0 projects, 0 topics` — a success-shaped log line. Captures were running with no People/Projects/Topics context and no alias resolution, undetected.

**Why the SA could be dropped entirely:** the long-standing note that "OAuth2 can't see all vault files" was never an ownership problem — it was scope. The token only carried `drive.file`, which by definition sees only app-created files, so hand-made dossiers (Me.md, the entire Topics folder) were invisible. Measured before the switch: OAuth2 saw 6 of 28 Projects and 0 of 8 Topics.

**Scope change:** the new client requests full `https://www.googleapis.com/auth/drive`. `drive.readonly` would have covered the reads, but the export also writes to Drive, and Google now rejects `drive.file` alongside `youtube.readonly` in one consent request (the old token predates that rule and still carries both).

Removed: `getSaDrive()` / `getSaDriveClient()`, `resolveSaPath()`, and the `GOOGLE_SERVICE_ACCOUNT_PATH` settings field. `getDrive()` / `getDriveClient()` now throw when no refresh token is set instead of falling back to a service account that may not exist. `server/get-drive-token.js` requests the new scope set; note `scripts/get-drive-token.js` still only asks for `drive.file` and must not be used for re-auth.

## 0.38.0 — 2026-07-19

Dossier indexing — the canonical People/Projects/Topics `.md` dossiers are now indexed into `thoughts_v2` as `kind:'dossier'` points, so `search_brain` can surface curated truth (previously they were read only at capture time for Haiku metadata and were unreachable by search — identity/belief answers fell back to stale thoughts). `server/dossier-index.js` embeds name+aliases+body with deterministic per-path UUID ids (re-index overwrites, no dupes), hash-gated via `state/dossier-index-manifest.json`, reconcile deletes orphaned points, flags project files over `CHUNK_THRESHOLD`. Dossiers surface via hybrid search, are exempt from time decay, get a modest boost + `canonical_dossier` evidence tag. Safety: capture dedup and the Recent/stats/export/hygiene filters exclude dossiers. Refresh: on-demand `reindex_dossiers` MCP tool + `POST /reindex`, plus hourly reconcile folded into the export cron. (Per-capture opportunistic reindex deferred — hot-path latency; hourly + on-demand cover freshness.)

## 0.37.2 — 2026-07-18

Truth-first professional-life trial, first manual pass (no live server behavior change). New read-only `scripts/secret-exposure-audit.js` (Phase 0 gate): scanned 2971 Qdrant points, 5 flagged (3 spoken passwords in Fireflies transcripts, 1 tokened link, 1 false positive), 0 API-key-tier hits. Evaluator v0 question bank + baseline runs (`tasks/evaluator/`), topics seed drafts (`tasks/topics-draft/` — 0.27.0 canonicalization mechanism found dormant on Hetzner, go-live deferred), wiki-steward dry run + Bizi weekly-state draft (`tasks/stewardship/`), evaluator-gardener proposals, and Cowork scheduled-task handoff (`docs/cowork-scheduled-tasks.md`). All curation writes gated on Robert's review. Also: per-stage timing instrumentation in `capture.js` for nginx 504 diagnosis.

## 0.37.1 — 2026-07-12

Timeline scrub: camera no longer re-fits while dragging, and appearing nodes animate in from their group anchor under live physics (no sync warmup teleport) — feels like a gravity change.

## 0.37.0 — 2026-07-12

Graph: timeline scrubber at the bottom — slider spans first thought → last thought (day steps); dragging replays the brain as of that date (grouping, anchors, ring all recompute; debounced 180ms). ✕ or sliding to the end restores everything. Undated thoughts always visible.

## 0.36.5 — 2026-07-12

Graph 2D render perf: per-node ctx.shadowBlur glow (froze frames for hundreds of ms at retina DPR with ~2500 links) replaced with cached radial-gradient glow sprites (drawImage); save/restore dropped; dimmed nodes skip glow. Physics cooldown 3x faster (alphaDecay 0.06, velocityDecay 0.3) so rearrangement settles quickly.

## 0.36.4 — 2026-07-12

Graph sliders: gravity max ×3 → ×6, size contrast max ×5 → ×10.

## 0.36.3 — 2026-07-12

Graph panel: collapsible accordion sections (Layout / Groups / Edges / Appearance / Hubs & orphans), Edges split from Appearance, groups list no longer scrolls internally, whole panel collapsible to a "☰ controls" pill — all collapse states + panel visibility persisted in `graph_prefs`. Orbit ring pulled tight (margin 45→30, pull 0.08→0.3 — charge repulsion was smearing it outward).

## 0.36.2 — 2026-07-12

Graph: BRAIN node pinned at the origin (fx/fy/fz=0). High gravity compressed the system below the spoke rest length and the springs expelled the brain outside the blob.

## 0.36.1 — 2026-07-12

Graph tuning: orbit ring radius from 92nd-percentile cluster extent (outliers no longer push it into deep space), edge-opacity slider (2D alpha / 3D opacity uniform, persisted), size-contrast max raised ×3 → ×5.

## 0.36.0 — 2026-07-12

**Graph: multi-membership satellites + orbit ring.** In project/person grouping a thought now links to the anchor of EVERY project/person it carries (link strength split across memberships) — multi-project thoughts settle *between* their clusters instead of hiding in one; color stays the rarest (most specific) group's. The top-12 + "Other projects" cap is gone: every project/person with ≥3 thoughts gets its own anchor. "Unfiled"/"Solo"/"Unclustered" no longer render as fake clusters — thoughts with no anchored group become gray **orbit** nodes parked by a radial force on a ring (2D) / shell (3D) just outside the whole system; a new "In orbit (N)" row in the Groups panel isolates them. Also: **size contrast ×** slider (exponent on the degree→radius curve — separates hubs from loners visually; shipped earlier today unbumped).

## 0.35.0 — 2026-07-12

**Graph v3 — 2D/3D switch, satellite grouping, full-screen overlay UI** (the Rubric-Second-Brain look). Default view is now a 2D canvas (`force-graph`) with the 3D deep-space renderer one click away. Every thought gets one "home" group rendered as a satellite cloud around an always-labeled anchor node, all anchors spoked to a central brain node. Group-by selector: semantic clusters (Louvain, default) · project (rarest-project assignment, top 12 + Other/Unfiled) · person (self-aliases excluded, rarest person, top 12 + Others/Solo) · type · source. Clicking an anchor isolates its group (replaces the old Cluster map / All thoughts two-level UX); background click restores. The graph fills the whole viewport; app nav becomes a translucent overlay bar and all controls (search, 2D/3D, group-by, edge toggles, cosine + node-size/gravity/repel sliders, stats, selection info) live in a floating right-side panel. View prefs persist in localStorage (`graph_prefs`).

## 0.34.0 — 2026-07-11

**Graph tab v2 — 3D rewrite.** sigma.js/graphology replaced with `3d-force-graph` (three.js WebGL): live d3-force-3d gravity (nodes visibly settle on load), bloom-glow spheres colored by community and sized by degree, slow idle auto-orbit until first grab. Labels are no longer always-on: hover shows a readable pill tooltip; clicking a node flies the camera to it, lights its links with animated directional particles, fades everything outside the neighborhood to ~5% opacity, and labels only the selected node + its 8 strongest neighbors (in-scene sprite labels, dark backdrop, always on top — fixes the unreadable white-on-white highlight labels). Cluster map, drill-down, edge-kind toggles, cosine slider, search fly-to, side panel, and the `/graph` endpoint are unchanged. Graph chunk grows to ~381 kB gzip (three.js), still lazy-loaded.

## 0.33.0 — 2026-07-08

**Second-brain upgrade: Graph tab (beat Obsidian at connections), retrieval evidence + typed legs, agent-facing index, self-cleaning probes.** Built from the RoboNuggets second-brain playbook, merged with ideas mined from Karpathy's LLM wiki, qmd, gbrain, and Graphify — plan in `tasks/second-brain-upgrade-plan.md`.

- **Graph tab** — `GET /graph` + lazy-loaded sigma.js client. Nodes = active thoughts; three edge kinds with categorical provenance: `metadata` (shared people/projects/topics, fan-out-capped at 20 to prevent clique hairballs), `semantic` (cosine kNN, k=3 ≥ 0.75 — same tunables as the Related-thoughts export), `supersedes` (directed, archived targets appear as ghost nodes). Deterministic Louvain communities (randomWalk off) labeled by highest-degree member. Two-level UX: cluster meta-graph → drill into a community; edge legend toggles + cosine threshold slider; hub/orphan panel; search-focus; ThoughtModal on click. Obsidian's graph only knows hand-authored links — this one computes connections from embeddings + metadata.
- **Evidence tags** — every `/search` + `search_brain` hit carries `evidence: exact_title | bm25_exact | high_dense | weak_semantic`, derived from per-leg ranks (no extra scoring); micro-badge in Search UI.
- **Typed sub-queries** — `search_brain` accepts `queries=[{type:'lex'|'vec',q}]`: agent-composed BM25-only/dense-only legs, fused server-side (RRF k=60, `searchThoughtsMulti`). No rewriting/HyDE — agent stays the reranker.
- **`get_thought` + line slices** — new MCP tool; `GET /thoughts/:id?from_line&max_lines` pages long transcripts (`text_slice` metadata).
- **`quick_lookup`** — zero-model metadata queries (person/project/topic/type/source/date-range, `count_only`); the deterministic rung of the retrieval ladder.
- **`index.md` in the vault export** — one line per thought (wikilink · title · type · date · @people #projects), newest first. P7e revived with a new rationale: agent-facing routing map, regenerated inside the atomic rebuild (cannot drift).
- **Contradiction probe** — `scripts/contradiction-probe.js`: read-only Haiku judge over the cosine 0.70–0.92 band (below capture-time dedup), 6-verdict enum incl. `temporal_supersession`, content-hash cache, Wilson-CI build-more gate, paste-ready review output.
- **Health-check severity** — warn/info per check + `severity_summary`; score-delta history at `state/health-history.jsonl`.
- **Synthesis write-back** — `synthesis` type (guarded prompt rule) + capture_thought convention: file good search-session answers back so memory compounds.
- **Prove-it harness** — `scripts/prove-brain.js`: hybrid vs typed-multi vs quick_lookup on the p8.2 gold set (wall time, hit@5, payload bytes) + manual in-session token-test prompts.
- CLAUDE.md: "Retrieval routing" ladder section (quick_lookup → search_brain → get_thought slices → vault index.md).

## 0.32.0 — 2026-07-02

**Fix: MCP `tools/call` failed from claude.ai ("not connected") — server ran the Streamable HTTP transport statelessly.**

- **Root cause:** `handleMcpHttp` created the `StreamableHTTPServerTransport` with `sessionIdGenerator: undefined` (stateless mode). No `Mcp-Session-Id` was ever issued, so `transport.sessionId` stayed undefined and the `httpTransports` map was never populated — dead code despite the map/`onclose`/lookup all being written for stateful use. Every POST spun up a fresh, uninitialized transport. `initialize` + `tools/list` still succeeded statelessly (so the connector listed all 19 tools and the handshake looked healthy), but an actual `tools/call` landed on a brand-new uninitialized transport and was rejected as "not connected." Symptom was identical across every claude.ai surface (web chat, Claude Code, Desktop); nginx logs showed a full day of handshakes with zero `tools/call` reaching the server.
- **Diagnosis:** curl against `/mcp/http` confirmed `initialize` returned HTTP 200 with **no `Mcp-Session-Id` header**. Token, reconnect, and per-chat toggle were all red herrings — the server-side session model was the fault.
- **Fix:** proper stateful transport — `sessionIdGenerator: () => randomUUID()` + `onsessioninitialized` stores the transport in `httpTransports` keyed by the issued session id. Subsequent `tools/call` requests carry the `Mcp-Session-Id` and route back to the same initialized transport. Spec-compliant; does not affect `mcp-stdio.js` (no HTTP transport).

## 0.31.0 — 2026-06-18

**Fix: Chrome extension "Save to Brain" failed on long articles (504 → "Unexpected token '<'").**

- **Root cause:** 0.28.0 made `/capture` run the Sonnet multi-vector reprocess *synchronously*. A full-length article (~15k chars) took >60s, hit nginx's gateway timeout, and returned a 504 **HTML** page — which the extension tried to `JSON.parse`.
- **Fix:** `captureThought` and `refreshCapture` are fast single-vector writes again (embedding + Haiku metadata, ~5–15s, well under the timeout). Chunking moved to the background: new `enrichWithChunks` (in `capture.js`) upgrades a thought to summary + topic chunks, called only by the chunking cron (`scripts/backfill-chunks.js`, now every 10 min, permanent). Long thoughts are searchable immediately and gain chunks within minutes.
- The cron skips coworker-summarized thoughts (`has_auto_summary`) and marks deterministically-failing ones (`chunk_skipped`) so it never retries a 0-chunk thought forever. `refreshCapture` purges stale chunks so updated threads get re-chunked.

## 0.30.1 — 2026-06-13

**Anatomy dialog: inline `?` help tooltips.** Hover-explanations for `dense 3072d`, `bm25 N term`, and the search-explain scores in `ChunkAnatomyModal`, so the vector terminology is self-documenting. CSS-only tooltips (group-hover), no behavior change.

## 0.30.0 — 2026-06-12

**P18 finish: index-richness badge + email-thread freshness/sender on cards.**

- **Vector-richness badge** on every Search/Recent card: `1 vektor` for single-vector thoughts vs `summary + N chunk` for multi-vector ones — the "one thought = one vector" coverage gap is now visible at a glance. `/recent` and `/search` responses gained `has_v2_summary` + `chunk_count` (via `mapHit`, `scrollRecent`, and the search rollup).
- **Gmail threads** now show **when the thread last got a new message** (`last_internal_date` + `refresh_count`) and **who sent the latest message**. The sender was previously lost — `buildThreadText` (`cron/gmail-intake.js`) now captures the newest message's `From` into a new `last_message_from` payload field (backfills naturally as threads refresh). `/recent` + `/search` expose `source`, `last_internal_date`, `refresh_count`, `last_message_from`.

## 0.29.0 — 2026-06-12

**Retrieval-transparency viz + compact thought cards (ROADMAP P18, phase 3+4).**

- **`GET /thoughts/:id/anatomy` (new route):** a thought's full point/vector structure — main (summary) point + every chunk, each with `dense 3072d · bm25 N term`, plus totals (points, dense/sparse vectors, summary/content chunk counts).
- **`GET /search/explain?q=&id=` (new route):** live "why did this match?" — runs the query on each leg (dense-only, bm25-only, RRF) at limit 100 and reports, per point of the thought, its cosine/score + rank on each leg (or `null` when it didn't surface), plus which point won. `server/qdrant.js` gains `getWithVectors`, `getChunksWithVectors`, `explainLegs`.
- **`ChunkAnatomyModal` (new):** opened via an `⊞ Anatómia` button on every Search result and Recent card (top-right, next to title/Delete). Shows the vector anatomy; from search it also renders per-point dense/bm25/RRF scores with the winning chunk highlighted.
- **`ThoughtBody` (new) — compact cards:** thoughts stored as `summary --- original` (v2-chunked + YouTube) now show the summary collapsed past 600 chars with the full original behind a `▸ Teljes thought` toggle, instead of rendering as one wall of text. Keeps metadata and the Anatómia button reachable.

## 0.28.0 — 2026-06-12

**Two arcs: YouTube intake fix + live multi-vector chunking for long thoughts.**

### YouTube intake — Nate B Jones (and other late-liked videos) were silently dropped
- **Root cause 1 (dominant):** YouTube classifies many AI channels (incl. `AI News & Strategy Daily | Nate B Jones`) as category 24 (Entertainment), and the cron's `YOUTUBE_SKIP_CATEGORIES` was `10,23,24` → every Nate video filtered. Changed to `10,23` (Music + Comedy only) in `state/settings.json`.
- **Root cause 2:** the intake filtered the likes playlist by a trailing 7-day window, dropping videos liked during cron downtime or before the cron existed. `getYoutubeLikes()` now processes the full playlist (≤50) and relies on `source_id` dedup (`agent/tools/youtube.js`, `cron/youtube-intake.js`). Added a `findBySourceId` pre-check before the Gemini summary so re-scanning the playlist each run stays cheap.
- Backfilled the 12 missing tech videos (incl. 7 Nate B Jones) and re-summarized 17 summary-less YouTube captures.

### Live multi-vector chunking (ROADMAP P18, phase 1+2)
- **`server/chunking.js` (new):** extracts the v2 reprocess+embed logic (Sonnet summary + topic chunks) into a reusable module. `CHUNK_THRESHOLD = 1500` chars.
- **`captureThought` + `refreshCapture` (`server/routes/capture.js`):** thoughts longer than the threshold now get a summary point (summary-embedded dense + bm25) plus one point per summary/content chunk — at capture time and on Gmail thread refresh, not just via the one-off prototype. Short thoughts stay single-vector. If Sonnet errors or yields 0 chunks, falls back to single-vector so the capture never fails. `summary.js` coworker path opts out (`chunk: false`).
- **`server/qdrant.js`:** `deletePoint` now purges a thought's chunk points; added `deleteChunksByParent` + `upsertChunks`. Refresh purges stale chunks before re-chunking.
- **`scripts/backfill-chunks.js` (new):** hourly cron (10/run) backfilling the multi-vector treatment onto existing long single-vector thoughts; self-terminating on `!has_v2_summary`.

## 0.27.0 — 2026-05-23

**Topic-alias normalization at capture time — Step 1 of the topic-consolidation + /dream coworker-loop arc (brain spec: `TODO-TOPIC-DREAM-V1`).** Mirrors the People/Projects alias pattern (0.13.0) for the third metadata dimension. Backwards-compatible: no env var → no alias map → capture behaves exactly as before.

Drive convention: `customBrain/_meta/topics/` folder, one `.md` per canonical topic with Obsidian Properties `aliases: [variant1, variant2, …]` in frontmatter. The vocabulary is intentionally NOT a whitelist (unlike projects) — only KNOWN synonyms get collapsed; long-tail topics pass through unchanged. New env var: `GOOGLE_DRIVE_TOPICS_ALIASES_FOLDER_ID`.

- `server/drive-context.js`: third `listWithAliases()` call against the topics folder; `cachedContext` gains `topicCanonicals` + `topicAliases`. Vault-context log line now includes topic counts.
- `server/metadata.js::buildPrompt`: new "Topic aliases" section in the Haiku capture-prompt with explicit non-whitelist semantics.
- `server/metadata.js::extractMetadata`: `metadata.topics` is passed through `resolveAliases()` (deterministic post-process, same treatment as people/projects).
- `server/metadata.js::suggestCleanedMetadata`: same topic-alias hint and post-process in the brain-hygiene cleaner so manual cleanup also honors the canonical form.

What's NOT in 0.27.0 (queued under `TODO-TOPIC-DREAM-V1`): `scripts/topic-consolidation-probe.js` proposal generator, `/dream` coworker-loop skill, per-capture contradiction-flag.

**Also in 0.27.0 — cron auth fix (regression from 0.23.0).** Since 0.23.0 stripped `.env` down to `UI_SECRET` and moved everything else to `state/settings.json`, the Express server kept working (it overlays settings.json → `process.env` at boot via `applySettingsToEnv()`), but cron scripts are separate Node processes that only call `dotenv.config()` — so `GOOGLE_DRIVE_REFRESH_TOKEN`, `ANTHROPIC_API_KEY`, `GOOGLE_DRIVE_FOLDER_ID` etc. were all undefined. All five crons (`youtube-intake`, `gmail-intake`, `export`, `agenda-sync`, `qdrant-backup`) have been silently broken for ~8 days, crashing every tick with `No access, refresh token...` or `... missing in env`. Fix: each cron now calls `applySettingsToEnv()` immediately after `dotenv.config()`, matching the server's boot flow.

## 0.26.0 — 2026-05-20

**Chrome extension can use a revocable named token instead of the master `UI_SECRET`.** Previously the extension's only valid bearer was the master secret — a leak of the extension's `chrome.storage` exposed the keys to the kingdom, and pasting an MCP token there produced silent `429`s (the token failed REST auth, tripped the per-IP rate limiter, and locked the IP out).

Fix: the auth middleware in `server/index.js` now accepts a named token (`state/mcp-tokens.json`, the same ones minted in Settings → Tokens) for a narrow REST allowlist — `NAMED_TOKEN_PATHS = ['/capture', '/search']`, exactly what the extension needs. A valid named token on any other path returns `403` **without** recording a rate-limit failure, so a misused extension token can't lock out the user's own IP. The master `UI_SECRET` still authorizes the full non-MCP surface; `/mcp/http` is unchanged (named tokens only, master never).

Extension: the Settings field is relabelled "Brain token" with a hint to use a named token from Settings → Tokens, not the master secret. No behaviour change in how the extension sends auth — paste a named token and it works.

## 0.25.3 — 2026-05-19

**Critical bug fix: OAuth POST endpoints (token + authorize consent) couldn't parse url-encoded bodies.** The body parsing middleware in `server/index.js` only registered `express.json()`. The consent HTML form posts as `application/x-www-form-urlencoded` (default form encoding); RFC 6749 also mandates urlencoded for `/oauth/token`. Without the urlencoded parser, `req.body` was empty → `client_id` undefined → `getClientByClientId(undefined)` returned null → consent rejected with 400 "unknown client_id" even though the client WAS registered.

Verified from nginx logs: Grok's DCR (which sends JSON) succeeded, but subsequent `/oauth/authorize` POST (urlencoded form) always 400'd. Fix: chain `express.urlencoded({ extended: true })` after `express.json()` in the body-parser middleware so both content types are accepted.

## 0.25.2 — 2026-05-19

**OAuth error page UX: Vissza + Bezárás gombok.** When the consent flow fails (e.g. "unknown client_id" because the connector typed a client_id that wasn't registered server-side), the user was stuck in a dead-end popup with no way out except closing the browser tab manually. Added two buttons: "Vissza" (history.back(), falls back to window.close() if no history) and "Bezárás" (window.close()).

## 0.25.1 — 2026-05-19

**Custom client_id for OAuth client creation.** Users can now type a memorable client_id (e.g. `beliczki`, `grok`, `claude-desktop`) instead of accepting the auto-generated 32-hex value. Useful when the connector form on the client side wants a typed value (Grok's form lets you type one — if it doesn't match what's registered server-side, `/oauth/authorize` rejects with "unknown client_id").

- `server/oauth-store.js::createClient` accepts optional `client_id` arg. Validation: 3-64 chars of `[A-Za-z0-9._-]`, must be globally unique among registered clients. Empty/missing → auto-generates random hex (unchanged behavior).
- `server/routes/oauth.js` POST /oauth/clients passes the optional `client_id` through.
- `client/src/api.js::createOAuthClient` accepts the new field.
- `client/src/components/Settings.jsx::OAuthClientsSection` form gains a third input: "Custom client_id (optional — leave empty for random hex)".

## 0.25.0 — 2026-05-19

**OAuth 2.0 for MCP — Grok + Claude Desktop ready.** Grok's connector config requires OAuth (PKCE recommended); Claude Desktop's MCP integration is going the same way (PKCE + Dynamic Client Registration per RFC 7591). T2 scope: full OAuth 2.0 Authorization Code flow + PKCE S256 + all three token-endpoint auth methods (`none`, `client_secret_basic`, `client_secret_post`) + DCR.

### Endpoints (all public, no Bearer required — they have their own auth)

- `GET /.well-known/oauth-authorization-server` — RFC 8414 discovery
- `GET /oauth/authorize` — consent page (server-rendered HTML, dark theme)
- `POST /oauth/authorize` — process consent, mint auth code, redirect to client
- `POST /oauth/token` — exchange code for access token (PKCE OR client_secret_*)
- `POST /oauth/register` — RFC 7591 Dynamic Client Registration

### Consent authentication

OAuth consent uses a SEPARATE `OAUTH_USER` + `OAUTH_PASSWORD` (Settings UI → OAuth category) — NOT `UI_SECRET`. Two reasons:
1. Leak of an OAuth credential must not compromise the UI master, and vice versa.
2. The user wanted explicit, settable credentials independent of the UI bootstrap.

If OAUTH_USER/PASSWORD are unset, the consent page rejects all approvals with a 503 directing to Settings.

### Storage

- `state/oauth-clients.json` — registered clients. Schema: `{ id, name, client_id, client_secret_hash (scrypt), token_endpoint_auth_method, redirect_uris[], auto_registered, created_at, last_used_at }`. Manual UI mints + DCR mints coexist.
- `state/mcp-tokens.json` extended: optional `oauth_client_id` + `expires_at` fields. Existing manual tokens stay `oauth_client_id: null, expires_at: null` (never expire). OAuth-issued tokens are tagged with the client and have a 1-year expiry.
- Pending auth codes: in-memory Map, 60s TTL. Lost on pm2 restart; OAuth dances complete sub-second so this is fine.

### Files

- New: `server/oauth-store.js` (client + code management, scrypt password hashing).
- New: `server/routes/oauth.js` (all 5 endpoints + consent HTML).
- New schema entries in `server/config-schema.js`: `OAUTH_USER`, `OAUTH_PASSWORD` (category "OAuth").
- Modified: `server/mcp-token-store.js` (`createToken` accepts `oauth_client_id` + `expires_at`; `validateToken` rejects expired tokens; `publicShape` exposes new fields).
- Modified: `server/index.js` (mount oauth router; SPA wildcard + auth middleware bypass for `/oauth/*` + `/.well-known/*`).
- Modified: `client/src/api.js` (`listOAuthClients`, `createOAuthClient`, `revokeOAuthClient`).
- Modified: `client/src/components/Settings.jsx` (new `<OAuthClientsSection>` above MCP tokens).

### Rate limiting

The per-IP rate limiter (0.24.3) also applies to `/oauth/authorize` POST. Brute-force on OAUTH_USER/PASSWORD triggers the same ladder (3 → 1min, 3 → 5min, 3 → 10min, 3 → 30min cap).

### Token lifecycle

- Access token: 1 year expiry. No refresh tokens in T2 (re-do OAuth flow if expired).
- Per-token revoke from Settings UI → MCP tokens (the OAuth-issued ones show up there too with the client name in the label).

### Setup needed after deploy (one-time)

1. Settings → OAuth → set `OAUTH_USER` and `OAUTH_PASSWORD` (already pre-populated for the user on Hetzner).
2. Settings → OAuth clients → Generate a client for each connector (Grok, Claude Desktop, etc.). Pick "none — PKCE only" unless the connector specifically requires a secret.
3. Configure the connector with:
   - Authorization endpoint: `https://brain.beliczki.hu/oauth/authorize`
   - Token endpoint: `https://brain.beliczki.hu/oauth/token`
   - Discovery (if supported): `https://brain.beliczki.hu/.well-known/oauth-authorization-server`
   - Scope: `full`

## 0.24.3 — 2026-05-18

**Security hardening pass — code half.** Companion to the same-day infra hardening (chmod 600 on secret files, nginx log scrub of `?token=` to `[REDACTED]`, archived log purge, fail2ban on sshd, ufw allowlist 22/80/443). The code-side changes:

- `app.set('trust proxy', 'loopback')` in `server/index.js` — express resolves `req.ip` via the nginx X-Forwarded-For header (added to the custombrain nginx site config in the same pass). Without this, per-IP anything is global behind nginx.
- **CORS tightened to `https://brain.beliczki.hu`** — was `cors()` wildcard. UI is same-origin so unaffected. Chrome extension bypasses CORS via `host_permissions` in its manifest. Closes the "XSS leaks bearer to attacker JS that reads response" route.
- **Per-IP rate limiter** (`server/rate-limiter.js` rewritten) — global counter in 0.24.2 was a DoS vector: any IP could trigger 3 failures and lock out the legitimate user. Now keyed on `req.ip` with the same ladder (3 → 1min, 3 → 5min, 3 → 10min, 3 → 30min cap). Stale entries pruned on 5-min interval. Single-user load = tiny map.

**Same-day infra changes** (not in git, applied via SSH on Hetzner):
- `chmod 600` on `.env`, `service-account.json`, `mcp-tokens.json` (was 644).
- `/etc/nginx/conf.d/scrub-log.conf` — map directive + `scrubbed` log_format replacing `token=<value>` query params with `token=[REDACTED]` in nginx access logs.
- `access_log /var/log/nginx/access.log scrubbed;` added to custombrain site block.
- `truncate -s 0 /var/log/nginx/access.log` + `rm /var/log/nginx/access.log.*` — purged historical logs containing pre-scrub tokens.
- `apt install fail2ban` + minimal `/etc/fail2ban/jail.local` enabling sshd jail (5 fails in 10 min → 1h ban). 3 IPs already banned at deploy time.
- `ufw allow OpenSSH` + `ufw allow 'Nginx Full'` + `ufw --force enable` — default-deny firewall. Locks down the sibling mm-server-* apps' open `*:3003`/`*:3005` ports from external access (they stay bound on all interfaces; ufw blocks externally).

## 0.24.2 — 2026-05-18

**Rate limiter on UI auth failures + Unlock form pre-validation.** Defends the UI bootstrap secret against brute-force.

- `server/rate-limiter.js` — global counter (single-user system, one shared state). Ladder per the user's spec: 3 failures → 1 min lockout, 3 more → 5 min, 3 more → 10 min, 3 more → 30 min (cap; further failures keep re-arming the 30 min block until a success). Only applies to non-MCP routes — MCP token validation is excluded (separate failure mode, the user explicitly excluded it).
- `server/index.js` auth middleware checks rate limit BEFORE comparing tokens (saves comparison cost on a blocked attacker). Returns HTTP 429 with `Retry-After` header and `{ error, retry_after_seconds }` body. Successful UI auth resets the counter + level.
- `client/src/App.jsx` — Unlock form refactored to a new `UnlockForm` component that PRE-VALIDATES the entered token against `/stats` BEFORE writing to `localStorage`. Inline error messages: "Wrong token." for 401, "Too many failed attempts. Locked for X min." for 429. Submit button disables while in flight. Prior behavior (save-first, mount-time validation kicks out on 401) still in place as a second line of defense for stale tokens after server restarts.

## 0.24.1 — 2026-05-18

**`UI_SECRET` is now env-only by design — never editable from the UI.** Letting the bootstrap master secret be edited from the UI it gates is a chicken-and-egg foot-gun (a typo locks you out, no path back except SSH). Rotation flow is now: edit `/root/customBrain/.env` + `pm2 restart custombrain`.

- `server/config-schema.js` — `UI_SECRET` schema entry removed. Settings UI no longer renders a field for it; Core category now contains only `PORT` and `QDRANT_URL`.
- `server/config.js::applySettingsToEnv` — added `NEVER_OVERLAY = new Set(['UI_SECRET'])` guard. Even if a stray `UI_SECRET` key appears in `state/settings.json` (legacy migration, manual edit), the overlay refuses to set it onto `process.env`, so the `.env` value remains authoritative.
- One-time Hetzner cleanup: `UI_SECRET` key removed from `state/settings.json`. Schema-driven `PUT /settings` already rejects unknown keys, so it cannot be reintroduced via the API.

Rotation flow: `nano /root/customBrain/.env` → save → `pm2 stop custombrain && fuser -k 3000/tcp && pm2 start custombrain` (per the standard restart pattern).

## 0.24.0 — 2026-05-18

**`CAPTURE_SECRET` → `UI_SECRET` rename (clean break) + UI auto-logout on stale token.** The old name was misleading once 0.22.0 split MCP off — the secret no longer guards `/capture` alone; it's the UI master. Same value, new name, no back-compat fallback (one-time cutover via migration script).

- `server/index.js` auth middleware reads `process.env.UI_SECRET` (no fallback).
- `server/config-schema.js` Core entry key renamed `CAPTURE_SECRET` → `UI_SECRET`.
- `client/src/api.js` + `client/src/App.jsx` localStorage key renamed `capture_secret` → `ui_secret` (no migration — stale entries bounce the user to the Unlock screen via the new mount-time validation).
- `client/src/App.jsx` adds mount-time auth validation: if a stored token returns 401 from `/stats` (deploy swapped the secret, env changed, etc.), the UI clears the token and bounces to Unlock instead of letting the user see a silently-broken app. Brief "Checking token…" state during the validation fetch.
- `.env.example` + docs (`README.md`, `CLAUDE.md`, `DEPLOYMENT.md`, `INSTALL.md`) updated.
- Comments updated in `server/mcp-token-store.js` + `server/routes/mcp-tokens.js`.
- `scripts/rename-capture-to-ui.js` — idempotent Hetzner migration that renames `CAPTURE_SECRET` → `UI_SECRET` in BOTH `/root/customBrain/.env` AND `state/settings.json`. Must run after `git pull` and before `pm2 start`.

**⚠ Breaking**: any client (CLI script, curl, extension popup) hardcoding `Authorization: Bearer <CAPTURE_SECRET>` against `/stats` etc. keeps working at the wire-protocol level (the value didn't change, only the env var name on the server). The browser UI re-prompts once because localStorage key changed. Chrome extension (which uses chrome.storage with key `captureSecret`) untouched — will be addressed in 0.25.0 with capture-scope named tokens.

## 0.23.0 — 2026-05-18

**Config relocation: `.env` and `service-account.json` move from `server/` to repo root; `.env` strips to `CAPTURE_SECRET` only.** Everything else (16 vars: AI keys, Google Drive OAuth2, Fireflies, Gmail, Qdrant, port, tunables) now lives exclusively in `state/settings.json`, managed via the Settings UI. The `applySettingsToEnv()` boot overlay (already in place since 0.17.0) makes this transparent to all `process.env.X` readers.

- `server/index.js` boots `dotenv.config({ path: <repo-root>/.env })` explicitly — independent of pm2 `--cwd`.
- All 23 scripts/cron updated: `'..', 'server', '.env'` → `'..', '.env'`.
- `server/drive-context.js` + `server/routes/export.js` SA-path resolution now anchored at repo root (relative `GOOGLE_SERVICE_ACCOUNT_PATH=./service-account.json` keeps working; previously resolved to `server/service-account.json`).
- `.env.example` rewritten to `CAPTURE_SECRET` only + an explanatory header pointing to Settings UI.
- `server/get-drive-token.js` + `scripts/get-drive-token.js` console output now points to Settings UI instead of `server/.env`.
- Docs updated: `CLAUDE.md`, `README.md`, `DEPLOYMENT.md` reflect the new layout. DEPLOYMENT pm2-cwd gotcha note marked historical.
- `scripts/migrate-env-to-root.js` — idempotent one-time migration on Hetzner: moves `service-account.json`, moves `.env`, strips `.env` to just `CAPTURE_SECRET`. settings.json values already migrated (verified during planning — all 17 keys present pre-deploy).

**⚠ Local-dev breaking**: any clone that has `.env` at `server/` will fail to boot — move to repo root. Production Hetzner handled via migration script.

## 0.22.0 — 2026-05-18

**Named MCP bearer tokens, UI-managed.** Master `CAPTURE_SECRET` (env) is now UI-only — it no longer authorizes `/mcp/http`. External MCP clients (Claude Desktop, connector tests) MUST use a named token from `state/mcp-tokens.json`, manageable in the Settings tab. Bootstrap is impossible to lock out because the UI itself uses CAPTURE_SECRET to create the first MCP token.

**⚠ Breaking for MCP**: any Claude Desktop or external MCP client previously using `?token=<CAPTURE_SECRET>` will start 401-ing on `/mcp/http` after this deploy. Recovery is ~30s: open Settings → MCP tokens → Generate token → copy → paste into Claude Desktop config.

- New file `server/mcp-token-store.js` — load/validate/create/revoke with atomic write to `state/mcp-tokens.json` (cleartext at rest, same risk profile as `service-account.json`). `last_used_at` flush throttled to 5-min granularity to keep the validation hot-path off disk.
- New route `server/routes/mcp-tokens.js` — `GET /mcp-tokens` (masked list, `?reveal_id=<id>` per-row reveal), `POST /mcp-tokens` (generate from name), `DELETE /mcp-tokens/:id`.
- `server/index.js` auth middleware is now path-aware: `/mcp/http` accepts ONLY validated named tokens; everything else requires master `CAPTURE_SECRET` (unchanged).
- Tokens: 64-hex from `crypto.randomBytes(32)`. No expiry (lifecycle is create/revoke only). Per-row Show/Hide in UI (reveal-anytime, mirrors the existing env-secret reveal pattern in `Settings.jsx`).
- `client/src/components/Settings.jsx` new `<McpTokensSection>` rendered above the schema-driven fields — name input + Generate + per-row Show/Copy/Revoke + last-used display.
- `client/src/api.js` — `listMcpTokens`, `createMcpToken`, `revokeMcpToken`.
- Bootstrap path: with zero tokens, MCP is locked. UI is reachable via `CAPTURE_SECRET` and can mint the first token, so no lockout is possible.

## 0.21.0 — 2026-05-17

**P8.2 Phase 1: Gemini `task_type` asymmetric retrieval (missing-config fix).** `gemini-embedding-001` accepts a `taskType` parameter that documents how the embedding will be used; passing no `taskType` silently maps to `RETRIEVAL_QUERY` (verified by curl). The stack was therefore doing symmetric retrieval (queries and stored docs both in QUERY space) instead of Google's documented asymmetric pattern. This was locked in the P8 spec (`tasks/todo.md:141`) but skipped at execution time — formally the stack was wrong.

- `server/embeddings.js::embedText(text, taskType)` — second arg now optional; back-compat preserved by sending no `taskType` field when missing. All call sites updated to pass an explicit value: `RETRIEVAL_QUERY` from `server/routes/search.js`, `RETRIEVAL_DOCUMENT` from `server/routes/capture.js` (both `captureThought` + `refreshCapture`), `scripts/reprocess-v2-prototype.js`, `scripts/retry-failed-reprocess.js`.
- `scripts/backfill-task-types.js` — one-shot idempotent backfill (`payload.embed_task_type` marker), concurrency 8. Re-embedded all 596 points in `thoughts_v2` with `RETRIEVAL_DOCUMENT` in 23s, ~$0.50 Gemini cost. Preserves sparse `bm25` vectors.
- `scripts/calibrate-conflict-threshold.js` — per-thought nearest-non-self cosine distribution under the new doc-doc space. Output `tasks/p8.2-threshold-calibration.json` shows median 0.899, p10 0.956, max 0.986. Top-20 pairs are 17/20 same-topic recurring content (weekly Bizi syncs, monthly ERSTE status emails), only 2 true duplicates at 0.9861.
- `server/routes/capture.js::captureThought` — `conflictThreshold` default raised from 0.85 → 0.97 to match the post-task-type cosine distribution. Old 0.85 was calibrated for pre-task-type embeddings and would now fire on every capture against the long tail of same-topic content. 0.97 captures the outlier tip where actual duplicates live; trades some recall on 0.92-0.96 paraphrases for Haiku-cost sanity.
- `scripts/p8-probe.js` — extended with annotation-aware metrics: per-query right-answer hit-at-N + per-leg band-spread + aggregate winrate. Annotations in `tasks/p8.2-annotations.json` (Q8 excluded — query premise broken: name typo + wrong-person attribution). Snapshots committed in `tasks/p8.2-phase1-baseline.json` and `tasks/p8.2-phase1-after.json`.
- **Measured outcome**: hybrid winrate 4/7 → 4/7 (unchanged), dense winrate 5/7 → 4/7 (one regression on Q6 Amundi). Dense band-spread WIDENED on 4/7 queries (Q1 2.3×, Q2 1.8×, Q3 1.2×, Q7 1.2×) — discrimination signal improved within domain, but the widening doesn't translate to better hit-at-5 because the right doc isn't necessarily the one that benefits from the spread. The ship rationale stands per `feedback_literature_defaults.md`: this is the documented Google pattern, ship it because the stack was formally wrong, not because the small-sample probe shows a per-query win.
- Phase 1.5 (Haiku summary distinctiveness audit), Phase 2 (Cohere reranker), Phase 3 (HyDE) explicitly deferred per `feedback_agent_as_reranker.md` — consumer of `/search` is an LLM agent that does its own relevance reasoning; recall is the right metric, not precision.

## 0.20.1 — 2026-05-17

**RRF k=60 (literature default).** `server/qdrant.js::hybridSearch` now passes `query: { rrf: { k: 60 } }` explicitly instead of `query: { fusion: 'rrf' }`. Qdrant's built-in RRF default is k=2, which lets a single rank-1 hit in either leg (`1/(2+0) = 0.5`) numerically dominate the fusion — dense rank-2 contributes only `1/(2+1) = 0.333` and can never catch up to a different doc that's BM25 rank-1. k=60 is the value from the original Cormack/Clarke/Büttcher 2009 RRF paper and the production default in Elastic, Vespa, and Weaviate; it flattens the rank-position penalty (rank 1 vs 20: 0.0164 vs 0.0125) so both legs contribute meaningfully rather than single-leg-rank-1 winning by construction. New `scripts/p8-probe.js` parameterized by `--k N` and `--out file`; baseline (`tasks/p8-baseline-k2.json`) and after (`tasks/p8-after-k60.json`) snapshots committed for the 8 canonical queries (Boris Cherny + 7 P14 pain queries). Measured outcome: 2 queries improved (Cseperedő, Pörköláb), 5 stable, 2 slightly regressed within the dense-cluster noise band (ERSTE SZA, Amundi) — the change is not a per-query win on this data but restores the literature default and removes the structural bias of the previous Qdrant-default configuration. No schema change, no migration.

## 0.20.0 — 2026-05-17

**P14 second wave — Hybrid search (BM25 + dense + RRF).** Promoted P8 from DEFERRED → SHIPPED after a live probe showed pure-dense search structurally weak on proper-noun queries ("Boris Cherny" scoring 0.594 cosine for a tweet literally containing the name, ranked below an unrelated meeting transcript). Industry-standard hybrid lexical + semantic search with Reciprocal Rank Fusion replaces the planned project-tag re-rank + synonym dict path.

### Storage

- **New collection `thoughts_v2`** with named vectors: `dense` (Gemini 3072-dim Cosine, unchanged) + `bm25` (sparse, server-side IDF via Qdrant `modifier: "idf"`). Original `thoughts` collection preserved as instant rollback for the first week post-deploy.
- **`scripts/migrate-to-hybrid-collection.js`** — one-shot copy of all 596 points (243 thoughts + 353 chunks) from `thoughts` → `thoughts_v2`. Preserves dense vectors as-is, computes sparse from `text` (thoughts) or `chunk_text` (chunks), recreates 7 payload indexes. Idempotent with `--force`, supports `--limit N` for smoke testing.

### Sparse encoder

- **`server/sparse.js`** — BM25 sparse encoder with multilingual stemming. Tokenize: lowercase + Unicode NFC + strip non-letter/number + stopword filter + Hungarian Snowball stem (fall back to English Snowball if HU returns unchanged). Stable `term → u32` index via FNV-1a hash so indices survive process restarts without a persisted vocabulary.
- **Two encoders**: `sparseEncodeDoc(text)` applies BM25 TF normalization (k1=1.2, b=0.75, avg_doc_len=500) for stored vectors; `sparseEncodeQuery(text)` sends raw term counts and lets Qdrant apply IDF server-side. Hungarian morphology verified: `Cseperedő` / `Cseperedőt` / `Cseperedőnek` all collapse to the same stem.
- New dep: `snowball-stemmers@^0.6.0` (ISC).

### Search pipeline

- **`server/qdrant.js`** — `upsertPoint(denseVector, sparseVector, payload, id?)` now writes both vectors as named. New `hybridSearch(denseVec, sparseVec, limit)` uses Qdrant Query API with RRF prefetch — each leg over-fetches 4× the final limit. `searchVector` retained as dense-only path used by capture-time conflict detection (where lexical match would be wrong signal). `getAllWithVectors` unwraps `.dense` so consumers (Obsidian export's semantic neighbors, brain-health duplicate detector) stay back-compatible.
- **`server/routes/search.js`** — embeds query both ways, calls `hybridSearch`. `rollupChunkHits` + `applyTimeDecay` unchanged.
- **`server/routes/capture.js`** — `captureThought` + `refreshCapture` compute sparse alongside dense, write both vectors. New captures auto-flow through the hybrid stack.
- **`scripts/reprocess-v2-prototype.js`** — chunk reprocess writes `{dense, bm25}` for thought-point AND every chunk-point.
- **`scripts/init-collection.js`** — fresh installs get the new schema natively.

### Measured wins

- **"Boris Cherny"** (the originally-reported bug): tweet was previously buried (not in top-5 after chunk rollup), with raw cosine 0.594 vs unrelated DCO transcript at 0.567. Post-hybrid: tweet at `#1` with score 0.76 vs `#2` at 0.21 — **3.7× lead**, fixed end-to-end through the production `/search` API.
- **"Bizi captcha hard gate egyeztetés"**: literal-title-match thought promoted from `#3` to `#1` with clear lead.
- **"Amundi follow-up"**: surfaced "AmundiTargetingStratégia" into top-3 (previously missing from top-5).
- No regressions on `/recent`, `/stats`, `/health-check` (91 duplicate candidates / 50 over-tagged / 2 stale / 93 oversized all preserved).

### Deferred

- **`RETRIEVAL_DOCUMENT` taskType** for Gemini document embeddings: would shift cosine ranges and invalidate the calibrated 0.85 conflict-detection threshold. Provides an additional ~14% cosine lift on top of hybrid. Will be done as a separate pass once the threshold is re-tuned.

### Migration notes

- Active code points at `thoughts_v2`. Old `thoughts` collection (596 points) left on the Qdrant instance for ~1 week as rollback safety net — drop it manually (`curl -X DELETE …/collections/thoughts`) once confident.

## 0.19.0 — 2026-05-17

**P14 first wave — chunked multi-vector search + `effective_date` time-decay + Gmail outbound recency cap.** Multiple search-quality wins from the 2026-05-16 evening session, in two coupled efforts.

### A) Chunked multi-vector search (top 20 thoughts as prototype)

- **`server/reprocess-v2.js`** — one Sonnet 4.6 mega-prompt per thought returns `{ metadata, summary, summary_chunks[], content_chunks[] }`. Uses Anthropic tool-use API (`submit_reprocessed_thought` schema) for guaranteed-valid JSON. Includes verbatim-only people filter (rejects hallucinated names not in text) + Cyrillic-leak guard.
- **Multi-vector storage** in same `thoughts` collection: thought-point keeps its id (vector replaced with `embedText(summary)`); chunk-points get new UUIDs with `kind: 'chunk'`, `parent_id`, `chunk_kind: 'summary'|'content'`, `chunk_label`, `chunk_text`, `pipeline_version: 'v2'`.
- **Search rollup** in `server/routes/search.js`: over-fetches 30 raw hits, groups by parent thought id (chunk → parent, thought → self), keeps best score per group, surfaces `matched_chunk_label`. UI shows the chunk label inline ("↳ találat: <label>").
- **Chunks filtered out** of `scrollRecent`, `getAllPayloads`, `getAllWithVectors`, `getConnectionStats`, capture-time conflict check, and Stats. The thought is the canonical unit everywhere except search.
- **`scripts/reprocess-v2-prototype.js`** — batch script with `--force` flag to include v2 thoughts (default skips). Top 20 reprocess: 108 chunks created, $3.16 total Sonnet cost, ~15 min total.
- **Measured wins**: original P14 pain query "ERSTE Adform SZA frissítés 150e" — top result was previously a generic Beerste/Otthonstart hit at ~0.7; now position #2 is a precise chunk match ("Micro Számla, Cseperedő és Diverzum specifikus"). Queries like `Diákszámla remarketing PMax`, `Hintrix OTP üzenetmátrix`, `Otthonstart 150e jóváírás` return exact chunk hits with descriptive labels.

### B) `effective_date` field — content date, not capture date

- **`server/effective-date.js`** — `computeEffectiveDate(payload)`: priority `last_internal_date` (Gmail) → `meeting_date` (Fireflies) → `published_at` (YouTube) → `created_at` fallback. Returns ISO string always.
- **Set at every capture path** — `captureThought` + `refreshCapture` compute and store `effective_date` after extraPayload merge. `fireflies-webhook` now passes `meeting_date` + `meeting_duration_min`; `youtube-intake` passes `published_at`; gmail intake already passed `last_internal_date`.
- **Search time-decay** (`server/routes/search.js`) uses `effective_date` instead of `created_at`. A 7-month-old Gmail thread captured today no longer gets unfair recency boost.
- **Recent ordering** (`scrollRecent`) — `order_by: effective_date desc`. The Szintetikus-style noise capture (Oct 2025 thread surfaced today via outbound auto-label) no longer jumps to #1.
- **UI labels** (Search + ThoughtView) — when content date and capture date differ, show both: primary timestamp = content date, small "captured YYYY-MM-DD" annotation alongside.
- **Backfill**: `scripts/backfill-effective-date.js` (idempotent) walks all 238 thoughts and sets `effective_date` from the best available source field.

### Gmail outbound recency cap

- `cron/gmail-intake.js::processThread` — added a 14-day recency gate on the outbound-auto-label path. A thread with a historic SENT-to-known-person no longer gets re-captured when an unrelated Gmail event (mass archive, label cleanup) touches it. Status: `ignored_stale_outbound`.
- **Root cause traced from a real incident**: the "Szintetikus és valódi panel kutatás" Oct 2025 email was auto-captured on 2026-05-16 because the user did an Inbox cleanup → 39 history events → cron found a 7-month-old SENT-to-Miklos-Kun → captured. Stale capture deleted; recency gate prevents recurrence.

### Qdrant payload indexes added

`scripts/init-collection.js` — new keyword indexes for `kind`, `pipeline_version`, `parent_id` (chunk-filter joins), and datetime index for `effective_date` (Recent ordering, time-decay).

### Known limitations / next

- v2 chunking covers only the top 20 most recent thoughts. The Varfi-SZA email itself (~2 days old, not in top 20) is still v1 and shows up un-chunked in SZA queries. Run `node scripts/reprocess-v2-prototype.js N` to extend coverage; cost ~$0.15/thought.
- Sonnet 4.6 occasional returns `summary_chunks=0` or `content_chunks=0` on short single-topic thoughts (4 of 18 in batch). Treated as acceptable — chunking is opportunistic, not mandatory.

## 0.18.0 — 2026-05-16

**P6 Brain Health Check shipped — on-demand audit, listing-only, no auto-mutation.** Replaces the original cron-based maintenance plan from the 2026-05-16 roadmap review. Triggered from three surfaces (MCP tool / HTTP route / Stats tab UI section), all calling the same `runHealthCheck()` core.

### Five checks (v1 scope)

1. **Duplicate candidates** — pairwise cosine on all active vectors, threshold 0.92. First Hetzner run found **106 pairs** (e.g. "B2B Digitális Tudakozó heti sync" vs "...heti szinkron" at 0.954 — same recurring meeting captured twice; obvious cleanup target).
2. **Over-tagged thoughts** — reuses `findOverconnected` from 0.5.0 (`hub_score ≥ 20` OR `projects ≥ 5`).
3. **Stale auto-summaries** — `has_auto_summary && summary_appended_at < updated_at`. Result includes `hours_stale`. Use to know when the `/summarize-long-thoughts` coworker loop is overdue.
4. **Oversized without summary** — `text.length > 6000 && !has_auto_summary`. The thoughts the embedding window is truncating; coworker loop hasn't reached them yet.
5. **Metadata anomalies** — joins thought metadata with `getVaultContext` to find:
   - `unknown_projects` / `unknown_people`: names tagged on thoughts but no canonical `.md` exists (Haiku invention or alias gap)
   - `orphan_project_files` / `orphan_people_files`: canonical `.md` exists but no active thought references it (curated entries with no signal)

All checks listing-only — the brain is NEVER mutated by this. Decisions stay with the user.

### Skipped from v1 (potential v2)

- **Pure-boilerplate Gmail count** (threads with `brain/empty` label) — needs Gmail API call per run; trivially addable later if useful.
- **Auto-fix prompts** — could surface per-pair "merge?" or per-orphan "delete?" actions; deliberately not in v1 to keep the audit non-mutating.

### New files

- `server/brain-health.js` — `runHealthCheck()` core + local cosine helper (duplicated from `routes/export.js` to avoid a refactor; if a 3rd caller appears, extract to `server/vector-utils.js`)
- `server/routes/health-check.js` — `GET /health-check`, Bearer auth via shared middleware
- `client/src/components/HealthCheck.jsx` — collapsible per-check sections, count badges (green if 0, amber if non-zero), click-thought-id → ThoughtModal

### Modified files

- `server/index.js` — register router + SPA guard
- `server/mcp.js` + `server/mcp-stdio.js` — new `brain_health_check` tool (both files per CLAUDE.md duplication rule)
- `client/src/api.js` — `healthCheck()`
- `client/src/components/Stats.jsx` — `<HealthCheck />` section appended

### Performance note

Cold-cache first run: ~70s (vault context load via Drive API ~60s + pairwise cosine on 233 vectors ~5s + serialization). Subsequent runs within 5 min: ~5-10s (vault cached). The UI shows "Running…" during the call — known UX rough edge for first daily run. Streaming progress is doable later if needed; for v1 acceptable since the tool is on-demand, not on a hot path.

### First findings on Hetzner

- **Duplicate candidates: 106** — high signal. Most are likely Fireflies re-captures of recurring meetings + Gmail thread refreshes that diverged slightly. Manual review + merge via `update_thought` (existing 0.5.0 tool) is the cleanup path.
- Other categories TBD on user inspection.

### Roadmap impact

- ~~P6~~ → DONE (0.18.0)
- Execution order remaining: P13B (INSTALL.md teljes step-by-step, gated on first friend-tester), then deferred items (P14, P15, P12) only if pain dominates

## 0.17.0 — 2026-05-16

**P13A Settings UI shipped — env vars editable from the brain UI, settings.json is now the source of truth.** The hardcoded `.env`-based setup was the friction wall for any future sharing (you couldn't tell a friend "clone this and edit a .env on a server you SSH into" and expect them to actually do it). Now: clone, run, open Settings tab, paste keys, Save & Restart. Done.

### Architecture (zero-risk, no module refactor)

- **`state/settings.json`** — flat `{ KEY: "value", ..., "_updated_at": "..." }`, file perms 0600. Gitignored (`state/` already excluded).
- **`server/config-schema.js`** — hardcoded array of 18 entries: `key`, `category`, `label`, `description`, `is_secret`, `required`, `default`. Add a new env var HERE and it shows up in the UI; values keep working via process.env fallback if not in schema.
- **`server/config.js`** — `applySettingsToEnv()` reads settings.json on boot and **overrides** the matching `process.env` keys. `saveSettings(partial)` merges + writes + 0600. `getSettingsForUI({ revealSecrets })` joins schema + values with masking.
- **`server/index.js`** — top of file: `import 'dotenv/config'; applySettingsToEnv();`. This means existing modules continue to read `process.env.X` directly — zero refactor needed, zero risk of breaking call sites. Settings.json values win over .env at boot.
- **Backward compat**: if `state/settings.json` is missing or corrupt, the system transparently falls back to `.env`. Pre-0.17.0 deploys keep working.

### HTTP routes (`server/routes/settings.js`)

- `GET /settings` — schema joined with values, secrets masked as `••••••••<last4>`. `?reveal=true` returns plaintext (used by the UI "Show" button per-field).
- `PUT /settings` — accepts `{ KEY: value, ... }` partial, merges into settings.json. For secrets, empty string OR a value starting with `••••` is treated as "leave as is" (so the UI's masked display doesn't accidentally overwrite secrets on save). Returns count of changed keys.
- `POST /settings/restart` — responds 200 immediately, then `process.exit(0)` after 500ms so PM2 picks up a fresh process with the new env. UI polls `/stats` to detect when the server is back up.

### Migration script — `scripts/migrate-env-to-settings.js`

Idempotent. Reads current `process.env` (loaded from .env via dotenv), for each schema key writes to settings.json IF NOT ALREADY PRESENT. `--dry-run` mode shows what would change. After running once, the user verifies in the UI, then optionally deletes `.env`. We do NOT auto-delete .env — keeps the safety net during transition.

First migration on Hetzner: 17 keys written (AGENDA_MIN_SCORE not in .env — uses code default 0.65).

### UI — `client/src/components/Settings.jsx` + new "Settings" tab

- Categorized form (Core / AI Providers / Google Drive / Fireflies / Gmail / YouTube / Tunables)
- Per-field: label + key (mono) + description + source badge (`settings.json` / `.env` / `unset`) + value input
- Secrets: `password` input type, "Show" button fetches unmasked value (via `?reveal=true`) and reveals temporarily for that field
- Dirty tracking: changed fields get amber-bordered inputs; unsaved count shown next to Save buttons
- Two save modes:
  - **Save**: write + reload form, no restart (for non-critical changes like labels or thresholds)
  - **Save & Restart**: write → `POST /settings/restart` → poll `/stats` until server back → reload form
- Required fields starting empty get a red `REQUIRED — not set` badge

### Files

- `server/config-schema.js` (new)
- `server/config.js` (new) — `loadSettings`, `applySettingsToEnv`, `saveSettings`, `getSettingsForUI`
- `server/routes/settings.js` (new) — GET/PUT/POST
- `server/index.js` — import + apply at top, router + SPA guard
- `scripts/migrate-env-to-settings.js` (new) — one-off + idempotent re-runnable
- `client/src/api.js` — `getSettings`, `saveSettings`, `restartServer`, `waitForServer`
- `client/src/components/Settings.jsx` (new) — categorized form + secrets + restart flow
- `client/src/App.jsx` — Settings tab added

### Why minor (0.17.0)

New user-visible capability (UI tab), new HTTP routes, new boot mechanism, new source-of-truth file. Not a tweak of 0.16.x — genuinely adds a setup surface that future-shared deploys depend on.

### What this gates

P13B (agent-installable INSTALL.md) is now meaningful: a fresh Hetzner can be brought up via `INSTALL.md` instructions to a state where the user opens the UI Settings tab and pastes keys. No SSH-edit-env step. P13B itself still TBD — needs hand-testing on a fresh box.

### What this does NOT change

- Multi-user model — still single-tenant, one CAPTURE_SECRET unlocks both API and Settings tab
- Hot reload — explicitly chose restart-based to avoid the complexity of re-importing modules with new env. Restart is ~3-5 seconds
- Encryption at rest — settings.json is 0600 on disk, not encrypted. Same security profile as .env was

## 0.16.0 — 2026-05-16

**Clickable thoughts in Agenda → modal overlay with full Recent-style thought view.** Per direct user feedback after the 0.15.1 Agenda iteration: per-event thought titles are a tease without the actual content, and toggling tabs to look up a thought breaks the agenda-review flow. Now: click any thought in an Agenda event → overlay modal opens, fetches the full thought, renders it with the same template used in Recent.

### New HTTP route

`GET /thoughts/:id` in `server/routes/recent.js` — returns the full thought (text + metadata + timestamps) by id via `getById`. Bearer auth via the shared middleware. Added to the SPA wildcard guard (covered by the existing `/thoughts` prefix). 404 on miss.

### New shared component — `ThoughtView`

`client/src/components/ThoughtView.jsx`. Extracted from `Recent.jsx` so the title + body + metadata chips + timestamp layout can be rendered identically wherever a thought is displayed. Accepts optional `onDelete` prop — when provided, renders the delete button (Recent's use case); when omitted, renders read-only (modal use case). Tolerates both response shapes: scrolled (`metadata.people`) and `getById` (`people` at root).

### New overlay component — `ThoughtModal`

`client/src/components/ThoughtModal.jsx`. Fixed-position backdrop (`bg-black/60`), centered content card (`max-w-3xl, max-h-[90vh]`), internal `overflow-y-auto` for long thoughts. Closes on ESC, on backdrop click, or via the X button. Fetches the thought via the new `getThought(id)` api helper on mount (with loading + error states). Renders via `ThoughtView` for layout consistency.

### Recent refactor

`Recent.jsx` simplified — list-wrapper + `ThoughtView` per item. No visible change for the Recent tab; the layout is bit-for-bit identical, just now sourced from the shared component.

### Agenda integration

`Agenda.jsx` per-event thought rows changed from `<li><span></span></li>` to `<li><button onClick={openModal}>...</button></li>`. Hover state added (background tint + underline on title). The card's parent holds the `openThoughtId` state and renders `<ThoughtModal>` conditionally outside the event list so only one modal exists at a time. Works for both semantic matches (`%`) and project_tag fallback (`recent`).

### Files

- `server/routes/recent.js` — new GET handler
- `client/src/api.js` — new `getThought(id)`
- `client/src/components/ThoughtView.jsx` (new)
- `client/src/components/ThoughtModal.jsx` (new)
- `client/src/components/Recent.jsx` — refactored to use ThoughtView
- `client/src/components/Agenda.jsx` — clickable rows, modal state, modal mount

### Why minor bump

New user-visible feature (overlay), new HTTP route, new shared component. Not "fix to 0.15.x" — genuinely adds capability that future tabs (Search results, Stats drill-down) can reuse.

### Defer + roadmap shuffle

- **P12 X.com bookmarks** deferred — no concrete pain after agenda use; revisit when "I want this tweet in brain" actually hurts
- Execution order updated: P0 ✅, P4f ✅, P13A next, then P6, then P13B
- **P14 Agenda relevance** (added in 0.15.1) — still defer; revisit after a few days of agenda use to see if Qdrant search weakness compounds

## 0.15.1 — 2026-05-16

**Agenda refinements after first live use of 0.15.0.** Three issues surfaced on the first morning agenda view:

### 1. Score threshold raised 0.5 → 0.65

The 0.5 default let through linguistic-similarity noise. Specifically: "UJ rutinok, ne legyél cigány, pakolj el" (a personal reminder about routines) got matched to "Bizi — UIUX final check és feedback mechanizmus" at 0.64 — zero topical overlap, pure HU lexical drift. Bumped `AGENDA_MIN_SCORE` default to 0.65 (env-var-overridable). Real meetings with attendees still surface their context (DCO biweekly status etc. score 0.76+); personal events now correctly read "no matching thoughts".

### 2. Project-tag fallback

When the event title contains a known vault project name (matched case-insensitive against `getVaultContext().projects` + `projectAliases`), the cache now augments the per-event thoughts with top-N most recent active project-tagged thoughts via `scrollFilteredRaw` over the `projects` payload field. This handles the case where "customBrain dev next steps Prio agenda security update" had no semantic match above threshold, but the user reasonably expects the brain to surface customBrain-tagged thoughts. New cache fields per event: `detected_projects: [canonical]` and `project_thought_counts: { canonical: N }`. Project-tag thoughts are marked `match_reason: 'project_tag'`, semantic matches `'semantic'`. Mixing the two within the 5-slot budget gives both hybrid coverage and a visible signal that the project has more material (count) to dig into beyond the listed 3.

Per-project lazy cache inside one sync run avoids re-scrolling Qdrant for the same project across multiple events.

### 3. UI simplified — drop people / topics / projects chip aggregation, thoughts as primary

Per direct user feedback after seeing the first render: "amugy nem embereket hanem thoughokat kéne listázzon". The 0.15.0 UI showed an aggregated chip cluster per event (people from attendees + people from matched thoughts, all topics, all projects) — visually noisy and not the primary signal. 0.15.1 drops the chip aggregation entirely. Per event card now shows:

- Time range + attendee count + event title (unchanged)
- Optional `Project: <X> · N thoughts tagged` header line (when detected_projects non-empty)
- Thoughts list: `XX%` (semantic) or `recent` (project_tag) badge + thought title
- "no matching thoughts" italic line when ctx.thoughts is empty (replaces "no brain context above threshold")

The cache still aggregates people/projects/topics — UI just doesn't render them. Removing later if no consumer materializes.

### Files

- `server/agenda.js` — threshold const, buildProjectMap, detectProjectsInTitle, projectTaggedThoughts, per-event fallback logic; cache shape adds `detected_projects` + `project_thought_counts` per event and `match_reason` per thought
- `client/src/components/Agenda.jsx` — full rewrite of the per-event card

### Known limitation — see P14

The semantic search itself remains weak on Hungarian domain terminology + recency-sorted project fallback is a poor proxy for relevance. Documented as new ROADMAP item P14 (Agenda relevance / Qdrant search quality), independent of the current execution order. Will be addressed when relevance pain dominates other work.

### Deploy note — `git stash -u` gotcha

During the 0.15.0 → 0.15.1 deploy cycle we hit an unexpected interaction: `git stash push -u` followed by `git stash drop` on the Hetzner working tree wiped `state/agenda-cache.json` even though `state/` is gitignored. Likely cause: when stash includes untracked files (`-u`), it apparently doesn't respect `.gitignore` consistently for nested files inside gitignored dirs. Worked around by rerunning `cron/agenda-sync.js` after pull. For future deploys consider explicit file lists or a different deploy mechanism that doesn't touch `state/`.

## 0.15.0 — 2026-05-16

**P4f Agenda — MCP + UI preview, ships top-prio of the post-USE-IT-FIRST review.** Three-layer architecture: hourly cron writes a `state/agenda-cache.json` (today + 7 days, calendar events with brain context), HTTP route + MCP tool serve the cache, UI shows it as read-only preview. Subtask breakdown is **intentionally NOT done server-side** — that's the LLM's job in a Claude Desktop / Code session via the chat. Mirrors the 0.10.0 coworker-loop philosophy: server provides data primitives, inference happens in subscription-billed sessions.

### Backend cron — `cron/agenda-sync.js` + `server/agenda.js`

`syncAgenda({ daysAhead = 7 })` reads Google Calendar (existing `getCalendarEvents` from `agent/tools/calendar.js`), for each event calls `searchThoughts(title + attendee names, limit=5)`, filters matches by `AGENDA_MIN_SCORE` (default 0.5, env-var-overridable), aggregates per-event `{ thoughts, people, projects, topics }`. Writes the result to `state/agenda-cache.json`. Within one run, identical search queries are de-duped (recurring weekly meetings → single embed + search per unique query).

The 0.5 score threshold was added after a first test run revealed the problem the 0.6.0 P1d semantic autolinks already solved at the export side: without a threshold the search returns top-5 matches regardless of relevance, so personal events like "fekvőtámasz rutin please" (push-up routine) got "ERSTE — DCO biweekly status" matches at score 0.33-0.40 — pure linguistic similarity, zero topical relevance. With the threshold, the same 26 events drop from 26/26 falsely "enriched" to 13/13 genuinely matched.

Crontab on Hetzner: `15 * * * * cd /root/customBrain && /usr/bin/node cron/agenda-sync.js >> /var/log/brain-agenda.log 2>&1` — offset from the other crons (export :00, gmail */10, youtube */30, backup 03:00) to spread Calendar + Gemini load.

### HTTP routes — `server/routes/agenda.js`

`GET /agenda?days=N` returns the cached agenda filtered to first N days (default: full cache). `POST /agenda/sync` triggers a fresh sync (UI "Sync now" button). Both Bearer-auth via the shared middleware. `/agenda` added to the SPA wildcard guard in `server/index.js` per the existing convention.

Internal helper `getAgenda({ days, force_refresh })` is what the MCP tool calls — auto-refreshes if cache is older than 1h, otherwise serves from cache.

### MCP tool — `get_agenda`

Registered in BOTH `server/mcp.js` and `server/mcp-stdio.js` per the CLAUDE.md duplication mandate. Params: `days` (1-7, default 1 = today only) and `force_refresh` (default false). Returns the full enriched agenda as JSON. The tool description explicitly tells the LLM "YOU do the subtask breakdown in conversation — nothing persists server-side" so a Claude Desktop user invoking it gets the right framing.

### UI — `client/src/components/Agenda.jsx` + new "Agenda" tab in `App.jsx`

Read-only preview grouped by day (Today / Tomorrow / weekday names). Per-event card: time range, attendee count, matching thoughts with similarity scores, project / people / topics chips (same color tokens as Recent). "Sync now" button + "synced X min ago" status. Empty events show "no brain context above threshold" instead of empty chips — no false signal.

### What this enables

Open the Agenda tab in the morning, scan today's meetings + their brain context, decide where you need preparation. For deeper work — "ok now break this into subtasks I can fit into the 9:00 Erste meeting" — switch to Claude Desktop, call `get_agenda({ days: 1 })`, let the LLM propose the breakdown in chat. Nothing is persisted unless you explicitly capture a thought afterwards. Per CLAUDE.md memory `feedback_local_oneoff_scope.md`-style: the agenda is a thinking aid, not project management.

### Files touched

- `server/agenda.js` (new lib)
- `server/routes/agenda.js` (new route + `getAgenda` helper)
- `cron/agenda-sync.js` (new cron entry point)
- `server/index.js` (router + SPA guard)
- `server/mcp.js` + `server/mcp-stdio.js` (new `get_agenda` tool, both files per duplication rule)
- `client/src/api.js` (new `agenda()` + `agendaSync()`)
- `client/src/App.jsx` (new tab)
- `client/src/components/Agenda.jsx` (new UI)
- `.gitignore` (added `backups/`, missed in 0.14.0)
- Hetzner crontab: new `15 * * * *` line

### Deferred / not built (intentional v1 scope)

- No subtask persistence (chat history holds it; if you want it brain-side, manually `capture_thought` after)
- No Calendar block manipulation, no Google Tasks integration — "time" is just a Haiku-style estimate in the chat
- No agent that follows the agenda autonomously — flagged in ROADMAP P4f as a future possibility, blocked on (a) breakdown perzisztencia and (b) volume of past breakdowns to learn from

## 0.14.0 — 2026-05-16

**Production lockdown + first real backup pipeline.** Three independent ops changes shipped together — all P0 "before sharing" prerequisites from the 2026-05-16 roadmap review.

### Qdrant network lockdown

`docker-compose.yml` — both port mappings prefixed with `127.0.0.1:` so Qdrant's HTTP (6333) and gRPC (6334) bind only to loopback. Before: `0.0.0.0:6333` and `0.0.0.0:6334` — publicly reachable for ~2 months without auth (Qdrant has no built-in auth in this deployment). After: external `Connection refused`, Express still reaches it via `localhost:6333` (the `QDRANT_URL=http://localhost:6333` env was already correct since 0.3.1).

### Express server lockdown

`server/index.js` — `app.listen(PORT, '127.0.0.1', ...)` so the brain API is reachable only via nginx's reverse proxy on 443 (already configured to `proxy_pass http://127.0.0.1:3000`). Before: `0.0.0.0:3000` — anyone could hit the brain plaintext on port 3000, bypassing the HTTPS cert. After: external `Connection refused`, all traffic forced through `https://brain.beliczki.hu`.

### Qdrant snapshot backup (cron + Drive upload + retention)

New `cron/qdrant-backup.js` — daily 03:00 UTC: triggers `POST /collections/thoughts/snapshots` → downloads via HTTP GET → saves to `/root/customBrain/backups/<snapshot>.snapshot` → uploads to Google Drive `customBrain Backups/` (auto-created sibling of the vault folder, NOT inside it — Obsidian must not see `.snapshot` files) → rotates: **local count-based** (keep last 3, immediate-recovery safety net) and **Drive age-based** (delete anything older than 14 days). Tunables (`LOCAL_KEEP`, `DRIVE_KEEP_DAYS`, `DRIVE_BACKUPS_FOLDER`) at the top of the file. Age-based on Drive because count-based would mean 365 backups/year accumulating; 14 days is enough horizon to notice + restore a regression. After successful download the Qdrant-internal snapshot is deleted via `DELETE /collections/thoughts/snapshots/<name>` so the in-container snapshots folder doesn't grow. Crontab entry on Hetzner: `0 3 * * * cd /root/customBrain && /usr/bin/node cron/qdrant-backup.js >> /var/log/brain-backup.log 2>&1`.

New `scripts/restore-from-snapshot.js` — executable restore (Mode A: live restore via Qdrant Recover API, multipart upload + recovery) + Mode B documented in script comments (cold disaster recovery from Docker volume when Qdrant itself is gone). Backup that can't be restored isn't a backup; both paths needed to be in-repo before the cron was considered done.

First real backup ran on deploy: 233 thoughts → 20.8 MB snapshot, uploaded to Drive `customBrain Backups/` (folder auto-created), 5.9s end-to-end.

### Why these three together

All three are gates for P13 (sharing customBrain). Without lockdown, anyone owns the brain data; without backups, one disk failure deletes 2 months of captures and the consolidation history (Western-order canonicals, frontmatter migration, etc.) is unrecoverable. HTTPS was already done (cert valid 89 days, ECDSA, auto-renew). Roadmap review's P0 is now fully shipped.

### Deploy notes

Standard mandatory pattern per `feedback_hetzner_restart.md`: `pm2 stop all && fuser -k 3000/tcp` BEFORE `pm2 start`. Note: `pm2 start all` only starts MODULES (e.g. `pm2-logrotate`), not stopped apps — use `pm2 restart all` or explicit names to bring custombrain back. Burned us once during this deploy.

## 0.13.0 — 2026-05-16

**Obsidian-native YAML frontmatter for People + Project metadata.** The custom `alias: X` / `email: X` body-line convention is replaced by standard Obsidian Properties — `aliases:` array and `email:` scalar / `emails:` array — written into the `---…---` frontmatter block at the top of each `.md`. Obsidian's Properties UI now manages them natively (the user can add/remove aliases via the panel instead of editing raw text).

### Parser change — `server/drive-context.js`

- New `parseFrontmatter()` handles the subset of YAML Obsidian Properties actually emits: scalar `key: value`, multi-line `key:` + `  - item`, inline `key: [a, b]`.
- `listWithAliases` reads frontmatter first (primary), then falls back to legacy `alias:`/`email:` body lines (so files that haven't been migrated still resolve).
- Wikilink wrappers (`[[…]]`) are kept on raw frontmatter values — only stripped where aliases are *consumed*. That preserves link-shaped fields like `projects: [[Telekom]]` on the project doc side.

### Migration — `scripts/migrate-to-frontmatter.js`

78 .md files rewritten (~70 People + ~7 Projects). **Surgical** rewrite: only the `aliases:` / `email:` / `emails:` blocks inside the frontmatter (and the matching legacy body lines) are touched. Every other frontmatter key — including non-standard ones the parser doesn't even understand (`Product Groups: SZK, HK, …`) and placeholder empty `tags:` keys — is preserved byte-for-byte. Idempotent on re-run; files already in pure-frontmatter form are no-ops.

### Hatás

A `getVaultContext` 100 people / 130 aliases / 42 emails-t tölt be a migráció után (verified live). A capture-pipeline `metadata.js::resolveAliases` változatlanul működik a kibővített alias-map-pel. Obsidian Properties UI most natívan tudja kezelni az aliasokat (lásd ArtAI.md és Me.md).

## 0.12.0 — 2026-05-16

**Alias-aware `writeStubs` + Western-order People canonicals + sub-product fold.** Two-part fix for the recurring duplicate-People-stub regression and the FÉLRETESZEK/BEFCAST garbage-projects issue.

### Root-cause patch — `server/routes/export.js::writeStubs`

A `getVaultContext()` call now precedes the People/Projects sync. Each candidate name is resolved through `aliases` / `projectAliases` (case-insensitive) before the existing-file check — if the resolved form already exists as a canonical filename, the stub is skipped instead of created.

For **projects** the behavior is stricter: `skipAutoCreate: true` is passed, so unknown project names are never auto-created — they emit a `⚠ unknown project:` log line instead. Projects are now strictly user-curated; Haiku can no longer slip a new "project" into the canonical whitelist by mislabelling one capture.

Without this patch the export turned every accent variant Haiku produced (e.g. `Hollósi István`) into a brand-new canonical alongside the existing one (`Istvan Hollosi`), permanently breaking the alias map — both names became filenames and the loop-breaker in `drive-context.js` only handles A↔B circulars.

### People canonicalization — Western order

Earlier consolidation passes had picked Hungarian order (`Hollosi Istvan`) as canonical. Flipped to Western order across the board: `Istvan Hollosi`, `Anna Bodiss`, `Liza Laszlo`, etc. Accented + Hungarian-order forms become aliases. 65+ canonical files renamed/merged, 117 duplicate .md deleted (`187 → 123` People files), 135 Qdrant payloads rewritten.

`scripts/drive-consolidate-people.js` — local one-off; merges aliases + emails + body from each source file into the new canonical, then deletes sources. Idempotent.
`scripts/consolidate-people.js` — extended with the same Western-order map plus project rewrite logic (`FÉLRETESZEK→ERSTE`, `BEFCAST→ERSTE`, sub-product preserved in topics).

### Sub-product fold — FÉLRETESZEK, BEFCAST

`Projects/FÉLRETESZEK.md` and `Projects/BEFCAST.md` deleted. These were never real projects — they're Erste sub-products that slipped past the strict-whitelist rule in a past Haiku run and got auto-canonicalised by the old `writeStubs`. ERSTE.md's project doc already enumerates the sub-products, so Haiku has the hierarchy from `projectDocs`. With the orphans gone and `skipAutoCreate` on projects, the cycle can't restart.

(Qdrant data was already clean — both sub-product names only appeared in `topics`, never in `projects`. No rewrite needed.)

### Hatás

A `writeStubs` patch a `pm2 restart` után aktív, így a következő hourly export már nem fog duplikált People-fájlokat regenerálni. A 0.12.0 utáni Obsidian-vault rebuild igazolta: 233 thought, **0 new people, 0 new projects** stub keletkezett.

## 0.11.0 — 2026-05-01

**Project.md teljes tartalom a Haiku metadata-promptba + strict project-whitelist.** A Haiku-prompt eddig csak a vault projekt-neveinek listáját kapta meg (pl. `"Bizi, Hello Business, ConfAI, Erste, Telekom..."`), a project.md fájlok tartalma eldobódott a `listWithAliases`-ben az `alias:`/`email:` regex match után. Két javítás:

### A) Project documents in context (`server/drive-context.js`, `server/metadata.js`)

- `listWithAliases` opcionális `withDocuments: true` paraméterrel a `.md` teljes tartalmát visszaadja egy `documents: { canonical: text }` mapben.
- `getVaultContext` a Projects-mappára `withDocuments: true`-val hívja, eredménye `projectDocs` mezőként a kontextusban (a People-mappa változatlan — emberekre csak alias + email kell jelenleg).
- `metadata.js` `buildPrompt` új context-blokkja: `## Full project documents — markdown content of each project's .md file ...` Az üres .md-ket kihagyja.

A Haiku így egy meeting transcript besorolásakor látja, hogy pl. a "Hello Business" project Telekom B2B SMB digitalizációs chatbot, vagy hogy a "Bizi" ennek belső kódneve. Mind a négy mezőre (title, topics, projects, action_items) hat — gazdagabb context = pontosabb tagging.

Token-becslés: ~27 projekt × ~2-3 KB tartalmanként = ~15-20k extra input token capture-onként, Haiku-window 200k-ban triviális. Költség capture-onként ~$0.02 — évi 200 capture esetén ~$4. A `getVaultContext` 5 perces cache-e mérsékli a Drive-API olvasásokat.

### B) Strict project whitelist (`server/metadata.js`)

A `projects` szabály explicit utasítja a Haiku-t hogy **soha ne találjon ki új projekt-neveket** kliens / termék / kampány / pénzügyi-év fragmentumokból. Konkrét példa beírva: `"FY26 Erste-Visa Cseperedő kampány"` invalid — a canonical projekt `"Erste"`, a többi (FY26, Visa, Cseperedő, kampány) `topics`-ba kerül. Ha nincs canonical match, az `projects` array üres marad — empty correct, invented wrong.

### Hatás

A változás új capture-eken és minden refresh-en (Gmail, `update_thought_text_with_summary`, manuális) érvényesül. A meglévő thoughtok project-tag-jei nem változnak retroaktívan; ha egy thought project-tag-je rosszul invent-elt nevet tartalmaz, az egy `find_overconnected` + `update_thought` brain-hygiene körrel hozható rendbe.

## 0.10.1 — 2026-05-01

**Title-prompt bővítés: primary project név prefixelése.** A Haiku metadata extract title-szabálya most explicit kéri: ha primary project van azonosítva (és az `projects` arrayben végzi a meglévő szigorú tagging rule szerint), a title prefixelődjön a canonical project névvel és egy em-dash-szel — pl. `"Hello Business — KPI és biztonság"` a `"KPI és biztonság"` helyett. Ha nincs primary project, a title változatlan marad (nincs felesleges prefix amikor nincs projekt).

A változás akkor érvényesül, ha valami refresh-eli a thoughtot — új capture, Gmail thread-update, vagy a coworker-loop `update_thought_text_with_summary`-zése. A meglévő thoughtok címei nem változnak retroaktívan.

`server/metadata.js:56` egyetlen sor változás. Nincs új mező, nincs új tool, nincs payload-shift.

## 0.10.0 — 2026-05-01

**Skill-driven coworker loop replaces inline auto-summary.** The 0.9.0 inline preprocessor put the summary-generation hot path on the server, which meant every long capture and every Gmail thread refresh paid Anthropic API calls against the server's `ANTHROPIC_API_KEY`. Switched to a coworker-loop pattern: the server only exposes the read/write endpoints; the actual summary generation runs in a Claude Code session via a dedicated skill, which puts the inference cost on the user's subscription rather than the API key.

### Behaviour changes

- **`captureThought` and `refreshCapture` no longer summarize inline.** New long captures land in Qdrant with their raw text — embedding sees only the first ~6000 chars until the coworker loop fills in a summary. The 0.9.0 payload fields `summary_generated_at` and `original_text_length` are gone.
- **`server/auto-summary.js` deleted.** All 0.9.0 inline-preprocessor logic removed.
- **`scripts/backfill-summaries.js` deleted.** The skill (`/summarize-long-thoughts`) replaces it — repeatable, on-demand, subscription-billed.

### New MCP tools

Both registered in `server/mcp.js` AND `server/mcp-stdio.js` (per CLAUDE.md duplication rule). Both also exposed as HTTP routes for non-MCP callers.

- **`list_thoughts_needing_summary({ limit })`** — returns thoughts where `text.length > 6000` AND (no summary yet OR `summary_appended_at < updated_at`). Sorted oldest-summary-first for fair loop progress. Returns full text per thought so the coworker doesn't need a follow-up fetch. HTTP: `GET /thoughts/needing-summary?limit=N`.
- **`update_thought_text_with_summary({ thought_id, summary_text })`** — strips any existing summary block (regex on `^(# .+\n\n)?## Summary\n[\s\S]*?\n---\n+`), prepends a fresh block, hoists the first `# Title` line above. Sets `has_auto_summary: true`, `summary_appended_at`, `summary_source: 'coworker'`. Idempotent. HTTP: `POST /thoughts/:id/set-summary`.

### Stale-detection design

The summary block stays in place across `refreshCapture` calls — we do NOT strip it on every Gmail thread refresh. A summary becomes "stale" when `summary_appended_at < updated_at`; the list tool surfaces these and the coworker overwrites them on the next pass. This avoids burning a subscription call on every Gmail thread refresh (a frequently-touched thread would otherwise trigger many extra Haiku-equivalent generations per day).

### What kept from 0.9.0

- **`MAX_TRANSCRIPT_CHARS = 180000`** — Fireflies cap stays raised. ~3-hour meetings now capture cleanly; the coworker loop summarizes them on the next pass.
- **`scripts/backfill-fireflies-transcripts.js`** — kept as a one-off data-migration tool (re-fetches the full transcript for thoughts truncated by the old 30k slice). No LLM in this script — pure Fireflies API + Qdrant. Run on Hetzner once, then the coworker loop catches up.
- **`server/qdrant.js` cleanup** — `getById` now spreads the full payload (was projecting a fixed subset, dropping `has_auto_summary`, `refresh_count`); `scrollFilteredRaw(filter, limit)` for raw-payload scrolls. Both stay.

### New skill

`~/.claude/skills/summarize-long-thoughts/SKILL.md` (global, user-invocable as `/summarize-long-thoughts`). Workflow: list → for each (in-session inference using the prompt template lifted 1:1 from the deleted `auto-summary.js`) → set → repeat until empty. Designed to be wrappable in `/loop` for periodic execution.

### Deploy + first run on Hetzner

1. `git pull` on the server.
2. `pm2 stop all && fuser -k 3000/tcp` (per `feedback_hetzner_restart.md`).
3. `pm2 start all`.
4. (Optional, once) `node scripts/backfill-fireflies-transcripts.js --dry-run` then live — re-fetches Fireflies transcripts truncated by the old 30k slice. Refresh now leaves text untouched of summary logic; the coworker pass next will summarize.
5. Locally: `/summarize-long-thoughts` — runs the loop until the brain is caught up.

## 0.9.0 — 2026-04-28 (superseded by 0.10.0)

**Auto-summary preprocessor + Fireflies slice cap raised to 180k.** Long thoughts (Fireflies meetings, long Gmail threads, hand-pasted notes) silently lost their tail to the Gemini embedding window — `embedding-001` caps at 2048 tokens (~6000 chars HU/EN mixed), so anything beyond that was unreachable via semantic search even though it sat in the payload. The Fireflies webhook compounded this by hard-slicing the transcript at 30000 chars before storage; a ~90-minute meeting often hit that cap and lost its closing topics entirely (reported regression: a libikóka-question on a recent Hiflylabs sync was nowhere to be found in brain).

### Capture-pipeline change

- `server/auto-summary.js` (new) — `prepareTextForCapture(text, { priorAutoSummary })`: if `text.length > AUTO_SUMMARY_THRESHOLD` (default 6000) and the input isn't already wrapped, asks Haiku for a chronological summary (default 5000-char target, hard-capped at 5500), then prepends `## Summary\n<summary>\n\n---\n\n<original>` to the text. The first `# Heading` line, if present (Fireflies convention), is hoisted above the summary block.
- `server/routes/capture.js` — both `captureThought` and `refreshCapture` now run text through the preprocessor before embedding + Haiku metadata extraction. Embedding therefore sees the summary first, covering the full content; metadata extract (which only reads the first 5000 chars) gets a clean, dense view. New payload fields: `has_auto_summary: true`, `summary_generated_at`, `original_text_length`. `refreshCapture` passes `priorAutoSummary` so we don't re-summarize an already-wrapped point on every Gmail thread refresh.
- `server/qdrant.js` — `getById` now spreads the full payload (was projecting only a fixed subset, dropping `has_auto_summary`, `refresh_count`, etc.). New `scrollFilteredRaw(filter, limit)` for backfill scripts that need the full payload.

### Slice cap

- `server/routes/fireflies-webhook.js` — `MAX_TRANSCRIPT_CHARS`: 30000 → 180000 (~3-hour meeting). The auto-summary handles the embedding-window problem, so the cap exists only as a sanity bound against pathologically large payloads.

### Backfill scripts

- `scripts/backfill-fireflies-transcripts.js` (new) — re-fetches every `source: 'fireflies'` thought whose stored text length is ≥29000 (likely truncated by the old slice), calls Fireflies API for the full transcript, and `refreshCapture`s in place. Refresh runs the auto-summary preprocessor, so a successful refresh both restores the lost tail AND adds the summary prefix. `--dry-run` supported. Idempotent.
- `scripts/backfill-summaries.js` (new) — for every existing Qdrant point with `text.length > 6000` and no `has_auto_summary`, runs the preprocessor and `refreshCapture`s. `--dry-run` supported. Idempotent. Run AFTER the Fireflies refetch so summaries reflect the full restored content.

### Operational order on Hetzner

1. Deploy code + bump.
2. `node scripts/backfill-fireflies-transcripts.js --dry-run` → review delta sizes → run for real.
3. `node scripts/backfill-summaries.js --dry-run` → review candidate list → run for real.
4. `rebuild_obsidian_vault` (MCP) or wait for the hourly cron — Obsidian Related-thoughts links recompute from the now-better vectors.

### Tunables (env vars on the server)

- `AUTO_SUMMARY_THRESHOLD` — default 6000. Anything longer gets a summary prefix.
- `AUTO_SUMMARY_TARGET` — default 5000. Soft target the prompt asks Haiku for; hard cap is 5500.

## 0.8.1 — 2026-04-22

**Version tag in the UI header.** `client/src/App.jsx` imports the version from `client/package.json` (Vite's native JSON import) and renders `v<VERSION>` as a small secondary-grey pill next to the `customBrain` title. Visible only after login; the login screen still shows just the title. Purely cosmetic — no behaviour change, useful for spotting whether a deploy actually rolled.

## 0.8.0 — 2026-04-22

**Drive export preserves thought timestamps.** `server/routes/export.js` now passes `createdTime` and `modifiedTime` on `drive.files.create` for each thought `.md` — `createdTime` = `thought.created_at`, `modifiedTime` = `thought.updated_at || thought.created_at`. Files on Drive now sort by when the thought was captured (or last refreshed for Gmail threads), not by when the export cron last ran. Obsidian's own sort is unaffected (it reads `captured_at` frontmatter), so this is a Drive-UI-only improvement. People/Projects stub files are untouched — they aggregate across thoughts, so a single capture date doesn't apply.

Also: CLAUDE.md caught up with already-shipped code — added the `find_overconnected` / `suggest_metadata_fix` / `update_thought` brain-hygiene MCP trio, plus `PATCH /thoughts/:id` and `POST /fireflies-webhook` (HMAC, not Bearer) to the HTTP API table.

## 0.7.0 — 2026-04-18

**Gmail thread refresh + outbound auto-capture via history API.** Replaces the O(N) `label:brain -label:brain/captured` list query with an O(changes-since-last-tick) history walk. Fixes the reported bug: new messages on an already-captured thread never made it into brain because `brain/captured` excluded the thread from every subsequent tick.

### Why the old design was a dead-end

Old `cron/gmail-intake.js` filtered out threads already tagged `brain/captured`. Once a thread's first message was captured, later replies were invisible to the cron — even though Obsidian still needed them. At ~100 threads this was annoying; at 1000+ threads it would have been unbearable (the list grows monotonically with time).

### New architecture

- **Watermark file** `state/gmail-watermark.json` stores the last processed Gmail `historyId`. Added `state/` to `.gitignore`.
- **Per-tick diff**: `gmail.users.history.list({ startHistoryId, historyTypes: ['messageAdded', 'labelAdded'] })` returns only threads that changed since the watermark. Paginates, advances watermark at end.
- **Bootstrap fallback**: if the watermark is missing (first run) OR Gmail returns 404 (watermark older than Gmail's ~7-day history retention), fall back to a one-time `label:brain` scan and reset the watermark from `users.getProfile.historyId`.
- **Per-thread classification** in `processThread()`:
  - Thread has `brain` label AND existing capture exists → compare `latestInternalDate` vs stored `last_internal_date`; if newer, call `refreshCapture(existing.id, newText)` (atomic in-place replace preserving id, source, source_id, created_at).
  - Thread has `brain` label AND no existing capture → `captureThought(...)` as before.
  - Thread has no `brain` label → scan for outbound message (SENT label + recipient in vault's `peopleEmails`). If match: auto-apply `brain` label, capture, record `auto_labeled_via: outbound:<canonical>`. Otherwise ignore.
- **Label meaning shift**: `brain/captured` is now just a UI marker (Gmail sidebar "yes I saw this"), NOT a filter gate. Threads stay in the candidate pool forever; the `last_internal_date` comparison decides refresh.

### Infrastructure changes

- `server/qdrant.js` — `upsertPoint(vector, payload, id = null)` now accepts optional id (for atomic refresh); `findBySourceIdRaw(source, sourceId)` returns the full payload (scrollFiltered mapper dropped fields we now need like `last_internal_date`, `refresh_count`).
- `server/routes/capture.js` — `captureThought` gained `extraPayload` option (merged into Qdrant payload); new `refreshCapture(id, newText, { extraPayload })` export — embeds + re-extracts metadata + upserts to the SAME point id, preserving source/source_id/created_at and incrementing `refresh_count`. **Manual P10 curation can be lost on refresh** — add a `metadata_verified` flag later if that proves to be a problem in practice.
- `server/drive-context.js` — `listWithAliases()` now also parses `email: <addr>[,<addr>...]` lines from People/<Name>.md files, returns `{ names, aliases, emails }`. `getVaultContext()` exposes `peopleEmails` (email → canonical name map). Used by the outbound-match check.

### Migration

- `scripts/backfill-gmail-thread-metadata.js` — one-off, dry-run default. Iterates all `source=gmail` points, sets `thread_id = source_id` and `last_internal_date = Date.parse(created_at)` as a conservative lower bound (the original capture time is always ≤ the newest message's internalDate at that moment, so a real new reply will still trigger a refresh). Idempotent (skips points with `thread_id` already set). Required once before the new cron runs on a pre-0.7.0 brain, otherwise every gmail thread would refresh on the first history tick that touches it.

### User-side setup (post-deploy)

- Add `email: foo@bar.com` lines to People/<Name>.md for anyone whose outbound replies from you should auto-capture. Comma-separated supported. No local config — Drive is the source of truth.

### Known non-goals

- No reaction/emoji-only filter (yet). If you send "👍" to a known brain person, that outbound event auto-labels the thread. Fine for now — the body cleaner tolerates low-signal text. Revisit if noise shows up.
- No cross-check between multiple brain accounts / shared threads. Single-user system.

## 0.6.2 — 2026-04-20

Fireflies `participants` normalization. Two observed issues in one fix:

1. **Mixed delimiters** — participants line in captured text had `,` (no space) for one segment then `, ` (with space) for another, breaking Obsidian's auto-wrap on emails.
2. **Duplicated emails** — every participant appeared twice in the list.

**Root cause.** Fireflies' GraphQL `participants` field mixes shapes: one element is sometimes a comma-joined string of all organizer+attendee emails, plus additional elements for each attendee individually. Our `.join(', ')` over that produced `"joined-string, individual1, individual2, ..."` — all emails appearing both inside the joined string AND as standalone elements.

**Forward fix**: new `normalizeParticipants()` helper in `agent/tools/fireflies.js::shapeTranscript`. Handles any shape Fireflies returns — array, string, or mixed. Splits on commas/semicolons, trims, dedupes, returns clean array. All future Fireflies captures (webhook + backfill + MCP tool) get normalized emails.

**Backward correction**: `scripts/fix-fireflies-participants.js`. Scans existing `source='fireflies'` captures, rewrites ONLY the `Participants:` line of each text where the issue is detected. Dry-run default; `--apply` commits via direct `updatePayload({text})`. Embeddings are NOT re-generated — cosmetic whitespace/dedup has negligible effect on cosine similarity, and re-embedding would cost far more than it saves.

## 0.6.1 — 2026-04-20

Race-condition fix in the Fireflies webhook path. First observed 2026-04-20: `B2B Digitális Tudakozó - heti sync` meeting captured twice (points `9a36e339-...` and `f8761469-...`, both `source_id: "01KPFY7N7K9TCKBF67S5JDNTWY"`, 80 seconds apart).

**Root cause.** Our handler held the HTTP connection open for 30-90 s while fetching the transcript (up to 3× 30s retries), then embedding, then Haiku metadata. Fireflies' webhook retry timeout is shorter than that window, so it re-fired the same `meeting_id`. Both fires passed `findBySourceId` (neither had upserted yet), both ran the full pipeline, both wrote separate points.

**Fix.** Module-scoped `inFlight = new Map<source_id, timestamp>` in `server/routes/fireflies-webhook.js`. When a webhook arrives:

1. If the `meeting_id` is already in `inFlight` → respond `200 {in_flight: true}` immediately and drop out. Fireflies stops retrying; no duplicate work.
2. Otherwise: call `findBySourceId` as before. If a point already exists (late retry from a truly-completed earlier fire), respond `200 duplicate`.
3. If both checks pass, set the `inFlight` entry, do the slow work, clean up in `finally` regardless of success/error.

Single pm2 instance → in-memory Map is sufficient. At scale beyond one process we'd move to a shared lock (Redis, Postgres advisory lock, etc.).

One-off cleanup: deleted the `f8761469-...` duplicate point; kept `9a36e339-...` (the original, captured 80s earlier).

## 0.6.0 — 2026-04-19

**P1d shipped: Semantic autolinks in Obsidian export.** Ships the third of the four TODO-STEAL-4-MEMMOLT items (`11e3aa53-...`).

### The problem this fixes

The body-level `## Related thoughts` section in every exported `.md` used to list every other thought sharing ANY person / project / topic via `buildLinkIndex()` + `buildLinksSection()`. A note tagged `[Proficio, Messaging matrix, Bizi]` would backlink to every thought touching any of those three — easily 40+ "related" entries, most of them spurious. The Obsidian graph view became a hairball of false edges.

### The fix

- New `server/qdrant.js::getAllWithVectors()` — fetches all points with both payload and vectors in one pass (vs the previous payload-only scroll).
- `server/routes/export.js` now switches to `getAllWithVectors()`, computes **in-memory cosine similarity** per thought against all others, and emits only the top-N neighbors above a threshold as the Related section.
- Tunable constants at the top of `export.js`:
  - `RELATED_MIN_SCORE = 0.75` — minimum cosine. Below → edge dropped.
  - `RELATED_MAX = 3` — cap per thought.
- If no neighbors qualify, the section is omitted entirely (no empty header).
- Each link gets a small `*(score%)*` trailing marker so you can see WHY the edge is there when you open the .md.

### Dead code removed

- `buildLinkIndex()` — no longer needed.
- `buildLinksSection()` replaced with `semanticNeighbors()` + new `buildLinksSection()` signature.

### Effects to expect on next rebuild

- Obsidian graph edges drop ~80% — only genuinely similar thoughts link to each other.
- `slash-loop-projekt-health-check` (the user's pain point): 45+ related thoughts → likely 2-3 real matches (other project-health or monitoring notes).
- `agent-önbizalom-csapda` (the P10 pilot target): even with its 8 project tags, semantic neighbors are whatever's actually similar in meaning, not "anything touching those 8 projects".

### Performance

At 118 thoughts, 118 × 117 cosine ops over 3072-dim vectors ≈ 43M multiplies ≈ 1–2 sec extra at export time. Linear in `N²`; revisit if the brain hits ~1000 thoughts and export starts exceeding ~30 sec. The `scripts/eval-strict-prompt.js` pattern is available for future A/B if threshold tuning is needed.

### ROADMAP status

- **P1d** → ~~DONE~~ (2026-04-19, v0.6.0)
- Remaining TODO-STEAL-4-MEMMOLT items: P5a (hot.md), P7e (index.md), P8 (RRF hybrid search).

## 0.5.4 — 2026-04-19

Alias parser defense — matches how users actually write aliases in People/Projects markdown files.

- **Comma-separated alias values supported.** `alias: foo, bar, baz` now expands to three separate alias entries instead of being stored as a single-key string. Real-world case: `Projects/Bizi.md` had `alias: B2B asszisztens, Dasszisztens, B2B digitális tudakozó` — previously stored under one malformed key, none of the aliases resolved. Now they all resolve correctly.
- **Circular alias loop detection + auto-break.** When `A → B` and `B → A` both exist in the map, the parser breaks the loop deterministically. Rule: if one name is a real filename in the folder and the other isn't, the filename wins. Otherwise, alphabetical tie-break. Warns to the log. Real-world case: `People/Me.md` and `People/Beliczki Róbert.md` both existed and cross-referenced each other; `Me → Beliczki Róbert` silently won, breaking the pilot dry-run. User cleanup deleted the duplicate file; this patch prevents the recurrence from config mistakes.
- **Self-aliases skipped.** If a file declares `alias: <same-as-filename>`, silently ignored.

## 0.5.3 — 2026-04-19

Three fixes from the first batch-hygiene dry-run. All three were **caught in dry-run before any Qdrant writes** — the architecture worked as designed.

- **Alias resolution on `suggestCleanedMetadata` output.** Haiku sometimes returned canonical-aliases as-is (e.g., `Beliczki Róbert` instead of `Me`). `suggestCleanedMetadata` now runs `resolveAliases` on the `proposed.people` and `proposed.projects` arrays before returning, same treatment `extractMetadata` gets. Prevents duplicates like `Me` + `Beliczki Róbert` surviving side-by-side after a pilot apply.
- **Grep-verify EVERY person removal.** The previous heuristic only grep-checked when Haiku's reason literally said "not mentioned" / "nem szerepel". But Haiku's phrasing varied ("appears to be erroneous", "not actively mentioned", etc.) and real attendees were dropped. New rule in `scripts/batch-hygiene.js`: for every person in the original `people` array that Haiku proposes to drop, search the text — if the name appears, keep the person regardless of Haiku's reason. Cost: tolerate an attendee who didn't speak. Benefit: no silent participant drops.
- **Revert topics wholesale on HU→EN flip.** Previously the post-processor detected the flip and logged a note but left the English topics in place. Now: if the original had ≥3 Hungarian topics and the proposal has <50% Hungarian, the full topic replacement is rejected — original topics kept verbatim. User can tune manually. Auto-translating + auto-pruning simultaneously compounded errors; stop doing both.

Effect on the next dry-run: "Beliczki Róbert" should no longer appear as a new person. `Varfi Tamas` and similar grep-verifiable attendees won't drop. Topic-heavy Hungarian notes will see their topics preserved rather than re-imagined in English.

## 0.5.2 — 2026-04-19

Post-pilot consolidation. Pilot (10 candidates, all applied) surfaced two systemic gaps and one clear need for batch processing. Shipping all three at once.

### 0.5.1 content — Project aliases

- `server/drive-context.js`: `listPeopleWithAliases` generalized to `listWithAliases(drive, folderId)`; now called for both People/ and Projects/ folders. Vault context shape adds `projectAliases` (alias → canonical map, same as existing `aliases` for people).
- `server/metadata.js`:
  - `buildPrompt` — injects project aliases block into the Haiku prompt, same pattern as name aliases.
  - `resolveAliases` — generalized to work for any name/alias list.
  - `extractMetadata` — also runs alias resolution on the `projects` array before returning.
  - `suggestCleanedMetadata` — passes project aliases into the review prompt.
- User workflow (on Drive): add an `alias: <external name>` line inside `Projects/<Name>.md` for any project with public/client-facing names. Example: `Projects/Bizi.md` can list `alias: B2B Asszisztens`, `alias: B2B Digitális Tudakozó`, `alias: dasszisztens.telekom.hu`. Propagates to Haiku within the 5-min vault cache.

### 0.5.2 content — Language preservation + pilot-lesson hardening in `suggestCleanedMetadata`

- Explicit LANGUAGE RULE in the prompt. Hungarian thoughts (detected via Hungarian-specific characters in title/text) get a hard instruction: "Your proposed title and topics MUST be in Hungarian. DO NOT translate." Fixes the HU→EN flip we hit on every pilot candidate.
- People guidance rewritten: attendees are kept regardless of who actively spoke (matches the locked pilot convention). "Before claiming a person is not mentioned, search the text for the name. If found, the person stays regardless of role." Addresses the candidate-7 Barta Attila regression.
- `Me` guidance: keep on self-reflections or when the user was a meeting participant. Stops the silent `Me` strip on self-authored notes.

### New — `scripts/batch-hygiene.js`

Scales the pilot workflow to the remaining thoughts without per-thought manual review for the common cases.

- Iterates `find_overconnected` (defaults: `project_count ≥ 4` OR `hub_score ≥ 15`, configurable via `--min-projects` / `--min-hub` / `--limit`).
- Per thought: calls `suggestCleanedMetadata`, then runs deterministic post-processors encoding the pilot conventions:
  1. Preserve Hungarian title if original was Hungarian
  2. Restore `Me` if user originally tagged themselves
  3. Verify "not mentioned" person claims by grep-on-text; reject the drop if name appears in the text
  4. Flag HU→EN topic flip for manual review (doesn't auto-restore — needs human)
  5. Strip umbrella projects (Telekom, ERSTE, Erste, Proficio) when a product project (Bizi, ConfAI, Art AI, Messaging matrix, Országtuning RMT, CoMind) is co-tagged
- Emits `brain-hygiene-batch-YYYY-MM-DD.md` with per-thought diffs, post-processor notes, and Haiku reasoning.
- **Dry-run by default.** Pass `--apply` after reviewing the report to commit via `updateThought`.

Usage:
```
node scripts/batch-hygiene.js                # dry-run all candidates ≥ threshold
node scripts/batch-hygiene.js --limit 20     # dry-run first 20
node scripts/batch-hygiene.js --apply        # commit after review
```

### Cross-ref

- Pilot audit trail: brain thought `dcd3da9b-ff1b-4439-9976-8184a8a174cd` (marker `BRAIN-HYGIENE-PILOT-01`) — locked conventions.
- Pilot failure-mode source: brain thought `3e7538f2-2903-4dcd-ae76-d6734b6e4108` — the original "Agent önbizalom-csapda" note that was candidate 1.

## 0.5.0 — 2026-04-19

**P10: Brain Connection Hygiene** — interactive metadata curation. Problem: thoughts were over-tagged with projects they only mentioned in passing, making hubs of notes that connect to everything in Obsidian's graph. Example: `agent-önbizalom-csapda` had 8 project tags because it used them as examples of failure modes; every thought about any of those 8 projects backlinked to it.

Three new MCP tools + a tightened capture prompt.

- `find_overconnected` MCP tool — scans active thoughts and surfaces over-taggers, sorted by hub_score (sum of reachable thoughts via shared projects/people). Defaults: `project_count >= 5` OR `hub_score >= 20`, all tunable. Read-only.
- `suggest_metadata_fix` MCP tool — given a thought id, Haiku classifies each tagged project as `primary|example|context`, proposes a tighter `{people, projects, topics, title}`, and returns the diff with reasoning. Does NOT apply — review loop is Claude Desktop + user approval.
- `update_thought` MCP tool + `PATCH /thoughts/:id` HTTP route — applies a partial metadata update to a thought in Qdrant. Allowed fields: `people, projects, topics, title, action_items`. Text, source, source_id, created_at, and status stay immutable via this path. Obsidian `.md` regenerates on the next hourly export cron.
- `server/metadata.js` `buildPrompt` rewrite — projects rule now explicit: "only projects the thought is PRIMARILY ABOUT; not examples, comparisons, background, inspiration". Most thoughts should have 0–2 projects. Vault-project hint softened from "if relevant" to "do not force a match when mentioned in passing".
- `scripts/eval-strict-prompt.js` — read-only eval harness. Finds the N worst over-taggers in the brain today, re-runs extractMetadata with the new prompt, prints old-vs-new project diff. Use before relying on the prompt change for daily captures.
- New `server/brain-hygiene.js` module — pure helpers for the hygiene heuristics, no I/O, easy to test.
- New `server/qdrant.js` helpers: `getById(id)` (retrieve single point by UUID) and `getConnectionStats()` (per-thought + reverse-indexed project/person/topic counts).

Use pattern (from Claude Desktop): `find_overconnected` → pick a candidate → `suggest_metadata_fix` → review diff → `update_thought` with approved values. Wait for the hourly `cron/export.js` — Obsidian "Linked Mentions" count drops for the fixed thought.

Pilot scope per plan: 5–10 worst offenders walked interactively, NOT a full sweep. Broaden only if pilot validates.

Cross-ref: brain thought `3e7538f2-2903-4dcd-ae76-d6734b6e4108` (Agent önbizalom-csapda) documents the failure mode this release addresses and is the Phase 4 pilot target.

## 0.4.1 — 2026-04-19

Patch roll-up. All data-integrity fixes surfaced while bringing meeting + brain workflows into daily use. No new features.

- **Fireflies backfill support** — `scripts/backfill-fireflies.js` pulls transcripts from Fireflies since a date (default: last 90 days), dedup'd by meeting id. Idempotent with the live webhook path. First run imported 48 real meetings from Feb–Apr 2026.
- **Fireflies duration + date fields** — `agent/tools/fireflies.js` was dividing `duration` by 60 under the wrong assumption it was seconds. Fireflies returns duration in **minutes** directly; every meeting was reading as 0–2 min. Also converts `date` (Unix ms) to ISO string for downstream display.
- **checkContradiction prompt rewrite** — original prompt asked "do these contradict?" and Haiku correctly answered "different" which our code archived. Recurring meetings (weekly syncs, biweekly statuses) hit this every time. New prompt defaults to FALSE, requires LOGICAL contradiction (mutually exclusive claims, reversed decisions, explicit corrections), not just "different content". Covers the recurring-meeting case with an explicit NOT-a-contradiction list.
- **`scripts/unarchive-fireflies.js`** — one-off recovery script for the 13 fireflies captures wrongly archived during the first backfill run. Restored all 13 to `active`. Scoped to `source='fireflies' + status='archived'` — safe because two different meeting events are never a true logical contradiction.
- **Chrome extension search uses content, not tab title** — `extension/popup.js` was embedding only `document.title` (polluted with "(19) Defileo 🎭 on X: ... / X" and similar noise). Now concatenates title + og:description + first 800 chars of extracted content, capped at 1500 chars. Distinguishes 401 from "no matches" in the UI, shows cosine score % per related-thought.
- **Gemini video summary — architectural cleanup** — `fetchVideoSummary` moved OUT of `getYoutubeLikes` (which was calling Gemini for every liked video including music that would be filtered). Callers (cron + backfill) now call Gemini only for items they're actually keeping. Plus 3-min AbortSignal timeout to catch hung Gemini calls. MCP `get_youtube_likes` tool surface unchanged.

## 0.4.0 — 2026-04-18

New capability: **YouTube captures now include full video summaries via Gemini multimodal**, not just title + description. Behavior change — Haiku metadata extraction and semantic search now operate on dense signal from the actual video content.

- `agent/tools/youtube-gemini.js` — new. Calls Gemini 2.5 Flash with a YouTube URL fileData part, returns structured markdown: `## Summary / ## Key ideas / ## Action items / ## Frameworks, models, concepts / ## Speakers`. Language-adaptive (matches video language). Returns `__NO_CONTENT__` for music/entertainment/no-substance.
- `agent/tools/youtube.js` — replaces the broken `captions.list` / `captions.download` path (which returned 403 for third-party videos) with `fetchVideoSummary()`. Also removes the short-lived `youtube-transcript` dep (blocked from datacenter IPs by YouTube anti-bot).
- `cron/youtube-intake.js` — `buildText` now uses Gemini's structured summary as the primary body, with the original YouTube description demoted to a small footer.
- `scripts/backfill-youtube-summaries.js` — new one-off backfill for existing `source='youtube'` captures (pre-Gemini). Pulls likes over the last year, matches by title, deletes each stale capture, re-captures via the normal pipeline so old entries get summaries + fresh embeddings.
- Cost: ~$0.01–0.02 per captured video (Gemini 2.5 Flash). Latency: ~2 min for a 45-min video. Both trivial at current single-user volume.

## 0.3.2 — 2026-04-18

- YouTube intake filters by `categoryId`. Default skip: `10` (Music). Override via `YOUTUBE_SKIP_CATEGORIES` env var (comma-separated). Fixes the case where liked music videos flooded the brain — they're in the likes playlist but aren't content the user wants to remember.
- YouTube tool surfaces `category_id` on each entry for the cron to filter.
- Per-run log now shows `captured / skipped / filtered / failed` so filtered items are visible.

## 0.3.1 — 2026-04-18

Deploy-time fixes surfaced while bringing 0.3.0 live on Hetzner. No new features.

- Cron scripts load `server/.env` via script-relative path (ESM imports are hoisted, so the default `dotenv/config` pattern in a cron file was running AFTER dependent modules — they saw undefined env vars).
- Qdrant client default URL changed from `qdrant:6333` (docker-compose internal) to `localhost:6333` (host-reachable), matching `scripts/init-collection.js`.
- Service-account path now resolves relative to the module file, with env-var override handling both absolute and relative values.
- `get-drive-token.js` loads `client_id`/`client_secret` from env when `client_secret.json` isn't present; dotenv path made script-relative.
- OAuth2 scope: `gmail.readonly` → `gmail.modify` (required for label create + thread modify in the Gmail intake cron).
- Gmail `extractBody` now preserves paragraph boundaries from HTML and plain text so downstream dedup can split on blank lines.
- Gmail cleaner switched to thread-aware paragraph dedup: accepts array of message bodies oldest→newest, drops each unique paragraph once across the whole thread (kills the N² reply-chain explosion). Real test: 817k chars → 5k chars, zero unique content lost.
- Fireflies webhook: switched from `?secret=` query-param check to standard GitHub-style HMAC-SHA256 verification via `x-hub-signature` header. Body field `meeting_id` (snake_case, not camelCase). Test events (`event: "test"`) short-circuit with 200.
- `CLAUDE.md` notes: versioning rule with bump-suggestion protocol, "no local environment — deploy-tested only" section, SSH access to Hetzner with verification etiquette.

## 0.3.0 — 2026-04-18

Auto-intake: remove the manual approval gate from three capture paths so volume goes up without extra effort.

- **Fireflies webhook** (`POST /fireflies-webhook`) — transcripts auto-capture when meetings finish.
- **YouTube likes cron** — every 30 min, new liked videos auto-capture.
- **Gmail label cron** — every 10 min, emails tagged `brain` auto-capture; `brain/captured` label closes the loop.
- **Gmail body cleaner** (`agent/tools/gmail-clean.js`) — two-stage regex + Haiku strip of legal footers, confidentiality notices, signatures, quoted-reply duplicates (HU + EN). `__NO_CONTENT__` path tags `brain/empty` instead of capturing.
- **Shared dedup** — `source` + `source_id` payload + `findBySourceId` early-return in `captureThought`. Idempotent across webhook retries and cron re-runs.
- **Qdrant payload indexes** on `source`, `source_id` via idempotent `npm run init`.

## 0.2.x — pre-history

Core brain, MCP tools (brain + agent), React UI, Obsidian export, Chrome extension, Hetzner deploy, People alias resolution, conflict detection (P1b), time decay (P1a). See `ROADMAP.md` "What's Built" and session logs.

## 0.1.x — pre-history

Initial build: Qdrant + Gemini + Haiku + Express one-backend-two-interfaces scaffold.
