# Wikipedia Learning — Technical Specification

**Status:** Agreed MVP architecture; implementation and AI feasibility validation pending.
**Working name:** Wikipedia Learning.

## 1. Product and scope

Help readers understand and retain material they encounter on Wikipedia through immediate retrieval practice, cumulative synthesis, and minimal daily spaced repetition. The two connected applications are:

- **Chrome extension:** preserve normal reading, insert AI-assisted passage quizzes, provide feedback, and let users save the knowledge they studied.
- **Web dashboard:** organize saved facts by article, review due knowledge in short sessions, and display progress and streaks.

Facts are the canonical learning content; questions are assessment instruments; articles organize the user experience. Incorporate retrieval practice, corrective feedback, elaborative questions and restrained interleaving. Do not claim measured mastery or scientific validation of this particular app.

MVP is free to use, targets desktop Google Chrome for AI, and provides responsive dashboard review even without local AI. No paid inference, separate model installation, custom Express server or scheduled backend jobs. Chrome-managed model downloads are permitted. Maintain a $0 recurring budget; official Chrome Web Store publication may require a one-time registration fee, subject to approval.

## 2. Stack and repository

| Area                       | Choice                                                                                              |
| -------------------------- | --------------------------------------------------------------------------------------------------- |
| Language / repo            | TypeScript, npm workspaces, Git/GitHub; VS Code + Codex                                             |
| Extension                  | Standard WXT React template, Manifest V3, WXT's Vite build, native DOM extraction, React Shadow DOM |
| Dashboard                  | React, Vite, React Router, Tailwind CSS, shadcn/ui, Lucide; static deployment on Vercel             |
| Server state / persistence | TanStack Query, Supabase JS client, PostgreSQL, SQL migrations, generated TS database types         |
| Authentication             | Supabase Auth + Google OAuth                                                                        |
| AI                         | Chrome Prompt API (Gemini Nano) only; small provider adapter, versioned prompts, Zod                |
| Learning                   | ts-fsrs, deterministic review selection                                                             |
| Verification               | Vitest, Playwright, browser-based eval harness, database/RLS tests                                  |

Suggested layout (create modules as needed, not empty scaffolds):

```text
wiki-learning/
  AGENTS.md
  README.md
  package.json                 # npm workspaces; shared scripts
  package-lock.json
  .gitignore
  apps/
    extension/                 # WXT conventions: entrypoints, components, etc.
    dashboard/                 # Vite SPA
  packages/
    core/                      # schemas, knowledge and learning logic
    ai/                        # providers, prompts, generation workflows
    database/                  # typed queries, auth/client adapters, DB types
  evals/
    src/                       # localhost Vite/React harness
    fixtures/
    results/                   # sanitized benchmark outputs only
  supabase/
    migrations/
    tests/
  docs/
    TECHNICAL_SPEC.md
```

Keep business logic independent of React, AI provider and persistence. Share contracts, not deployment-specific session storage. Use plain TS functions where sufficient. No shared UI package unless duplication warrants it. No Next.js, Redux, ORM, vector DB, RAG framework or orchestrator.

## 3. Extension and reading flow

### 3.1 Extraction and partitioning

Initial supported surface: English Wikipedia article pages (en.wikipedia.org/wiki/…), article namespace only; exclude special pages, edit/history views and non-article elements. Encapsulate extraction for future skins/languages.

1. Allow Wikipedia to render normally. Locate article body, title, wiki/page ID, revision ID, canonical URL and section headings using available page metadata or MediaWiki API for missing identifiers. Do not request article text again just to scrape the displayed content.
2. Extract visible prose paragraphs in DOM order, excluding infoboxes, references, navigation, tables, controls and injected UI. Normalize whitespace; keep meaningful inline text. Create stable per-revision paragraph identifiers and an in-memory ID-to-DOM-element mapping. Prefer the closest section with `data-mw-section-id`; where absent, segment by actual heading boundaries including lead section. Never combine distinct sections/headings.
3. **MVP default:** mark paragraphs quiz-worthy when their trimmed text is at least 40 characters, then group eligible paragraphs in order within each section into deterministic units targeting 500 trimmed characters. Use a 400-character remainder check. Before adding the next paragraph, if the current unit has at least 300 characters and the next paragraph is over 1100 characters, finalize the current unit first. Otherwise append a trailing remainder under 400 characters to the current unit; if the whole eligible section is under 500 characters, use one unit for that section. Do not invoke the LLM partitioning pipeline in the active extension flow.
4. LLM paragraph partitioning, including section-bounded batches, contiguous-ID validation, low-information merging, and one retry on invalid output, is deferred and inactive by default. Preserve its prompt, schema, validator, and eval fixtures for future evaluation before activation.
5. After paragraph eligibility filtering is implemented, insert a lightweight “Generate quiz” control only after the final paragraph of each eligible unit. No placeholder buttons after every paragraph. Mount isolated React/Shadow DOM quiz UI on demand. Prevent duplicate injection, dispose UI and pending work on navigation, keep keyboard and screen-reader access, and never block normal reading.

The active per-paragraph unit flow is deterministic and does not require AI setup. The deferred LLM partitioning pipeline may be asynchronous if it is reactivated later; unsupported AI must not break Wikipedia.

### 3.2 Immediate quiz flow

Clicking a paragraph-unit button generates a quiz from that unit only (article/section labels may clarify context). Adapt question count and selection to information density and semantic complexity; avoid trivial trivia. Default to short quizzes, with more questions for dense passages.

The current extension flow generates a short collection of multiple-choice questions on demand from the selected paragraph unit. Adapt the count to the unit's information density while keeping the default quiz short. Present questions sequentially in the inline Shadow DOM panel. The active prompt profile is MCQ-only and uses the shared grounding, accuracy, clarity, and question-quality rules.

Multiple-choice questions have one correct option and plausible, distinct distractors. Grade them deterministically by option ID. Do not make another model call to grade an answer. The previous mixed multiple-choice and fill-in-the-blank prompt/schema profile is preserved as inactive code for possible later reactivation; it is not used in the active extension flow.

After each answer submission, show whether it was correct, the reference answer, and a short explanation. Show progress through the quiz and a completion state after every question has been answered or explicitly revealed and assessed. Completing the quiz alone neither adds its partition to cumulative testing nor saves it for long-term review.

After completion, the Extension milestone offers **Add to cumulative quiz**, which keeps the validated fact sheet in temporary page-session memory. The Persistence milestone adds **Save for long-term review** and **Do both**. All three actions use the same validated fact-sheet extraction prompt; **Do both** generates the sheet once and routes it to both destinations. A guest may add facts to cumulative memory, but saving for long-term review requires sign-in. If generation or saving fails, explain the failure and allow retry without losing already generated in-memory facts.

Validate generated quiz and fact-sheet output before use: enforce MCQ-only quiz questions and bounded text, valid unique options with exactly one correct option, no duplicate quiz questions, and detailed independently assessable facts grounded in the completed partition. Render model output as text, never HTML. On generation or validation failure, offer inline retry or skip; unsupported AI must not block reading.

### 3.3 Cumulative assessment

Provide a compact article-level **Generate cumulative quiz** action when at least one completed partition's fact sheet has explicitly been added to cumulative memory. Use only those selected fact sheets, including nonconsecutive partitions. Completing a partition or saving it for long-term review does not automatically opt it into cumulative testing. Never include facts from an uncompleted or unselected partition.

Generate cumulative questions on demand from the selected fact sheets using the same long-term-focused question prompt and schema used for the reusable long-term question bank. Emphasize links, causes, mechanisms, and higher-level synthesis rather than repeating every immediate quiz question. Cumulative generation does not save new material, include unselected partitions, or update FSRS. Cumulative fact sheets remain in temporary page-session memory only.

## 4. AI pipelines and knowledge model

### 4.1 Provider

Expose a small typed interface for availability, initialization/download progress, structured generation, cancellation and errors. Implement only Gemini Nano via Chrome's Prompt API. Feature-detect and handle available, downloadable, downloading and unavailable states; explain limitations and show progress/retry. Use a supported document context; prove actual MV3 context and user activation behavior in the first spike (do not assume service-worker availability). Keep privileged auth/database operations separate in the background context.

Bound input/output by supported context budget, use sequential or limited-concurrency generation, dispose sessions, cancel stale requests, and retry malformed results at most once. Supply structured response schemas when supported; parse with Zod and apply domain invariants independently. Never accept invalid output. Prompts receive clearly delimited untrusted content, never tokens, tool permissions or unrelated user data.

Version distinct prompt responsibilities for partitioning, immediate quiz generation, high-fidelity extraction, fact consolidation, cumulative questions, and long-term questions. Combine calls only if evaluation demonstrates comparable quality and latency. No cloud fallback.

### 4.2 Save and extract facts

The **Add to cumulative quiz**, **Save for long-term review**, and **Do both** actions use the same fact-sheet extraction prompt after the partition quiz is completed. Validate one generated fact sheet, then route it according to the selected destination. **Do both** reuses one extraction result for both destinations. Fact sheets used only for cumulative testing remain in page-session memory and are not persisted. The Extension milestone implements **Add to cumulative quiz**; the Persistence milestone wires the authenticated save destinations.

For **Save for long-term review** or **Do both**, after fact extraction:

1. Extract **all significant factual knowledge in original wording**, not merely facts asked by the quiz. Preserve precise dates, names, locations, quantities/units, comparisons, definitions, causal/mechanistic relationships and qualifications (including uncertainty, attribution and exceptions). Do not infer unstated claims, turn contested claims into certainties, copy sentences or summarize away details.
2. Return atomic but self-contained statements, each independently assessable, with references to its supporting paragraph IDs. Preserve relationships within the same fact when splitting would destroy meaning. No literal passage or quoted source text is persisted.
3. Consolidate against existing facts for that user's article. Compare normalized statements for exact duplicates, then use bounded AI-assisted comparisons with relevant existing facts for semantic overlap. Retain stable IDs and memory state for equivalent facts; add genuinely new facts. Keep source provenance. In ambiguous cases avoid destructive merges; show or set aside material conflicts rather than silently overwrite old facts. No automated revision detection/reconciliation.
4. Generate original, self-contained long-term questions using resulting facts. At least one usable question per newly active fact is required for AI-independent dashboard review. Persist a small reusable question bank with explicit assessed fact IDs. Save facts, provenance and questions atomically; report partial failures accurately and allow retry without duplicates. First save creates article collection; never create records merely on a visit. Repeated saves are idempotent.
5. New facts start with fresh FSRS state and are due for review; existing states remain unchanged. Passage quiz completion establishes studied material, not a graded review of every fact.

Example: “The Treaty of Westphalia was signed in 1648 in Münster and Osnabrück and ended the Thirty Years' War, which began in 1618” would yield separate factual statements for treaty year, signing locations, war ended, and war start year. Retain necessary context in each statement.

### 4.3 Question contracts

Use shared Zod discriminated unions, with question type, prompt, canonical answer, explanation and type-specific fields (options/correct option ID for multiple choice). Immediate questions reference source paragraph IDs; review questions reference existing fact IDs. Stable database IDs are assigned by application, not trusted model output. Ensure options valid/unique, answer consistent, references in provided ID set, bounded lengths and supported types. Render as plain text, not HTML.

Questions are independent from fact FSRS state. Generate varied recall and explanatory prompts; prioritize active recall over recognition where suitable. Daily review can generate fresh variants against selected facts when Nano is available, but always use the stored bank if unavailable, slow, or invalid. Keep a bank for every active fact; allow reviewing on mobile without AI. Initial graded review questions should assess one fact each. Multi-fact synthesis is permitted but only updates facts with independently demonstrated recall; otherwise it is ungraded practice. Zod does not guarantee factual or educational accuracy: evaluate and allow discarding misleading items. Persist no user-entered answer text.

## 5. Persistence and authentication

PostgreSQL relational model (logical schema; Codex finalizes SQL types/DDL, constraints and indexes in migrations):

| Table                  | Essential fields / purpose                                                                                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user_articles`      | UUID, owner UUID FK to auth.users, wiki identifier (host/site), Wikipedia page ID, current article title, canonical URL, timestamps; unique (owner, wiki, page ID)                                   |
| `studied_partitions` | UUID, owner, article FK, revision ID, section ID/heading, ordered paragraph references/fingerprint, saved/completion timestamp; unique source partition within article/revision                      |
| `facts`              | UUID, owner, article FK, self-contained original-worded statement, normalized fingerprint, active/conflict status, created/updated timestamps; unique normalized active fact per article             |
| `fact_sources`       | owner, fact FK, studied partition FK, supporting paragraph IDs; unique provenance association; no source text                                                                                        |
| `review_questions`   | UUID, owner, article FK, validated typed question payload (JSONB), creation/prompt version metadata; no original passages                                                                            |
| `question_facts`     | owner, question FK, fact FK; unique association, enforce same article                                                                                                                                |
| `fact_memory`        | fact UUID PK/FK, owner, due timestamp, full state required by pinned ts-fsrs version (difficulty, stability, last review, learning state, counters, etc.), scheduler version and concurrency version |
| `fact_reviews`       | UUID/idempotency key, owner, fact FK, question FK (nullable on deletion), session ID, timestamp (UTC), rating, learner local review date; no raw answer                                              |
| `user_preferences`   | owner PK, IANA timezone, daily fact limit (default 10), optional settings needed for review                                                                                                          |

Use UUIDs, UTC timestamps, JSONB only where shape varies, foreign keys, indexed owner/article and owner/due access, and explicit lifecycle/deletion semantics. Enforce same-owner and same-article relationships with composite constraints or equivalent DB checks, not just UI. Derive article metrics from facts, not a second scheduler. Save only explicit learning data; private completed passage metadata establishes provenance, not a browsing log. Store original Wikipedia text **only in transient memory**, never database, storage or production logs. User can delete saved collections and associated learning history.

Use shared typed data functions with TanStack Query for fetching, mutations, cache invalidation and pagination. No polling or realtime required. Group compound operations into transactions via PostgreSQL functions/RPCs running with caller rights and RLS, with explicit ownership/relationship checks; reject stale review versions, deduplicate retries, update memory and insert review event atomically. Calculate FSRS in TS, persist validated transitions/state; use optimistic concurrency and refresh/retry on conflict. Clear query cache on account changes.

**Google OAuth:** configure a Web OAuth client in Google Cloud Console, authorize Supabase callback, put its client ID/secret in Supabase Auth (not frontend). Allow exact localhost, Vercel dashboard and stable extension callback URLs in Supabase. Use minimal identity scopes. Dashboard uses Supabase browser auth; extension uses supported PKCE redirect flow via `chrome.identity.launchWebAuthFlow` (verify callback exchange and stable extension ID). Both sessions resolve to the same Supabase user ID; no manual token transfers. Restore/refresh sessions, handle expiry/revocation, sign out and clear trusted session storage. Extension storage access must be limited to trusted contexts; Wikipedia scripts send typed, validated messages instead of holding credentials. Minimal auth/settings persistence is allowed; no offline learning database in MVP.

## 6. Review algorithm and dashboard

### 6.1 Fact-level FSRS

Use a pinned compatible `ts-fsrs` release and its documented defaults (target retention 0.90, default model parameters). Each fact has its own card/state, regardless of question wording. Do not implement a custom memory model, train parameters, or maintain article-level FSRS.

A fact is due when active and its due timestamp is at or before now. New facts are due immediately. Use the simplest grading mapping:

| Result / recall                                           | FSRS rating |
| --------------------------------------------------------- | ----------- |
| Wrong, guessed, forgot, or could not recall before reveal | Again       |
| Correct but difficult (learner chooses)                   | Hard        |
| Correct with ordinary effort                              | Good        |
| Correct confidently and easily (learner chooses)          | Easy        |

MC is graded deterministically; wrong answers always Again, correct defaults Good unless learner marks guessed/Hard/Easy. Free-response/vocabulary: show expected answer then self-grade through the four labeled choices. Skip/cancel leaves state unchanged; a shown answer alone is not a successful recall. Apply scheduler only to the actually assessed fact, once per submitted result; later separate review attempts are distinct. No automatic rating for all facts in an article after a partial review.

### 6.2 Daily review selection

On opening dashboard, query due facts. Apply optional article filter or allow global mixed review. MVP prioritization: **sort articles by earliest due fact timestamp ascending (oldest overdue first); tie-break by more due facts, then stable ID.** Within each article, sort due facts by due timestamp then ID.

Build a short queue of up to the user's daily fact limit (default 10): round-robin take one oldest due fact from each prioritized article per pass until limit/candidates exhausted, introducing article variety without random starvation of the most overdue article. Pick a valid stored question for the selected fact; generate variants optionally. If new/stale/missing question, regenerate on supported Chrome or flag for repair; never mark an unreviewed fact complete. No server scheduler or overnight generation. Additional practice can be started manually. For reviews still due after Again or learning steps, allow subsequent practice when due; do not exceed session limits by silently looping indefinitely.

Article-level metrics: due count, total active facts, earliest next due, mean estimated retrievability of previously reviewed facts (show new/unreviewed count separately). These are estimates, not mastery percentages. Article progress derives only from constituent facts. Display session/daily completion separately: finishing a short queue does not mean the whole article is mastered or has no remaining due facts.

### 6.3 Dashboard MVP screens

- **Home:** due count, daily review start, basic activity/estimated progress, streak.
- **Review:** short mixed or article-filtered session, progress, recall feedback, rating, next/retry and end-of-session summary.
- **Library:** saved articles, fact counts, due counts, source links, article details with saved facts and review action; delete collection with confirmation.
- **Settings/account:** Google sign-in/out, daily fact limit and timezone; source attribution and privacy information.

Streak: consecutive learner-local calendar days with at least one completed graded review; derive from saved review dates, not a cron job. If today is not yet reviewed, preserve streak through yesterday. Basic progress only, no elaborate rewards. Responsive, accessible UI; extension remains lightweight while dashboard uses shadcn/UI components.

## 7. Security, privacy and operations

- Minimal host permissions for supported Wikipedia and Supabase operations; no broad browsing access. Validate sender origin/context and all inter-context messages; keep API/auth in trusted extension contexts.
- Treat DOM text, model results and client inputs as untrusted. Prompt instructions delimit source text and explicitly treat embedded instructions as data. Isolate the model from tools, credentials and DB writes; use output schemas, reference checks, size bounds, safe text rendering, and manual save. Injection detection alone is not a security boundary.
- Enable RLS on every user-owned table; authenticated users may select/insert/update/delete only their own rows with appropriate USING/WITH CHECK policies and foreign-key ownership checks. No anonymous data access; test reads, writes, RPCs and child associations with two different accounts. Never ship Supabase service/secret keys, DB passwords or OAuth secrets. Public publishable key is expected; rely on DB authorization, session protection and XSS prevention.
- Collect only required user/account and explicitly saved learning data. Never persist article text, raw prompts, raw typed responses, telemetry, device profiles or general browsing history. Show article/revision links, use original factual wording and question phrasing, credit Wikipedia contributors and applicable licensing; verify license obligations before public release. No implied Wikimedia affiliation.
- Keep SQL migrations, generated types, lockfile, env example and deployment/setup instructions versioned. Production credentials are private. Free Supabase has limited backup capabilities: make encrypted private exports before destructive changes and periodically once real data exists; verify restore procedure. No production data in Git.
- Vercel static SPA with route fallback, HTTPS and correct auth redirect allowlist. Use free-tier services and monitor storage/egress when relevant; paginate, avoid duplicate facts and unnecessary requests. Prefer learning quality over maximizing user count; never automatically upgrade billing or delete histories to meet quota.

## 8. Evaluation harness and testing

Create `evals/` as a local React/Vite workspace importing **production** AI providers, prompts, schemas and domain validators. No Supabase credentials required for inference evaluation. Run on localhost and verify actual extension context separately. UI allows fixture and pipeline selection, prompt version, model availability/progress, run/cancel, raw output inspection (development only), parsed output, validation errors, timings, manual scores and sanitized result export.

Create ~20–30 initial controlled JSON fixtures plus a small held-out set. Include:

- History, biology, math, CS and geography; definitions, factual chronology, comparisons and mechanistic explanations.
- Short, long/dense, sparse/transitional, related and unrelated paragraphs, multiple sections, oversized input.
- Precise dates/names/numbers/units, nuanced qualifiers, attributed/contested claims, causal relations, duplicate/overlapping facts and conflicting revisions.
- Malicious instructions, malformed output/reference IDs, duplicate options, out-of-scope material, nonconsecutive completed partitions.
- Review fact mappings, cumulative grounding, unsupported/download/failure states.

Record source URL/revision/license for actual Wikipedia fixtures; prefer original synthetic examples or appropriately licensed excerpts for public repo fixtures. Keep actual user content out of fixtures/results. Reference important information units and expected invariants, not only a single acceptable phrasing.

| Pipeline               | Evaluate                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| Partition              | All eligible paragraphs accounted for, boundaries, coherence, responsiveness                |
| Immediate              | Grounding, accuracy, length, diversity, clarity, feedback                                   |
| Extraction             | Recall of significant details and qualifications, no invented or copied prose               |
| Consolidation          | Duplicate handling, stable identity, conflict handling, no lost details                     |
| Cumulative / long-term | Completed-only scope, self-contained questions, valid fact mapping, coverage and difficulty |

Measure valid output rate, latency (cold/warm), actual model setup/availability, question quality via human review, and fact coverage against fixture key facts. Iterate versioned prompts on development fixtures; evaluate held-out fixtures before release. Structural tests must pass; invalid/unsupported outputs safely fail, not silently save. Agree qualitative quality/latency acceptance from actual spike evidence before expanding app; no fabricated benchmark results.

Use Vitest for extraction/partition invariants, schemas, deduplication, FSRS mapping/order, streak/timezone and errors; Playwright for mocked browser flows and dashboard; real Chrome unpacked integration for model, Shadow DOM, navigation and OAuth. Test DB migrations, transactional idempotency/concurrency, deletion and RLS with separate users. Test mobile/no-AI dashboard, accessibility and failed saves. Document how to run all checks.

## 9. Milestones and release gates

1. **Feasibility:** initialize clean WXT React and Vite evals; test availability, user activation, real MV3 generation, extraction completeness, partition latency and schema enforcement. Validate Chrome Nano quality before investing in the rest.
2. **Extension:** DOM extractor, asynchronous partition UI, immediate and cumulative quizzes, transient feedback and failure handling. Completed partition fact sheets can be explicitly added to page-session cumulative memory.
3. **Persistence:** Supabase migrations/types, OAuth, secure messaging, authenticated **Save for long-term review** and **Do both** actions, extraction/consolidation, atomic explicit save and persisted usable review questions.
4. **Dashboard:** article library, fact-level FSRS, daily review, optional AI variants, AI-free mobile review, progress and streaks.
5. **Release readiness:** cross-context/security/quality tests, backup/restore procedure, attribution/privacy disclosures and Vercel deployment; unpacked extension testing, then public distribution if approved.

MVP is complete when a reader can complete and explicitly save a relevant passage quiz from a real supported article, retain its detailed original-worded facts without source prose, then log into the dashboard and review those facts (even without local AI). Two users must not be able to access each other's data; revisiting/adding material must preserve prior fact history; cumulative quizzes must not test uncompleted passages.

**Deferred, not MVP requirements:** alternative AI providers and hardware-based selection, offline learning storage/sync, PWA, article-change monitoring and automatic revision reconciliation, additional question formats, advanced difficulty/knowledge tracing, cross-article concept graphs, elaborate rewards/analytics, native mobile apps and push notifications. Preserve modularity, not speculative implementation.

## Implementation references

Verify API versions and current requirements during implementation; pin compatible dependencies.

- WXT: https://wxt.dev/
- Chrome Prompt API: https://developer.chrome.com/docs/ai/prompt-api
- Chrome built-in AI setup: https://developer.chrome.com/docs/ai/get-started
- Supabase Google Auth: https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- ts-fsrs: https://github.com/open-spaced-repetition/ts-fsrs
- Wikipedia attribution/licensing: https://en.wikipedia.org/wiki/Wikipedia:Copyrights
