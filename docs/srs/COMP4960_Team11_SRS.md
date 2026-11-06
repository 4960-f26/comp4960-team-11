# CommunityCare Referral Tracker

## Software Requirements Specification

**Course:** COMP-4960 Software Engineering, Fall 2026  
**Institution:** Wentworth Institute of Technology  
**Instructor:** Dr. Memo Ergezer  
**Team:** COMP4960 Team 11  
**Pathway:** Faculty-provided case  
**Version:** 1.0, October 14, 2026  
**Team members:** Joshua Nardone, Jack Meyer, Jonathan Hua-Phan, Gabriel Diaz

This SRS is based on the team's contract, proposal, discovery record, interview notes, architecture decisions, and walking skeleton. The first CUJ-1 slice now proves that React, FastAPI, and PostgreSQL can validate, save, and confirm a referral. Duplicate review, search, status updates, access control, history, and reporting remain to be built.

<!-- PAGE BREAK -->

# 1. Purpose & Product Overview

**Product name:** CommunityCare Referral Tracker

**Description:** A secure web app for entering, finding, and updating patient referrals in one place.

**Problem:** Community Care's clinics receive referrals by fax, phone, and in person. Staff then track them in a growing spreadsheet. This takes time, makes referrals harder to monitor, and can lead to missing or duplicate records.

**Primary users:** Front-desk staff, referral coordinators, authorized clinicians, and operations managers.

**Why it matters:** Staff need a reliable current status, managers need better oversight, and patients need their referrals to reach the right specialist. Also an audit trail is needed with a monthly report that does not take two days to prepare.

# 2. Stakeholders & Users

| Role | Main Need | Type | Source |
|---|---|---|---|
| Front-desk staff | Enter referrals and see the current status. | Primary | `PROPOSAL_v0.md`, `INTERVIEW_NOTES.md`, Jordan's Words. |
| Referral coordinators | Track referrals that still need attention without relying on a spreadsheet. | Primary | `INTERVIEW_NOTES.md`, Walk Me Through Your Day. |
| Authorized clinicians and referring PCPs | Update progress when permitted and receive confirmation that a referral was received. | Primary / Secondary | `DISCOVERY.md`, MVP Hypothesis; `INTERVIEW_NOTES.md`, Stakeholders and Responsibilities. |
| Operations managers | See referral progress, history, and monthly totals. | Primary | `INTERVIEW_NOTES.md`, Jordan's Words. |
| Patients | Reach the appropriate specialist through a reliable referral process. | Secondary | `INTERVIEW_NOTES.md`, Stakeholders and Responsibilities. |
| IT and system administrators | Maintain access, deployment, and data connections. | Secondary | `INTERVIEW_NOTES.md`, Stakeholders and Responsibilities; `DISCOVERY.md`, Stakeholder Map. |
| Privacy and compliance staff | Review data handling, permissions, and audit records. | Secondary | Added from `DISCOVERY.md`, Stakeholder Map. |

# 3. The Workflow

## 3.1 Workflow Narrative

**Trigger:** A referral arrives by fax or phone, or a patient provides it in person.

Front-desk staff or a referral coordinator enters the referral. The app checks the required fields and warns about a possible duplicate. After a successful save, the app assigns a referral ID and shows the referral in the central list.

A coordinator searches for the referral, assigns it, and updates its status. Authorized clinicians may also update the status. Each change is saved in the audit history. Managers can review current referrals, their history, and monthly totals. The workflow ends when the referral reaches a final status and can still be found later.

**Proposed statuses:** Received, Needs Information, Ready for Review, Assigned, Scheduled, Completed, and Cancelled.

## 3.2 Module Decomposition

| Module | Responsibility | Sprint 1? |
|---|---|---|
| Intake & Validation | Enter referrals, check required fields, flag possible duplicates, and confirm a save. | Yes |
| Search & Status | Search, filter, assign, and update referrals. | Yes |
| Audit Trail | Record and display referral status history. | Yes |
| Reporting | Show manager totals and create a monthly report. | No |
| Access Control | Sign users in and enforce role permissions. | Yes |

<!-- PAGE BREAK -->

# 4. Critical User Journeys

## CUJ-1: Enter a Referral

**Actor:** Front-desk staff member  
**Trigger:** A new referral is received by the front desk.  
**Goal:** Save a complete referral in the central list.  
**Success:** The app shows a referral ID, a Received status, and a save confirmation.

**Failure cases:**

- A required field is missing, so the app shows which field must be fixed.
- A possible duplicate is found, so the app asks the user to review it.

| Step | User Action | System Response |
|---:|---|---|
| 1 | Open the referral form. | Show the intake fields. |
| 2 | Enter the referral details and submit. | Validate the fields and check for a possible duplicate. |
| 3 | Confirm the save. | Create the referral and show its ID and status. |

<!-- PAGE BREAK -->

## CUJ-2: Find and Update a Referral

**Actor:** Referral coordinator  
**Trigger:** A referral needs updating.  
**Goal:** Find it, update it, and confirm the change was saved.  
**Success:** Reopening the referral shows the new status and a matching history entry.

**Failure cases:**

- No referral matches the search, so the app shows a clear no-results message.
- The user lacks correct permissions, so the change is rejected.

| Step | User Action | System Response |
|---:|---|---|
| 1 | Search by referral ID or patient ID. | Show the matching referral(s). |
| 2 | Choose a new status and save. | Validate and store the change. |
| 3 | Reopen the referral and view history. | Show the saved status, actor, and time. |

<!-- PAGE BREAK -->

## CUJ-3: Review Monthly Progress

**Actor:** Operations manager  
**Trigger:** The monthly referral review process is started.  
**Goal:** See useful totals without rebuilding the spreadsheet.  
**Success:** The manager can view monthly counts by clinic and status within five minutes.

**Failure cases:**

- A clinic has no referrals, so the report shows zero instead of leaving it out.
- The report fails, so the app shows an error instead of incomplete totals.

| Step | User Action | System Response |
|---:|---|---|
| 1 | Select a month and clinic. | Show the selected report range. |
| 2 | Run the report. | Show totals by status and clinic. |
| 3 | Select a total. | Show the referrals included in that total. |

<!-- PAGE BREAK -->

# 5. User Stories & Acceptance Criteria

Every Must story points to a specific part of `INTERVIEW_NOTES.md`. Duplicate rules, status names, and performance targets are team proposals that still need stakeholder review.

## Module 1: Intake & Validation

| ID | User Story | Acceptance Criteria | Traces To | Priority | Sprint 1? |
|---|---|---|---|---|---|
| US-01 | As front-desk staff, I want to create a referral so that it enters one shared workflow. | - Given the required fields are complete, when I submit the form, then one referral is saved with an ID and Received status.<br>- Given a required field is blank, when I submit, then no referral is created and the missing field is identified. | `INTERVIEW_NOTES.md`, Referral Intake Information and Stakeholders and Responsibilities. | Must | Yes |
| US-02 | As a referral coordinator, I want the form to capture the information staff already receive so that I do not re-enter it in a spreadsheet. | - Given a valid intake, when it is saved, then the referral keeps the patient ID, reason, urgency, status, and other supporting details.<br>- Given an optional value is unavailable, when the form is submitted, then the referral can still be saved. | `INTERVIEW_NOTES.md`, Referral Intake Information and Walk Me Through Your Day. | Must | Yes |
| US-03 | As a referral coordinator, I want a possible-duplicate warning so that I can review the records before adding more work. | - Given an active referral has the same patient ID when a new one is submitted, then the app shows a duplicate warning.<br>- Given the user cancels after the warning, when the form closes, then no new referral is created. | `PROPOSAL_v0.md`, `DISCOVERY.md`, Problem and MVP Hypothesis. The matching rule is an assumption. | Should | Yes |

## Module 2: Search & Status

| ID | User Story | Acceptance Criteria | Traces To | Priority | Sprint 1? |
|---|---|---|---|---|---|
| US-04 | As clinic staff, I want to search by referral ID or patient ID so that I can answer status questions quickly. | - Given a match exists, when staff search by referral ID or patient ID, then the current referral and status are shown.<br>- Given no match exists, when staff search, then the app shows "No referrals found." | `INTERVIEW_NOTES.md`, Jordan's Words and Stakeholders and Responsibilities. | Must | Yes |
| US-05 | As a referral coordinator, I want to filter the list so that I can focus on referrals needing the same action. | - Given referrals have different statuses, when I choose a status filter, then only matching referrals are shown.<br>- Given no referrals match, when the filter runs, then the app shows an empty result and keeps the filter visible. | `INTERVIEW_NOTES.md`, Jordan's Words and Main Pain Points. | Must | Yes |
| US-06 | As a coordinator, I want to update a referral's status so that staff can trust its current progress. | - Given a permitted status change, when an authorized user saves it, then the new status remains after the referral is reopened.<br>- Given the user lacks permission or the status is invalid, when save is attempted, then the old status remains. | `INTERVIEW_NOTES.md`, Jordan's Words and Walk Me Through Your Day; `DISCOVERY.md`, MVP Hypothesis. | Must | Yes |

## Module 3: Audit Trail

| ID | User Story | Acceptance Criteria | Traces To | Priority | Sprint 1? |
|---|---|---|---|---|---|
| US-07 | As an operations manager, I want each status change recorded so that I know who changed it and when. | - Given a status change succeeds, when it is saved, then one history entry records the actor, time, old status, and new status.<br>- Given a change fails, when history is opened, then no entry claims it succeeded. | `INTERVIEW_NOTES.md`, Jordan's Words and Stakeholders and Responsibilities. | Must | Yes |
| US-08 | As an operations manager, I want to view a referral's history so that I can understand what happened. | - Given a referral has several changes, when I open its history, then the entries appear in time order.<br>- Given I am not allowed to view the referral, when I request its history, then no history is returned. | `INTERVIEW_NOTES.md`, Jordan's Words and Stakeholders and Responsibilities. | Must | Yes |
| US-09 | As a compliance reviewer, I want history records limited to approved roles so that referral activity stays private. | - Given an approved role, when history is requested, then the user can view it.<br>- Given an unauthenticated user, when history is requested, then access is denied. | `INTERVIEW_NOTES.md`, Key Needs Identified; `DISCOVERY.md`, Stakeholder Map. | Must | Yes |

## Module 4: Reporting

| ID | User Story | Acceptance Criteria | Traces To | Priority | Sprint 1? |
|---|---|---|---|---|---|
| US-10 | As an operations manager, I want a monthly status report so that I do not spend two days making one by hand. | - Given a valid month, when I run the report, then it shows referral counts by status.<br>- Given the report fails, when the request ends, then the app shows an error and does not label partial totals as complete. | `INTERVIEW_NOTES.md`, Jordan's Words and Walk Me Through Your Day. | Should | No |
| US-11 | As an operations manager, I want totals by clinic so that I can compare all three locations. | - Given referrals exist at several clinics, when the report runs, then totals are grouped by clinic and status.<br>- Given a clinic has no referrals, when the report runs, then that clinic shows zero. | `INTERVIEW_NOTES.md`, Organization Overview and Main Pain Points. | Should | No |
| US-12 | As a referral coordinator, I want to see referrals that still need attention so that I know what to work on next. | - Given open referrals need follow-up, when I open the attention view, then they appear with status and urgency.<br>- Given a referral is completed, when the view refreshes, then it no longer appears. | `INTERVIEW_NOTES.md`, Jordan's Words and Walk Me Through Your Day. | Should | No |

## Module 5: Access Control

| ID | User Story | Acceptance Criteria | Traces To | Priority | Sprint 1? |
|---|---|---|---|---|---|
| US-13 | As privacy staff, I want referral access limited by role so that patient information is protected. | - Given no signed-in user, when a referral page or endpoint is requested, then no referral data is returned.<br>- Given a role lacks edit permission, when it sends an update, then the update is rejected. | `INTERVIEW_NOTES.md`, Key Needs Identified; `DISCOVERY.md`, Stakeholder Map. | Must | Yes |
| US-14 | As read-only clinic staff, I want to see the current status without edit controls so that I can answer questions safely. | - Given a read-only user opens a permitted referral, when it loads, then the status is visible and edit controls are unavailable.<br>- Given that user sends an update directly, when the API checks it, then the update is rejected. | `INTERVIEW_NOTES.md`, Jordan's Words; `PROPOSAL_v0.md` §6 criterion 8. | Must | Yes |
| US-15 | As a system administrator, I want to assign staff roles so that access stays current when staffing changes. | - Given an administrator changes a user's role, when the user signs in again, then the new permissions apply.<br>- Given a non-administrator tries to change a role, when the request is checked, then it is rejected. | `INTERVIEW_NOTES.md`, Stakeholders and Responsibilities; `DISCOVERY.md`, Stakeholder Map. | Should | No |

<!-- PAGE BREAK -->

# 6. Quality Attributes

These are proposed MVP targets. The team should confirm them with the stakeholder before Sprint 1 is finalized.

| Attribute | Requirement | Verification |
|---|---|---|
| Performance | After startup, 95% of create, search, filter, and status requests finish within 2 seconds with 25 test users. | Run a 15-minute load test with synthetic referrals. |
| Availability | During a one-hour demo check, all 60 one-minute health checks return HTTP 200 after warm-up. | Save the probe results and run CUJ-1 and CUJ-2 before and after the check. |
| Usability / Accessibility | Four of five testers complete the create, search, and update tasks without help. Pages have labels, visible keyboard focus, and no serious automated accessibility findings. | Run a short usability test, a keyboard check, and an axe scan. |
| Security / Privacy | Every referral endpoint rejects unsigned-in users, and every update endpoint rejects roles without edit permission. No real PII or PHI is used in the class environment. | Run authorization tests and review the repository and demo data. |
| Auditability | Every saved status change has one history entry with the actor, time, old status, and new status. Failed changes have none. | Compare status changes with history records in an integration test. |
| Maintainability | Backend tests, Ruff, frontend lint, and the production build pass in CI. Each endpoint has a success test and a failure or permission test. | Require the CI checks before merge and review the test list. |

# 7. Constraints & Data Plan

## 7.1 Technical Constraints

**Stack and hosting:** React with TypeScript and Vite, FastAPI with Python 3.12, PostgreSQL, and Render. The database must not use Render's temporary web-service filesystem.

**Integration limits:** Referrals are entered manually or through an approved file import. The MVP does not connect directly to fax systems, health records, or specialist portals.

**Timeline:** Four students are building the project. Sprint 1 ends November 19, 2026. Intake, status tracking, audit history, and access control come before reporting.

## 7.2 External Systems

| Touchpoint | Data | Access | Limit |
|---|---|---|---|
| Fax, phone, and in-person intake | Referral details come in. | Staff enter them manually. | No automatic fax intake. |
| Referring PCP | Staff can confirm receipt and current status. | Existing phone or fax process. | No PCP account or portal. |
| Specialist portals | Staff may check them separately. | Manual only. | No direct integration. |
| PostgreSQL | Stores referrals, roles, statuses, and history. | API connection through `DATABASE_URL`. | Synthetic or approved data only. |
| Render | Hosts the class demo. | Git deployment over HTTPS. | Real patient data would require a separate review. |

## 7.3 Data Plan

**Primary source:** Synthetic referral records based on the field list in `INTERVIEW_NOTES.md`. Names, IDs, contact details, providers, and insurance values will be invented.

**Fallback:** A de-identified sample may be used only after written approval. Otherwise, all development and demos stay synthetic.

Only synthetic or explicitly approved data may be used. No real PII, PHI, or partner data may leave an approved environment.

## 7.4 Safeguards

**Privacy:** Store only the fields needed for the referral workflow. Do not place patient information in Git, tickets, AI prompts, logs, screenshots, or test data.

**Security:** Check roles on the server, keep secrets in environment variables, use HTTPS, validate input, and save each status change with its history record in one transaction.

**Intellectual property:** Use team-written code, course material, reviewed open-source packages, and approved data.

**Ethics:** The app tracks staff-entered information. It does not diagnose patients, choose specialists, or set urgency. Staff review duplicates and make all care decisions.

# 8. Out of Scope & Assumptions

## 8.1 Out of Scope

- Automatic fax, health-record, or specialist-portal integration.
- Patient or PCP accounts.
- Native mobile apps.
- Diagnosis, clinical recommendations, or automatic urgency scoring.
- Replacement of scheduling, billing, insurance, or patient-record systems.
- Production use with real patient data.

## 8.2 Assumptions

| ID | Assumption | If Wrong |
|---|---|---|
| A1 | Missing and difficult-to-track referrals are a priority problem. | Revisit the scope with coordinators and clinicians. |
| A2 | Synthetic records are enough until approved data becomes available. | Defer any story that depends on missing fields. |
| A3 | One core workflow can serve all three clinics. | Add clinic-specific rules and update filters and reports. |
| A4 | Patient ID plus specialist is a useful first duplicate check. | Change or remove US-03 after staff review. |
| A5 | The proposed status list matches the real workflow. | Update statuses, filters, reports, and tests. |
| A6 | Reporting can follow the Sprint 1 intake and status workflow. | Move reporting into Sprint 1 and reduce another commitment. |

<!-- PAGE BREAK -->

# 9. AI-Use Disclosure

| Artifact | Tool | Purpose | Verifier | Method |
|---|---|---|---|---|
| SRS and Word document | OpenAI Codex | Organize repo evidence, draft the SRS, and create the Word file. | Joshua Nardone, pending review | Compare the SRS with the interview notes, proposal, discovery record, contract, ADRs, walking skeleton, rubric, and rendered document. |

> Created with assistance from OpenAI Codex for drafting the SRS verified by Joshua Nardone using a section-by-section comparison with the repository sources, SRS rubric, and rendered document.
