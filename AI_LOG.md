# AI_LOG.md — Category 1 AI-Use Disclosure Log

> **COMP-4960 Software Engineering — Fall 2026 · Wentworth Institute of Technology · Dr. Memo Ergezer**
>
> This file lives at your repo root. It is your team's **Category 1 (Open Use with Lightweight
> Disclosure)** log: every substantial AI-assisted contribution to code, tests, configs, or repo
> scaffolding gets one row below, added in the same PR/commit as the work it describes — log as you go,
> don't reconstruct it from memory at the end of the semester. **Category 2 (Limited Use / Attribution
> Required)** work does not go in this table — it uses the attribution line at the bottom of this file,
> placed directly in the document/section it touches. **Category 3 (No AI)** work needs no entry here by
> definition. Never log secrets, API keys, credentials, or anyone's personal data — describe the tool and
> the task, not the payload. Graders check this file against your repo at the Sprint 1 Check-in and the
> Final Presentation/Report.

## Log

| Date | Who | Tool | What it helped with | How we verified it | Commit/PR |
|---|---|---|---|---|---|
| 2026-09-17 | Josh Nardone | OpenAI Codex | Generated and reviewed `.gitignore` before human review | Confirmed current generated files remain ignored with `git status --ignored` and checked the diff with `git diff --check` | 6e96f31de |
| 2026-09-30 | Josh Nardone | OpenAI Codex | Clarified the `.gitignore` review record and removed the tracked `.DS_Store` file in response to Labs 1–2 feedback | Checked ignored-file behavior, repository status, and the final diff | Pending resubmission PR |
| 2026-10-01 | Josh Nardone | OpenAI Codex | Converted the proposal PDF to Markdown; aligned stakeholder claims with evidence; clarified the MVP, team process, acceptance criteria, and risk tests; formatted the AI disclosure by section; and removed template rows from this log | Cross-checked the changes against the source PDF, faculty case brief, `INTERVIEW_NOTES.md`, `CONTRACT.md`, the course schedule, the pull-request template, the CI workflow, and the proposal rubric, then ran `git diff --check` | Pending |
| 2026-10-08 | Josh Nardone | OpenAI Codex | Completed `ADR-000_Starter_StackChoice.md` by selecting FastAPI and documenting the project context, consequences, follow-ups, and rejected alternative | Cross-checked the decision against `PROPOSAL_v0.md`, `DISCOVERY.md`, `pyproject.toml`, and the ADR checklist, then ran codespell and checked for unfinished placeholders | Pending |
| 2026-10-08 | Josh Nardone | OpenAI Codex | Created `docs/adr/001-use-render-for-hosting.md` to document Render as the MVP hosting service, including deployment obligations, free-tier limitations, and rejected alternatives | Cross-checked the decision against the proposal, ADR-000, repository tooling, and official Render and Railway documentation, then ran codespell and Markdown checks | Pending |
| 2026-10-08 | Josh Nardone | OpenAI Codex | Created `docs/adr/002-use-postgresql-for-database.md` to document PostgreSQL as the MVP system of record, including data-integrity benefits, hosting constraints, follow-ups, and rejected alternatives | Cross-checked the decision against the proposal, discovery record, ADR-001, and official PostgreSQL and Render documentation, then ran codespell and Markdown checks | Pending |
| 2026-10-08 | Josh Nardone | OpenAI Codex | Built the notes walking skeleton with a containerized PostgreSQL-backed FastAPI API, React/TypeScript/Vite frontend, Compose lifecycle commands, API tests, CI checks, and run documentation | Reviewed the API contract and configuration, ran Ruff and pytest, ran frontend ESLint and a production build, and validated the Dockerfile and Compose configuration; live PostgreSQL verification remained pending because the local Docker socket was inaccessible | Pending |
| 2026-11-06 | Josh Nardone | OpenAI Codex | Converted the notes walking skeleton into the first CommunityCare referral-intake slice, including the responsive intake form, required-field validation, referral API and schema, generated referral ID, Received status, confirmation UI, tests, and run documentation | Ran Ruff and 8 backend tests, ran frontend ESLint and a production build, checked the diff, and submitted a synthetic referral through the local Docker stack before confirming the persisted row in PostgreSQL | Pending |
| 2026-11-12 | Josh Nardone | OpenAI Codex | Added the Lab 10 Discord bot adapter; expanded the form, API, and database to all 27 Referral Intake columns; added a searchable frontend registry, list endpoint, and idempotent workbook importer; and changed the Discord embed to Referral ID, status, and timestamp | Ran Ruff, backend tests, importer dry-run, frontend ESLint and production build, codespell, Compose validation, and diff checks; verified normal, malformed-response, and connection-failure paths without calling Discord | Pending |
| 2026-11-18 | Josh Nardone | OpenAI Codex | Refactored the monolithic React application into colocated feature components, pages, API and model modules, component styles, test fixtures, and Vitest/Testing Library tests; added frontend tests to `make test` and CI | Ran 14 frontend tests, ESLint, the TypeScript/Vite production build, 30 backend tests, and `git diff --check` | Pending |
| 2026-11-19 | Josh Nardone | OpenAI Codex | Added a pinned-column referral edit action, accessible edit drawer for all 27 intake fields, persistent update endpoint, same-origin production API routing, and colocated backend/frontend tests | Ran Ruff, 38 backend tests, 40 frontend tests, ESLint, the TypeScript/Vite production build, codespell, and diff checks | Pending |
| 2026-11-19 | Josh Nardone | OpenAI Codex | Separated Mac continuous deployment from CI and hardened LaunchAgent bootstrapping, startup checks, diagnostics, and rollback handling | Ran Ruff, backend deployment tests, the complete backend and frontend test suites, codespell, and diff checks | Pending |
| 2026-11-19 | Josh Nardone | OpenAI Codex | Added automatic critical-field and Referral ID duplicate detection, a blocking warning with explicit bypass, readable submission errors, duplicate metadata, and privacy-safe Discord alerts for blocked, bypassed, and failed submissions | Ran Ruff, backend and frontend tests, ESLint, the TypeScript/Vite production build, codespell, and diff checks | Pending |

## Category 2 — Limited Use / Attribution Required (shown for reference)

For documents (proposal, SRS, design doc, report sections) where a substantial AI contribution needs
attribution instead of a log row, place this line directly under the affected section, filled in:

> Created with assistance from [tool] for [purpose]; verified by [name(s)] using [method].

**One-line rule:** code, tests, configs, and repo scaffolding → log a row in the table above. Prose
deliverables (proposal/SRS/design doc/report) → use the Category 2 attribution line in the document
itself.
