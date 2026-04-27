# BA Peer Review Board

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-03
> **Approved by:** —

---

## Overview

The BA Peer Review Board is an internal web application that gives the Business Analyst team at Seaboard Foods a centralized, structured way to submit documentation for peer review, claim review assignments, provide structured feedback, and track submissions through a defined status workflow. Today, peer reviews happen informally — over email, Teams chats, or hallway conversations — with no consistency, no audit trail, and no way to know what's been reviewed or what's still waiting. This application replaces that ad-hoc process with a transparent review board where every submission is tracked, every review follows a checklist, and every state change is logged. The v1 scope covers submission, single-reviewer claim, structured feedback with configurable checklists per document type, a five-state status workflow, priority flagging, and a full audit trail.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | IT Strategy, Governance & PMO |
| **Level 2 Capability** | Portfolio & Project Mgmt (PMO) |
| **Sub-Capability** | Project Delivery Frameworks |
| **Rationale** | Peer review of BA documentation (BRDs, FRDs, user stories, etc.) is a quality assurance step within the project delivery lifecycle. This tool governs how project artifacts are reviewed and approved before they advance through delivery stages. Aligns with the same domain used by Approval Hub, which manages a related but distinct artifact approval workflow. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Submitter | BA team member who has documentation ready for peer review | Submit a document for review with appropriate metadata, track its status, and act on reviewer feedback |
| Reviewer | BA team member who reviews a colleague's documentation | Browse available submissions, claim one for review, evaluate it against a checklist, and provide structured feedback |
| Submitter-Reviewer | BA team member acting in both roles across different submissions | Submit their own work for review while also reviewing others' work — cannot review their own submission |
| Admin | BA team lead who configures document types and review checklists | Manage document type taxonomy, define and update review checklists per document type, and oversee the review board |

---

## User Journeys

### Journey 1 — Submit a Document for Review

**Persona:** Submitter
**Trigger:** A BA team member has completed a document and needs a peer review before finalizing

1. User opens the Peer Review Board and sees the review board — a list of all submissions with their current status
2. User clicks "Submit for Review" — a submission form opens
3. User selects a document type from the predefined taxonomy (e.g., BRD, FRD, User Story, Process Flow)
4. User enters a title for the submission (e.g., "Order Management BRD v2.1")
5. User pastes or enters the link to the document (SharePoint, OneDrive, Confluence, or any URL)
6. User's name is auto-populated as the submitter (based on their logged-in identity)
7. User selects a review-by date using a date picker — the date by which they need the review completed
8. User selects a priority level: Normal (default), High, or Critical
9. User optionally adds notes or context for the reviewer (e.g., "Please focus on the data flow section — it's new")
10. User clicks "Submit" — the submission appears on the board with status "Submitted" and a timestamp is recorded in the audit trail

**Success:** A submission is created in under 60 seconds with all required metadata. It appears on the board immediately and is visible to all team members.

### Journey 2 — Claim a Review

**Persona:** Reviewer
**Trigger:** A reviewer has capacity and wants to pick up a pending review

1. User opens the Peer Review Board and sees submissions in "Submitted" status — these are available for anyone to claim
2. User can filter by document type, priority, or review-by date to find the most appropriate or urgent item
3. User clicks on a submission to view its details: document type, title, link, submitter, submission date, review-by date, priority, and any submitter notes
4. User clicks "Claim Review" — the system assigns this user as the reviewer
5. The submission status changes from "Submitted" to "In Review"
6. The reviewer's name and the claim timestamp are recorded in the audit trail
7. The submission now shows the reviewer's name on the board, and other users can no longer claim it
8. The system prevents a user from claiming their own submission

**Success:** A reviewer can browse, select, and claim a submission in under 30 seconds. The board immediately reflects the new status and assignment.

### Journey 3 — Complete a Review with Feedback

**Persona:** Reviewer
**Trigger:** The reviewer has finished evaluating the document and wants to log their findings

1. Reviewer opens their claimed submission from the board (or from a "My Reviews" filter)
2. Reviewer sees the review checklist — a set of checklist items specific to the document type (e.g., for a BRD: "Business objectives clearly stated", "Scope boundaries defined", "Stakeholders identified")
3. Reviewer works through each checklist item, marking each as Pass, Fail, or N/A
4. For any item marked Fail, the reviewer adds a comment explaining the issue
5. Reviewer adds general comments in a free-text feedback section — overall observations, suggestions, or praise
6. Reviewer selects a review outcome:
   - **Approved** — the document meets quality standards; no changes needed
   - **Changes Requested** — the document needs revisions before it can be approved
7. Reviewer clicks "Submit Review"
8. If "Approved": the submission status changes to "Approved" and the audit trail records the decision, checklist results, and feedback
9. If "Changes Requested": the submission status changes to "Changes Requested", the checklist results and feedback are saved, and the submitter can see exactly what needs to be fixed

**Success:** The reviewer completes a structured review using the document-type-specific checklist. The submitter receives clear, actionable feedback — not a vague "looks good" or "needs work."

### Journey 4 — Respond to Changes Requested

**Persona:** Submitter
**Trigger:** The submitter's document has been reviewed and changes were requested

1. Submitter opens the Peer Review Board and sees their submission in "Changes Requested" status
2. Submitter clicks on the submission to view the reviewer's feedback: checklist results (Pass/Fail/N/A per item), item-level comments, and general feedback
3. Submitter revises the document based on the feedback (outside this application — in the actual document tool)
4. Submitter returns to the Peer Review Board and clicks "Re-submit for Review"
5. Submitter optionally adds notes describing what was changed (e.g., "Updated scope section per feedback, added missing stakeholder list")
6. The submission status changes from "Changes Requested" to "Re-submitted"
7. The re-submission event, notes, and timestamp are recorded in the audit trail
8. The original reviewer is still assigned — they will review the updated version

**Success:** The submitter can see exactly what needs to change, make revisions, and re-submit with context — all tracked in one place.

### Journey 5 — Re-review a Re-submitted Document

**Persona:** Reviewer
**Trigger:** A document the reviewer previously reviewed has been re-submitted after changes

1. Reviewer opens the Peer Review Board and sees the submission in "Re-submitted" status, still assigned to them
2. Reviewer clicks on the submission and sees the re-submission notes from the submitter
3. Reviewer can also see the previous review's checklist results and feedback for reference
4. Reviewer opens the document link and reviews the updated version
5. Reviewer completes the review checklist again (a fresh pass — all items reset to unchecked)
6. Reviewer selects an outcome: "Approved" or "Changes Requested" (another round)
7. Reviewer clicks "Submit Review" — the status updates accordingly and the audit trail records the new review cycle

**Success:** The reviewer has full context — previous feedback, submitter's change notes — and can efficiently re-evaluate. Multiple review cycles are supported until the document is approved.

### Journey 6 — View Audit Trail

**Persona:** Submitter, Reviewer, or Admin
**Trigger:** A user wants to see the full history of a submission — who did what and when

1. User opens any submission (active or completed) and navigates to the "History" tab
2. The history tab displays a chronological timeline of every event:
   - Submission created (by whom, when, document type, priority)
   - Review claimed (by whom, when)
   - Review completed (by whom, when, outcome, checklist summary)
   - Changes requested (checklist failures noted)
   - Re-submitted (by whom, when, revision notes)
   - Final approval (by whom, when)
   - Any status change with before/after states
3. Each entry shows the user, timestamp, and relevant details
4. The audit trail is immutable — entries cannot be edited or deleted

**Success:** Complete traceability — any team member can see the full lifecycle of a submission with no gaps or ambiguity.

### Journey 7 — Manage Document Types and Checklists (Admin)

**Persona:** Admin
**Trigger:** The team lead needs to add a new document type or update a review checklist

1. Admin navigates to the "Settings" section of the application
2. Admin sees the list of current document types (BRD, FRD, User Story, Process Flow, etc.)
3. Admin clicks "Add Document Type" or selects an existing one to edit
4. For a new type: admin enters the type name and defines the review checklist — a list of checklist items that reviewers must evaluate (e.g., "All requirements are numbered and testable", "Acceptance criteria are defined")
5. For an existing type: admin can add, remove, or reorder checklist items. Changes apply to new reviews only — in-progress reviews retain the checklist version they started with
6. Admin saves the changes — the updated type and checklist are immediately available
7. Admin can deactivate a document type — it disappears from new submissions but remains on historical data
8. Admin cannot delete a document type that has been used on any submission

**Success:** The team lead can tailor review standards per document type without code changes. Checklists evolve as the team's quality standards mature.

### Journey 8 — Filter and Triage the Review Board

**Persona:** Any user (Submitter, Reviewer, or Admin)
**Trigger:** A user wants to find specific submissions or see what needs attention

1. User opens the Peer Review Board and sees all submissions in a list/table view
2. User applies filters:
   - **Status:** Submitted, In Review, Changes Requested, Re-submitted, Approved
   - **Document Type:** BRD, FRD, User Story, etc.
   - **Priority:** Normal, High, Critical
   - **Submitter:** Filter by who submitted
   - **Reviewer:** Filter by who claimed the review
3. User can sort by submission date, review-by date, or priority
4. Critical and High priority submissions are visually distinguished (color-coded badges)
5. Submissions past their review-by date show an overdue indicator

**Success:** Any user can quickly find what they're looking for and identify what needs urgent attention.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| | **Submission** | |
| F1 | The system must allow a user to submit a document for review by providing: document type (from taxonomy), title, document link (URL), review-by date, and priority level | Must |
| F2 | The system must auto-populate the submitter's name from their logged-in identity | Must |
| F3 | The system must validate that the document link is a well-formed URL | Must |
| F4 | The system must validate that the review-by date is today or in the future | Must |
| F5 | The system must allow the submitter to add optional free-text notes providing context for the reviewer | Must |
| F6 | Upon submission, the system must set the status to "Submitted" and record the event in the audit trail | Must |
| F7 | The system must display all submissions on a central review board visible to all users | Must |
| | **Review Claim** | |
| F8 | The system must allow any user (except the submitter) to claim a submission that is in "Submitted" status | Must |
| F9 | The system must prevent a user from claiming their own submission for review | Must |
| F10 | When a review is claimed, the system must change the status to "In Review" and record the reviewer's name and timestamp in the audit trail | Must |
| F11 | Only one reviewer may be assigned to a submission at a time (single-reviewer model) | Must |
| F12 | A claimed submission must no longer be available for others to claim | Must |
| | **Review Completion & Feedback** | |
| F13 | When completing a review, the system must present the reviewer with the review checklist configured for that document type | Must |
| F14 | Each checklist item must be marked as Pass, Fail, or N/A by the reviewer | Must |
| F15 | For any checklist item marked Fail, the system must require the reviewer to enter a comment explaining the issue | Must |
| F16 | The system must provide a free-text general feedback field for overall observations | Must |
| F17 | The reviewer must select an outcome: "Approved" or "Changes Requested" | Must |
| F18 | If "Approved", the system must change the status to "Approved" and record the review decision, checklist results, and feedback in the audit trail | Must |
| F19 | If "Changes Requested", the system must change the status to "Changes Requested" and record the review decision, checklist results, and feedback in the audit trail | Must |
| F20 | The submitter must be able to view all feedback: checklist results (Pass/Fail/N/A per item), item-level comments, and general feedback | Must |
| | **Re-submission** | |
| F21 | When a submission is in "Changes Requested" status, the submitter must be able to re-submit it | Must |
| F22 | On re-submission, the system must allow the submitter to add notes describing what was changed | Should |
| F23 | On re-submission, the system must change the status to "Re-submitted" and record the event in the audit trail | Must |
| F24 | The original reviewer remains assigned to the re-submitted item — no re-claiming is needed | Must |
| F25 | Previous review feedback (checklist results and comments) must remain visible for reference during re-review | Must |
| F26 | On re-review, the checklist resets to unchecked — the reviewer evaluates the document fresh | Must |
| | **Status Workflow** | |
| F27 | The system must support the following statuses: Submitted → In Review → Changes Requested → Re-submitted → Approved | Must |
| F28 | Status transitions must follow the defined workflow — no skipping states (e.g., cannot go directly from Submitted to Approved without In Review) | Must |
| F29 | Each status must be visually distinct with a color-coded badge (e.g., Submitted=blue, In Review=amber, Changes Requested=red, Re-submitted=purple, Approved=green) | Must |
| | **Document Type Taxonomy** | |
| F30 | The system must provide the following default document types: BRD, FRD, User Story, Process Flow, Data Dictionary, Test Plan, Requirements Traceability Matrix, Wireframe/Prototype, Meeting Notes, Change Request | Must |
| F31 | Admins must be able to add, edit, and deactivate document types without code changes | Must |
| F32 | Deactivated document types must be hidden from new submissions but preserved on historical data | Must |
| F33 | Each document type must have an associated review checklist (configurable list of checklist items) | Must |
| F34 | The system must filter submissions by document type | Must |
| | **Priority / Urgency** | |
| F35 | Each submission must have a priority level: Normal (default), High, or Critical | Must |
| F36 | Priority must be visually indicated with color-coded badges — Normal=gray, High=orange, Critical=red | Must |
| F37 | The system must allow filtering submissions by priority | Must |
| F38 | The system must allow sorting submissions by priority (Critical first) | Should |
| | **Review Checklist / Rubric** | |
| F39 | Each document type must have a configurable review checklist — a list of items that reviewers evaluate | Must |
| F40 | Admins must be able to add, remove, and reorder checklist items for each document type | Must |
| F41 | Checklist changes must apply to new reviews only — in-progress reviews retain the checklist version they started with | Must |
| F42 | The system must provide sensible default checklists for each of the default document types | Should |
| | **Audit Trail** | |
| F43 | The system must maintain an immutable audit trail for every submission, logging: creation, claim, review completion (with outcome and checklist summary), re-submission, and final approval | Must |
| F44 | Each audit trail entry must include: user, timestamp, event type, and relevant details | Must |
| F45 | The audit trail must be displayed in chronological order as a timeline on the submission detail view | Must |
| F46 | The audit trail must not be editable or deletable by any user | Must |
| | **Review Board & Filtering** | |
| F47 | The system must display all submissions in a central board/table view with columns: title, document type, submitter, reviewer, status, priority, review-by date, submission date | Must |
| F48 | The system must support filtering by: status, document type, priority, submitter, reviewer | Must |
| F49 | The system must support sorting by: submission date, review-by date, priority | Must |
| F50 | Submissions past their review-by date must display an overdue visual indicator | Must |
| | **Identity** | |
| F51 | Users must be identified by a self-registered display name across all features — submissions, reviews, claims, and audit trail | Must |
| F52 | The system must remember the user's identity in the browser (localStorage) so they don't re-enter it on every visit | Must |
| F53 | The system must prevent impersonation — once a name is registered in a browser session, it persists until explicitly changed | Should |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | Pages must load and be interactive within 2 seconds on a modern browser over a local network |
| NF2 | Performance | The system must handle up to 20 concurrent users without degradation (headroom beyond the BA team size) |
| NF3 | Responsiveness | Layout must adapt to desktop (≥1024px) and tablet (≥768px) viewports. Mobile support is nice-to-have but not required for v1 |
| NF4 | Accessibility | All interactive elements must be keyboard-navigable |
| NF5 | Accessibility | Form inputs and controls must have associated labels and meet WCAG 2.1 Level AA contrast ratios |
| NF6 | Accessibility | Color must not be the sole indicator of status — text labels and icons must also convey meaning alongside color-coded badges |
| NF7 | Data Integrity | Audit trail records must be immutable — no mechanism to edit or delete audit entries |
| NF8 | Security | User input must be sanitized to prevent injection attacks (XSS, script injection) in all text fields |
| NF9 | Security | Document links must be validated as well-formed URLs but not fetched server-side (no SSRF risk) |
| NF10 | Hosting | Internal deployment only — no public internet exposure. Deployable as a static web app or lightweight server app |
| NF11 | Browser Support | Must work in latest Chrome and Edge (primary internal browsers). Firefox and Safari support is nice-to-have |
| NF12 | Maintainability | Document type and checklist configuration must be data-driven — changes must not require code modifications |
| NF13 | Data Storage | Persistent storage required (not localStorage-only) to support multi-user collaboration. Architect to determine backend approach |

---

## Out of Scope

- **Dashboard / Metrics View** — aggregate statistics, approval throughput charts, and review performance metrics are deferred to a future version (Enhancement 6, explicitly excluded by user)
- **Notifications / Reminders** — email, Teams, or in-app notifications when a submission is claimed, reviewed, or overdue are deferred (Enhancement 7, explicitly excluded by user)
- **Multi-Reviewer Support** — each submission has exactly one reviewer; parallel or sequential multi-reviewer workflows are deferred (Enhancement 9, explicitly excluded by user)
- **Team Member Directory / Availability** — no team roster, availability calendar, or workload balancing features (Enhancement 10, explicitly excluded by user)
- **File attachments / uploads** — v1 uses document links (URLs) only; file upload and storage are deferred
- **External identity provider integration** — no Entra ID, no OneLogin, no SAML/OIDC in v1. Users self-register with a display name
- **Email or Teams integration** — no external notifications or integrations
- **Reviewer reassignment** — once claimed, a review stays with the reviewer. Admin-level reassignment is deferred
- **Review SLA enforcement** — overdue indicators are visual only; no automatic escalation or reassignment
- **Public internet access** — internal only, no external user access
- **Mobile-native app** — web only; responsive design for tablet is in scope but dedicated mobile apps are not

---

## Decisions Made

> The user instructed the BA to proceed and make reasonable decisions. The following decisions were made and documented for transparency:

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | Self-registered display names (no external identity provider) | Consistent with the Approval Hub approach — lightweight identity suitable for a small internal team. Avoids infrastructure complexity for v1 |
| D2 | Single-reviewer model with self-claim (no assignment) | Aligns with peer review culture — reviewers volunteer rather than being assigned. Keeps v1 simple |
| D3 | Document types include 10 defaults covering common BA artifacts | Covers the breadth of BA deliverables at Seaboard Foods: BRD, FRD, User Story, Process Flow, Data Dictionary, Test Plan, RTM, Wireframe/Prototype, Meeting Notes, Change Request |
| D4 | Five-state workflow: Submitted → In Review → Changes Requested → Re-submitted → Approved | Matches the natural lifecycle of a peer review — submit, review, iterate, approve. No "Rejected" terminal state because the goal is to help documents improve, not reject them |
| D5 | Checklist items are Pass / Fail / N/A (not a numeric score) | Simple categorical assessment is faster and clearer than scoring rubrics. Fail requires a comment, ensuring actionable feedback |
| D6 | Previous review feedback preserved on re-review | Reviewers need context from prior rounds; submitters need to see what was fixed. Fresh checklist per cycle prevents stale marks |
| D7 | SPA web application architecture | Consistent with other deliverables in this workspace. Architect to determine specific framework |
| D8 | Persistent backend storage (not localStorage-only) | Multi-user collaboration requires shared state. Architect to decide between server-side storage or a shared service |

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | A submitter can create a submission with all required fields and see it on the review board | End-to-end walkthrough — create a submission with each document type; verify it appears on the board with correct status, priority, and metadata |
| S2 | A reviewer can claim a submission and the board reflects the status change | Walkthrough — claim a "Submitted" item; verify status changes to "In Review", reviewer name appears, and other users cannot claim it |
| S3 | A reviewer cannot claim their own submission | Attempt to claim own submission — verify the system prevents it |
| S4 | A reviewer can complete a review using the document-type-specific checklist and provide structured feedback | Walkthrough — complete a review with Pass/Fail/N/A on each checklist item, add comments on failures, add general feedback; verify all feedback is saved |
| S5 | A submitter can view review feedback and re-submit with change notes | Walkthrough after "Changes Requested" — verify checklist results visible, re-submit with notes, verify status changes to "Re-submitted" |
| S6 | A reviewer can re-review a re-submitted document with fresh checklist and previous feedback visible | Walkthrough — verify previous feedback accessible, new checklist is fresh, re-review completes successfully |
| S7 | The audit trail captures every state change with correct timestamps and users | Submit → Claim → Review → Re-submit → Re-review → Approve; verify every event appears in the timeline |
| S8 | Document types and checklists are admin-configurable without code changes | Admin adds a new document type with a custom checklist — verify it appears in the submission form and is used during review |
| S9 | Filtering by status, document type, and priority works correctly on the review board | Apply each filter individually and in combination — verify correct results |
| S10 | Priority badges display with correct visual treatment and overdue indicator shows for past-due submissions | Create submissions with each priority level and a past review-by date — verify visual indicators |
| S11 | The status workflow enforces valid transitions only | Attempt invalid state transitions — verify the system prevents them |
| S12 | The application is usable on a desktop (≥1024px) and tablet (≥768px) viewport | Open on both viewport sizes — verify layout is functional and readable |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| Q1 | What backend approach should be used — lightweight API + database, or a BaaS (e.g., Azure Table Storage, JSON file store)? | 🏛️ Architect | Pending |
| Q2 | Should the Architect target a lightweight SPA framework (e.g., Vue, Svelte) or React? | 🏛️ Architect | Pending |
| Q3 | Should there be a mechanism for a reviewer to unclaim a review (return it to "Submitted" status) if they can no longer complete it? | User | Pending — not included in v1 requirements, but may arise during use |
| Q4 | What are the default review checklists for each of the 10 document types? Should the BA define starter checklists or leave that to the admin post-launch? | User | Decided: Provide sensible defaults (F42) — Architect/Developer to define starter checklists during implementation |
| Q5 | Is there a retention policy for completed reviews and their audit trails? | 🏛️ Architect | Pending |
| Q6 | Should there be an "Archive" status for approved submissions to keep the active board clean? | 🏛️ Architect | Pending — may be addressed in Plan phase |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-03 | 🔍 Business Analyst | Initial draft — v1 scope with 6 approved enhancements, 4 explicitly excluded enhancements, 8 user journeys, 53 functional requirements, 13 non-functional requirements |
