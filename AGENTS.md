# AGENTS.md — Wikipedia Learning

## Project context

Build a free, privacy-conscious Wikipedia learning extension and companion review dashboard. The extension inserts contextual quizzes into articles; the dashboard reinforces previously studied facts through spaced repetition. Read [docs/TECHNICAL_SPEC.md](docs/TECHNICAL_SPEC.md) before implementing or changing behavior. It is the canonical MVP specification; ask before expanding scope or changing architectural decisions.

## Architecture

- One TypeScript/npm-workspaces monorepo: WXT + React/MV3 extension, React + Vite dashboard (Vercel), shared core/AI/database packages, and a local browser-based eval harness.
- Preserve WXT's standard scaffold and conventions. Use Tailwind, lightweight Shadow DOM UI in the extension, shadcn/ui and Lucide in the dashboard, and TanStack Query for server state.
- Supabase PostgreSQL + Auth (Google OAuth); SQL migrations and generated database types. No custom backend server.
- Chrome Prompt API (Gemini Nano) is the only MVP inference provider. Keep its adapter swappable; version prompts and validate all model output with Zod plus deterministic checks.
- Facts, not flashcards or articles, are the stable units of knowledge and FSRS scheduling (ts-fsrs). Questions assess identified facts; articles organize the experience.

## Non-negotiables

- Preserve reading flow: asynchronously group whole contiguous paragraphs within a single section; insert buttons only after valid partition ends. Generate quizzes on demand. Cumulative quizzes use only fact sheets the reader explicitly adds from completed partitions.
- Extract detailed, originally worded, independently assessable facts on explicit save of completed material. Preserve names, dates, numbers, relationships and qualifications. No original Wikipedia text, browsing history, raw responses or prompts in production storage/logs. Cite source articles/revisions.
- The model receives only task-relevant content, has no privileged tools or credentials, and never writes directly to the database. Treat page text, messages and model output as untrusted.
- All user-owned tables and data operations must enforce ownership in PostgreSQL (RLS, constraints and checked RPCs). Never expose service-role keys, database passwords or OAuth secrets; keep extension sessions in trusted contexts, away from Wikipedia.
- Maintain zero recurring costs. No paid inference, automatic billing upgrades, or needless infrastructure. Prefer educational quality over aggressive storage optimization.

## Development workflow

- Build incrementally, beginning with the eval harness and a real Chrome MV3 inference spike. Do not claim model quality or compatibility without evidence; provide clear unsupported/error states.
- Separate UI, domain logic, provider adapters, prompts and persistence. Prefer small, typed, testable functions and established packages over speculative abstractions.
- Use Vitest, Playwright where appropriate, controlled evaluation fixtures and two-user RLS tests. Add regression tests for behavior changes and run relevant checks before declaring a task complete; report any checks not run.
- Commit schema changes as SQL migrations; test before production. Never run destructive production migrations without approval and a verified backup. Never commit secrets, data dumps or private eval results.
- Update the specification when approved behavior changes. Keep deferred features deferred: no alternative providers, offline sync, PWA or article-change monitoring in MVP.
