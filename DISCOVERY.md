# Discovery Decision Record

## Problem and MVP hypothesis

Referral coordinators and clinicians need a reliable way to receive, review, and update referrals because the current workflow can lose records, create duplicates, and require manual cleanup. These failures make referral status unreliable and can delay a patient's next step.

Our MVP hypothesis is that one clinic can reduce missing and duplicate referral records with a single workflow that:

1. accepts a referral from an approved source;
2. validates required fields and flags a possible duplicate;
3. lets an authorized coordinator review, correct, and assign the referral;
4. lets an authorized clinician update its status; and
5. preserves the referral's source, status, and change history so staff can verify what happened.

The first release will not replace a patient portal, automate clinical decisions, or support every hospital integration. If direct source-system access is unavailable, the team will test the same workflow with de-identified sample referrals submitted through a controlled import.

## Stakeholder map

| Category | Stakeholders | Need or authority |
|---|---|---|
| Primary users | Referral coordinators and clinicians | Enter, review, assign, and update referrals during daily work. |
| Operators | Clinic managers and designated system administrators | Manage access, resolve workflow exceptions, and monitor data quality. |
| Decision makers | Clinic leadership and the project sponsor | Approve workflow changes, MVP scope, and rollout. |
| Owners and funders | Participating clinic or health system | Own the operational process and fund continued use. |
| Affected parties | Patients and receiving specialists | Depend on accurate, timely referrals but do not control the system. |
| Support | IT and integration support staff | Maintain access, imports, and connections to source systems. |
| Privacy and compliance oversight | Privacy, security, and compliance staff | Approve data handling, access controls, retention, and audit requirements. |

Clinic leadership decides whether the MVP may be piloted. Privacy and compliance staff may block a workflow that does not meet data-handling requirements. Clinic managers define operational roles, while coordinators and clinicians supply evidence about whether the workflow is usable and accurate.

## Ranked assumptions and readiness gates

Rank 1 is the greatest risk. Each assumption states what we believe, what evidence would test it, and what changes if it is false.

| Rank | Readiness Gate area | Testable assumption | Evidence needed | Consequence if false |
|---:|---|---|---|---|
| 1 | Problem and users | Coordinators and clinicians experience missing or duplicate referrals often enough that review and correction are priority problems. | Interviews with at least two representatives of each role plus an anonymized count or sample of exceptions from a recent period. | Reframe the problem around the failure staff identify as more frequent or costly. |
| 2 | Data/API/system access and fallback | The clinic can provide either a documented referral interface or representative, de-identified sample records with required fields and source identifiers. | Sponsor confirmation, a field list or API documentation, and a usable sample record approved for the team. | Use a controlled file import and synthetic data; remove live integration from the MVP. |
| 3 | Evidence that the problem matters | Resolving referral exceptions consumes measurable staff time or delays patient processing. | Current handling-time estimates, delay examples, and the number of manual interventions from coordinators or managers. | Lower the feature's priority or choose a problem with clearer operational impact. |
| 4 | Feasible independent MVP | One clinic can use the proposed intake-to-status workflow without replacing its patient portal or clinical record system. | A workflow review in which users identify all required handoffs and no missing external dependency blocks completion. | Narrow the MVP to validation and exception tracking at a single handoff. |
| 5 | Technical and verification approach | Required-field validation, source identifiers, duplicate warnings, role-based access, and an audit trail are sufficient controls for an initial pilot. | Acceptance criteria reviewed by users, IT, and privacy/compliance staff, followed by tests using normal, duplicate, incomplete, and unauthorized cases. | Add the required control or stop the pilot if the control cannot be verified. |

## Ranked discovery questions

These questions are open-ended and tied to the assumption with the same rank.

| Rank | Ask | Discovery question | Decision affected |
|---:|---|---|---|
| 1 | Coordinators and clinicians | Walk us through the last referral that required correction or follow-up. Where did the problem first appear, and what did you do next? | Determines the primary user, failure point, and first workflow capability. |
| 2 | Sponsor, IT, and privacy/compliance | What referral data can the team use for development and testing, how can it be accessed, and what restrictions apply? | Chooses API integration, controlled import, or synthetic-data fallback and bounds the fields stored. |
| 3 | Coordinators and clinic managers | How do you currently notice, measure, and resolve referral exceptions, and what does that work cost in time or delay? | Determines whether the problem merits priority and establishes a baseline success measure. |
| 4 | Coordinators, clinicians, and receiving specialists | From receipt through completion, what handoffs and status changes must occur for one referral to be considered successfully processed? | Defines the MVP boundary and exposes dependencies that must be included or deferred. |
| 5 | IT and privacy/compliance | What must be recorded, restricted, or reviewed before staff may use this workflow with referral data? | Defines security and audit acceptance criteria and whether a pilot is feasible. |

## Evidence plan and success measures

- Preserve interview notes and decisions in issues labeled `discovery`; assign an owner and close each issue with a link to its evidence.
- Validate the workflow with coordinators, clinicians, IT, and privacy/compliance before implementation.
- Establish baselines for exception count, manual handling time, and time from referral receipt to its next valid status.
- For an MVP evaluation, compare those measures with the existing process and record unresolved exceptions rather than silently correcting or discarding them.

## Sibling-team challenge and action

Team 7 asked: "How do you deal with receiving specialists entering and referring data that is faulty?"

**Try:** Beginning with the next discovery session, use one faulty-referral scenario in every workflow review. Ask the participant to identify who detects the fault, who may correct it, what status it receives, and what history must be retained. Convert the answers into acceptance criteria for validation, permissions, and audit history before implementation begins.

Expected next-lab behavior: the team will bring the scenario and resulting acceptance criteria to planning, and will not mark the referral workflow ready until the responsible role and correction path are explicit.

> Created with assistance from OpenAI Codex to restructure the existing discovery evidence into a testable decision record; verified by the team against the instructor feedback and through pull-request review.
