| Team Name | Team 11 |
|---|---|
| **Team Members** | Josh Nardone — Developer/Owner/Scrum Master<br>Jack Meyer — Developer<br>Jonathan Hua-Phan — UI Developer<br>Gabriel Diaz — Developer |
| **Pathway** | Faculty-provided case |
| **Repository** | [github.com/4960-f26/comp4960-team-11](https://github.com/4960-f26/comp4960-team-11) |
| **Date Submitted** | 10/1/2026 |
| **Readiness Gate Status** | x Pass |

## 1. Problem Statement

The current spreadsheet-based referral process requires front desk staff and referral coordinators to enter and update the same information, resulting in duplicate, missing, or inaccurate records. Reducing this manual work would eliminate time-consuming monthly data cleanup and allow referral coordinators to focus on higher-priority tasks.

### Context

The main way referrals are submitted is through primary care providers by fax or phone, but patients are also able to call or come in person with a referral, where either a front-desk attendant will create a referral intake or it will be sent to a referral coordinator. (`INTERVIEW_NOTES.md`, referral coordinator Jordan, Q: “What is the main way referrals are submitted?”) After a referral has been received, the information needs to be manually entered into a spreadsheet, which takes up most of a referral coordinator’s time. At the end of the month, a monthly report is also manually generated, taking up more of the referral coordinators’ time. (`INTERVIEW_NOTES.md`, referral coordinator Jordan, Q: “Walk me through your day as a referral coordinator.”) Operations managers currently have difficulty tracking the progress of referrals because no status is listed in the spreadsheet and the spreadsheet is always growing. (`INTERVIEW_NOTES.md`, referral coordinator Jordan, Q: “What are some of the biggest challenges to your jobs?”)

## 2. Approved Pathway & Readiness-Gate Status

**Pathway:** ☒ Faculty-provided case

**Gate decision:** ☒ Pass ☐ Conditional Pass ☐ Not Yet Cleared

**Decision date:** 10/1/2026<br>
**Signed off by:** [instructor/TA]

## 3. Stakeholders & Needs

| Stakeholder | Need | Evidence Citation (`INTERVIEW_NOTES.md`) |
|---|---|---|
| Front-Desk Staff | Needs fast referral entry and visible status at the point of patient contact. | [Jordan’s words](INTERVIEW_NOTES.md#in-jordans-words-what-do-you-want-us-to-build): “Front-desk staff should be able to see a referral’s current status.” |
| Referral Coordinator | Wants less manual tracking across spreadsheets, faxes, and specialist portals. | [Jordan’s words](INTERVIEW_NOTES.md#in-jordans-words-what-do-you-want-us-to-build): “Referral coordinators should be able to track what still needs attention.” |
| Clinic Operations Manager | Needs visibility into referral statuses and history, an audit trail, and a monthly report. | [Stakeholders and Responsibilities](INTERVIEW_NOTES.md#stakeholders-and-responsibilities): “Operations managers: Need visibility into referral statuses and a clear history of referral activity”; [Jordan’s words](INTERVIEW_NOTES.md#in-jordans-words-what-do-you-want-us-to-build): “I need an audit trail and a monthly status report.” |
| PCP / Clinician | Needs confirmation that a submitted referral was received. | [Stakeholders and Responsibilities](INTERVIEW_NOTES.md#stakeholders-and-responsibilities): “Primary care providers (PCPs): Need confirmation that submitted referrals were received.” |
| Patients | Need to be connected with the appropriate specialist through the referral process. | [Stakeholders and Responsibilities](INTERVIEW_NOTES.md#stakeholders-and-responsibilities): “Patients: Need to be connected with the appropriate specialist through the referral process.” |

## 4. Scope — MVP Boundary & Out-of-Scope

### MVP Boundary

By the MVP demonstration, an authorized clinic staff member can create a referral, find it in the centralized referral list using search or filters, update its status, and reopen it to confirm that the change was saved.

**MVP:** The website will display all referrals in a table that authorized users can sort, search, and filter. Role-based permissions will determine who can create and edit referrals. When a referral is created or updated, the application will send the information to the backend through an API, and the backend will store the changes in the database.

### Explicitly Out of Scope

- Automated integration with fax systems and specialist portals
- Patient accounts / self-service portal
- Native mobile applications

## 5. Process & Tooling

### Events & Cadence

- **Standups:** Monday, Wednesday, and Thursday from 5:00–5:15 p.m. before class or lab.
- **Sprint length and review:** Two weeks, with a sprint review every other Thursday from 7:00–7:15 p.m. after lab.
- **Retrospective:** Every other Thursday from 7:15–7:30 p.m., immediately following the sprint review.

### Board

[GitHub Projects](https://github.com/orgs/4960-f26/projects/7)

### Review Rules

No one may push directly to `main`. Every pull request must pass the configured lint and test checks, receive approval from at least one teammate who is not the author, and have all review comments addressed. After those conditions are met, the pull-request author may squash and merge the change. Requests for additional review are posted in the team’s Discord channel.

### Definition of Done

A task is done when its acceptance criteria are met, relevant tests and documentation are updated, lint and test checks pass, the author has reviewed the change, at least one teammate has approved it, all review comments are resolved, and the pull request is squash-merged into `main`. If the ticket includes a deployment, the change must also be deployed and verified in the named environment.

## 6. Acceptance Criteria for the MVP

| # | Given | When | Then |
|---:|---|---|---|
| 1 | Given a referral coordinator wants to log a referral | When they enter the patient ID, referring provider, requested specialist, reason, and urgency and select **Submit** | Then the referral is saved and appears in the referral list with its current status. |
| 2 | Given an operations manager wants to check the progress of a referral | When they search for and select the referral | Then the referral list displays the selected referral’s current status. |
| 3 | Given a front-desk attendant receives a patient with a referral | When the attendant enters the patient’s referral information into the submission form | Then the system creates the referral and confirms that it was submitted. |
| 4 | Given a PCP wants confirmation about a specific referral | When authorized clinic staff search using the patient or referral ID | Then the staff can view the matching referral and confirm its current status to the PCP. |
| 5 | Given a patient comes to the clinic with a referral to submit | When the patient provides the referral information and the front-desk attendant submits the form | Then the system confirms that the referral was saved and displays it in the referral list. |
| 6 | Given the referral list contains referrals with different statuses | When a staff member filters the list by a selected status | Then only referrals with that status are displayed. |
| 7 | Given a referral coordinator needs to update an existing referral | When they edit its status and save the change | Then the updated status appears in the referral list. |
| 8 | Given a user does not have permission to edit referrals | When they open an existing referral | Then they can view the permitted information but cannot edit or save changes. |

## 7. Risks & Assumptions

| # | Risk / Assumption | Why It Matters | Mitigation / Test Plan | Owner |
|---:|---|---|---|---|
| 1 | We believe operations managers need a consistent, visible referral status to monitor referral progress. | If this is wrong, status tracking may provide little value or fail to show the information managers actually need. | Have an operations manager use the proposed status list to determine the next action for five synthetic referrals; revise any status that is unclear or missing. | Jack |
| 2 | We believe referral coordinators need a more consistent workflow with less manual data entry. | If this is wrong, the new workflow may not save time or may omit information coordinators rely on. | Time entry for five synthetic referral scenarios in the current workflow and the prototype, record missing or duplicated fields, and revise the intake form based on the results. | Jack |
| 3 | We assume one referral-status workflow can serve all three clinic sites. | If clinic workflows differ, a single status model could misclassify referrals or force staff to use workarounds. | Ask a staff representative from each clinic to review the proposed workflow using the same synthetic referral scenarios, then document and resolve any site-specific differences. | Jack |

## 8. AI-Use Disclosure Appendix

- **Section 1:** Created with assistance from ChatGPT and OpenAI Codex for professional rewording, source-structure correction, and Markdown conversion; verified by Josh using `INTERVIEW_NOTES.md` and the source proposal PDF.
- **Section 2:** Created with assistance from ChatGPT and OpenAI Codex for professional rewording and Markdown conversion; verified by Josh using the readiness-gate information in the source proposal PDF.
- **Section 3:** Created with assistance from ChatGPT and OpenAI Codex for professional rewording, Markdown conversion, and evidence alignment; verified by Josh using `INTERVIEW_NOTES.md` and the source proposal PDF.
- **Section 4:** Created with assistance from ChatGPT and OpenAI Codex for professional rewording, Markdown conversion, and MVP-boundary clarification; verified by Josh using the team's stated scope and the source proposal PDF.
- **Section 5:** Created with assistance from ChatGPT and OpenAI Codex for professional rewording, Markdown conversion, and process clarification; verified by Josh using `CONTRACT.md`, the course schedule, the pull-request template, and the configured CI workflow.
- **Section 6:** Created with assistance from ChatGPT and OpenAI Codex for professional rewording, Markdown conversion, and acceptance-criteria clarification; verified by Josh using the stated MVP and the Given/When/Then quality criteria in the source proposal PDF.
- **Section 7:** Created with assistance from ChatGPT and OpenAI Codex for professional rewording, Markdown conversion, and risk-test clarification; verified by Josh using `INTERVIEW_NOTES.md`, the organization overview, and the source proposal PDF.
- **Section 8:** Created with assistance from ChatGPT and OpenAI Codex for Markdown conversion and disclosure formatting; verified by Josh using `AI_LOG.md` and the disclosure requirements in the source proposal PDF.

Full AI usage log: [AI_LOG.md](AI_LOG.md)

## Submission Checklist

- [ ] Proposal is committed to the team repository as a reviewed pull request by Thursday, October 1, 2026.
- [x] Every citation in Section 3 (Stakeholders & Needs) resolves to a real line in `INTERVIEW_NOTES.md`.
- [x] Readiness Gate status is recorded with a decision date (Section 2).
- [x] Every acceptance criterion in Section 6 is testable by someone outside the team.
- [x] AI-Use Disclosure Appendix (Section 8) includes the AI-touched sections.
- [x] Every section below has a named owner.

### Section Owners

| Section | Owner |
|---|---|
| 1. Problem Statement | Jack Meyer |
| 2. Approved Pathway & Readiness-Gate Status | Gabriel Diaz |
| 3. Stakeholders & Needs | Jon Hua-Phan |
| 4. Scope — MVP Boundary & Out-of-Scope | Jon Hua-Phan and Josh Nardone |
| 5. Process & Tooling | Josh Nardone |
| 6. Acceptance Criteria for the MVP | Jack Meyer and Josh Nardone |
| 7. Risks & Assumptions | Jack Meyer |
| 8. AI-Use Disclosure Appendix | Josh Nardone |
