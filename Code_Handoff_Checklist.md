# Code Handoff Checklist

> **COMP-4960 Software Engineering: Fall 2026 · Wentworth Institute of Technology · Dr. Memo Ergezer**
>
> Copy this file into your repo root as `HANDOFF.md`. This is your team's **code-freeze / final-submission
> readiness gate**: work every box below before you consider the repo done. It applies identically across
> all three project pathways (industry-partner, faculty-provided case, student-team proposal). Check items
> off as you go, not the night before. An unchecked box at code freeze (Thu Dec 3) is something to fix —
> or to disclose, not something to hope nobody notices.
>
> This gate supplies the evidence for the **10-point Reproducible Code & Handoff** row in the Final Report
> rubric. A missing cold start, inaccessible repository/release, exposed secret, or undocumented required
> configuration makes that row incomplete until it is repaired or an instructor-approved exception is recorded.

## README Complete

- [X] States what the project is: one paragraph, plain language, no unexplained jargon
- [X] "Run locally" is ≤5 steps and actually works when followed exactly as written
- [X] "Deploy" is documented: target platform, command/pipeline, and any manual steps
- [X] "What works" lists the CUJ(s)/features that function end-to-end
- [X] "Known not working" lists broken or incomplete features: honestly, not vaguely
- [X] At least one screenshot (or short GIF) of the running app is included

## Runs Cold

- [X] Fresh clone (new machine, or a truly empty directory) → documented steps → app starts: no undocumented magic
- [X] `.env.example` is present and lists every required variable (placeholder values, never real ones)
- [X] Real `.env` is git-ignored and was never committed
- [X] Setup steps match the actual stack's entry point (e.g., `uvicorn` for FastAPI, `streamlit run` for Streamlit): no stale commands
- [X] Someone who did **not** write the setup steps has run them cold, from scratch, and confirmed it works

## Secrets

- [X] No API keys, tokens, passwords, or credentials in any tracked file
- [X] History checked too, not just the current tree: a "deleted" secret still lives in git log/blame until scrubbed
- [X] Anything that was ever pushed has been rotated/revoked, not just removed from the latest commit (see L15/L18)
- [X] Secrets load from environment / git-ignored `.env`, never hardcoded

## Tests & CI

- [X] Test suite runs locally with one documented command
- [X] CI is green on `main` right now, not "was green last week"
- [X] `main` is protected (PR-only, required review, required CI check), confirmed active, not just set once
- [X] How to run tests is documented in the README
- [X] Coverage is noted somewhere (README, CI output, report): treated as a signal, not gamed for a number

## Data

- [X] Only synthetic or explicitly approved data is used or committed: no real PII, anywhere, ever
- [X] Seed/sample data ships with the repo or loads via a documented script
- [X] The steps to load seed data match what the README's setup steps actually run

## Architecture & Decisions

- [X] Design doc reflects the as-built system, not the original plan: the walking skeleton proved the architecture; this doc now describes what actually shipped
- [X] `docs/adr/NNN-*.md` is current: minimum 3 ADRs, one per consequential decision
- [X] Superseded ADRs are marked `Superseded by ADR-XXX` in the Status field, not deleted
- [X] Design Doc's ADR section summarizes the files in `docs/adr/`; the files remain the source of truth

## Issues / Board

- [X] Remaining/incomplete work is triaged on the issue board, not just known in someone's head
- [X] Known bugs are filed as visible issues, not hidden or quietly worked around
- [X] The "known limitations" list in the final report matches the open-issues list: same story, both places

## Tool-Use Record

- [X] If AI was used, `AI_LOG.md` is at the repo root and current: every substantial Category 1 contribution was logged as it happened, not reconstructed after the fact
- [X] If AI was used for Category 2 work, each affected document carries: *"Created with assistance from [tool] for [purpose]; verified by [name(s)] using [method]."*
- [X] If no AI was used, `HANDOFF.md` includes a one-sentence no-use statement instead of an empty or invented log
- [X] Category 3 (No AI) work was respected; nothing prohibited or disclosure-worthy was silently omitted
- [X] No secrets, credentials, restricted data, or personal data appear in any prompt, transcript, attribution, or log entry

## Repo Hygiene

- [X] `LICENSE`, `RIGHTS.md`, or `NOTICE` is present as appropriate for the pathway and states who may use the code and data
- [X] Partner-facing work is **not** assigned an open-source license unless the project owner and instructor gave written authorization
- [X] No large junk or binaries committed (build output, `node_modules`, IDE files, datasets): `.gitignore` actually covers them
- [X] `.gitignore` is sane and matches the stack
- [X] Commit history follows the `feat:` / `fix:` / `refactor:` convention (or documents why not)
- [X] Final release is tagged (e.g., `v1.0`) at the exact commit being handed off / graded

## Handoff Notes

- [X] Who owned what is documented: module/area, not just a name
- [X] A new developer's "day one" path is written: what to read first, what to run first, who to ask
- [X] Next steps / "what we'd do with one more sprint" is listed
- [X] This checklist itself is filled out and committed, not just completed in someone's head

---

*This checklist is the gate, not the report. An unchecked box at code freeze is something to fix—or to state
explicitly in the final report's known-limitations section. Critical failures involving access, cold start,
secrets, or required configuration also make the rubric's Reproducible Code & Handoff row incomplete. Do not
let the repository, this file, and the report tell different stories.*
