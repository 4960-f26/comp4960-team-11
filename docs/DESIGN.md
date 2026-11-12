# CommunityCare Referral Tracker

## Software Design Document

| Document detail | Value |
|---|---|
| Course | COMP-4960 Software Engineering, Fall 2026 |
| Team | Team 11 |
| Pathway | Faculty-provided CommunityCare case |
| Primary CUJ | Enter a referral |
| SRS | [`docs/srs/COMP4960_Team11_SRS.md`](srs/COMP4960_Team11_SRS.md) |
| Repository | <https://github.com/4960-f26/comp4960-team-11> |
| Status | Living design; update when implementation diverges |

## 1. Context and Goals — Jack Meyer

CommunityCare staff currently receive referrals through several channels and track them in a spreadsheet. The MVP provides a central workflow in which authorized staff enter a referral, receive a possible-duplicate warning, save it with a stable identifier, find it later, update its status, and review its history. Reporting follows the Sprint 1 intake and status slice.

Three measurable SRS quality attributes drive this design:

| Quality attribute from SRS §6 | Target | Design consequence |
|---|---|---|
| Performance | After startup, at least 95% of create, search, filter, and status requests complete within 2 seconds with 25 synthetic test users during a 15-minute load test. | The React client calls a stateless FastAPI service; PostgreSQL queries use indexed identifiers and status fields. The Render cold-start risk is handled separately because the target explicitly applies after startup. See the architecture diagram, ADR-001, and Risk 2. |
| Security / privacy | Every referral endpoint rejects unsigned-in users, and every update endpoint rejects roles without edit permission; no real PII or PHI is used in the class environment. | Access Control is a server-side module applied before all five domain modules. The browser never connects directly to PostgreSQL. Demo and test data come only from the synthetic workbook. See Sections 2–4 and ADR-000. |
| Auditability | Every successful status change produces exactly one history entry with actor, time, old status, and new status; failed changes produce none. | A status update and its audit event share one PostgreSQL transaction. `AuditEntry` is append-only at the application boundary. See Sections 2–4 and ADR-002. |

## 2. Architecture Overview — Joshua Nardone

![Container and component architecture showing the user roles, the five application modules, and PostgreSQL](diagrams/architecture.png)

The browser sends HTTPS/JSON requests only to FastAPI. Access Control authenticates the actor and authorizes the requested operation. The five modules then apply workflow rules and read or write the managed PostgreSQL system of record. Reporting is a read model over referrals and clinics. The instructor workbook is a synthetic seed and design source, not a production integration or runtime dependency. Render and PostgreSQL are real classroom services; all records remain synthetic.

Component names in the diagram match Section 3, and the arrow labels state what crosses each boundary. The service groups the five SRS modules inside one application boundary while preserving module boundaries in code.

## 3. Component Design — Jack Meyer

Field names below are normalized `snake_case` versions of the instructor workbook's Data Dictionary. Inputs marked optional may be omitted; all other listed inputs are required.

### 3.1 Intake & Validation

**Responsibility:** Capture referral intake, validate required and enumerated values, derive intake-issue fields, check for possible duplicates, and save a confirmed referral with `Received` status.

| Operation | Input | Output | Named errors | SRS trace | Delivery |
|---|---|---|---|---|---|
| `validate_referral(form)` | `patient_id`, `clinic_id`, `source_channel`, `payer`, `plan`, `service_line`, `urgency`, `order_present`, `clinical_notes_complete`, `member_id_present`, `authorization_required`, `authorization_status`; optional `next_action` | `missing_information`, `initial_issue_category`, normalized form | `MissingField(field_names)`, `InvalidValue(field, value)` | US-01, US-02 | Sprint 1 |
| `check_possible_duplicate(patient_id)` | `patient_id` | optional `possible_match_referral_id` | `DatabaseUnavailable` | US-03 | Sprint 1 |
| `create_referral(form, actor_id, duplicate_confirmed)` | validated form, `actor_id`, `duplicate_confirmed` | `referral_id`, `workflow_status=Received`, `received_at`, `suspected_duplicate`, optional `possible_match_referral_id` | `MissingField`, `InvalidValue`, `PossibleDuplicate(referral_id)`, `Forbidden`, `DatabaseUnavailable` | US-01, US-02, US-03, US-13 | Sprint 1 |

**Data owned:** Referral creation rules and derived intake-quality values. Persistent Referral rows are stored through the shared repository; the module does not own authentication data.

### 3.2 Search & Status

**Responsibility:** Find referrals, filter the work list, and update workflow status while preserving the old value if any check fails. Assignment is omitted because the SRS has no accepted assignment story.

| Operation | Input | Output | Named errors | SRS trace | Delivery |
|---|---|---|---|---|---|
| `get_referral(referral_id, actor_id)` | `referral_id`, `actor_id` | referral fields and current `workflow_status` | `ReferralNotFound`, `Forbidden`, `DatabaseUnavailable` | US-04, US-14 | Sprint 1 |
| `search_referrals(query, filters, actor_id)` | optional `referral_id`, `patient_id`, `clinic_id`, `workflow_status`, `urgency`; `actor_id` | ordered list of matching referral summaries | `InvalidFilter`, `Forbidden`, `DatabaseUnavailable` | US-04, US-05, US-14 | Sprint 1 |
| `update_status(referral_id, new_status, actor_id)` | `referral_id`, `new_status`, `actor_id` | `referral_id`, `old_status`, `new_status`, `updated_at` | `ReferralNotFound`, `InvalidStatusTransition`, `Forbidden`, `ConcurrentUpdate`, `DatabaseUnavailable` | US-06, US-13, US-14 | Sprint 1 |

**Data owned:** Search/filter rules and allowed status transitions. `update_status` delegates the matching history write to Audit Trail within the same transaction.

### 3.3 Audit Trail

**Responsibility:** Append an immutable event for every successful status change and return authorized history in chronological order.

| Operation | Input | Output | Named errors | SRS trace | Delivery |
|---|---|---|---|---|---|
| `record_status_change(referral_id, actor_id, old_status, new_status)` | `referral_id`, `actor_id`, `old_status`, `new_status` | `audit_entry_id`, `occurred_at` | `ReferralNotFound`, `TransactionFailed` | US-07 | Sprint 1 |
| `list_history(referral_id, actor_id)` | `referral_id`, `actor_id` | entries containing `action`, `actor_user_id`, `old_status`, `new_status`, `changes`, `occurred_at` | `ReferralNotFound`, `Forbidden`, `DatabaseUnavailable` | US-08, US-09 | Sprint 1 |

**Data owned:** Append-only `AuditEntry` rows. A failed referral mutation produces no audit row, and a failed audit write rolls back its referral mutation.

### 3.4 Reporting

**Responsibility:** Produce manager-facing monthly counts by clinic and workflow status and an attention list for open referrals. Reporting is scheduled after the Sprint 1 core workflow.

| Operation | Input | Output | Named errors | SRS trace | Delivery |
|---|---|---|---|---|---|
| `generate_monthly_report(month, clinic_id, actor_id)` | `month` (`YYYY-MM`), optional `clinic_id`, `actor_id` | `period_start`, `period_end`, complete totals by `clinic_id` and `workflow_status`, including zero-count clinics | `InvalidMonth`, `ClinicNotFound`, `Forbidden`, `ReportUnavailable` | US-10, US-11 | Sprint 2 |
| `list_attention_items(clinic_id, as_of_date, actor_id)` | optional `clinic_id`; `as_of_date`, `actor_id` | referrals containing `referral_id`, `workflow_status`, `urgency`, `days_open`, `next_action` | `ClinicNotFound`, `Forbidden`, `DatabaseUnavailable` | US-12 | Sprint 2 |
| `list_report_referrals(month, clinic_id, workflow_status, actor_id)` | `month`, `clinic_id`, `workflow_status`, `actor_id` | referral summaries included in the selected total | `InvalidFilter`, `Forbidden`, `ReportUnavailable` | US-10, US-11; CUJ-3 step 3 | Sprint 2 |

**Data owned:** Report query definitions only. The module computes totals from Referral and Clinic and stores no independent MVP report table.

### 3.5 Access Control

**Responsibility:** Authenticate staff and enforce role permissions at the server boundary before referral data or mutations reach another module.

| Operation | Input | Output | Named errors | SRS trace | Delivery |
|---|---|---|---|---|---|
| `sign_in(username, password)` | `username`, `password` | session/token containing `user_id`, `role`, `expires_at` | `InvalidCredentials`, `InactiveUser` | US-13 | Sprint 1 |
| `authorize(actor_id, permission)` | `actor_id`, operation-specific `permission` | `user_id`, `role`, allowed scope | `Unauthenticated`, `Forbidden`, `InactiveUser` | US-09, US-13, US-14 | Sprint 1 |
| `assign_role(target_user_id, role, actor_id)` | `target_user_id`, `role`, administrator `actor_id` | `target_user_id`, `role`, `updated_at` | `UserNotFound`, `InvalidRole`, `Forbidden`, `DatabaseUnavailable` | US-15 | Sprint 2 |

**Data owned:** User credentials, roles, active state, and session metadata. Passwords are stored only as hashes; secrets and connection strings come from environment variables.

## 4. Data Model — Jon Hua-Phan

![Entity relationship diagram for User, Patient, Clinic, Referral, and AuditEntry](diagrams/data-model.png)

### 4.1 Entities, keys, and relationships

| Entity | Primary key and typed fields | Relationships and constraints |
|---|---|---|
| `User` | `user_id UUID` PK; `username varchar(100)` unique; `password_hash text`; `full_name varchar(150)`; `role role_enum`; `is_active boolean`; `created_at timestamptz` | One User creates zero-to-many Referrals, may be assigned zero-to-many Referrals, and acts in zero-to-many AuditEntries. |
| `Patient` | `patient_id varchar(40)` PK; `patient_name varchar(150)`; `synthetic_only boolean` | One Patient has zero-to-many Referrals; each Referral has exactly one Patient. Patient names are synthetic display names entered for the classroom workflow; no contact details are stored. |
| `Clinic` | `clinic_id UUID` PK; `site_name varchar(80)` unique; `is_active boolean`; `created_at timestamptz` | One Clinic is responsible for zero-to-many Referrals; each Referral belongs to exactly one Clinic. Central, North, and South are seeded. |
| `Referral` | `referral_id varchar(30)` PK; FKs `patient_id`, `clinic_id`, `created_by_user_id`, optional `assigned_coordinator_id`, optional self-FK `possible_match_referral_id`; typed intake and workflow fields shown in the diagram | Belongs to one Patient, Clinic, and creator; optionally one coordinator and one possible matching Referral. Has zero-to-many AuditEntries. Indexes: `patient_id`, `(patient_id, workflow_status)`, `(clinic_id, workflow_status)`, `received_at`. |
| `AuditEntry` | `audit_entry_id UUID` PK; FKs `referral_id`, `actor_user_id`; `action varchar(50)`; optional `old_status` and `new_status`; `changes jsonb`; `occurred_at timestamptz` | Each entry belongs to exactly one Referral and one actor. Application operations append entries and do not update or delete them. |

Enumerations are constrained to reviewed values. Initial workbook values include urgency `Routine | Urgent`; authorization status `Not Checked | Not Required | Pending | Approved | Denied`; and workflow status `Received | Needs Information | Duplicate Review | Awaiting Authorization | Ready to Schedule | Scheduled | Closed Complete`. Changes to these lists require a migration and updates to filters, reports, and tests.

### 4.2 Source and field mapping

The source is the instructor-provided `COMP4960_CommunityCare_Synthetic_Referral_Intake_and_Report.xlsx`, specifically its **Data Dictionary**, **Referral Intake**, and **Monthly Report** tabs. All 680 sample referrals and every displayed person, identifier, payer, and event are fabricated; no real patient data will be imported.

The Referral entity retains the dictionary's persisted intake fields: Referral ID, Received At, Site, Source Channel, Patient ID, Payer/Plan, Service Line, Urgency, Referral/Order Present, Clinical Notes Complete, Member ID Present, Authorization Required/Status, Missing Information, Suspected Duplicate, Initial Issue Category, Workflow Status, Assigned Coordinator, Last Follow-up Date, Next Action, Ready Date, and Possible Match Referral ID. `Any Intake Issue`, `Days Open`, and `Days to Ready` are calculated when requested rather than stored. `Patient Name` is a synthetic classroom-only display field. `User`, `Clinic`, audit fields, UUID foreign keys, timestamps, password hashes, and role fields are additions needed for access control, integrity, and traceability. No source field is silently dropped.

Five direct dictionary spot checks make the normalization explicit:

| Workbook Data Dictionary field | Referral field | PostgreSQL type | Transformation |
|---|---|---|---|
| Referral ID | `referral_id` | `varchar(30)` | Preserved as the stable business identifier |
| Received At | `received_at` | `timestamptz` | Parsed with timezone information |
| Patient ID | `patient_id` | `varchar(40)` | Preserved as a synthetic identifier and Patient foreign key |
| Service Line | `service_line` | `varchar(100)` | Trimmed; no value translation |
| Urgency | `urgency` | `urgency_enum` | Constrained to `Routine` or `Urgent` |

## 5. Architecture Decision Records — Gabriel Diaz

The authoritative ADRs remain in `docs/adr/`; this section indexes their architectural effect and summarizes the decision record.

| ADR | Decision and status | Modules / interfaces affected |
|---|---|---|
| [ADR-000](adr/000-use-FastAPI-for-API.md) | Use FastAPI for the MVP API — Accepted | All five modules; every HTTPS/JSON operation in Section 3; server-side Access Control |
| [ADR-001](adr/001-use-render-for-hosting.md) | Host the FastAPI MVP on Render with Uvicorn — Accepted | Deployment container, health check, UI/API boundary, database connection, demo runbook |
| [ADR-002](adr/002-use-postgresql-for-database.md) | Use managed PostgreSQL as the system of record — Accepted | All persistence interfaces; duplicate query; Search & Status transaction; Audit Trail; Reporting aggregates |

### ADR-000: FastAPI for the MVP API

**Context and decision:** The primary flow needs custom forms, multiple users, role-based permissions, persistent referral updates, and a testable API. The repository already uses Python, uv, pytest, and Ruff. The team selected FastAPI for the multi-user API.

**Tradeoffs:** FastAPI provides typed operations, request validation, backend permission checks, and a strong testing/deployment fit. It does not provide the staff-facing UI or authentication system, so the team must build and connect both. This takes longer than a simple data-app prototype.

**Alternative and revisit condition:** Streamlit was rejected because its data-app interface is a weaker fit for the custom role-aware workflow and separate API. Revisit if the MVP becomes a single-user exploration tool without custom pages or role permissions.

### ADR-001: Render for MVP Hosting

**Context and decision:** The team needs a public, low-cost classroom deployment from GitHub without maintaining a server. The team selected a Render web service running Uvicorn.

**Tradeoffs:** Git-based deployment, environment variables, managed TLS, and health checks fit the workflow. Free web services spin down after inactivity, the filesystem is ephemeral, and the platform is not approved for real patient data. The first request after idle may take about a minute.

**Alternatives and revisit condition:** Railway was rejected because of its limited usage credit; a self-managed VM was rejected because TLS, patching, process supervision, and monitoring would displace MVP work. Revisit if cold starts interfere with demos, always-on response is required, or security/compliance requirements change.

### ADR-002: PostgreSQL for the MVP Database

**Context and decision:** Referrals, users, roles, and audit history require relationships, constraints, concurrency, durable storage, and atomic status/history updates. The team selected a managed PostgreSQL service separate from the web service.

**Tradeoffs:** Constraints and transactions protect integrity, and an external managed database survives web-service restarts. PostgreSQL adds credentials, migrations, network failure modes, and lifecycle management. A free Render database has expiration, capacity, backup, and connection limitations.

**Alternatives and revisit condition:** SQLite was rejected for the deployed MVP because Render's local filesystem is ephemeral and multi-user writes are a weaker fit. JSON/CSV was rejected because it would recreate spreadsheet limitations and force the app to implement integrity and concurrency. Revisit if the system becomes a disposable, single-user prototype or a different provider is required for cost, availability, or compliance.

## 6. UML Behavior Views — Jon Hua-Phan

### 6.1 Primary CUJ sequence: Enter a referral

![Sequence diagram for entering a referral, including missing-field and possible-duplicate error paths](diagrams/enter-referral-sequence.png)

The sequence implements SRS CUJ-1, US-01 through US-03, and the US-13 permission check. Missing fields return `MissingField` and save nothing. A possible duplicate returns `PossibleDuplicate(referral_id)` so staff may cancel or explicitly confirm; the system never makes the care decision. On success, the referral commits and the UI shows the new ID and `Received` status. Creation auditing was removed from this path because US-07 requires audit entries for status changes, not referral creation.

### 6.2 Intake & Validation class view

![Class diagram for the Intake and Validation module](diagrams/intake-validation-class.png)

This remains the Sprint 1 target class view. The implemented first slice now has a `Referral` model, referral route, validation, and `ReferralRepository`; extracting `IntakeService`, `ReferralValidator`, and `DuplicateChecker` is still planned with the duplicate-review slice. These boundaries permit unit tests without a live database and integration tests against PostgreSQL. The methods correspond to the three Sprint 1 Intake & Validation operations in Section 3.1.

## 7. Risks and Mitigations — Gabriel Diaz

| Technical risk | Likelihood / impact | Owner and trigger | Mitigation | Concrete fallback |
|---|---|---|---|---|
| A free Render PostgreSQL instance expires after 30 days and lacks managed backups; saved demo data could disappear. | Medium / High | Gabriel Diaz. By **2026-11-05**, record the provision date and expiration date; act no later than seven days before expiration. | Keep migrations and a synthetic seed reproducible; schedule a `pg_dump`; test restore into a clean database before Sprint 1 review. | Upgrade the database or provision a replacement managed PostgreSQL instance, restore the export, rotate `DATABASE_URL`, and run the smoke test. Because all data is synthetic, the final fallback is rebuilding from migrations and seed data. |
| Render's free web service can cold-start after 15 idle minutes, causing the first demo request to miss the 2-second after-startup target. | High / Medium | Joshua Nardone, before every instructor or stakeholder demo. | Run the health check and CUJ-1 smoke test 10 minutes before the demo; keep a timed local Compose deployment ready. | Demonstrate from the local Compose stack with the same commit and synthetic seed, then provide the Render URL after it becomes healthy. Revisit ADR-001 for a paid always-on plan or Railway if cold starts repeatedly block demos. |
| A status update could commit without its audit entry during a database or application failure. | Low / High | Jack Meyer, when implementing `update_status`. | Put the Referral update and AuditEntry insert in one PostgreSQL transaction; add integration tests that force the audit insert to fail and assert rollback. | Disable status mutation if the atomic integration test fails. Continue the demo with create/search read paths while the defect is repaired; do not permit unaudited changes. |

These fallbacks refine the proposal's general deployment and data fallbacks using the concrete limitations identified in ADR-001 and ADR-002.

## 8. Test Strategy — Joshua Nardone

The target is a practical test pyramid focused on the Sprint 1 vertical slice, not testing every line.

| Layer | Scope | Tools and representative cases | Sprint 1 target (2026-11-19) |
|---|---|---|---|
| Unit | Validation, derived issue fields, duplicate decision, status-transition rules, report date boundaries, and authorization policy | `pytest` for backend services; Vitest for frontend helpers/components once those tests are added | At least **65% backend statement coverage** for implemented Sprint 1 modules; each implemented rule has a success and failure case |
| Integration | FastAPI routes, PostgreSQL constraints/migrations, create/search round trip, duplicate warning, role denial, and atomic status-plus-audit transaction | `pytest` + FastAPI/httpx test client against a clean PostgreSQL test database | All Must stories in the tested vertical slice pass; no failed mutation leaves a partial audit state |
| End-to-end | CUJ-1: authorized staff enter a referral and receive its ID/status; one missing-field or duplicate path | Playwright against the deployed or Compose stack | One successful CUJ-1 path and at least one error path pass on the release candidate |

### CI gate and branch protection

The existing `.github/workflows/ci.yml` runs on every push and pull request. Its backend job runs locked dependency installation, `ruff check .`, and `pytest -q`; its frontend job runs `npm ci`, ESLint, and the Vite production build. Before the Sprint 1 check-in, coverage reporting will be added and the backend job will fail below 65% for implemented Sprint 1 backend modules.

The repository owner must configure GitHub branch protection for `main` with these rules:

- Require a pull request before merging and at least one approving review.
- Require the `backend` and `frontend` CI jobs to pass and be up to date with `main`.
- Block direct pushes and force pushes to `main`.
- Dismiss approval when new changes are pushed.

No pull request merges while a required check is red. If repository permissions prevent enforcing the rule in GitHub, the team follows the same rule manually and records the limitation in the PR.

## 9. AI-Use Disclosure Appendix — Joshua Nardone

- Reviewed with assistance from OpenAI Codex for reorganizing and tightening Section 1; verified by Jack Meyer using a line-by-line comparison with SRS Sections 1 and 6 and an oral explanation of each design consequence.
- Reviewed with assistance from OpenAI Codex for revising the Section 2 architecture layout and labels; verified by Joshua Nardone using a page-size readability check and a box-and-arrow comparison with the React, FastAPI, PostgreSQL, and module boundaries in the repository and SRS.
- Reviewed/edited with assistance from OpenAI Codex for drafting and tracing the Section 3 interface contracts; verified by by Jack Meyer using an operation-by-operation comparison with US-01 through US-15 and the agreed Sprint 1 backlog.
- Created with assistance from OpenAI Codex for normalizing Section 4 field names, types, relationships, and the ER diagram; verified by by Jonathan Hua-Phan using a field-by-field comparison with the workbook Data Dictionary and the Sprint 1 migration plan.
- Reviewed with assistance from OpenAI Codex for revising the Section 5 ADR alternatives and tradeoffs; verified by by Gabriel Diaz using a decision-by-decision comparison with ADR-000 through ADR-002, the proposal, and the deployed stack.
- Reviewed with assistance from OpenAI Codex for revising the Section 6 sequence and class views; verified by by Jonathan Hua-Phan using a message-by-message comparison with CUJ-1 and a class-and-method comparison with the Sprint 1 implementation plan.
- Reviewed with assistance from OpenAI Codex for making the Section 7 mitigations and fallbacks concrete; verified by by Gabriel Diaz using a risk-by-risk comparison with ADR-001, ADR-002, the proposal fallback, and the assigned trigger dates.
- Reviewed/edited with assistance from OpenAI Codex for aligning Section 8 with the repository's CI workflow; verified by Joshua Nardone using a step-by-step comparison with `.github/workflows/ci.yml`, test commands, and the Sprint 1 acceptance criteria.
- Reviewed/edited with assistance from OpenAI Codex; verified by Joshua Nardone using the course Category 2 attribution format and the repository's AI-use history.
