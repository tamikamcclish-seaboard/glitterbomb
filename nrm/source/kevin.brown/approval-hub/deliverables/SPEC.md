# Approval Hub

> **Status:** Pending Approval
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-02
> **Approved by:** —

---

## Overview

Approval Hub is a lightweight, internal-only web application that gives teams a single organized hub to submit, track, and approve project delivery artifacts — replacing scattered email chains with a structured, transparent approval workflow. Users can create approval requests for different document types (BRDs, Wireframes, UAT Test Cases, and more), assign approvers, provide mandatory reasoning for every approval or rejection decision, and track how long each request has been pending. The MVP handles parallel reviewers within approval steps, elapsed-time tracking for visibility, in-app notifications, comments and discussion threads, attachments, and a full audit trail. Document types are admin-configurable so the system adapts to evolving project delivery needs without code changes. Designed for approximately 10 internal users with simple name-based identification (no external identity provider), Approval Hub delivers traceability and accountability where email chains fall short.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | IT Strategy, Governance & PMO |
| **Level 2 Capability** | Portfolio & Project Mgmt (PMO) |
| **Sub-Capability** | Project Delivery Frameworks |
| **Rationale** | Manages approval of IT project delivery artifacts — BRDs, Wireframes, UAT Test Cases — within PMO governance. Tracks the approval status of project deliverables, providing traceability and accountability for project milestone sign-offs. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Submitter | Employee who creates and submits a document for approval | Submit documents for review with supporting context, track status, and get clear visibility into where each request stands |
| Approver | Manager or team member assigned to review and approve/reject a document | Review pending items, provide a decision with mandatory reasoning, and keep the approval queue moving |
| Submitter-Approver | Person who both submits and approves on the same request (different steps) | Participate in multi-step workflows where they own some steps — cannot self-approve the step they submitted |
| Admin | User who manages document types and system configuration | Configure document types, manage form field templates, and keep the system organized without code changes |

---

## User Journeys

### Journey 1 — Submit a New Approval Request

**Persona:** Submitter
**Trigger:** User has a document (BRD, wireframe, UAT test case, etc.) ready for approval

1. User logs into Approval Hub and lands on their personal dashboard showing pending and recent requests
2. User clicks "New Request" — a creation form opens
3. User selects a document type from the dropdown (e.g., BRD, Wireframe, UAT Test Cases) — the list is admin-configurable
4. User enters a title and description for the request
5. User fills in any structured form fields associated with the selected document type (e.g., project name, version number)
6. User attaches one or more files (the actual document artifact — PDF, image, Word doc, etc.)
7. User defines the approval steps: for each step, they add one or more approvers (parallel approval). The system allows the submitter to assign themselves as an approver on a different step than the one they submitted
8. User reviews the summary — document info, attachments, and approval steps with assigned approvers
9. User clicks "Submit" — the request is created with status "Pending", all step-1 approvers are notified, and the elapsed timer begins
10. User sees the request appear on their dashboard with status "Pending" and a live elapsed-time indicator

**Success:** A new approval request is submitted with document, attachments, and approval steps in under 2 minutes. All assigned approvers are notified immediately.

### Journey 2 — Review and Approve or Reject a Request

**Persona:** Approver
**Trigger:** Approver receives an in-app notification that a document needs their review

1. Approver sees a notification badge on the Approval Hub header indicating pending items
2. Approver clicks the notification badge and sees a list of pending approval requests assigned to them
3. Approver clicks on a request to open the detail view
4. Approver reviews the request metadata: title, description, document type, submitter, submission date, and elapsed time since submission
5. Approver views or downloads attached files directly from the detail view
6. Approver reads any existing comments or discussion threads on the request
7. Approver clicks "Approve" or "Reject"
8. A mandatory reasoning dialog appears — the approver **must** enter a written justification for their decision before confirming (the confirm button is disabled until reasoning is provided)
9. Approver writes their reasoning and clicks "Confirm"
10. The system records the decision, reasoning, timestamp, and approver identity in the audit trail. If all approvers on the current step have approved, the request advances to the next step (or completes if this was the final step). If rejected, the request status changes to "Rejected"

**Success:** An approver can review all context, make an informed decision, and provide mandatory reasoning in a single workflow — no switching between email, chat, and file shares.

### Journey 3 — Add Comments and Request More Information

**Persona:** Approver (or Submitter)
**Trigger:** Approver needs clarification before making a decision, or submitter wants to add context

1. User opens the request detail view
2. User scrolls to the comments/discussion section at the bottom of the request
3. User types a comment in the text input — e.g., "Can you clarify the scope of requirement F3?"
4. User optionally attaches a file to the comment (e.g., a screenshot or revised document)
5. User clicks "Post Comment"
6. The comment appears in the chronological discussion thread with the user's name, timestamp, and any attachment
7. All participants on the request (submitter + all approvers) receive an in-app notification about the new comment
8. The submitter (or another participant) reads the comment and replies in the same thread
9. The discussion continues until the approver has enough information to make a decision
10. The entire comment thread is preserved as part of the request's permanent audit history

**Success:** Questions and clarifications happen inside the request — no side-channel conversations. The full discussion is part of the audit record.

### Journey 4 — View Approval History and Audit Trail

**Persona:** Submitter or Approver
**Trigger:** User wants to see the full history of a request — who did what and when

1. User opens a request from the dashboard (active or completed)
2. User navigates to the "History" tab within the request detail view
3. The history tab displays a chronological timeline of every event:
   - Request created (by whom, when)
   - Each approval step activated (when, who was assigned)
   - Each approve/reject decision (by whom, when, mandatory reasoning displayed)
   - Every comment posted (by whom, when, content)
   - Every file attachment added (by whom, when, filename)
   - Status changes (Pending → Approved, Pending → Rejected)
4. Each timeline entry shows the elapsed time between events (e.g., "3 hours after submission")
5. User can filter the timeline by event type (decisions only, comments only, all events)
6. User can export or print the audit trail for record-keeping
7. The audit trail is immutable — no entries can be edited or removed

**Success:** Complete traceability — any stakeholder can see exactly what happened, who did it, and when, with no gaps.

### Journey 5 — Manage Document Types (Admin)

**Persona:** Admin
**Trigger:** A new type of document needs approval tracking (e.g., a new artifact type is introduced)

1. Admin navigates to the "Settings" or "Admin" section of Approval Hub
2. Admin sees the current list of document types (BRD, Wireframe, UAT Test Cases, etc.)
3. Admin clicks "Add Document Type"
4. Admin enters the new type name (e.g., "Architecture Decision Record")
5. Admin optionally defines structured form fields for the new type (e.g., "Decision Owner", "Impact Area") — each field has a name, type (text, date, dropdown), and required/optional flag
6. Admin saves the new document type
7. The new type immediately appears in the document type dropdown when any user creates a new request
8. Admin can also edit existing document types to update names or form fields
9. Admin can deactivate a document type — deactivated types are hidden from new requests but preserved on historical requests
10. Admin cannot permanently delete a document type that has been used on any historical request

**Success:** New document types can be added without code changes or redeployment. The system adapts to evolving project delivery needs.

### Journey 6 — View and Act on Notifications

**Persona:** Submitter or Approver
**Trigger:** User opens Approval Hub and wants to see what needs their attention

1. User sees a notification badge on the header showing the count of unread notifications
2. User clicks the badge to open the notification panel (slide-out or dropdown)
3. The panel shows a chronological list of notifications:
   - "You have been assigned as an approver on: [Request Title]"
   - "[Approver Name] approved your request: [Request Title]"
   - "[Approver Name] rejected your request: [Request Title]"
   - "New comment on: [Request Title]"
4. Each notification shows a timestamp and links directly to the relevant request
5. User clicks a notification to navigate to the request detail view — the notification is marked as read
6. User can mark all notifications as read with a single action
7. Notifications persist until read — they are not auto-dismissed on a timer
8. The notification panel updates in real-time as new events occur while the user is active

**Success:** Users never miss a pending action. The notification system eliminates the need to manually poll for updates.

### Journey 7 — Track Delivery Progress on HPE Modules

**Persona:** Submitter (Business Analyst)
**Trigger:** User wants to view or update the approval status of HPE system modules across delivery document types

1. User logs into Approval Hub and clicks the "Delivery Tracking" tab to navigate to the tracking matrix view
2. User sees a matrix grid with rows representing HPE menu items (e.g., Source Generics, Deductions, Producers) and columns representing document types (BRD, Figma Wireframes, Testing)
3. Each column header displays three progressive status flags — Reviewed, Ready for Approval, Approved — representing the aggregate status of all rows for that document type
4. User clicks into a specific cell (row × column intersection) to expand it — the expanded view shows the current checkmark status and a free-text notes field
5. User checks "Reviewed" on the cell — this enables the "Ready for Approval" checkbox for that cell
6. User checks "Ready for Approval" — this enables the "Approved" checkbox for that cell
7. User adds a note to the cell (e.g., "Reviewed by Kevin on 4/6 — minor feedback sent to dev team") — the note is saved with timestamp and user name
8. User closes the cell detail and sees the cell's checkmark indicator updated on the matrix grid
9. User views overall progress indicators on each column header (e.g., "6/8 items Reviewed for BRD")
10. User clicks "Add Row" to add a new HPE menu item to the matrix — enters the item name and it appears as a new row immediately
11. User can remove a row that is no longer needed — the row is deactivated and hidden from the active view but preserved in history

**Success:** A BA can see at a glance which HPE modules have been reviewed, are ready for approval, or are fully approved across all delivery document types — and can update status with notes in seconds.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| | **Request Creation & Submission** | |
| F1 | The system must allow a user to create a new approval request by selecting a document type, entering a title, and entering a description | Must |
| F2 | The system must display a personal dashboard showing the user's submitted requests and requests awaiting their approval | Must |
| F3 | The system must allow the submitter to fill in structured form fields associated with the selected document type (e.g., project name, version number) during request creation | Must |
| F4 | The system must allow the submitter to define one or more approval steps on a request, each with one or more assigned approvers | Must |
| F5 | The system must display a review summary (document info, attachments, approval steps, assigned approvers) before the submitter confirms submission | Must |
| F6 | Upon submission, the request must be created with status "Pending", step-1 approvers must be notified, and the elapsed timer must begin | Must |
| F7 | Users must be identified by a self-registered display name across all features — submissions, approvals, comments, and audit trail (no external identity provider in MVP) | Must |
| | **Document Types & Configuration** | |
| F8 | The system must support configurable document types (BRD, Wireframe, UAT Test Cases as defaults) selectable when creating a request | Must |
| F9 | The system must allow admins to add, edit, and deactivate document types without code changes or redeployment | Must |
| F10 | Each document type must support a configurable set of structured form fields (text, date, dropdown) with required/optional designations | Should |
| F11 | Deactivated document types must be hidden from new requests but preserved on all historical requests that used them | Must |
| | **Approval Workflow** | |
| F12 | The system must support parallel approval within a step — multiple approvers can review and decide simultaneously | Must |
| F13 | A step is considered approved only when **all** assigned approvers on that step have approved | Must |
| F14 | The system must require a mandatory written reasoning/justification for every approve or reject decision — the confirm button must be disabled until reasoning is provided | Must |
| F15 | The system must allow a submitter to also be an approver on the same request, provided they are not approving a step where they are the sole submitter (no self-approval on the same step they created) | Must |
| F16 | If any approver on any step rejects, the system must mark the entire request as "Rejected" | Must |
| | **Elapsed Time Tracking** | |
| F17 | The system must display elapsed time since submission on every pending request (updated in real-time or near-real-time) | Must |
| F18 | The system must display elapsed time per approval step — how long the current step has been waiting for a decision | Must |
| F19 | The system must display elapsed time per individual approver assignment — how long a specific approver has had a pending item | Should |
| F20 | Elapsed times must be displayed in human-readable format (e.g., "2 hours ago", "3 days, 4 hours") | Must |
| | **Approval Status & Lifecycle** | |
| F21 | The system must support the following request statuses: Pending, Approved, Rejected | Must |
| F22 | Upon approval of the current step, the system must automatically advance the request to the next step and notify the next step's approvers | Must |
| F23 | Upon approval of the final step, the system must mark the request as "Approved" | Must |
| F24 | The system must allow users to filter requests by status (Pending, Approved, Rejected) | Must |
| F25 | The system must allow users to sort requests by submission date, elapsed time, or status | Should |
| | **Comments & Discussion** | |
| F26 | The system must allow any participant (submitter or approver) to post comments on a request | Must |
| F27 | Comments must be displayed in chronological order as a discussion thread | Must |
| F28 | The system must allow file attachments on comments | Should |
| F29 | Posting a comment must trigger an in-app notification to all other participants on the request | Must |
| F30 | Comments must be immutable once posted (no editing or deleting) to preserve audit integrity | Must |
| | **In-App Notifications** | |
| F31 | The system must display an in-app notification badge (unread count) in the application header | Must |
| F32 | The system must generate notifications for: new approval assignment, approval decision, rejection decision, and new comment | Must |
| F33 | Clicking a notification must navigate the user to the relevant request | Must |
| F34 | Users must be able to mark individual notifications as read by clicking them | Must |
| F35 | Users must be able to mark all notifications as read with a single action | Should |
| F36 | Notifications must persist until explicitly marked as read — no auto-dismissal | Must |
| | **Attachments & Files** | |
| F37 | The system must allow the submitter to attach one or more files to a request (PDF, PNG, JPG, DOCX, XLSX, PPTX) | Must |
| F38 | The system must allow users to view or download attached files directly from the request detail view | Must |
| F39 | The system must display file metadata (filename, size, upload date, uploader) for each attachment | Must |
| F40 | The system must enforce a maximum file size per attachment (configurable, default 25 MB) | Must |
| | **Audit Trail** | |
| F41 | The system must maintain a complete, immutable audit trail for every request, logging: creation, step activations, decisions (with reasoning), comments, attachments, and status changes | Must |
| F42 | The audit trail must display events in chronological order as a timeline, showing elapsed time between consecutive events | Must |
| F43 | Users must be able to filter the audit trail by event type (decisions, comments, all) | Should |
| | **Delivery Tracking Matrix** | |
| F44 | The system must provide a Delivery Tracking tab/view as a separate section in the app, accessible from the main navigation | Must |
| F45 | The tracking view must display a matrix with columns for BRD, Figma Wireframes, and Testing | Must |
| F46 | Each column must display three progressive status flags: Reviewed, Ready for Approval, Approved | Must |
| F47 | Status flags must be progressive — Ready for Approval must be disabled until Reviewed is checked; Approved must be disabled until Ready for Approval is checked | Must |
| F48 | Rows represent HPE menu items and must be user-configurable (add/remove) without code changes | Must |
| F49 | The system must provide the following default rows: Source Generics, Deductions, Producers, Carcass Merit Program, Contract, Pricing Option, Freight Zone, Employees | Must |
| F50 | Each cell (row × column intersection) must have an individual checkmark indicator reflecting its current progressive status | Must |
| F51 | Each cell must support a free-text notes field | Must |
| F52 | Users must be able to expand/open a cell to view and edit its checkmark status and notes | Must |
| F53 | Column-level status flags must reflect aggregate progress across all rows (e.g., column shows "Reviewed" only when all rows in that column are reviewed) | Must |
| F54 | Progress indicators must show how many rows have reached each status per column (e.g., "6/8 Reviewed") | Must |
| F55 | Users must be able to add new rows (new HPE menu items) at any time without code changes | Must |
| F56 | Users must be able to remove/deactivate rows — deactivated rows are hidden from the active view but preserved in history | Must |
| F57 | Cell notes must be saved with a timestamp and the name of the user who wrote them | Must |
| F58 | All delivery tracking changes (status flag updates, note edits, row additions/removals) must be captured in the audit trail | Must |

---

## Screen Inventory

| # | Screen | Description |
|---|--------|-------------|
| S-1 | Personal Dashboard | User's home view — submitted requests and requests awaiting their approval |
| S-2 | New Request Form | Multi-step form for creating an approval request |
| S-3 | Request Detail View | Full request view with metadata, attachments, comments, and approval actions |
| S-4 | History / Audit Trail | Chronological timeline of all events on a request |
| S-5 | Notification Panel | Slide-out or dropdown showing unread notifications |
| S-6 | Admin — Document Types | List, add, edit, and deactivate document types |
| S-7 | Admin — Form Field Config | Configure structured fields per document type |
| S-8 | User Registration | Self-register with a display name |
| S-9 | Delivery Tracking Matrix | Matrix grid of HPE menu items × document types with progressive status flags, cell notes, and progress indicators |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | Pages must load and be interactive within 2 seconds on a modern browser over a local network |
| NF2 | Performance | The system must handle up to 50 concurrent users without degradation (headroom beyond the ~10 expected users) |
| NF3 | Responsiveness | Layout must adapt to desktop (≥1024px) and tablet (≥768px) viewports. Mobile support is nice-to-have but not required for MVP |
| NF4 | Accessibility | All interactive elements must be keyboard-navigable |
| NF5 | Accessibility | Form inputs and controls must have associated labels and meet WCAG 2.1 Level AA contrast ratios |
| NF6 | Accessibility | Color must not be the sole indicator of status — icons, text labels, or patterns must also convey meaning |
| NF7 | Data Integrity | Audit trail records must be immutable — no mechanism to edit or delete audit entries |
| NF8 | Data Storage | File attachments must be stored server-side with no risk of loss on browser cache clear |
| NF9 | Hosting | Internal deployment only — no public internet exposure |
| NF10 | Browser Support | Must work in latest Chrome and Edge (primary internal browsers). Firefox and Safari support is nice-to-have |
| NF11 | Security | User input must be sanitized to prevent injection attacks (XSS, script injection) |
| NF12 | Maintainability | Document type configuration must be data-driven — adding a new type must not require code changes |

---

## Capabilities — MVP vs. Deferred

| # | Capability | MVP | Deferred | Notes |
|---|-----------|-----|----------|-------|
| R1 | Multi-level approval chains | — | ✅ | MVP supports single approver per step with parallel approval; multi-level chains deferred |
| R2 | Delegation & proxy approval | — | ✅ | Small team (~10 users) — not needed yet |
| R3 | SLA tracking with auto-escalation | — | ✅ | Elapsed time visibility is in MVP; auto-escalation deferred |
| R4 | In-app notifications | ✅ | — | Lightweight badge + notification panel |
| R5 | Full audit trail & history log | ✅ | — | Essential for traceability and accountability |
| R6 | Bulk approval operations | — | ✅ | Low volume with ~10 users — not needed yet |
| R7 | Conditional routing rules | — | ✅ | No threshold-based routing requirements identified |
| R8 | Comments & discussion threads | ✅ | — | Supports "request more info" workflows before approve/reject |
| R9 | Dashboard & approval analytics | — | ✅ | Future enhancement — basic dashboard in MVP, analytics deferred |
| R10 | Attachments & file support | ✅ | — | Required for wireframes, test cases, and other document artifacts |
| R11 | Delivery Tracking Matrix | ✅ | — | Matrix view tracking HPE module approval status across BRD, Wireframes, and Testing with progressive flags, notes, and configurable rows |

---

## Out of Scope

- **External identity provider integration** — no Entra ID, no OneLogin, no SAML/OIDC in MVP. Users self-register with a display name
- **Email or Teams notifications** — Teams integration is planned for a future version; MVP uses in-app notifications only
- **Multi-level approval chains** — MVP supports one approver per step with parallel steps; chained multi-level hierarchies deferred
- **Delegation and proxy approval** — not needed for a ~10 user team in MVP
- **SLA-based auto-escalation** — elapsed time tracking is in scope for visibility, but automatic actions (reminders, re-routing) are deferred
- **Bulk approval operations** — volume is too low to justify; users approve one at a time
- **Conditional / threshold-based routing** — no business rules for automatic routing based on document value or type
- **Dashboard & approval analytics** — aggregate metrics, approval throughput charts, and bottleneck analysis are deferred
- **Downstream automation** — no automated triggers to external systems upon approval or rejection
- **Public internet access** — internal only, no external user access
- **Compliance certifications** — no SOX, HIPAA, or regulatory requirements
- **Mobile-native app** — web only; responsive design for tablet is in scope but dedicated mobile apps are not

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | A submitter can create and submit an approval request with attachments and defined approval steps | End-to-end walkthrough — request created, approvers notified, status visible on dashboard |
| S2 | An approver can review, comment, and approve or reject a request with mandatory reasoning | Walkthrough — approve and reject paths both tested with reasoning enforcement validated |
| S3 | The audit trail captures every event with correct timestamps, actors, and reasoning | Submit a request, add comments, approve — verify every event appears in the timeline |
| S4 | Elapsed time tracking displays accurate, real-time pending durations on requests and steps | Submit a request, wait, verify elapsed time displays and updates |
| S5 | In-app notifications alert users to new assignments, decisions, and comments | Trigger each notification type and verify badge count + notification content |
| S6 | Document types are admin-configurable without code changes | Admin adds a new type — verify it appears in the creation dropdown immediately |
| S7 | A submitter who is also an approver can approve a different step on their own request | Create a request with the submitter assigned as approver on step 2 — verify they can approve step 2 but not self-approve on step 1 |
| S8 | The application replaces email-chain tracking with a single organized hub | Qualitative — user confirms that request status, history, and communication are centralized and visible |
| S9 | The system handles 10+ concurrent users without performance issues | At least 10 users active simultaneously — pages load within NF1 threshold |
| S10 | Users can track HPE module delivery progress across document types using the Delivery Tracking matrix | Navigate to Delivery Tracking tab, verify matrix displays default rows and columns, update cell status progressively, add notes, add/remove rows, verify progress indicators update correctly |

---

## Open Questions

| # | Question | Impact | Owner |
|---|----------|--------|-------|
| Q1 | Should rejected requests be re-submittable (submitter revises and resubmits) or must a new request be created? | Affects request lifecycle and status model | 🏛️ Architect |
| Q2 | What is the maximum number of approval steps allowed per request? | Affects UI complexity and workflow depth | 🏛️ Architect |
| Q3 | Should file attachments have type restrictions beyond the listed common types (F37)? | Affects upload validation logic | ⚡ Developer |
| Q4 | How should user registration work in MVP without an identity provider — open registration, or admin-provisioned accounts? | Affects security model and onboarding flow | 🏛️ Architect |
| Q5 | Is there a retention policy for completed requests and their audit trails? | Affects storage planning and data lifecycle | 🏛️ Architect |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-02 | 🔍 Business Analyst | Initial draft based on user interview |
| 2026-04-02 | 🔍 Business Analyst | Reorganized functional requirements into specified category structure (F1-F7 request creation, F8-F11 doc types, F12-F16 approval workflow, F17-F20 elapsed time, F21-F25 status & lifecycle, F26-F30 comments, F31-F36 notifications, F37-F40 attachments, F41-F43 audit trail). Added NF11 security, NF12 maintainability. Expanded journeys 4-6 with additional steps. |
| 2026-04-06 | 🔍 Business Analyst | Added Delivery Tracking Matrix feature: Journey 7, functional requirements F44-F58, Screen Inventory section (S-1 through S-9), Capability R11, Success Criterion S10. |
