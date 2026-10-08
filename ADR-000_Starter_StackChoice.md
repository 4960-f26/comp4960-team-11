# ADR-000: Stack choice for our MVP

<!-- COMP-4960 Fall 2026 · Lab 5 warm-up (10 min). Copy to docs/adr/000-stack-choice.md, fill every <...>, open a PR.
     Full template + worked example: ADR_Template.md. Quick self-check before you merge:
     [x] Decision is ONE sentence, no "leaning towards"
     [x] At least one real NEGATIVE consequence
     [x] The rejected option is named, with a reason tied to OUR project (not "we preferred the other one")
     [x] Follow-up says what would make us revisit this decision -->

## Status
Accepted

## Date
2026-10-08

## Owners
- Joshua Nardone
- Jon Hua-Phan
- Jack Meyer
- Gabriel Diaz

## Context
Our primary users are referral coordinators, and the one flow our MVP must support is creating a referral, finding it in a centralized list, updating its status, and reopening it to confirm the change was saved.
That flow requires forms, multiple users, role-based permissions, and custom pages.
We need a deployed walking skeleton by Fri Oct 9, and our repository is already configured for Python 3.12 with uv, pytest, and Ruff.

## Decision
We will build the MVP with FastAPI because our core flow requires a multi-user API that supports role-based permissions and persistent referral updates.

## Consequences

**Positive:**
- FastAPI lets us define and validate clear API operations for creating, finding, filtering, and updating referrals while enforcing permission checks at the backend.
- Its Python ecosystem fits our existing project setup, allowing us to test the walking skeleton with pytest and deploy it as an ASGI web application.

**Negative / tradeoffs:**
- FastAPI does not provide the complete staff-facing interface or authentication system, so we must build and connect those pieces ourselves.
- The additional API and frontend setup may make the first interactive version slower to produce than a Streamlit prototype.

**Follow-ups:**
- Add FastAPI and an ASGI server to the project, create a minimal referral round-trip endpoint and interface, cover the flow with pytest, and deploy the walking skeleton.
- We will revisit this ADR if the MVP is narrowed to a single-user data exploration or visualization tool without role-based permissions or custom workflow pages.

## Alternatives considered
- **Streamlit:** rejected because its data-app interface is a weaker fit for our custom, multi-user referral workflow, which needs role-based create and edit permissions plus a distinct backend API.

> Created with assistance from OpenAI Codex to complete the stack decision from the approved proposal and repository configuration; the team must verify it against `PROPOSAL_v0.md`, `pyproject.toml`, and the walking-skeleton requirements before merging.
