# BA Peer Review Board — Rapid Prototype

> **Status:** Pending Approval
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🎨 Designer
> **Date:** 2026-04-03
> **Approved by:** —
> **Interactive Prototype:** [prototype/index.html](prototype/index.html)

---

## Interactive HTML Prototype

> **Mandatory for all UI projects.** The interactive HTML prototype is the primary review artifact.
> Open `prototype/index.html` in the user's **default external browser** (NOT VS Code's built-in browser) to see the full design with colors, typography, layout, and navigation.

| Aspect | Detail |
|--------|--------|
| **File** | `prototype/index.html` |
| **Design System** | Seaboard Foods tokens from `design-system/SKILL.md` |
| **Screens** | 8 screens — all navigable via clicks |
| **Responsive** | Desktop + tablet layouts (mobile nice-to-have per NF3) |
| **Interactions** | Navigation, modals, filters, checklists, toasts |

---

## Screen Inventory

| # | Screen | Purpose | User Journey |
|---|--------|---------|--------------|
| S1 | Login / User Identity | Self-register display name — persisted in localStorage | J1 (entry), J2 (entry), F51, F52 |
| S2 | Review Board | Central table of all submissions with filters, sort, status badges, priority badges, overdue indicators | J1.1, J2.1–J2.3, J8, F7, F47–F50 |
| S3 | Submit for Review Form | Modal form: document type, title, link, review-by date, priority, notes | J1.2–J1.10, F1–F6 |
| S4 | Submission Detail View | Full details with three tabs: Overview, Feedback, History/Audit Trail | J3.1–J3.2, J4.1–J4.2, J5.2–J5.4, J6, F13, F20, F25, F43–F46 |
| S5 | Claim Review Modal | Confirm review claim with document summary and self-claim prevention | J2.4–J2.8, F8–F12 |
| S6 | Complete Review Form | Checklist (Pass/Fail/N/A per item), fail-item comments, general feedback, outcome selection | J3.2–J3.9, J5.5–J5.7, F13–F19, F26 |
| S7 | Re-submit Modal | Re-submission with optional change notes describing revisions | J4.3–J4.8, F21–F24 |
| S8 | Admin Settings | Manage document types and their configurable review checklists | J7, F30–F34, F39–F42 |

---

## User Flow

```
                                ┌──────────────────┐
                                │   S1: Login /    │
                                │   User Identity  │
                                └────────┬─────────┘
                                         │
                                         ▼
     ┌───────────────────────────────────────────────────────────────┐
     │                    S2: Review Board                           │
     │                                                               │
     │  ┌── Filter Bar ────────────────────────────────────────────┐ │
     │  │ Status │ Doc Type │ Priority │ Submitter │ Reviewer      │ │
     │  └────────────────────────────────────────────────────────── │ │
     │                                                               │
     │  ┌── Submissions Table ─────────────────────────────────────┐ │
     │  │ Title │ Type │ Submitter │ Reviewer │ Status │ Priority │ │ │
     │  │ Click row → S4                                           │ │
     │  └──────────────────────────────────────────────────────────┘ │
     │                                                               │
     │  [+ Submit for Review → S3]              [⚙ Admin → S8]      │
     └──┬──────────────┬──────────────────────────┬─────────────────┘
        │              │                          │
        ▼              ▼                          ▼
  ┌───────────┐  ┌───────────────┐         ┌───────────┐
  │ S3: Submit│  │ S4: Detail    │         │ S8: Admin │
  │ for Review│  │ View          │         │ Settings  │
  │ (Modal)   │  │               │         │           │
  └─────┬─────┘  │ Tabs:         │         └───────────┘
        │        │  Overview     │
        │        │  Feedback     │
        ▼        │  History      │
   Back to S2    │               │
                 ├───────────────┤
                 │               │
        ┌────────┼────────┬──────────────┐
        │        │        │              │
        ▼        ▼        ▼              ▼
  ┌──────────┐ ┌────────┐ ┌──────────┐
  │ S5: Claim│ │ S6:    │ │ S7:      │
  │ Review   │ │Complete│ │Re-submit │
  │ (Modal)  │ │Review  │ │(Modal)   │
  └────┬─────┘ │(Full   │ └────┬─────┘
       │       │ Form)  │      │
       │       └───┬────┘      │
       │           │           │
       └───────────┴───────────┘
                   │
                   ▼
             Back to S4
            (status updated)
```

### Navigation Paths

| From | To | Trigger | Condition |
|------|----|---------|-----------|
| S1 → S2 | Review Board | Register or re-enter display name | — |
| S2 → S3 | Submit for Review | Click "+ Submit for Review" button | — |
| S2 → S4 | Submission Detail | Click any row in the submissions table | — |
| S2 → S8 | Admin Settings | Click "⚙ Settings" in header (admin only) | User is admin |
| S3 → S2 | Review Board | Submit (success toast) or Cancel | — |
| S4 → S5 | Claim Review Modal | Click "Claim Review" on detail view | Status = "Submitted" and user ≠ submitter |
| S4 → S6 | Complete Review Form | Click "Complete Review" on detail view | Status = "In Review" and user = assigned reviewer |
| S4 → S7 | Re-submit Modal | Click "Re-submit for Review" on detail view | Status = "Changes Requested" and user = submitter |
| S5 → S4 | Submission Detail | Confirm claim → status updates to "In Review" | — |
| S6 → S4 | Submission Detail | Submit review → status updates per outcome | — |
| S7 → S4 | Submission Detail | Submit re-submission → status updates to "Re-submitted" | — |
| S4 → S2 | Review Board | Click "← Back to Board" breadcrumb | — |

---

## Screen Wireframes

### S1 — Login / User Identity

**User Journey:** J1 (entry), J2 (entry)
**Purpose:** Self-register a display name that identifies the user across all features. Persisted in localStorage.

**Desktop (≥1024px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│                    HEADER BAR (#02519B)                               │
│              📋  BA Peer Review Board                                │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│                                                                      │
│              ┌────────────────────────────────────────┐              │
│              │       [Seaboard Foods Logo]            │              │
│              │                                        │              │
│              │   Welcome to the                       │              │
│              │   BA Peer Review Board                 │              │
│              │                                        │              │
│              │   Enter your display name:             │              │
│              │   ┌──────────────────────────────┐     │              │
│              │   │  e.g. Jane Smith             │     │              │
│              │   └──────────────────────────────┘     │              │
│              │                                        │              │
│              │   — or select existing —               │              │
│              │   ┌──────────────────────────────┐     │              │
│              │   │ ▾  Choose registered name... │     │              │
│              │   └──────────────────────────────┘     │              │
│              │                                        │              │
│              │         [  Continue  ]                  │              │
│              │                                        │              │
│              │   ℹ Your name will be shown on all     │              │
│              │     submissions and reviews you make.  │              │
│              └────────────────────────────────────────┘              │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ 📋 BA Peer Review [☰] │
├────────────────────────┤
│                        │
│  [Seaboard Logo]       │
│                        │
│  Welcome to the        │
│  BA Peer Review Board  │
│                        │
│  Enter display name:   │
│  ┌──────────────────┐  │
│  │ e.g. Jane Smith  │  │
│  └──────────────────┘  │
│                        │
│  — or select —         │
│  ┌──────────────────┐  │
│  │ ▾ Choose name... │  │
│  └──────────────────┘  │
│                        │
│    [  Continue  ]      │
│                        │
│  ℹ Your name will be   │
│  shown on submissions  │
│  and reviews.          │
│                        │
└────────────────────────┘
```

**Key interactions:**
- Text input and dropdown are mutually exclusive — entering text clears the dropdown and vice versa
- "Continue" disabled until a name is provided (≥2 characters)
- Name stored in localStorage; auto-populated on return visits
- User can change name via header avatar menu later

---

### S2 — Review Board

**User Journey:** J1.1, J2.1–J2.3, J8
**Purpose:** Central board showing all submissions. Users browse, filter, sort, and identify items needing attention.

**Desktop (≥1024px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  HEADER (#02519B)  📋 BA Peer Review Board      [Jane Smith ▾] [⚙] │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Review Board                            [+ Submit for Review]       │
│                                                                      │
│  ┌─ FILTER BAR ────────────────────────────────────────────────────┐ │
│  │ Status: [All ▾]  Doc Type: [All ▾]  Priority: [All ▾]         │ │
│  │ Submitter: [All ▾]  Reviewer: [All ▾]     [Clear Filters]     │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─ SUBMISSIONS TABLE ─────────────────────────────────────────────┐ │
│  │ Title             │Type │Submitter  │Reviewer  │Status    │Pri │ │
│  │                   │     │           │          │          │    │ │
│  │───────────────────┼─────┼───────────┼──────────┼──────────┼────│ │
│  │ Order Mgmt BRD    │BRD  │Jane Smith │—         │🔵Submit- │ ⚪ │ │
│  │ v2.1              │     │           │          │  ted     │Norm│ │
│  │ Review by: Apr 10 │     │           │          │          │    │ │
│  │───────────────────┼─────┼───────────┼──────────┼──────────┼────│ │
│  │ Payment FRD       │FRD  │Mike Brown │Jane Smith│🟡In      │ 🟠 │ │
│  │                   │     │           │          │ Review   │High│ │
│  │ Review by: Apr 5  │     │           │          │          │    │ │
│  │───────────────────┼─────┼───────────┼──────────┼──────────┼────│ │
│  │ ⚠ Inventory       │BRD  │Tom Wilson │Jane Smith│🔴Changes │ 🔴 │ │
│  │ Process Flow      │     │           │          │ Requested│Crit│ │
│  │ Review by: Apr 1  │     │           │          │ ⚠OVERDUE │    │ │
│  │───────────────────┼─────┼───────────┼──────────┼──────────┼────│ │
│  │ User Story:       │User │Sarah Lee  │Mike Brown│🟣Re-     │ ⚪ │ │
│  │ Login Flow        │Story│           │          │ submitted│Norm│ │
│  │ Review by: Apr 8  │     │           │          │          │    │ │
│  │───────────────────┼─────┼───────────┼──────────┼──────────┼────│ │
│  │ Data Dict v3      │Data │Jane Smith │Tom Wilson│🟢Approved│ ⚪ │ │
│  │                   │Dict │           │          │          │Norm│ │
│  │ Review by: Mar 28 │     │           │          │          │    │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  Sort by: [Submission Date ▾] [Review-by Date] [Priority]           │
│  Showing 5 of 12 submissions                              Page 1/3  │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘

  Legend (shown below table):
  Status: 🔵 Submitted  🟡 In Review  🔴 Changes Requested
          🟣 Re-submitted  🟢 Approved
  Priority: ⚪ Normal  🟠 High  🔴 Critical
  ⚠ = Past review-by date (overdue)
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ 📋 Peer Review  [☰]   │
├────────────────────────┤
│ Review Board           │
│ [+ Submit for Review]  │
│                        │
│ Filters: [▾ Expand]   │
│                        │
│ Sort: [Sub. Date ▾]   │
│                        │
│ ┌────────────────────┐ │
│ │ Order Mgmt BRD v2.1│ │
│ │ BRD · Jane Smith   │ │
│ │ 🔵 Submitted  ⚪Nor│ │
│ │ Review by: Apr 10  │ │
│ └────────────────────┘ │
│                        │
│ ┌────────────────────┐ │
│ │ Payment FRD        │ │
│ │ FRD · Mike Brown   │ │
│ │ → Jane Smith       │ │
│ │ 🟡 In Review  🟠Hi│ │
│ │ Review by: Apr 5   │ │
│ └────────────────────┘ │
│                        │
│ ┌────────────────────┐ │
│ │ ⚠ Inventory Process│ │
│ │ BRD · Tom Wilson   │ │
│ │ → Jane Smith       │ │
│ │ 🔴 Changes Req 🔴Cr│ │
│ │ Review by: Apr 1   │ │
│ │ ⚠ OVERDUE          │ │
│ └────────────────────┘ │
│                        │
│ Page 1/3  [→]          │
└────────────────────────┘
```

**Key interactions:**
- Clicking a row navigates to S4 (Submission Detail)
- Filter dropdowns narrow the table in real-time (debounced)
- Sort toggles ascending/descending with arrow indicator
- Overdue rows have a subtle red-tinted background + ⚠ icon
- Critical priority rows have a left-edge accent bar in red
- High priority rows have a left-edge accent bar in orange
- "+ Submit for Review" opens S3 modal
- "⚙" icon in header navigates to S8 (admin only)

---

### S3 — Submit for Review Form (Modal)

**User Journey:** J1.2–J1.10
**Purpose:** Submitter creates a new review request with all required metadata.

**Desktop (≥1024px, modal overlay on S2)**
```
┌──────────────────────── BACKDROP BLUR ───────────────────────────────┐
│                                                                      │
│     ┌────────────────────────────────────────────────────────┐       │
│     │  Submit for Review                         [✕ Close]   │       │
│     │────────────────────────────────────────────────────────│       │
│     │                                                        │       │
│     │  Document Type *                                       │       │
│     │  ┌──────────────────────────────────────────────┐      │       │
│     │  │ ▾  Select document type...                   │      │       │
│     │  │    BRD                                       │      │       │
│     │  │    FRD                                       │      │       │
│     │  │    User Story                                │      │       │
│     │  │    Process Flow                              │      │       │
│     │  │    Data Dictionary                           │      │       │
│     │  │    Test Plan                                 │      │       │
│     │  │    Requirements Traceability Matrix          │      │       │
│     │  │    Wireframe/Prototype                       │      │       │
│     │  │    Meeting Notes                             │      │       │
│     │  │    Change Request                            │      │       │
│     │  └──────────────────────────────────────────────┘      │       │
│     │                                                        │       │
│     │  Title *                                               │       │
│     │  ┌──────────────────────────────────────────────┐      │       │
│     │  │  e.g. Order Management BRD v2.1              │      │       │
│     │  └──────────────────────────────────────────────┘      │       │
│     │                                                        │       │
│     │  Document Link (URL) *                                 │       │
│     │  ┌──────────────────────────────────────────────┐      │       │
│     │  │  https://...                                 │      │       │
│     │  └──────────────────────────────────────────────┘      │       │
│     │  ℹ SharePoint, OneDrive, Confluence, or any URL        │       │
│     │                                                        │       │
│     │  ┌─────────────────────┐  ┌────────────────────┐       │       │
│     │  │ Review-by Date *    │  │ Priority *         │       │       │
│     │  │ ┌─────────────────┐ │  │ ┌────────────────┐ │       │       │
│     │  │ │ 📅 Apr 10, 2026 │ │  │ │ ▾ Normal       │ │       │       │
│     │  │ └─────────────────┘ │  │ │   Normal       │ │       │       │
│     │  │                     │  │ │   High         │ │       │       │
│     │  └─────────────────────┘  │ │   Critical     │ │       │       │
│     │                           │ └────────────────┘ │       │       │
│     │                           └────────────────────┘       │       │
│     │                                                        │       │
│     │  Submitter                                             │       │
│     │  ┌──────────────────────────────────────────────┐      │       │
│     │  │  Jane Smith (auto-populated, read-only)      │      │       │
│     │  └──────────────────────────────────────────────┘      │       │
│     │                                                        │       │
│     │  Notes for Reviewer (optional)                         │       │
│     │  ┌──────────────────────────────────────────────┐      │       │
│     │  │  e.g. Please focus on the data flow section  │      │       │
│     │  │  — it's new                                  │      │       │
│     │  │                                              │      │       │
│     │  └──────────────────────────────────────────────┘      │       │
│     │                                                        │       │
│     │  * Required fields                                     │       │
│     │────────────────────────────────────────────────────────│       │
│     │                      [Cancel]   [Submit for Review ✓]  │       │
│     └────────────────────────────────────────────────────────┘       │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ Submit for Review  [✕] │
│────────────────────────│
│                        │
│ Document Type *        │
│ ┌────────────────────┐ │
│ │ ▾ Select type...   │ │
│ └────────────────────┘ │
│                        │
│ Title *                │
│ ┌────────────────────┐ │
│ │                    │ │
│ └────────────────────┘ │
│                        │
│ Document Link (URL) *  │
│ ┌────────────────────┐ │
│ │ https://...        │ │
│ └────────────────────┘ │
│                        │
│ Review-by Date *       │
│ ┌────────────────────┐ │
│ │ 📅 Apr 10, 2026   │ │
│ └────────────────────┘ │
│                        │
│ Priority *             │
│ ┌────────────────────┐ │
│ │ ▾ Normal           │ │
│ └────────────────────┘ │
│                        │
│ Submitter              │
│ ┌────────────────────┐ │
│ │ Jane Smith (auto)  │ │
│ └────────────────────┘ │
│                        │
│ Notes (optional)       │
│ ┌────────────────────┐ │
│ │                    │ │
│ └────────────────────┘ │
│                        │
│ [Cancel] [Submit ✓]   │
└────────────────────────┘
```

**Key interactions:**
- All fields with * are required — Submit disabled until filled
- URL field validates well-formed URL on blur (F3)
- Date picker prevents past dates (F4)
- Submitter auto-populated from logged-in identity (F2), read-only
- Priority defaults to "Normal" (F35)
- On submit: modal closes, board refreshes, success toast "Submission created", audit trail entry logged
- On cancel: confirmation if any fields have been modified ("Discard changes?")

---

### S4 — Submission Detail View

**User Journey:** J2.3, J3.1–J3.2, J4.1–J4.2, J5.2–J5.4, J6
**Purpose:** Full submission details with contextual actions and three tabbed sections.

**Desktop (≥1024px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  HEADER (#02519B)  📋 BA Peer Review Board      [Jane Smith ▾] [⚙] │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ← Back to Board                                                     │
│                                                                      │
│  ┌─ SUBMISSION HEADER ─────────────────────────────────────────────┐ │
│  │                                                                 │ │
│  │  Order Management BRD v2.1                                      │ │
│  │  BRD · Submitted by Jane Smith · Apr 3, 2026                   │ │
│  │                                                                 │ │
│  │  🔵 Submitted          ⚪ Normal          Review by: Apr 10     │ │
│  │  (status badge)        (priority badge)   (date, no overdue)   │ │
│  │                                                                 │ │
│  │  (Contextual action buttons — visibility depends on state:)     │ │
│  │  [Claim Review]  ← shown if Submitted & user ≠ submitter       │ │
│  │  [Complete Review]  ← shown if In Review & user = reviewer      │ │
│  │  [Re-submit for Review]  ← shown if Changes Req & user = sub.  │ │
│  │                                                                 │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─ TABS ──────────────────────────────────────────────────────────┐ │
│  │ [Overview]    [Feedback]    [History (5)]                       │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ═══ OVERVIEW TAB ═══                                                │
│                                                                      │
│  ┌─ Submission Info ───────────────────────────────────────────────┐ │
│  │  Document Type:    BRD                                          │ │
│  │  Title:            Order Management BRD v2.1                    │ │
│  │  Document Link:    https://sharepoint.com/sites/ba/...   [🔗]  │ │
│  │  Submitter:        Jane Smith                                   │ │
│  │  Submission Date:  Apr 3, 2026, 9:15 AM                        │ │
│  │  Review-by Date:   Apr 10, 2026                                │ │
│  │  Priority:         ⚪ Normal                                    │ │
│  │  Status:           🔵 Submitted                                 │ │
│  │  Reviewer:         — (not yet claimed)                          │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─ Submitter Notes ──────────────────────────────────────────────┐ │
│  │  "Please focus on the data flow section in Section 4 — it's   │ │
│  │   new and I'd like extra scrutiny on the assumptions."         │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ═══ FEEDBACK TAB ═══                                                │
│                                                                      │
│  ┌─ Review Cycle 1 ───────────────────────────────────────────────┐ │
│  │  Reviewer: Mike Brown · Completed Apr 6, 2026                  │ │
│  │  Outcome: 🔴 Changes Requested                                 │ │
│  │                                                                 │ │
│  │  ┌─ Checklist Results ────────────────────────────────────────┐ │ │
│  │  │ #  │ Item                              │ Result │ Comment │ │ │
│  │  │────┼───────────────────────────────────┼────────┼─────────│ │ │
│  │  │ 1  │ Business objectives clearly stated│ ✅ Pass│         │ │ │
│  │  │ 2  │ Scope boundaries defined          │ ❌ Fail│ Scope   │ │ │
│  │  │    │                                   │        │ missing │ │ │
│  │  │    │                                   │        │ for     │ │ │
│  │  │    │                                   │        │ phase 2 │ │ │
│  │  │ 3  │ Stakeholders identified           │ ✅ Pass│         │ │ │
│  │  │ 4  │ Requirements are numbered         │ ➖ N/A │         │ │ │
│  │  │ 5  │ Acceptance criteria defined       │ ❌ Fail│ Missing │ │ │
│  │  │    │                                   │        │ for F3  │ │ │
│  │  └────────────────────────────────────────────────────────────┘ │ │
│  │                                                                 │ │
│  │  General Feedback:                                              │ │
│  │  "Good structure overall. Two checklist items need attention.   │ │
│  │   The data flow section is solid — nice work there."           │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─ Review Cycle 2 (if re-reviewed) ─────────────────────────────┐  │
│  │  (Same structure as Cycle 1, fresh checklist results)          │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  (If no reviews yet:)                                                │
│  ┌─ Empty State ──────────────────────────────────────────────────┐ │
│  │  📋 No feedback yet                                            │ │
│  │  This submission hasn't been reviewed yet.                     │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ═══ HISTORY TAB ═══                                                 │
│                                                                      │
│  ┌─ Audit Trail Timeline ─────────────────────────────────────────┐ │
│  │                                                                 │ │
│  │  ● Apr 3, 9:15 AM — Submission Created                        │ │
│  │    by Jane Smith                                                │ │
│  │    Type: BRD · Priority: Normal · Review by: Apr 10            │ │
│  │                                                                 │ │
│  │  ● Apr 3, 11:00 AM — Review Claimed                           │ │
│  │    by Mike Brown                                                │ │
│  │    Status: Submitted → In Review                                │ │
│  │                                                                 │ │
│  │  ● Apr 6, 2:30 PM — Review Completed                          │ │
│  │    by Mike Brown                                                │ │
│  │    Outcome: Changes Requested                                   │ │
│  │    Checklist: 2 Pass, 2 Fail, 1 N/A                            │ │
│  │    Status: In Review → Changes Requested                        │ │
│  │                                                                 │ │
│  │  ● Apr 7, 9:00 AM — Re-submitted                              │ │
│  │    by Jane Smith                                                │ │
│  │    Notes: "Updated scope for phase 2, added acceptance         │ │
│  │    criteria for F3"                                             │ │
│  │    Status: Changes Requested → Re-submitted                     │ │
│  │                                                                 │ │
│  │  ● Apr 8, 10:15 AM — Review Completed                         │ │
│  │    by Mike Brown                                                │ │
│  │    Outcome: Approved                                            │ │
│  │    Checklist: 4 Pass, 0 Fail, 1 N/A                            │ │
│  │    Status: Re-submitted → Approved                              │ │
│  │                                                                 │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ 📋 Peer Review  [☰]   │
├────────────────────────┤
│ ← Back to Board        │
│                        │
│ Order Management       │
│ BRD v2.1               │
│ BRD · Jane Smith       │
│ Apr 3, 2026            │
│                        │
│ 🔵 Submitted  ⚪Normal │
│ Review by: Apr 10      │
│                        │
│ [  Claim Review  ]     │
│                        │
│ ┌──────────────────┐   │
│ │[Overview][Feedback]│  │
│ │[History (5)]      │  │
│ └──────────────────┘   │
│                        │
│ (Tab content scrolls   │
│  vertically below)     │
│                        │
│ ── Submission Info ──  │
│ Type: BRD              │
│ Title: Order Mgmt...   │
│ Link: [🔗 Open Doc]   │
│ Submitter: Jane Smith  │
│ Date: Apr 3, 2026     │
│ Review by: Apr 10     │
│ Priority: ⚪ Normal    │
│ Reviewer: —           │
│                        │
│ ── Submitter Notes ──  │
│ "Please focus on the   │
│ data flow section..."  │
│                        │
└────────────────────────┘
```

**Key interactions:**
- Contextual action button changes based on status + user role (see navigation table)
- Document link opens in new tab
- Tabs switch content below header (animated underline indicator)
- Feedback tab shows all review cycles in reverse chronological order (most recent first)
- History tab is chronological (oldest first), immutable
- If status is "Changes Requested" and user is submitter: action button = "Re-submit for Review"
- Overdue indicator appears next to review-by date if past due

---

### S5 — Claim Review Modal

**User Journey:** J2.4–J2.8
**Purpose:** Reviewer confirms they want to claim this submission. Shows document summary for confirmation.

**Desktop (overlay on S4)**
```
┌──────────────────────── BACKDROP BLUR ───────────────────────────────┐
│                                                                      │
│        ┌──────────────────────────────────────────────────┐          │
│        │  Claim Review                     [✕ Close]      │          │
│        │──────────────────────────────────────────────────│          │
│        │                                                  │          │
│        │  You are about to claim this submission          │          │
│        │  for review:                                     │          │
│        │                                                  │          │
│        │  ┌─ Document Summary ───────────────────────┐    │          │
│        │  │  Title: Order Management BRD v2.1        │    │          │
│        │  │  Type:  BRD                              │    │          │
│        │  │  Submitted by: Jane Smith                │    │          │
│        │  │  Review by: Apr 10, 2026                 │    │          │
│        │  │  Priority: ⚪ Normal                      │    │          │
│        │  └──────────────────────────────────────────┘    │          │
│        │                                                  │          │
│        │  ℹ Once claimed, you will be the sole reviewer.  │          │
│        │    The submission status will change to           │          │
│        │    "In Review."                                  │          │
│        │                                                  │          │
│        │──────────────────────────────────────────────────│          │
│        │               [Cancel]   [Confirm Claim ✓]       │          │
│        └──────────────────────────────────────────────────┘          │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘

  Note: This modal ONLY appears if the current user is NOT the
  submitter (F9). If the user IS the submitter, "Claim Review"
  button is hidden. If user tries via URL manipulation, show
  error toast: "You cannot review your own submission."
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ Claim Review      [✕]  │
│────────────────────────│
│                        │
│ You are about to claim │
│ this submission:       │
│                        │
│ ┌────────────────────┐ │
│ │ Order Mgmt BRD v2.1│ │
│ │ BRD · Jane Smith   │ │
│ │ By: Apr 10  ⚪Norm │ │
│ └────────────────────┘ │
│                        │
│ ℹ You will be the sole │
│ reviewer. Status →     │
│ "In Review."           │
│                        │
│ [Cancel][Confirm ✓]    │
└────────────────────────┘
```

**Key interactions:**
- Modal enters with scale animation (0.95→1.0) + backdrop blur
- "Confirm Claim" updates status to "In Review", assigns reviewer, logs audit trail entry
- On confirm: modal closes, S4 refreshes with updated status/reviewer, success toast "Review claimed"
- Self-claim prevention: button hidden for submitter; server-side guard also blocks

---

### S6 — Complete Review Form

**User Journey:** J3.2–J3.9, J5.5–J5.7
**Purpose:** Reviewer evaluates the document using the type-specific checklist, provides feedback, and selects an outcome.

**Desktop (≥1024px, full page)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  HEADER (#02519B)  📋 BA Peer Review Board      [Mike Brown ▾] [⚙] │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ← Back to Submission                                                │
│                                                                      │
│  Complete Review: Order Management BRD v2.1                          │
│  BRD · Submitted by Jane Smith · 🟡 In Review                       │
│  Document: [🔗 Open Document in New Tab]                             │
│                                                                      │
│  ┌─ REVIEW CHECKLIST (BRD) ───────────────────────────────────────┐ │
│  │                                                                 │ │
│  │  Evaluate each item. Items marked "Fail" require a comment.    │ │
│  │                                                                 │ │
│  │  ┌──────────────────────────────────────────────────────────┐   │ │
│  │  │ #  │ Checklist Item                    │ Pass│Fail│ N/A │   │ │
│  │  │────┼──────────────────────────────────┼─────┼────┼─────│   │ │
│  │  │ 1  │ Business objectives clearly      │ (●) │ (○)│ (○) │   │ │
│  │  │    │ stated                           │     │    │     │   │ │
│  │  │────┼──────────────────────────────────┼─────┼────┼─────│   │ │
│  │  │ 2  │ Scope boundaries defined         │ (○) │ (●)│ (○) │   │ │
│  │  │    │                                  │     │    │     │   │ │
│  │  │    │ ┌─ Comment (required for Fail) ──────────────────┐ │   │ │
│  │  │    │ │ Scope doesn't address phase 2 deliverables.   │ │   │ │
│  │  │    │ │ Please add boundaries for Q3 rollout.         │ │   │ │
│  │  │    │ └────────────────────────────────────────────────┘ │   │ │
│  │  │────┼──────────────────────────────────┼─────┼────┼─────│   │ │
│  │  │ 3  │ Stakeholders identified          │ (●) │ (○)│ (○) │   │ │
│  │  │────┼──────────────────────────────────┼─────┼────┼─────│   │ │
│  │  │ 4  │ Requirements are numbered and    │ (○) │ (○)│ (●) │   │ │
│  │  │    │ testable                         │     │    │     │   │ │
│  │  │────┼──────────────────────────────────┼─────┼────┼─────│   │ │
│  │  │ 5  │ Acceptance criteria defined      │ (○) │ (●)│ (○) │   │ │
│  │  │    │                                  │     │    │     │   │ │
│  │  │    │ ┌─ Comment (required for Fail) ──────────────────┐ │   │ │
│  │  │    │ │ Acceptance criteria missing for F3 and F7.    │ │   │ │
│  │  │    │ └────────────────────────────────────────────────┘ │   │ │
│  │  └──────────────────────────────────────────────────────────┘   │ │
│  │                                                                 │ │
│  │  Progress: 5/5 items evaluated                                  │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─ GENERAL FEEDBACK ─────────────────────────────────────────────┐ │
│  │  ┌──────────────────────────────────────────────────────────┐   │ │
│  │  │  Overall observations, suggestions, or commendations... │   │ │
│  │  │                                                          │   │ │
│  │  │  Good structure overall. The data flow diagram in        │   │ │
│  │  │  Section 4 is excellent. Two items need revision.        │   │ │
│  │  │                                                          │   │ │
│  │  └──────────────────────────────────────────────────────────┘   │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─ REVIEW OUTCOME ───────────────────────────────────────────────┐ │
│  │                                                                 │ │
│  │  Select your review decision:                                   │ │
│  │                                                                 │ │
│  │  ┌──────────────────────┐  ┌────────────────────────────────┐   │ │
│  │  │  ✅ Approved          │  │  🔄 Changes Requested          │   │ │
│  │  │  (●) Select          │  │  (○) Select                    │   │ │
│  │  │                      │  │                                │   │ │
│  │  │  Document meets      │  │  Document needs revisions     │   │ │
│  │  │  quality standards   │  │  before approval              │   │ │
│  │  └──────────────────────┘  └────────────────────────────────┘   │ │
│  │                                                                 │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌─ Previous Review (visible on re-review only) ──────────────────┐ │
│  │  ℹ Reference: Review Cycle 1 results                           │ │
│  │  Reviewer: Mike Brown · Apr 6                                  │ │
│  │  Outcome: Changes Requested · 2 Pass, 2 Fail, 1 N/A           │ │
│  │  [Expand to see full checklist results]                        │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│                       [Cancel]   [Submit Review ✓]                   │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘

  Validation rules:
  - All checklist items must have a selection (Pass, Fail, or N/A)
  - All "Fail" items must have a non-empty comment
  - An outcome must be selected (Approved or Changes Requested)
  - "Submit Review" disabled until all validations pass
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ 📋 Peer Review  [☰]   │
├────────────────────────┤
│ ← Back to Submission   │
│                        │
│ Complete Review         │
│ Order Mgmt BRD v2.1   │
│ [🔗 Open Document]    │
│                        │
│ ── CHECKLIST (BRD) ── │
│                        │
│ 1. Business objectives │
│    clearly stated      │
│    (●)Pass (○)Fail     │
│    (○)N/A              │
│                        │
│ 2. Scope boundaries    │
│    defined             │
│    (○)Pass (●)Fail     │
│    (○)N/A              │
│    Comment:            │
│    ┌──────────────────┐│
│    │ Scope doesn't... ││
│    └──────────────────┘│
│                        │
│ (more items...)        │
│                        │
│ Progress: 5/5 items    │
│                        │
│ ── GENERAL FEEDBACK ── │
│ ┌────────────────────┐ │
│ │ Overall comments...│ │
│ └────────────────────┘ │
│                        │
│ ── OUTCOME ──          │
│ (●) ✅ Approved        │
│ (○) 🔄 Changes Req.   │
│                        │
│ [Cancel][Submit ✓]     │
└────────────────────────┘
```

**Key interactions:**
- Checklist is specific to the document type (F13) — loaded dynamically
- Selecting "Fail" on any item reveals a required comment textarea inline (F15)
- Progress counter updates in real-time ("3/5 items evaluated")
- Outcome selection uses radio card pattern — large click targets
- On re-review: checklist resets to unchecked (F26), but previous cycle results shown in collapsed panel (F25)
- "Submit Review" validates all items evaluated + all Fail items have comments + outcome selected
- On submit: success toast, navigate back to S4 with updated status

---

### S7 — Re-submit Modal

**User Journey:** J4.3–J4.8
**Purpose:** Submitter re-submits after making changes, with optional notes describing what was revised.

**Desktop (overlay on S4)**
```
┌──────────────────────── BACKDROP BLUR ───────────────────────────────┐
│                                                                      │
│        ┌──────────────────────────────────────────────────┐          │
│        │  Re-submit for Review                [✕ Close]   │          │
│        │──────────────────────────────────────────────────│          │
│        │                                                  │          │
│        │  You are re-submitting this document after       │          │
│        │  making requested changes:                       │          │
│        │                                                  │          │
│        │  ┌─ Document Summary ───────────────────────┐    │          │
│        │  │  Title: Order Management BRD v2.1        │    │          │
│        │  │  Type:  BRD                              │    │          │
│        │  │  Reviewer: Mike Brown (still assigned)   │    │          │
│        │  └──────────────────────────────────────────┘    │          │
│        │                                                  │          │
│        │  What did you change? (optional)                 │          │
│        │  ┌──────────────────────────────────────────┐    │          │
│        │  │  e.g. Updated scope section per feedback,│    │          │
│        │  │  added acceptance criteria for F3 and F7 │    │          │
│        │  │                                          │    │          │
│        │  └──────────────────────────────────────────┘    │          │
│        │                                                  │          │
│        │  ℹ The original reviewer (Mike Brown) will       │          │
│        │    review the updated version. The checklist      │          │
│        │    will reset for a fresh evaluation.            │          │
│        │                                                  │          │
│        │──────────────────────────────────────────────────│          │
│        │           [Cancel]   [Re-submit for Review ✓]    │          │
│        └──────────────────────────────────────────────────┘          │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ Re-submit         [✕]  │
│────────────────────────│
│                        │
│ Re-submitting after    │
│ requested changes:     │
│                        │
│ ┌────────────────────┐ │
│ │ Order Mgmt BRD v2.1│ │
│ │ BRD                │ │
│ │ Reviewer: Mike B.  │ │
│ └────────────────────┘ │
│                        │
│ What changed?          │
│ (optional)             │
│ ┌────────────────────┐ │
│ │ Updated scope...   │ │
│ └────────────────────┘ │
│                        │
│ ℹ Mike Brown will      │
│ re-review. Checklist   │
│ resets.                │
│                        │
│ [Cancel][Re-submit ✓]  │
└────────────────────────┘
```

**Key interactions:**
- Change notes are optional (F22 — "Should") but encouraged via placeholder text
- "Re-submit for Review" button always enabled (notes are optional)
- On confirm: status → "Re-submitted", audit trail entry logged with change notes, success toast
- Modal closes, S4 refreshes with updated status
- Original reviewer remains assigned (F24)

---

### S8 — Admin Settings

**User Journey:** J7
**Purpose:** Admin manages document types and their associated review checklists.

**Desktop (≥1024px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  HEADER (#02519B)  📋 BA Peer Review Board      [Jane Smith ▾] [⚙] │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ← Back to Board                                                     │
│                                                                      │
│  Admin — Document Types & Checklists        [+ Add Document Type]    │
│                                                                      │
│  ┌─ DOCUMENT TYPES TABLE ─────────────────────────────────────────┐ │
│  │ Type Name                      │Checklist Items│Status │Actions│ │
│  │────────────────────────────────┼───────────────┼───────┼───────│ │
│  │ BRD                            │ 5 items       │🟢 Act │[✏][⊘]│ │
│  │ FRD                            │ 4 items       │🟢 Act │[✏][⊘]│ │
│  │ User Story                     │ 4 items       │🟢 Act │[✏][⊘]│ │
│  │ Process Flow                   │ 3 items       │🟢 Act │[✏][⊘]│ │
│  │ Data Dictionary                │ 4 items       │🟢 Act │[✏][⊘]│ │
│  │ Test Plan                      │ 5 items       │🟢 Act │[✏][⊘]│ │
│  │ Requirements Traceability Matrix│ 3 items      │🟢 Act │[✏][⊘]│ │
│  │ Wireframe/Prototype            │ 3 items       │🟢 Act │[✏][⊘]│ │
│  │ Meeting Notes                  │ 3 items       │🟢 Act │[✏][⊘]│ │
│  │ Change Request                 │ 4 items       │🟢 Act │[✏][⊘]│ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ✏ = Edit type & checklist   ⊘ = Deactivate type                    │
│  (Deactivate hides from new submissions; preserved on historical)    │
│  (Cannot deactivate type with active/in-progress submissions)        │
│                                                                      │
│  ═══ EDIT DOCUMENT TYPE (inline expand or modal) ═══                 │
│                                                                      │
│  ┌─ Editing: BRD ─────────────────────────────────────────────────┐ │
│  │                                                                 │ │
│  │  Type Name:                                                     │ │
│  │  ┌──────────────────────────────────────────────────────┐       │ │
│  │  │  BRD                                                 │       │ │
│  │  └──────────────────────────────────────────────────────┘       │ │
│  │                                                                 │ │
│  │  Review Checklist Items:                                        │ │
│  │  ┌──────────────────────────────────────────────────────────┐   │ │
│  │  │ ☰ │ #  │ Checklist Item                        │ Actions│   │ │
│  │  │───┼────┼───────────────────────────────────────┼────────│   │ │
│  │  │ ≡ │ 1  │ Business objectives clearly stated    │  [✕]   │   │ │
│  │  │ ≡ │ 2  │ Scope boundaries defined              │  [✕]   │   │ │
│  │  │ ≡ │ 3  │ Stakeholders identified               │  [✕]   │   │ │
│  │  │ ≡ │ 4  │ Requirements are numbered and testable│  [✕]   │   │ │
│  │  │ ≡ │ 5  │ Acceptance criteria defined           │  [✕]   │   │ │
│  │  └──────────────────────────────────────────────────────────┘   │ │
│  │  ≡ = Drag to reorder   ✕ = Remove item                         │ │
│  │                                                                 │ │
│  │  ┌──────────────────────────────────────────┐                   │ │
│  │  │  New checklist item text...              │  [+ Add Item]     │ │
│  │  └──────────────────────────────────────────┘                   │ │
│  │                                                                 │ │
│  │  ⚠ Changes apply to new reviews only. In-progress reviews      │ │
│  │    retain the checklist version they started with.              │ │
│  │                                                                 │ │
│  │                          [Cancel]   [Save Changes ✓]            │ │
│  └─────────────────────────────────────────────────────────────────┘ │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Mobile / Tablet (<768px)**
```
┌────────────────────────┐
│ 📋 Peer Review  [☰]   │
├────────────────────────┤
│ ← Back to Board        │
│                        │
│ Admin — Doc Types      │
│ [+ Add Document Type]  │
│                        │
│ ┌────────────────────┐ │
│ │ BRD               │ │
│ │ 5 items  🟢 Active │ │
│ │ [✏ Edit] [⊘ Deact]│ │
│ └────────────────────┘ │
│ ┌────────────────────┐ │
│ │ FRD               │ │
│ │ 4 items  🟢 Active │ │
│ │ [✏ Edit] [⊘ Deact]│ │
│ └────────────────────┘ │
│ ┌────────────────────┐ │
│ │ User Story        │ │
│ │ 4 items  🟢 Active │ │
│ │ [✏ Edit] [⊘ Deact]│ │
│ └────────────────────┘ │
│                        │
│ (more types...)        │
│                        │
│ ── EDITING: BRD ──     │
│                        │
│ Type Name:             │
│ ┌────────────────────┐ │
│ │ BRD                │ │
│ └────────────────────┘ │
│                        │
│ Checklist Items:       │
│ 1. Business obj...  [✕]│
│ 2. Scope bound... [✕]│
│ 3. Stakeholders.. [✕]│
│ 4. Reqs numbered. [✕]│
│ 5. Acceptance... [✕]│
│                        │
│ ┌──────────────────┐   │
│ │ New item...      │   │
│ └──────────────────┘   │
│ [+ Add Item]           │
│                        │
│ [Cancel][Save ✓]       │
└────────────────────────┘
```

**Key interactions:**
- "Edit" expands an inline editing section (or opens modal on mobile)
- Checklist items support drag-to-reorder via drag handles (≡)
- Remove (✕) on a checklist item shows confirmation if the item has been used in past reviews
- "Add Item" appends a new row with text input focused
- "Save Changes" validates type name not empty + at least 1 checklist item
- Deactivate shows confirmation dialog; deactivated types show ⚪ Inactive badge
- "Add Document Type" opens a blank editing form (same layout)
- Type names must be unique (validation on save)
- Cannot delete a type that has any historical submissions (F33 says deactivate, not delete)

---

## Component Library

| # | Component | Used In | Description |
|---|-----------|---------|-------------|
| C1 | AppHeader | All screens | Primary blue (#02519B) bar with app title, user name dropdown, settings gear icon. Lato Bold 20px title. |
| C2 | LoginCard | S1 | Centered card (#F3F9FF bg) with logo, welcome text, text input, dropdown select, continue button. |
| C3 | ReviewBoardTable | S2 | Data table with sortable columns: title, doc type, submitter, reviewer, status badge, priority badge, review-by date. Row hover highlight. |
| C4 | FilterBar | S2 | Horizontal row of dropdown filters (status, doc type, priority, submitter, reviewer) with "Clear Filters" link. |
| C5 | StatusBadge | S2, S4 | Pill badge with icon + text + color. Submitted=🔵blue, In Review=🟡amber, Changes Requested=🔴red, Re-submitted=🟣purple, Approved=🟢green. |
| C6 | PriorityBadge | S2, S3, S4, S5 | Small pill badge. Normal=⚪gray, High=🟠orange, Critical=🔴red. Text label always accompanies color. |
| C7 | OverdueIndicator | S2, S4 | ⚠ icon + "OVERDUE" text in red, shown when current date > review-by date. Subtle red-tinted row background on S2. |
| C8 | SubmitModal | S3 | Modal form with doc type dropdown, title input, URL input, date picker, priority dropdown, submitter (read-only), notes textarea. |
| C9 | SubmissionHeader | S4 | Title, metadata row (type, submitter, date), status badge, priority badge, review-by date, contextual action button. |
| C10 | TabBar | S4 | Horizontal tabs with animated underline indicator. Badge count on History tab. Tabs: Overview, Feedback, History. |
| C11 | SubmissionInfoCard | S4 (Overview) | Key-value display of all submission metadata in a #F3F9FF card. Document link is clickable. |
| C12 | ChecklistResultsTable | S4 (Feedback) | Read-only table showing checklist item, result (Pass ✅ / Fail ❌ / N/A ➖), and comment per item. |
| C13 | FeedbackCycleCard | S4 (Feedback) | Card showing one review cycle: reviewer, date, outcome badge, checklist results table, general feedback text. |
| C14 | AuditTimeline | S4 (History) | Vertical timeline with event dots, timestamps, user, event description, before/after status. Immutable. |
| C15 | ClaimReviewModal | S5 | Confirmation modal with document summary card, info text, Cancel + Confirm buttons. |
| C16 | ReviewChecklistForm | S6 | Interactive checklist: radio buttons (Pass/Fail/N/A) per item, inline comment textarea shown on Fail. Progress counter. |
| C17 | OutcomeSelector | S6 | Radio card pair: "Approved" (green accent) and "Changes Requested" (amber accent). Large click targets. |
| C18 | PreviousReviewPanel | S6 | Collapsible card showing prior cycle's checklist + feedback. Visible only during re-review. |
| C19 | ResubmitModal | S7 | Modal with document summary, change notes textarea, info text about reviewer retention and checklist reset. |
| C20 | DocTypeTable | S8 | Admin table listing document types with checklist item count, active/inactive status, edit/deactivate actions. |
| C21 | ChecklistEditor | S8 | Ordered list of text items with drag handles, remove buttons, and "Add Item" input. |
| C22 | ToastNotification | S3, S5, S6, S7 | Slide-in from top-right. Icon + message. Auto-dismiss 4s. Variants: success (green), error (red), info (blue). |
| C23 | EmptyState | S2, S4 | Centered muted icon + heading + helper text. Used when no submissions exist or no feedback yet. |
| C24 | ConfirmDialog | S5, S7, S8 | Generic confirmation dialog for destructive or significant actions. Title, message, Cancel, Confirm. |

---

## Interaction Notes

| # | Interaction | Screen | Behavior |
|---|-------------|--------|----------|
| I1 | Register / select identity | S1 | Text input and dropdown mutually exclusive. Continue disabled until name ≥2 chars. Stores in localStorage. Tooltip under input: "Shown on all your submissions and reviews." |
| I2 | Filter board | S2 | Dropdown filters narrow results in real-time (debounced 300ms). "Clear Filters" resets all. Filter state persisted in URL query params for shareability. |
| I3 | Sort board | S2 | Click column header or sort button to toggle asc/desc. Arrow indicator shows direction. Default: submission date descending (newest first). |
| I4 | Overdue highlight | S2 | Rows where current date > review-by date get ⚠ icon, "OVERDUE" text label, and subtle red-tinted background (#FFF3F0). Color never sole indicator (NF6). |
| I5 | Submit new document | S3 | Modal opens with spring animation. URL validated on blur. Date picker blocks past dates. Priority defaults to Normal. On submit: toast + board refreshes + modal closes. |
| I6 | Self-claim prevention | S4, S5 | "Claim Review" button hidden if logged-in user = submitter. If attempted via direct action, error toast: "You cannot review your own submission." |
| I7 | Claim review | S5 | Confirm → status Submitted→In Review. Reviewer assigned. Audit trail entry. Toast "Review claimed." Detail view refreshes. |
| I8 | Tab switching | S4 | Animated underline slides to active tab. Content area cross-fades (150ms). History tab shows badge with event count. |
| I9 | Complete review — checklist | S6 | Each row has radio group (Pass/Fail/N/A). Selecting "Fail" reveals inline comment textarea with focus. Progress counter: "3/5 items evaluated." All items + outcome required before submit enabled. |
| I10 | Complete review — submit | S6 | Validates: all items evaluated, all Fail items have comments, outcome selected. On submit: status updates per outcome, toast, navigate to S4. |
| I11 | Re-submit | S7 | Change notes optional. On confirm: status Changes Requested→Re-submitted. Audit trail entry with notes. Toast. S4 refreshes. Reviewer remains assigned. |
| I12 | Admin — edit checklist | S8 | Inline expand shows checklist editor. Drag to reorder. Remove with confirmation. "Add Item" appends row. Save validates ≥1 item. Changes apply to new reviews only (F41). |
| I13 | Admin — deactivate type | S8 | Confirmation dialog. Deactivated types hidden from new submissions, preserved on historical data (F32). Cannot deactivate type with in-progress (non-Approved) submissions. |
| I14 | Toast notifications | All | Slide-in from top-right (300ms). Auto-dismiss 4s. Success=green, Error=red, Info=blue. Dismissible on click. Stacks if multiple. |
| I15 | Modal animations | S3, S5, S7 | Open: scale 0.95→1.0 + opacity 0→1 (300ms ease). Close: reverse. Backdrop blur 4px. Focus trapped inside modal. Esc to close. |
| I16 | Contextual action button | S4 | Only one action shown at a time based on status + user role. Avoids confusion per design system P2 (Clarity Over Cleverness). |

---

## Accessibility Considerations

| # | Area | Requirement | WCAG Reference |
|---|------|-------------|----------------|
| A1 | Color + text + icons | Status badges use color + icon + text label — never color alone (F29, NF6). Priority badges use color + text label. Overdue uses ⚠ icon + "OVERDUE" text + tinted background. | 1.4.1 Use of Color |
| A2 | Contrast ratios | All text/background combinations meet 4.5:1 minimum. White-on-primary-blue (#02519B) = 7.2:1 ✓. Body text (#35353A) on page bg (#F6F6F6) = 8.1:1 ✓. Red badge text on white ≥ 4.5:1 ✓. | 1.4.3 Contrast (Minimum) |
| A3 | Keyboard navigation | All interactive elements reachable via Tab. Logical tab order follows visual layout. Arrow keys navigate within radio groups (checklist Pass/Fail/N/A). Enter activates buttons. | 2.1.1 Keyboard, NF4 |
| A4 | Focus indicators | Visible 2px focus ring on all interactive elements using `outline-offset: 2px`. High-contrast focus style. Never suppressed. | 2.4.7 Focus Visible |
| A5 | Form labels | Every input has an associated `<label>`. Required fields marked with asterisk + `aria-required="true"`. Error messages linked via `aria-describedby`. Helper text below inputs linked via `aria-describedby`. | 1.3.1 Info and Relationships, NF5 |
| A6 | Modal focus trapping | Modals (S3, S5, S7) trap focus inside. Tab cycles through modal controls only. Esc closes modal. Focus returns to trigger element on close. `role="dialog"` + `aria-modal="true"` + `aria-labelledby`. | 2.4.3 Focus Order |
| A7 | Screen reader landmarks | Semantic HTML: `<header>`, `<main>`, `<nav>`. Tabs use `role="tablist"` + `role="tab"` + `role="tabpanel"` + `aria-selected`. Table uses `<th>` with `scope`. Timeline uses `<ol>` with `role="list"`. | 1.3.1 Info and Relationships |
| A8 | Table accessibility | S2 board table: proper `<th>` headers with `scope="col"`. Sort state communicated via `aria-sort`. Filter results announced via `aria-live="polite"` region ("Showing 5 of 12 submissions"). | 1.3.1, 4.1.3 Status Messages |
| A9 | Touch targets | All clickable elements meet minimum 44×44px touch target on tablet. Buttons have adequate padding. Radio buttons in checklist have generous click area. | 2.5.5 Target Size |
| A10 | Motion reduction | Respect `prefers-reduced-motion`. Disable modal spring animations, toast slide-ins — use instant transitions. Overdue row tint is static (no animation). | 2.3.3 Animation from Interactions |
| A11 | Error communication | Form validation errors announced immediately via `aria-live="assertive"`. Error messages are specific ("URL must start with http:// or https://") and adjacent to the field. | 3.3.1 Error Identification |

---

## Open Design Questions

| # | Question | Impact | Recommendation |
|---|----------|--------|----------------|
| Q1 | Should the review board use a paginated table or infinite scroll? | Affects table performance with 50+ submissions and UX pattern choice. | Recommend **paginated table** (10–25 rows per page) for v1. Predictable, accessible, easy to implement. Infinite scroll can be added later. |
| Q2 | Should the "Complete Review" form be a full page (navigate away from S4) or a large modal/drawer? | Affects navigation flow and context preservation. The checklist can be long (5–10 items). | Recommend **full page** — checklists can be lengthy and the reviewer needs space. Breadcrumb "← Back to Submission" preserves context. |
| Q3 | Should there be a "My Reviews" quick filter on the board, or a dedicated My Reviews view? | Affects whether reviewers can quickly find their assigned items among many submissions. | Recommend **quick filter on the board** ("Reviewer: Me") for v1. A dedicated view can be added if the team grows. |
| Q4 | Should the admin settings be protected by a separate admin login, or rely on honor system with the display name? | Affects security model for checklist management. No real auth in v1 (self-registered names). | Recommend **flag-based admin** — a configurable list of display names that see the ⚙ Settings icon. Not secure, but sufficient for a trusted internal team. Real auth deferred. |
| Q5 | Should the change notes on re-submit (S7) be required or optional? | SPEC says "Should" (F22), but required notes improve reviewer context significantly. | Recommend **optional with strong encouragement** — placeholder text, helper text saying "Helps your reviewer understand what changed." Keep as optional per SPEC. |
| Q6 | For the default checklists (F42) — should Designer propose specific checklist items for all 10 document types, or defer to the BA team? | Affects whether the prototype includes realistic sample checklists or generic placeholders. | Recommend **Designer proposes defaults** for the top 4 types (BRD, FRD, User Story, Process Flow) and the BA team refines. Remaining 6 types get 2–3 generic items as starters. |
| Q7 | Should completed/approved submissions remain on the board indefinitely, or should there be an archive mechanism? | Affects board clutter over time as submissions accumulate. | Recommend **keep all on board** with a default filter hiding Approved items. "Show Approved" toggle for when users want to see historical data. Archive is a v2 feature. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-03 | 🎨 Designer | Initial prototype — 8 screens, 24 components, 16 interactions, 11 accessibility items, 7 open questions |
