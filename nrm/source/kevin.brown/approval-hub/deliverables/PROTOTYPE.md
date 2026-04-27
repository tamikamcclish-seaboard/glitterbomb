# PROTOTYPE — Approval Hub

> **Status:** Pending Approval  
> **Author:** 🎨 Designer  
> **Date:** 2026-04-02  
> **Spec:** SPEC.md (Approval Hub)

---

## Screen Inventory

| # | Screen | Purpose | Journey Mapping |
|---|--------|---------|-----------------|
| S1 | Login / User Select | Simple name-based identification — user selects or registers their display name | J1 (entry), J2 (entry), F7 |
| S2 | Dashboard | Personal hub with two sections: "My Submissions" (cards with status chips, elapsed time) and "Awaiting My Approval" (cards with action buttons). Status filters, search. | J1.1, J2.2, J4.1, J6, F2, F17, F20, F24, F25 |
| S3 | New Request Form | Multi-step wizard: Step 1 — Select doc type → Step 2 — Title, description, structured fields → Step 3 — Attachments → Step 4 — Approval steps with approvers → Step 5 — Review summary → Submit | J1.2–J1.9, F1, F3, F4, F5, F6, F8, F37 |
| S4 | Request Detail View | Full request with three tabs: Overview (metadata, files, approval step progress, elapsed times), Comments/Discussion, History/Audit Trail | J2.3–J2.6, J3, J4, F14, F17–F20, F26–F30, F38–F39, F41–F43 |
| S5 | Approve/Reject Modal | Overlay with mandatory reasoning textarea. Confirm button disabled until reasoning provided. Spring-animated with backdrop blur. | J2.7–J2.9, F14 |
| S6 | Notification Panel | Slide-out panel from header. Chronological notification list with unread badge, mark-as-read, mark-all-read. | J6, F31–F36 |
| S7 | Admin — Document Types | List view of all configurable doc types. Status indicators (active/deactivated). Add, edit, deactivate actions. | J5.1–J5.3, F8, F9, F11 |
| S8 | Admin — Doc Type Form | Modal or inline form to configure type name + structured form fields (name, type, required flag). | J5.4–J5.6, F10 |
| S9 | Delivery Tracking Matrix | Grid tracking HPE module approval status across BRD, Figma Wireframes, and Testing with progressive flags, per-cell notes, add/remove rows | J7, F44–F58 |

---

## User Flow

```
                                ┌─────────────────┐
                                │   S1: Login /    │
                                │   User Select    │
                                └────────┬────────┘
                                         │
                                         ▼
              ┌──────────────────────────────────────────────────┐
              │              S2: Dashboard                        │
              │                                                   │
              │  ┌─── My Submissions ────┐ ┌── Awaiting My ────┐ │
              │  │ Cards with status     │ │ Approval — cards   │ │
              │  │ chips + elapsed time  │ │ with Approve/      │ │
              │  │ Click → S4            │ │ Reject buttons     │ │
              │  └───────────────────────┘ │ Click → S4         │ │
              │                            └────────────────────┘ │
              │  [+ New Request]  [🔔 Badge → S6]  [⚙ Admin → S7]│
              └──┬──────────┬──────────┬──────────┬───────────┬───┘
                 │          │          │          │           │
                 ▼          ▼          ▼          ▼           ▼
        ┌────────────┐ ┌────────┐ ┌────────┐ ┌─────────┐ ┌──────────┐
        │ S3: New    │ │ S4:    │ │ S6:    │ │ S7:     │ │ S9:      │
        │ Request    │ │ Detail │ │ Notif  │ │ Admin   │ │ Delivery │
        │ Wizard     │ │ View   │ │ Panel  │ │ DocTypes│ │ Tracking │
        └─────┬──────┘ └───┬────┘ └───┬────┘ └────┬────┘ └─────┬────┘
              │            │          │           │            │
              │            ▼          │           ▼            │
              │     ┌────────────┐    │    ┌────────────┐      │
              │     │ S5: Approve│    │    │ S8: Doc    │      │
              │     │ /Reject    │    │    │ Type Form  │      │
              │     │ Modal      │    │    │ (Modal)    │      │
              │     └─────┬──────┘    │    └─────┬──────┘      │
              │           │           │          │             │
              └───────────┴───────────┴──────────┴─────────────┘
                          │
                          ▼
                    Back to S2
                   (Dashboard)
```

### Navigation Paths

| From | To | Trigger |
|------|----|---------|
| S1 → S2 | Dashboard | Select user / Register name |
| S2 → S3 | New Request Wizard | Click "+ New Request" button |
| S2 → S4 | Request Detail | Click any request card |
| S2 → S6 | Notification Panel | Click notification bell in header |
| S2 → S7 | Admin Document Types | Click "Settings" in sidebar (admin only) |
| S3 → S2 | Dashboard | Submit request (toast confirmation) or Cancel |
| S4 → S5 | Approve/Reject Modal | Click "Approve" or "Reject" on detail view |
| S5 → S4 | Request Detail | Confirm or Cancel modal |
| S6 → S4 | Request Detail | Click a notification item |
| S7 → S8 | Doc Type Form Modal | Click "Add Type" or "Edit" on a type row |
| S8 → S7 | Doc Types List | Save or Cancel |
| S2 → S9 | Delivery Tracking Matrix | Click "Delivery Tracking" in sidebar |
| S9 → S2 | Dashboard | Click "Dashboard" in sidebar |

---

## Screen Wireframes

### S1 — Login / User Select

**Desktop (≥900px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│                    GRADIENT HEADER BAR                                │
│              🏷️  Approval Hub                                        │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│                                                                      │
│              ┌────────────────────────────────────────┐              │
│              │         [Seaboard Logo Area]           │              │
│              │                                        │              │
│              │   Welcome to Approval Hub              │              │
│              │                                        │              │
│              │   Select your name:                    │              │
│              │   ┌──────────────────────────────┐     │              │
│              │   │ ▾  Choose user...            │     │              │
│              │   └──────────────────────────────┘     │              │
│              │                                        │              │
│              │   — or register —                      │              │
│              │                                        │              │
│              │   ┌──────────────────────────────┐     │              │
│              │   │  Enter your display name     │     │              │
│              │   └──────────────────────────────┘     │              │
│              │                                        │              │
│              │         [  Continue  ]                  │              │
│              │                                        │              │
│              └────────────────────────────────────────┘              │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Tablet (<900px):** Same layout, card width 90% instead of fixed width. Font sizes scale down.

---

### S2 — Dashboard

**Desktop (≥900px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  GRADIENT HEADER   🏷️ Approval Hub     🔍 Search   🔔 3   [JD ●]   │
├────────────┬─────────────────────────────────────────────────────────┤
│ ◀ SIDEBAR  │  Dashboard                                              │
│            │                                                         │
│ 📊 Dash-  │  Welcome back, John Doe                                 │
│    board   │                                                         │
│            │  ┌─ Status Filter Chips ──────────────────────────────┐ │
│ 📄 My      │  │ [All (12)] [Pending (5)] [Approved (4)] [Rej (3)]│ │
│  Requests  │  └───────────────────────────────────────────────────┘ │
│            │                                                         │
│ 🔔 Notif-  │  ┌─ MY SUBMISSIONS ──────────────────────────────────┐ │
│  ications  │  │                                                    │ │
│            │  │  ┌─────────────────────────────────────────────┐   │ │
│ ────────   │  │  │ 🟠 BRD: Customer Portal Redesign           │   │ │
│ ADMIN      │  │  │ Pending · Step 2 of 3 · ⏱ 3 days, 4 hours │   │ │
│ ⚙ Settings │  │  │ Submitted Apr 1                             │   │ │
│            │  │  └─────────────────────────────────────────────┘   │ │
│            │  │  ┌─────────────────────────────────────────────┐   │ │
│            │  │  │ 🟢 Wireframe: Mobile App V2                │   │ │
│            │  │  │ Approved · ⏱ Completed in 2 days           │   │ │
│            │  │  │ Submitted Mar 28                            │   │ │
│            │  │  └─────────────────────────────────────────────┘   │ │
│            │  │  ┌─────────────────────────────────────────────┐   │ │
│            │  │  │ 🔴 UAT: Payment Module Tests               │   │ │
│            │  │  │ Rejected · ⏱ Decided in 1 day, 6 hours    │   │ │
│            │  │  │ Submitted Mar 30                            │   │ │
│            │  │  └─────────────────────────────────────────────┘   │ │
│            │  └────────────────────────────────────────────────────┘ │
│            │                                                         │
│            │  ┌─ AWAITING MY APPROVAL ─────────────────────────────┐ │
│            │  │                                                    │ │
│            │  │  ┌─────────────────────────────────────────────┐   │ │
│            │  │  │ 🟠 BRD: Inventory Mgmt Overhaul            │   │ │
│            │  │  │ Pending · Your turn (Step 1) · ⏱ 2 hours   │   │ │
│            │  │  │ From: Jane Smith                            │   │ │
│            │  │  │          [✓ Approve]  [✗ Reject]            │   │ │
│            │  │  └─────────────────────────────────────────────┘   │ │
│            │  │  ┌─────────────────────────────────────────────┐   │ │
│            │  │  │ 🟠 Wireframe: Dashboard Redesign            │   │ │
│            │  │  │ Pending · Your turn (Step 2) · ⏱ 1 day     │   │ │
│            │  │  │ From: Mike Johnson                          │   │ │
│            │  │  │          [✓ Approve]  [✗ Reject]            │   │ │
│            │  │  └─────────────────────────────────────────────┘   │ │
│            │  └────────────────────────────────────────────────────┘ │
├────────────┴─────────────────────────────────────────────────────────┤
│  + New Request                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

**Tablet (<900px):** Sidebar collapses to hamburger icon. Cards stack full-width. "My Submissions" and "Awaiting My Approval" sections stack vertically.

---

### S3 — New Request Form (Multi-Step Wizard)

**Desktop (≥900px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  GRADIENT HEADER   🏷️ Approval Hub     🔍 Search   🔔 3   [JD ●]   │
├────────────┬─────────────────────────────────────────────────────────┤
│ ◀ SIDEBAR  │  New Approval Request                                   │
│            │                                                         │
│ 📊 Dash    │  ┌─── STEP INDICATOR ───────────────────────────────┐  │
│ 📄 Reqs    │  │ ● Doc Type  ○ Details  ○ Files  ○ Approvers  ○ Review │
│ 🔔 Notif   │  └─────────────────────────────────────────────────┘  │
│ ⚙ Admin    │                                                         │
│            │  STEP 1: Select Document Type                           │
│            │  ─────────────────────────────                          │
│            │                                                         │
│            │  ┌────────────────────────────────────────────────┐     │
│            │  │  📄 BRD                                        │     │
│            │  │  Business Requirements Document                │     │
│            │  ├────────────────────────────────────────────────┤     │
│            │  │  🎨 Wireframe                                  │     │
│            │  │  UI/UX Design Wireframe                        │     │
│            │  ├────────────────────────────────────────────────┤     │
│            │  │  🧪 UAT Test Cases                             │     │
│            │  │  User Acceptance Testing Document              │     │
│            │  └────────────────────────────────────────────────┘     │
│            │                                                         │
│            │                      [Cancel]  [Next →]                 │
│            │                                                         │
├────────────┴─────────────────────────────────────────────────────────┤

  STEP 2: Request Details
  ───────────────────────
  Title:         [ _________________________________ ]
  Description:   [ _________________________________ ]
                 [ _________________________________ ]
  -- Structured Fields (per doc type) --
  Project Name:  [ _________________ ]
  Version:       [ _________________ ]
                      [← Back]  [Cancel]  [Next →]

  STEP 3: Attachments
  ────────────────────
  ┌─────────────────────────────────────────────────────┐
  │  📎 Drag files here or click to browse              │
  │     PDF, DOCX, XLSX, PPTX, PNG, JPG (max 25MB)     │
  └─────────────────────────────────────────────────────┘
  Uploaded:
  ┌────────────────────────────────────────────┐
  │ 📄 BRD_v2.1.pdf       1.2 MB   [✕ Remove] │
  │ 📄 appendix.docx      340 KB   [✕ Remove] │
  └────────────────────────────────────────────┘
                      [← Back]  [Cancel]  [Next →]

  STEP 4: Define Approval Steps
  ──────────────────────────────
  Step 1:
  ┌──────────────────────────────────────────────┐
  │  Approvers: [Jane Smith ✕] [Mike Johnson ✕]  │
  │  + Add Approver                               │
  └──────────────────────────────────────────────┘
  Step 2:
  ┌──────────────────────────────────────────────┐
  │  Approvers: [Sarah Lee ✕]                    │
  │  + Add Approver                               │
  └──────────────────────────────────────────────┘
  [+ Add Step]
                      [← Back]  [Cancel]  [Next →]

  STEP 5: Review & Submit
  ────────────────────────
  ┌──── Summary Card ────────────────────────────────┐
  │  Type: BRD                                        │
  │  Title: Customer Portal Redesign                  │
  │  Description: Redesign of the customer...         │
  │  Project Name: Portal 2.0                         │
  │  Version: 2.1                                     │
  │                                                    │
  │  Attachments: 2 files                              │
  │    📄 BRD_v2.1.pdf (1.2 MB)                       │
  │    📄 appendix.docx (340 KB)                       │
  │                                                    │
  │  Approval Steps:                                   │
  │    Step 1: Jane Smith, Mike Johnson                │
  │    Step 2: Sarah Lee                               │
  └────────────────────────────────────────────────────┘
                      [← Back]  [Cancel]  [Submit ✓]
```

**Tablet (<900px):** Wizard fills full width. Step indicator scrolls horizontally. Fields stack vertically.

---

### S4 — Request Detail View

**Desktop (≥900px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  GRADIENT HEADER   🏷️ Approval Hub     🔍 Search   🔔 3   [JD ●]   │
├────────────┬─────────────────────────────────────────────────────────┤
│ ◀ SIDEBAR  │  ← Back to Dashboard                                   │
│            │                                                         │
│            │  BRD: Customer Portal Redesign           🟠 Pending     │
│            │  Submitted by John Doe · Apr 1, 2026 · ⏱ 3d 4h        │
│            │                                                         │
│            │  ┌─ TABS ──────────────────────────────────────────┐    │
│            │  │ [Overview]  [Comments (4)]  [History (12)]      │    │
│            │  └─────────────────────────────────────────────────┘    │
│            │                                                         │
│            │  ═══ OVERVIEW TAB ═══                                   │
│            │                                                         │
│            │  ┌─ Request Info ──────────────────────────────────┐    │
│            │  │ Type: BRD                                       │    │
│            │  │ Title: Customer Portal Redesign                 │    │
│            │  │ Description: Complete redesign of the...        │    │
│            │  │ Project Name: Portal 2.0                        │    │
│            │  │ Version: 2.1                                    │    │
│            │  └─────────────────────────────────────────────────┘    │
│            │                                                         │
│            │  ┌─ Attachments ──────────────────────────────────┐    │
│            │  │ 📄 BRD_v2.1.pdf    1.2 MB  John Doe   [⬇ DL] │    │
│            │  │ 📄 appendix.docx   340 KB   John Doe   [⬇ DL] │    │
│            │  └─────────────────────────────────────────────────┘    │
│            │                                                         │
│            │  ┌─ Approval Progress ────────────────────────────┐    │
│            │  │                                                 │    │
│            │  │  Step 1  ✅ Complete · 1 day, 2 hours           │    │
│            │  │  ├─ Jane Smith   ✅ Approved  ⏱ 22 hours       │    │
│            │  │  └─ Mike Johnson ✅ Approved  ⏱ 1 day, 2 hours │    │
│            │  │                                                 │    │
│            │  │  Step 2  🟠 In Progress · ⏱ 2 days, 2 hours    │    │
│            │  │  └─ Sarah Lee    🟠 Pending   ⏱ 2 days, 2 hrs │    │
│            │  │                                                 │    │
│            │  │  Step 3  ○ Not Started                          │    │
│            │  │  └─ Tom Wilson   ○ Waiting                      │    │
│            │  │                                                 │    │
│            │  └─────────────────────────────────────────────────┘    │
│            │                                                         │
│            │  (If current user is active approver:)                  │
│            │        [✓ Approve]        [✗ Reject]                    │
│            │                                                         │
│            │  ═══ COMMENTS TAB ═══                                   │
│            │                                                         │
│            │  ┌─ Discussion Thread ────────────────────────────┐    │
│            │  │  Jane Smith · Apr 1, 10:30 AM                  │    │
│            │  │  "Can you clarify scope of requirement F3?"     │    │
│            │  │                                                 │    │
│            │  │  John Doe · Apr 1, 11:15 AM                    │    │
│            │  │  "Added clarification in appendix. See         │    │
│            │  │   attached revised doc."                        │    │
│            │  │   📎 appendix_v2.docx                          │    │
│            │  │                                                 │    │
│            │  │  Mike Johnson · Apr 1, 2:00 PM                 │    │
│            │  │  "Looks good. Approving my portion."           │    │
│            │  │                                                 │    │
│            │  │  Sarah Lee · Apr 2, 9:00 AM                    │    │
│            │  │  "Reviewing now, will decide by EOD."          │    │
│            │  └─────────────────────────────────────────────────┘    │
│            │                                                         │
│            │  ┌────────────────────────────────────────────────┐    │
│            │  │ Type a comment...                  📎  [Post]  │    │
│            │  └────────────────────────────────────────────────┘    │
│            │                                                         │
│            │  ═══ HISTORY TAB ═══                                    │
│            │                                                         │
│            │  ┌─ Filter: [All] [Decisions] [Comments] ─────────┐    │
│            │  │                                                 │    │
│            │  │  ● Apr 1, 9:00 AM — Request Created            │    │
│            │  │    by John Doe                                  │    │
│            │  │                                                 │    │
│            │  │  ● Apr 1, 9:00 AM — Step 1 Activated           │    │
│            │  │    Assigned: Jane Smith, Mike Johnson           │    │
│            │  │    ⏱ 0 min after submission                    │    │
│            │  │                                                 │    │
│            │  │  ● Apr 1, 10:30 AM — Comment Added             │    │
│            │  │    by Jane Smith                                │    │
│            │  │    ⏱ 1 hour, 30 min after submission           │    │
│            │  │                                                 │    │
│            │  │  ● Apr 2, 7:00 AM — Step 1 Approved            │    │
│            │  │    by Jane Smith                                │    │
│            │  │    Reasoning: "Requirements well documented..."  │    │
│            │  │    ⏱ 22 hours after submission                  │    │
│            │  │                                                 │    │
│            │  │  ● Apr 2, 11:00 AM — Step 1 Approved           │    │
│            │  │    by Mike Johnson                              │    │
│            │  │    Reasoning: "Reviewed and aligned..."          │    │
│            │  │    ⏱ 1 day, 2 hours after submission           │    │
│            │  │                                                 │    │
│            │  │  ● Apr 2, 11:00 AM — Step 2 Activated          │    │
│            │  │    Assigned: Sarah Lee                          │    │
│            │  │                                                 │    │
│            │  └─────────────────────────────────────────────────┘    │
│            │                                                         │
│            │                     [Export / Print]                     │
├────────────┴─────────────────────────────────────────────────────────┤
└──────────────────────────────────────────────────────────────────────┘
```

**Tablet (<900px):** Sidebar collapses. Approval progress steps stack vertically. Tabs scroll horizontally.

---

### S5 — Approve/Reject Modal

**Desktop (overlay on S4)**
```
┌──────────────────────────── BACKDROP BLUR ───────────────────────────┐
│                                                                      │
│        ┌──────────────────────────────────────────────────┐          │
│        │  ✓ Approve Request               [✕ Close]      │          │
│        │──────────────────────────────────────────────────│          │
│        │                                                  │          │
│        │  BRD: Customer Portal Redesign                   │          │
│        │  Step 2 of 3                                     │          │
│        │                                                  │          │
│        │  Your Decision: [✓ Approve ●] [✗ Reject ○]      │          │
│        │                                                  │          │
│        │  Reasoning (required):                           │          │
│        │  ┌──────────────────────────────────────────┐    │          │
│        │  │                                          │    │          │
│        │  │  Enter your justification...             │    │          │
│        │  │                                          │    │          │
│        │  │                                          │    │          │
│        │  └──────────────────────────────────────────┘    │          │
│        │  ⚠ Reasoning is mandatory for all decisions      │          │
│        │                                                  │          │
│        │──────────────────────────────────────────────────│          │
│        │               [Cancel]   [Confirm ✓] (disabled)  │          │
│        └──────────────────────────────────────────────────┘          │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘

  Note: [Confirm] button remains disabled until reasoning textarea
  has content. Confirm becomes enabled + primary blue when text entered.
  Modal enters with spring animation (scale 0.95 → 1.0 + translateY).
```

**Tablet (<900px):** Modal width 95%. Textarea height reduced slightly.

---

### S6 — Notification Panel

**Desktop (slide-out from right)**
```
                                              ┌────────────────────────┐
                                              │  Notifications    [✕]  │
                                              │  [Mark All Read]       │
                                              │─────────────────────── │
                                              │                        │
                                              │  🔵 NEW                │
                                              │  You've been assigned  │
                                              │  as approver on:       │
                                              │  "Inventory Mgmt..."   │
                                              │  2 hours ago           │
                                              │────────────────────────│
                                              │  🔵 NEW                │
                                              │  Jane Smith approved   │
                                              │  your request:         │
                                              │  "Portal Redesign"     │
                                              │  5 hours ago           │
                                              │────────────────────────│
                                              │  ○                     │
                                              │  New comment on:       │
                                              │  "Dashboard Redesign"  │
                                              │  1 day ago             │
                                              │────────────────────────│
                                              │  ○                     │
                                              │  Mike Johnson rejected │
                                              │  "Payment Module UAT"  │
                                              │  2 days ago            │
                                              │                        │
                                              └────────────────────────┘
```

**Tablet (<900px):** Panel overlays full width, shorter max-height, scrollable.

---

### S7 — Admin — Document Types

**Desktop (≥900px)**
```
┌──────────────────────────────────────────────────────────────────────┐
│  GRADIENT HEADER   🏷️ Approval Hub     🔍 Search   🔔 3   [JD ●]   │
├────────────┬─────────────────────────────────────────────────────────┤
│ ◀ SIDEBAR  │  Admin — Document Types                                 │
│            │                                                         │
│            │  [+ Add Document Type]                                  │
│            │                                                         │
│            │  ┌───────────────────────────────────────────────────┐  │
│            │  │ Type Name           Fields  Status     Actions    │  │
│            │  │──────────────────────────────────────────────────│  │
│            │  │ BRD                 3       🟢 Active  [✏ Edit]  │  │
│            │  │                                       [⊘ Deact]  │  │
│            │  │──────────────────────────────────────────────────│  │
│            │  │ Wireframe           2       🟢 Active  [✏ Edit]  │  │
│            │  │                                       [⊘ Deact]  │  │
│            │  │──────────────────────────────────────────────────│  │
│            │  │ UAT Test Cases      4       🟢 Active  [✏ Edit]  │  │
│            │  │                                       [⊘ Deact]  │  │
│            │  │──────────────────────────────────────────────────│  │
│            │  │ Architecture Doc    2       ⚪ Inactive [✏ Edit]  │  │
│            │  │                                       [● Activ]  │  │
│            │  └───────────────────────────────────────────────────┘  │
│            │                                                         │
├────────────┴─────────────────────────────────────────────────────────┤
└──────────────────────────────────────────────────────────────────────┘
```

**Tablet (<900px):** Table becomes card list. Each doc type as a card with fields + action buttons stacked.

---

### S8 — Admin — Doc Type Form (Modal)

**Desktop (overlay on S7)**
```
┌──────────────────────── BACKDROP BLUR ───────────────────────────────┐
│                                                                      │
│        ┌──────────────────────────────────────────────────┐          │
│        │  Add Document Type                    [✕ Close]  │          │
│        │──────────────────────────────────────────────────│          │
│        │                                                  │          │
│        │  Type Name:                                      │          │
│        │  ┌────────────────────────────────────────┐      │          │
│        │  │  e.g. Architecture Decision Record     │      │          │
│        │  └────────────────────────────────────────┘      │          │
│        │                                                  │          │
│        │  Form Fields:                                    │          │
│        │  ┌──────────────────────────────────────────────┐│          │
│        │  │ Field Name      │ Type     │ Required │ [✕]  ││          │
│        │  │ Decision Owner  │ Text  ▾  │   ☑     │      ││          │
│        │  │ Impact Area     │ Dropdown▾│   ☐     │      ││          │
│        │  │ Target Date     │ Date  ▾  │   ☑     │      ││          │
│        │  └──────────────────────────────────────────────┘│          │
│        │  [+ Add Field]                                   │          │
│        │                                                  │          │
│        │──────────────────────────────────────────────────│          │
│        │               [Cancel]            [Save Type ✓]  │          │
│        └──────────────────────────────────────────────────┘          │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

**Tablet (<900px):** Modal width 95%. Field table stacks to card layout per field.

---

### S9 — Delivery Tracking Matrix

**Desktop (≥900px)**
```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  Delivery Tracking                                           [+ Add Row]        │
│  Track approval status of HPE modules across document types                     │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ┌──────────────┬──────────────────┬──────────────────┬──────────────────┐      │
│  │              │      BRD         │ Figma Wireframes │    Testing       │      │
│  │  HPE Module  ├──────────────────┼──────────────────┼──────────────────┤      │
│  │              │ 5/8  3/8  3/8    │ 4/8  3/8  2/8    │ 2/8  1/8  0/8   │      │
│  │              │ Rev  Rdy  App    │ Rev  Rdy  App    │ Rev  Rdy  App   │      │
│  ├──────────────┼──────────────────┼──────────────────┼──────────────────┤      │
│  │ Source       │  ● ● ●          │  ● ● ○           │  ● ○ ○          │      │
│  │ Generics     │                  │                   │                  │  🗑  │
│  ├──────────────┼──────────────────┼──────────────────┼──────────────────┤      │
│  │ Deductions   │  ● ● ○          │  ● ○ ○           │  ○ ○ ○          │  🗑  │
│  ├──────────────┼──────────────────┼──────────────────┼──────────────────┤      │
│  │ Producers    │  ● ● ●          │  ● ● ●           │  ● ● ○          │  🗑  │
│  ├──────────────┼──────────────────┼──────────────────┼──────────────────┤      │
│  │ Carcass      │  ● ○ ○          │  ○ ○ ○           │  ○ ○ ○          │      │
│  │ Merit Prg    │                  │                   │                  │      │
│  ├──────────────┼──────────────────┼──────────────────┼──────────────────┤      │
│  │ ...more rows │                  │                   │                  │      │
│  └──────────────┴──────────────────┴──────────────────┴──────────────────┘      │
│                                                                                 │
│  ┌── Cell Expanded: Deductions — BRD ──────────────────────────┐               │
│  │  ☑ Reviewed                                                  │               │
│  │  ☑ Ready for Approval                                        │               │
│  │  ☐ Approved (enabled)                                        │               │
│  │                                                               │               │
│  │  Notes:                                                       │               │
│  │  ┌────────────────────────────────────────────┐              │               │
│  │  │ Ready for manager review                    │              │               │
│  │  └────────────────────────────────────────────┘              │               │
│  │  Kevin Brown — Apr 3, 2026          [Save Notes]             │               │
│  └───────────────────────────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────────────────────────┘
```

**Tablet (<900px):** Matrix scrolls horizontally. Column headers remain sticky. Cell expansion panel renders below the full row spanning full width. "+Add Row" button stacks above the table. Delete (🗑) buttons appear inside expanded cell panel instead of row-end.

---

## Component Library

| # | Component | Used In | Description |
|---|-----------|---------|-------------|
| C1 | GradientHeader | All screens | App title, search bar (pill-shaped), notification badge, user avatar with ring. Gradient background using primary palette. |
| C2 | SidebarNav | S2–S8 | Collapsible left-side accordion nav. Icon-only when collapsed. Sections: Dashboard, My Requests, Notifications, Admin. |
| C3 | StatusChip | S2, S4, S7 | Pill-shaped chip with semantic background tint + text color + border. Variants: Pending (amber), Approved (green), Rejected (red), Active (blue), Inactive (gray). |
| C4 | RequestCard | S2 | Card with accent bar (left edge, color per status), title, doc type, status chip, elapsed time, submitter/assignee. Lift-on-hover effect. |
| C5 | StepProgressTracker | S3, S4 | Horizontal step indicator (dots + lines). Active step filled blue, completed green check, upcoming gray. |
| C6 | ApprovalStepTree | S4 | Vertical tree view showing each approval step with nested approver rows. Status icons per approver. Elapsed time per step and per approver. |
| C7 | CommentThread | S4 | Chronological message list. Each entry: avatar, name, timestamp, message text, optional attachment. |
| C8 | CommentInput | S4 | Text input with attach button and Post button. |
| C9 | AuditTimeline | S4 | Vertical timeline with event dots, timestamps, descriptions, elapsed-since-submission. Filterable by event type. |
| C10 | DecisionModal | S5 | Spring-animated modal with backdrop blur. Decision toggle (Approve/Reject), mandatory textarea, disabled confirm until text entered. |
| C11 | NotificationPanel | S6 | Slide-out right panel. List items with unread dot, message, timestamp. Mark-all-read button. |
| C12 | FileUploadZone | S3 | Drag-and-drop area with file list. Shows filename, size, remove button. |
| C13 | FileAttachmentRow | S4 | Row showing filename, size, uploader, download button. |
| C14 | DocTypeTable | S7 | Table/list of document types with field count, status, action buttons. |
| C15 | DocTypeFormModal | S8 | Modal form for creating/editing doc types. Dynamic field list with add/remove. |
| C16 | FilterChipBar | S2 | Horizontal row of clickable filter chips with counts. Active chip filled, others outlined. |
| C17 | ToastNotification | S3, S5 | Slide-in from top-right. Icon + message + auto-dismiss. Variants: success, error, info. |
| C18 | EmptyState | S2 | Centered muted icon, heading, and helper text for screens/sections with no data. |
| C19 | UserSelect | S1 | Dropdown + text input for user identification. |
| C20 | TabBar | S4 | Horizontal tabs with active indicator line. Badge count on Comments and History tabs. |
| C21 | TrackingMatrix | S9 | Data grid with sticky header row, HPE module rows, and three document-type column groups (BRD, Figma Wireframes, Testing). Each cell shows three status dots (Reviewed, Ready, Approved). Row-end delete button. |
| C22 | StatusDots | S9 | Inline trio of filled (●) / empty (○) circles representing progressive flags: Reviewed → Ready for Approval → Approved. Color: filled = primary blue, empty = gray. |
| C23 | CellExpansionPanel | S9 | Expandable detail panel anchored below a clicked cell. Shows three progressive checkboxes, notes textarea with author + timestamp, and Save Notes button. Spring-animated open/close. |
| C24 | ProgressCounter | S9 | Column-header summary showing "X/N" counts for each flag (Reviewed, Ready, Approved) across all rows in that document-type column. |

---

## Interaction Notes

| # | Interaction | Screen | Behavior |
|---|-------------|--------|----------|
| I1 | Sidebar collapse | All | Click hamburger to toggle sidebar. Collapsed = icon-only with tooltips. Animates width transition (200ms ease). |
| I2 | New Request wizard navigation | S3 | Next/Back buttons advance through steps. Step indicator updates. Cannot skip forward without completing current step. |
| I3 | File drag-and-drop | S3 | Drop zone highlights on dragover. File appears in list immediately. Validates size <25MB and allowed types. Shows error toast for invalid files. |
| I4 | Approve/Reject modal | S5 | Spring animation on open (scale 0.95→1.0, opacity 0→1, 300ms). Backdrop blur 4px. Confirm button disabled (opacity 0.5, cursor not-allowed) until textarea has content. |
| I5 | Mandatory reasoning enforcement | S5 | Real-time validation — confirm button enables as soon as textarea has ≥1 character. Character count shown below textarea. |
| I6 | Notification badge | S2–S8 | Header badge shows unread count. Pulses briefly on new notification. Click opens slide-out panel (S6). |
| I7 | Notification click | S6 | Clicking a notification navigates to S4 for that request and marks the notification as read. Unread count decrements. |
| I8 | Status filter chips | S2 | Click a chip to filter both card sections. Active chip has filled background. "All" shows everything. Transition: cards fade-in (150ms). |
| I9 | Card hover | S2 | translateY(-2px) + elevated shadow on hover. Smooth transition (200ms ease). Cursor pointer. |
| I10 | Tab switching | S4 | Tabs: Overview, Comments, History. Active tab gets underline indicator (animated slide). Tab badge shows count (e.g., "Comments (4)"). |
| I11 | Comment posting | S4 | Post button disabled until text entered. On submit: comment appears at bottom of thread, input clears, toast "Comment posted". Comments are immutable — no edit/delete. |
| I12 | Audit trail filter | S4 | Filter buttons: All, Decisions, Comments. Active filter highlighted. Timeline filters smoothly (fade transition). |
| I13 | Doc type deactivate | S7 | Confirmation dialog before deactivating. Deactivated types show gray status. Cannot delete types with historical usage. |
| I14 | Toast notifications | S3, S5 | Slide-in from top-right (300ms). Auto-dismiss after 4 seconds. Success green for submit/approve, error red for reject. Dismissible on click. |
| I15 | Elapsed time display | S2, S4 | Real-time-ish display in human-readable format. "Just now", "2 hours ago", "3 days, 4 hours". Updates on screen. |
| I16 | Cell expand/collapse | S9 | Click any status-dot cell to expand CellExpansionPanel below the row. Only one panel open at a time — clicking another cell closes the current panel and opens the new one. Spring animation (200ms ease). |
| I17 | Progressive checkbox enforcement | S9 | Checkboxes enforce sequential order: "Ready for Approval" disabled until "Reviewed" checked; "Approved" disabled until "Ready for Approval" checked. Unchecking a parent automatically unchecks its dependents. Status dots in the grid update in real time. |
| I18 | Add/remove matrix rows | S9 | "+ Add Row" opens an inline text input at the bottom of the matrix for the HPE module name. Submit adds the row with all flags empty. 🗑 delete button shows confirmation dialog before removing a row. Rows with all flags empty can be deleted without confirmation. |

---

## Accessibility Considerations

| # | Area | Requirement | WCAG Reference |
|---|------|-------------|----------------|
| A1 | Color + icons | Status chips use color + icon + text label (not color alone). Pending = ⏳ + amber, Approved = ✓ + green, Rejected = ✕ + red | NF6, 1.4.1 |
| A2 | Contrast | All text/background combinations meet 4.5:1 ratio minimum. Checked: white-on-primary-blue = 7.2:1 ✓, body-on-page-bg = 8.1:1 ✓ | NF5, 1.4.3 |
| A3 | Keyboard navigation | All interactive elements reachable via Tab. Modals trap focus. Sidebar nav via arrow keys. Esc closes modals/panels. | NF4, 2.1.1 |
| A4 | Focus indicators | Visible focus ring on all interactive elements. focus-visible styling with 2px outline offset. | 2.4.7 |
| A5 | Form labels | Every input has an associated `<label>`. Required fields marked with asterisk + aria-required. Error messages linked via aria-describedby. | NF5, 1.3.1 |
| A6 | Screen reader landmarks | header, nav, main, complementary (sidebar) ARIA landmarks. Tabs use role="tablist" + role="tab" + role="tabpanel". | 1.3.1 |
| A7 | Modal accessibility | Modal has role="dialog" + aria-modal="true" + aria-labelledby. Focus trapped inside. Returns focus to trigger on close. | 2.4.3 |
| A8 | Notification announcements | New notifications announced via aria-live="polite" region. Badge count readable by screen reader. | 4.1.3 |
| A9 | Touch targets | All clickable elements minimum 44×44px touch target on tablet. Buttons have adequate padding. | 2.5.5 |
| A10 | Semantic HTML | Proper heading hierarchy (h1 for page title, h2 for sections). Lists use `<ul>`/`<ol>`. Tables use `<th>` scope. | 1.3.1 |
| A11 | Motion reduction | Respect `prefers-reduced-motion`. Disable spring animations, use instant transitions. | 2.3.3 |

---

## Open Design Questions

| # | Question | Impact | Recommendation |
|---|----------|--------|----------------|
| Q1 | Should the wizard allow saving a draft and returning later, or is it submit-or-discard? | Affects wizard UX — "Save Draft" button or not | Recommend MVP = discard on cancel. Add drafts in v2. |
| Q2 | How many approval steps should the UI support before UX degrades? | Step 4 (Approval Steps) layout. Long lists of steps with many approvers. | Recommend max 5 steps for MVP. Show warning at 5+. |
| Q3 | Should the submitter see who has/hasn't approved on a parallel step, or just "X of Y approved"? | Approval progress display granularity on S4 | Recommend showing individual approver status — users want transparency. Wireframe includes this. |
| Q4 | Should notifications include email/Teams as well, or strictly in-app for MVP? | Notification scope | SPEC says in-app only for MVP. Confirm this is sufficient for ~10 users. |
| Q5 | For rejected requests — can the submitter revise and resubmit, or must they create a new request? (Matches SPEC Q1) | Affects S4 — would need a "Revise & Resubmit" button | Recommend new request for MVP, revise in v2. Wireframe does not include resubmit. |
| Q6 | Should the admin be able to reorder document types, or is alphabetical sufficient? | S7 sort order | Recommend alphabetical for MVP. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-02 | 🎨 Designer | Initial prototype — 8 screens, 20 components, 15 interactions, 11 accessibility items |
| 2026-04-06 | 🎨 Designer | Added S9 Delivery Tracking Matrix screen, wireframes (desktop + tablet), 4 new components (C21–C24), 3 new interactions (I16–I18), updated user flow and navigation paths |
