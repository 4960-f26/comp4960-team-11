# ADR-000: Stack choice for our MVP

<!-- COMP-4960 Fall 2026 · Lab 5 warm-up (10 min). Copy to docs/adr/000-stack-choice.md, fill every <...>, open a PR.
     Full template + worked example: ADR_Template.md. Quick self-check before you merge:
     [ ] Decision is ONE sentence, no "leaning towards"
     [ ] At least one real NEGATIVE consequence
     [ ] The rejected option is named, with a reason tied to OUR project (not "we preferred the other one")
     [ ] Follow-up says what would make us revisit this decision -->

## Status
Accepted

## Date
2026-10-08

## Owners
<all team members>

## Context
Our primary user is <who>, and the one flow our MVP must support is <the core user flow, in one line>.
That flow is mostly <forms, multiple users, roles/auth, custom pages> OR <one user exploring or visualizing data>.
We need a deployed walking skeleton by Fri Oct 9, and our team's experience is <what we already know>.

## Decision
We will build the MVP with <FastAPI | Streamlit> because <the one reason that matters most for our core flow>.

## Consequences

**Positive:**
- <what this makes easy for our core flow>
- <what this makes easy for testing/deploying the skeleton>

**Negative / tradeoffs:**
- <what this makes harder or rules out, e.g., custom UI, multi-user state, learning curve>

**Follow-ups:**
- <what we must do because of this, e.g., set up pytest / streamlit.testing, Render deploy>
- We will revisit this ADR if <the condition that would make the other option better>.

## Alternatives considered
- **<the option we did NOT pick>:** rejected because <reason tied to our users or core flow>.
