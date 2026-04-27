# SPEC.md — Executive Work Cockpit
**Version:** 1.0  
**Date:** 2026-04-07  
**Author:** 🔍 Business Analyst  
**Status:** Awaiting Approval

---

## 1. Overview

The **Executive Work Cockpit** is a single-pane-of-glass web application that serves as the system of record for all work accountable to the executive. Work arrives through many channels — meetings, emails, escalations, strategic initiatives, and ad-hoc asks — with no unified place to track ownership, status, or aging. The Cockpit solves this by providing a lightweight capture surface, a strict status state machine with time-tracked aging, structured delegation with decay detection, and a risk-oriented dashboard. The goal is not to replace intake systems or manage task-level execution, but to give the executive and their team immediate clarity on what is in flight, what is aging, and where attention is overdue.

---

## 2. Domain & Capability

| Field | Value |
|-------|-------|
| **Level 1 Domain** | IT Strategy, Governance & PMO |
| **Level 2 Capability** | Portfolio & Project Mgmt (PMO) |
| **Sub-Capability** | Project Intake & Prioritization |
| **Rationale** | The Cockpit is an executive-facing work management tool for capturing, prioritizing, delegating, and tracking accountability for items that flow into the executive's purview from heterogeneous sources. This maps directly to the PMO's intake and prioritization function at the portfolio level. |

---

## 3. Users & Personas

### P-01 — Executive (Primary)
- **Who:** The accountable owner of all work items tracked in the system — a C-level or VP-level leader
- **Goals:** Capture work quickly from any channel; see what is aging or at risk; delegate confidently; never be surprised by an escalation
- **Interaction style:** High-frequency reads, moderate writes; needs speed above all else
- **Permissions:** Full create / read / update / delete on all items; all dashboard views

### P-02 — Delegate / Team Member (Secondary)
- **Who:** Direct reports, functional leads, or project owners assigned work by the executive
- **Goals:** See what has been delegated to them; log progress updates; change status within allowed transitions; not be caught without a recent update
- **Interaction style:** Moderate-frequency writes; primarily on their own assigned items
- **Permissions:** Read all; update status and log updates on items assigned to them; cannot delete or re-delegate without executive approval

### P-03 — Viewer / Stakeholder (Read-Only)
- **Who:** Executives' peers, assistants, or governance participants who need visibility without edit authority
- **Goals:** See current status and aging on specific items or the full portfolio
- **Interaction style:** Low-frequency, read-only browsing
- **Permissions:** Read all items and dashboards; no write operations

---

## 4. User Journeys

### UJ-01 — Capture a New Work Item (Quick Add)

**Actor:** Executive (P-01)  
**Trigger:** Something arrives that demands accountability — a meeting action item, an email request, an escalation

1. Executive clicks **+ New Work Item** from any screen (persistent global action)
2. Quick-add form appears (modal or slide-over panel)
3. Executive enters: **Title** (required), **Source / Origin** (optional free text — e.g., "Board meeting 4/7", "Email from CEO"), **Priority** (`High / Medium / Low`, defaults to `Medium`), **Description** (optional)
4. Executive optionally adds **Assignee** and **Expected Update Cadence** (for delegation)
5. Executive submits; item is saved with status = `New` and lifecycle clock starts (paused — `New` is not a clock-running state)
6. Item appears at the top of the work item list with a `New` badge
7. Executive may immediately transition status if known (e.g., directly to `Active` or `Delegated`)

**Success:** Work item created in < 30 seconds; appears on dashboard immediately

---

### UJ-02 — Change Status on a Work Item

**Actor:** Executive (P-01) or Delegate (P-02) for items assigned to them  
**Trigger:** The work item's situation changes

1. User opens a work item (list row click or detail panel)
2. User clicks the **Status** control — displays only the allowed next states based on current status (state machine enforcement)
3. User selects the target status
4. If transition requires input (e.g., `On Hold` requires a reason — see UJ-03), the system prompts before confirming
5. System records the transition: new status, timestamp, prior status, and acting user
6. Timing engine updates: starts, pauses, or stops the active clock per timing rules
7. Work item refreshes with new status badge and updated aging metrics
8. If transitioning to `Completed` or `Cancelled`, system prompts for a brief **closure note** (optional but encouraged)

**Success:** Status updated in one action; only valid transitions are offered; transition is logged with full context

---

### UJ-03 — Place a Work Item On Hold

**Actor:** Executive (P-01) or Delegate (P-02) for their assigned items  
**Trigger:** Work is paused pending an external dependency, decision, or event

1. User opens a work item and selects `On Hold` from allowed status transitions (only from `Active` or `Waiting`)
2. System requires a **Hold Reason** (free text, 10–500 characters — cannot be empty)
3. System captures a **context snapshot**: current assignee, current description, current priority, and timestamp
4. Hold cycle counter increments (+1)
5. Active clock pauses — time in `On Hold` status begins accruing separately
6. Hold badge and hold reason are prominently displayed on the work item card and detail view
7. If the item has been on hold longer than a configurable threshold (default: 14 days), the system surfaces it in the **Overdue On Hold** risk indicator

**Success:** Item placed on hold with reason captured; clock paused; hold cycle recorded; reason visible without opening full detail

---

### UJ-04 — Resume a Work Item from Hold

**Actor:** Executive (P-01) or Delegate (P-02) for their assigned items  
**Trigger:** The reason for the hold is resolved

1. User opens the on-hold work item and selects a resumption target status
2. Allowed resume targets: the **prior working state** (auto-suggested — the state before `On Hold` was entered) or any valid transition from the restored state
3. System displays the original context snapshot from when hold was set (prior status, prior assignee, prior description)
4. User may optionally add a **Resume Note** explaining what changed
5. System restores the working state; active clock resumes
6. Hold duration is recorded in the time-in-status log for `On Hold`

**Success:** Item resumes from hold with one action; prior state is auto-restored; full hold duration is captured in aging metrics

---

### UJ-05 — Delegate a Work Item to a Team Member

**Actor:** Executive (P-01)  
**Trigger:** Executive assigns ownership of a work item to a direct report or functional lead

1. User opens or creates a work item and sets status to `Delegated` (or updates assignee on an existing `Delegated` item)
2. User selects **Assignee** from the directory (Entra ID-backed people picker)
3. User sets **Expected Update Cadence** (e.g., every 3 days, every 7 days)
4. User may optionally add **Delegation Notes** — context, desired outcome, constraints
5. System records delegation timestamp; delegation decay clock starts from this point
6. Assignee receives a notification (in-app; email optional)
7. Item appears in the **Delegated** view on the executive's dashboard, grouped by assignee
8. Work item status transitions to `Delegated`; active clock continues running

**Success:** Delegate is notified; executive can see all delegated items in one view; decay clock is running from delegation timestamp

---

### UJ-06 — Log an Update on a Delegated Item

**Actor:** Delegate / Team Member (P-02)  
**Trigger:** Delegate has progress to report, or cadence deadline is approaching

1. Delegate navigates to **My Assigned Items** view (filtered to their assignments)
2. Delegate opens a work item and clicks **Log Update**
3. Delegate enters **Update Text** (required, 10–2000 characters)
4. Delegate may optionally update **Status** (within allowed transitions for their role)
5. System records the update: timestamp, author, update text, prior status if changed
6. Delegation decay clock **resets** — "last update" timestamp refreshes
7. Update appears in the **Update Log** on the work item detail view, newest first
8. If the item was in a **Delegation Decay** state, the decay indicator clears

**Success:** Update logged in < 20 seconds; decay clock reset; executive can see the update immediately in the work item's log

---

### UJ-07 — View the Aging / Risk Dashboard (Executive View)

**Actor:** Executive (P-01) or Viewer (P-03)  
**Trigger:** Executive opens the app or navigates to the dashboard

1. Dashboard loads within 2 seconds showing the full work item portfolio
2. Top-of-page **Risk Summary KPI strip** shows counts for:
   - Items with active risk flags (blocked, delegation decay, overdue on hold)
   - Items by status (Active / Delegated / Blocked / Waiting / On Hold)
   - High-priority items
3. **Aging Heat Map / Work Item Table** shows all open items with columns: Title, Status, Priority, Assignee, Total Age (days), Active Time (days), Last Update, Risk Flags
4. Items are sorted by risk score by default (Blocked > Decay > Overdue Hold > High Priority > Age)
5. Color-coded aging bands: Green (< 14 days active), Yellow (14–30 days), Orange (30–60 days), Red (> 60 days)
6. Executive can filter by: Status, Priority, Assignee, Risk Flag, Source/Origin
7. Click-through to full item detail from any row
8. Dashboard state persists across sessions (last used filter set is remembered)

**Success:** Executive sees full portfolio health in one view without drilling into individual items; risk items are visually prominent; loads in < 2 seconds

---

### UJ-08 — Identify Items with Missed Update Cadence (Delegation Decay View)

**Actor:** Executive (P-01)  
**Trigger:** Executive wants to identify delegated items where team members have gone quiet

1. Executive navigates to **Delegation Decay** view (accessible from dashboard risk strip or main navigation)
2. View shows only `Delegated` items where `days since last update > expected update cadence`
3. Each item shows: Title, Assignee, Expected Cadence, Days Since Last Update, **Overdue By** (days beyond cadence), Total Delegation Age
4. Items are sorted by **Overdue By** descending — most overdue at top
5. Executive can click into any item and send a **Nudge** notification to the assignee (in-app notification with optional custom message, defaulting to "An update is needed on this item")
6. Nudge is logged in the work item's Update Log as a system event
7. Executive may also directly update status (e.g., escalate to `Blocked` or reassign)

**Success:** All decayed delegations visible in one view; executive can nudge or escalate in one click; nudge event is logged

---

## 5. Functional Requirements

### Work Item CRUD

| ID | Requirement |
|----|-------------|
| **FR-01** | The system SHALL allow any authenticated user with write permissions to create a work item with a **Title** (required, 1–200 characters), **Source/Origin** (optional, free text), **Priority** (`High`, `Medium`, `Low` — default `Medium`), **Description** (optional, up to 4000 characters), and **Assignee** (optional, Entra ID user) |
| **FR-02** | The system SHALL display all work items in a list view with sortable columns: Title, Status, Priority, Assignee, Total Age (days), Active Time (days), Last Updated |
| **FR-03** | The system SHALL allow authorized users to edit all fields of a work item at any time, with every field change recorded in the Update Log with the acting user and timestamp |
| **FR-04** | The system SHALL allow the Executive persona to delete a work item; deletion is a soft delete (marked deleted, excluded from default views, recoverable within 30 days) |
| **FR-05** | The system SHALL support free-text search across work item Title, Description, Source/Origin, and Update Log entries |

### Status State Machine

| ID | Requirement |
|----|-------------|
| **FR-06** | The system SHALL enforce the following status state machine — only the listed transitions are permitted: New → Active, New → Delegated; Active ↔ Waiting; Active ↔ Blocked; Active ↔ On Hold; Delegated ↔ Waiting; Delegated ↔ Blocked; Any non-terminal status → Completed; Any non-terminal status → Cancelled |
| **FR-07** | The system SHALL present only valid next-state options in the status control UI — invalid transitions SHALL NOT be selectable |
| **FR-08** | Every status transition SHALL be recorded with: prior status, new status, timestamp (UTC), and the user who initiated the transition |
| **FR-09** | Transitioning to `On Hold` SHALL require a **Hold Reason** (non-empty string, 10–500 characters); the system SHALL reject the transition if Hold Reason is empty |
| **FR-10** | Transitioning to `Completed` or `Cancelled` SHALL prompt for an optional **Closure Note**; the prompt can be dismissed without entry |

### Timing & Aging Calculations

| ID | Requirement |
|----|-------------|
| **FR-11** | The system SHALL track **Total Lifecycle Time** for each work item: the elapsed wall-clock time from creation timestamp to current time (or to the completion/cancellation timestamp for closed items) |
| **FR-12** | The system SHALL track **Total Active Time** for each work item: the sum of all time intervals when the item was in a clock-running status (`Active`, `Delegated`, `Blocked`); clock-paused statuses (`Waiting`, `On Hold`) and clock-stopped statuses (`Completed`, `Cancelled`, `New`) do NOT accrue active time |
| **FR-13** | The system SHALL track **Time in Each Status** for every status the item has occupied, as a running cumulative duration stored as a map of `{status → total_duration_minutes}` |
| **FR-14** | The system SHALL track **Hold Cycle Count** — the number of times an item has transitioned INTO `On Hold` status — and display this count on the work item detail view |

### Delegation & Delegation Decay

| ID | Requirement |
|----|-------------|
| **FR-15** | The system SHALL allow the Executive persona to assign any work item to an Entra ID user (the **Assignee**) and set an **Expected Update Cadence** in days (integer 1–30, default 7) |
| **FR-16** | The system SHALL track **Delegation Age** — elapsed time since the item was most recently set to `Delegated` status — and **Days Since Last Update** — elapsed time since the most recent Update Log entry by any user |
| **FR-17** | The system SHALL flag a delegated item as **Decay** when `Days Since Last Update > Expected Update Cadence`; the Decay flag SHALL be visible on the work item card, list row, and dashboard |
| **FR-18** | The system SHALL allow the Executive persona to send a **Nudge** notification to the current Assignee from within any Decay-flagged item; the Nudge action SHALL be logged in the item's Update Log as a system entry with the nudge timestamp and optional message |

### Update Logging

| ID | Requirement |
|----|-------------|
| **FR-19** | The system SHALL maintain an **Update Log** on every work item: an ordered list of log entries, newest first, each containing: entry timestamp (UTC), author (display name + Entra ID), entry type (`User Update`, `Status Change`, `Hold Set`, `Hold Resumed`, `Delegation Set`, `Nudge Sent`, `Field Edit`, `Closure Note`), and entry text |
| **FR-20** | Any authenticated user with write access to a work item SHALL be able to add a **User Update** log entry (free text, 10–2000 characters) at any time without changing the item's status |
| **FR-21** | The system SHALL automatically generate Update Log entries for all system-driven events: status transitions, field edits, hold/resume, delegation changes, and nudges — no manual action required from the user for system entries |
| **FR-22** | The Update Log SHALL be immutable — entries cannot be edited or deleted after creation |

### Dashboard & Risk Indicators

| ID | Requirement |
|----|-------------|
| **FR-23** | The system SHALL provide a **Risk Summary KPI Strip** on the main dashboard showing real-time counts for: Total Open Items, Blocked Items, Delegated Items in Decay, Items Overdue On Hold (hold duration > 14 days), High Priority Items |
| **FR-24** | The system SHALL provide a **Work Item Table** with color-coded aging bands based on Total Active Time: Green < 14 days, Yellow 14–29 days, Orange 30–59 days, Red ≥ 60 days; the color band SHALL be visible on both the list row and the detail view |
| **FR-25** | The system SHALL provide a **Delegation Decay View** showing only delegated items where `Days Since Last Update > Expected Update Cadence`, sorted by overdue amount descending, with columns: Title, Assignee, Expected Cadence (days), Days Since Last Update, Overdue By (days), Delegation Age (days) |
| **FR-26** | The system SHALL provide a **Risk Sort** option on the Work Item Table that orders items by: Blocked first, then Decay-flagged, then Overdue On Hold, then High Priority, then by Total Active Time descending |

---

## 6. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| **NFR-01** | **Authentication** | All access SHALL require authentication via **Microsoft Entra ID** (formerly Azure AD) using OAuth 2.0 / OIDC with PKCE. No unauthenticated routes. |
| **NFR-02** | **Authorization** | Role-based access SHALL map to the three personas: `Executive` (full access), `Delegate` (read all, write assigned), `Viewer` (read-only). Roles SHALL be managed via Entra ID groups. |
| **NFR-03** | **Session Security** | Access tokens SHALL use short lifetimes (≤ 1 hour) with silent refresh via refresh tokens. Sessions SHALL expire after 8 hours of inactivity. |
| **NFR-04** | **Performance** | The dashboard SHALL load initial data within **2 seconds** on a standard enterprise LAN connection (50 Mbps) for a portfolio of up to 500 open work items. |
| **NFR-05** | **Performance** | Status transitions, update log entries, and quick-add saves SHALL complete (API round-trip + UI update) within **500 ms** under normal load. |
| **NFR-06** | **Accessibility** | The application SHALL meet **WCAG 2.1 Level AA** compliance: sufficient color contrast (≥ 4.5:1), full keyboard navigation, screen-reader-compatible ARIA labels, no information conveyed by color alone. |
| **NFR-07** | **Browser Support** | The application SHALL function correctly on the latest two stable versions of: Microsoft Edge, Google Chrome, and Apple Safari. |
| **NFR-08** | **Hosting** | The application SHALL be hosted on **Azure** using Azure Static Web Apps (frontend) and Azure App Service (API). |
| **NFR-09** | **Data Residency** | All data SHALL be stored within the United States Azure region (`eastus` or `eastus2`). |
| **NFR-10** | **Audit Trail** | All data writes (creates, updates, deletes) SHALL be recorded with the acting user's Entra ID and timestamp. The audit trail SHALL be non-repudiable and not modifiable by application users. |
| **NFR-11** | **Mobile Responsiveness** | The application SHALL be fully usable on mobile viewports (≥ 375px width) for read and quick-add operations. Status transitions and update logging SHALL also work on mobile. |

---

## 7. Seed Data

The following 15 work items SHALL be loaded as seed/demo data to exercise all status states, aging bands, delegation scenarios, and risk indicators. Dates are relative to seeding date (T = seed date).

| # | Title | Status | Priority | Assignee | Age (days) | Active Time (days) | Hold Cycles | Last Update (days ago) | Cadence (days) | Risk Flags | Notes |
|---|-------|--------|----------|----------|------------|-------------------|-------------|----------------------|----------------|------------|-------|
| 1 | ERP Migration Phase 2 — Kickoff Gate | `Blocked` | High | VP of Technology | 62 | 58 | 0 | 3 | 5 | **Blocked** | Vendor contract held in Legal for 3 weeks |
| 2 | Q2 Capital Budget Approval | `Delegated` | High | CFO | 30 | 30 | 0 | 12 | 7 | **Delegation Decay** | Last update was a brief "in progress" note; cadence exceeded |
| 3 | New Carrier Contract Negotiation | `Delegated` | High | VP Logistics | 21 | 21 | 0 | 15 | 5 | **Delegation Decay** | No update since initial delegation; severe decay |
| 4 | Annual Benefits Enrollment System Review | `Delegated` | Medium | HR Director | 45 | 45 | 0 | 1 | 10 | — | Active, healthy delegation; last update yesterday |
| 5 | Data Center Lease Renewal — East Campus | `On Hold` | Medium | Facilities Director | 38 | 13 | 1 | 25 | — | **Overdue On Hold** | On hold 25 days waiting for real estate counsel; threshold is 14 days |
| 6 | IT Security Incident Response Plan Update | `On Hold` | High | CISO | 32 | 10 | 1 | 22 | — | **Overdue On Hold** | On hold pending CISO return from leave; 22 days on hold |
| 7 | Customer Portal Launch — Executive Sign-Off | `Active` | High | — | 12 | 12 | 0 | 0 | — | — | Executive personally tracking; updated today |
| 8 | AI Pilot Project — Scope Definition | `New` | Medium | — | 2 | 0 | 0 | 2 | — | — | Just captured; no action taken yet |
| 9 | IBMi AS/400 Decommission Planning | `Delegated` | Medium | Enterprise Architect | 90 | 88 | 1 | 8 | 7 | **Delegation Decay** (minor), **Red Aging** | Long-running; 8 days since update against 7-day cadence; 88 days active |
| 10 | Sustainability Reporting Dashboard | `Active` | Medium | — | 18 | 16 | 0 | 4 | — | **Yellow Aging** | Second hold cycle was brief; working again |
| 11 | New Distribution Center — Site Selection | `Waiting` | High | — | 35 | 20 | 3 | 7 | — | **Orange Aging** | Multiple hold cycles; waiting on Board approval |
| 12 | Annual IT Budget Review FY2026 | `Delegated` | Low | VP of IT | 14 | 14 | 0 | 1 | 10 | — | Healthy delegation; well within cadence |
| 13 | Board Presentation — Q2 Strategy Update | `Completed` | High | — | 18 | 14 | 0 | 5 | — | — | Completed successfully; closure note: "Presented 4/2, well received" |
| 14 | Vendor Security Assessment — TechSupply Inc. | `Cancelled` | Low | — | 35 | 5 | 0 | 30 | — | — | Vendor relationship ended; cancelled during Active phase |
| 15 | Executive Offsite Logistics Review | `Active` | Medium | — | 7 | 7 | 0 | 1 | — | **Green Aging** | Newly active; no risk flags |

**Seed notes:**
- Item 9 (IBMi) should have a hold cycle recorded (1 cycle), with hold reason: "Waiting for hardware inventory audit completion"
- Item 11 (Distribution Center) should have 3 hold cycles recorded with distinct hold reasons
- Item 2 and 3 should display prominently in the Delegation Decay view with Overdue By values of +5 days and +10 days respectively
- Items 13 and 14 should appear in closed/completed views only, not in the default open-items dashboard
- Item 8 (New status) should confirm the clock is not running and active time = 0

---

## 8. Out of Scope

The following capabilities are **explicitly excluded** from this project:

| # | Exclusion | Rationale |
|---|-----------|-----------|
| 1 | **Replacing intake systems** | The Cockpit captures work items that have already been identified; it does not replace ticketing systems (ServiceNow), project management tools (Jira, Planner), or email workflows |
| 2 | **Task-level execution tracking** | The Cockpit tracks the work item at the "thing the executive owns" level; subtasks, checklists, and step-by-step execution are out of scope |
| 3 | **Time billing / timesheet logging** | Timing data is for aging and risk visibility only; it cannot be exported to payroll or billing systems |
| 4 | **External system integrations** | No automated pull from email, Teams, ServiceNow, Jira, or any other system; all work items are manually captured |
| 5 | **Comments / threaded discussion** | The Update Log is a sequential log, not a threaded discussion or chat; replies, mentions, and emoji reactions are out of scope |
| 6 | **File attachments** | No document or image upload; users may include hyperlinks in description and update text |
| 7 | **Reporting exports** | No CSV/Excel export, no scheduled reports, no Power BI integration in v1 |
| 8 | **Multi-executive / team workspace model** | v1 is designed for a single executive and their direct organizational reporting structure; multi-tenant or department-wide portfolio views are out of scope |
| 9 | **Automated escalation / notifications** | No automated email digests or Teams bot integrations; all notifications are in-app only in v1 |
| 10 | **Mobile native app (iOS/Android)** | Responsive web on mobile is in scope; native mobile app packaging is not |

---

## 9. Success Criteria

| # | Criterion | Measurement Method |
|---|-----------|-------------------|
| SC-01 | **Fewer surprise escalations** — Executive is alerted to stalled delegations before they become escalations | Measure: Delegation Decay view contains at-risk items ≥ 2 days before a historical escalation would have occurred; subjective executive feedback after 60-day use |
| SC-02 | **Delegation without anxiety** — Executive can see the status of all delegated items and their last-update currency without chasing people | Measure: All delegated items visible with last-update age on one screen; Delegation Decay view surfaces overdue items automatically |
| SC-03 | **Immediate status clarity** — Any authenticated user can determine the current status, owner, active time, and last update for any work item in ≤ 3 clicks from login | Measure: Dashboard → Work Item Table → Detail View is ≤ 3 navigation actions |
| SC-04 | **Low capture friction** — A new work item can be created from scratch in ≤ 30 seconds | Measure: Timed usability test from clicking "+ New Work Item" to item appearing on dashboard |
| SC-05 | **Aging is always visible** — No open work item can hide its age; all items show active time and last-update date | Measure: 100% of work items in list view display Total Active Time and Last Updated columns; both are sortable |
| SC-06 | **State machine integrity** — Invalid status transitions cannot be performed | Measure: Automated tests verify all 28+ invalid transition combinations are rejected at the API level |
| SC-07 | **Hold accountability** — Every On Hold period has a reason and a duration record | Measure: 100% of On Hold transitions in the database have a non-null Hold Reason and a duration recorded when resumed |
| SC-08 | **Performance** — Dashboard loads within the 2-second target under realistic data volumes | Measure: Lighthouse performance test with 500 seed items; p95 load time < 2000 ms |

---

## 10. Open Questions

| # | Question | Impact | Owner |
|---|----------|--------|-------|
| OQ-01 | **Notification channel for Nudges and delegation assignments** — v1 spec calls for in-app notifications only. Should email or Microsoft Teams adaptive card notifications also be delivered in v1, or deferred to v2? | Affects API design (whether an external notification service like SendGrid or Teams webhook is needed) | Executive to decide before Plan phase |
| OQ-02 | **Expected Update Cadence — is it per-item or per-assignee?** — The current spec defines cadence at the work item level. An alternative is a per-assignee default cadence that auto-populates. Which model is preferred? | Minor schema decision; affects UX on delegation form | Architect / Executive |
| OQ-03 | **Hold threshold for "Overdue On Hold" flag** — Default is 14 days. Should this be a global system setting, configurable per item, or configurable per status transition? | Affects settings architecture complexity | Architect recommendation during Plan phase |
| OQ-04 | **Soft delete recovery UI** — FR-04 defines 30-day soft delete with recovery. Does the Executive persona need an explicit "Trash" or "Recently Deleted" view in v1, or is recovery an admin/support operation? | Minimal but worth confirming before tasking | Executive to decide |
| OQ-05 | **Assignee scope** — Should the Assignee people picker be scoped to a specific Entra ID group (e.g., direct reports only) or open to any user in the tenant directory? | Security and UX consideration; affects Entra ID configuration | Executive / IT to confirm before implementation |
| OQ-06 | **Database technology** — The spec does not prescribe a persistence tier. The Architect will decide during Phase 3; candidates include Azure SQL Database or Azure Cosmos DB for NoSQL event-sourcing patterns. No constraint from the spec side. | Architect decision | 🏛️ Architect (Phase 3) |
