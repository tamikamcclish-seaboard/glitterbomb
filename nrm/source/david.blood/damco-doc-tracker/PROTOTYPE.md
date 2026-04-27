# PROTOTYPE — Damco Document Tracker

> **Phase:** 2 — Rapid Prototype
> **Spec:** [SPEC.md](SPEC.md)
> **Designer:** 🎨 Designer
> **Status:** ✅ Approved (Apr 7, 2026)

---

## Screen Inventory

| # | Screen | Type | Purpose | User Journeys |
|---|--------|------|---------|---------------|
| S1 | Document Dashboard | Page | Main list view — all tracked documents with filters, sort, notifications. Shows latest status only. | UJ-4, UJ-5 |
| S2 | Document Detail | Panel/Page | Single document — metadata, milestone timeline with completion dates, history, comments | UJ-2, UJ-3 |
| S3 | Add Document Modal | Modal Dialog | Create a new document entry | UJ-1 |
| S4 | Reports View | Page | Metrics dashboard — response times, status breakdown, aging docs | UJ-6 |

---

## Navigation Flow

```
┌──────────────────────────────────────────────────────┐
│                   Application Header                  │
│  [Logo]  Damco Document Tracker    [User Avatar/Name] │
├──────────────┬───────────────────────────────────────┤
│  Tab: Dashboard (S1)  │  Tab: Reports (S4)           │
└──────────────┴───────────────────────────────────────┘
        │                          │
        ▼                          ▼
   ┌─────────┐              ┌───────────┐
   │Dashboard│              │  Reports  │
   │  (S1)   │              │   (S4)    │
   └────┬────┘              └───────────┘
        │
        ├── Click row → S2 (Document Detail)
        │                    └── "Update Status" button (Doc Manager only)
        │                    └── Add Comment form
        │                    └── Back → S1
        │
        └── Click "+ Add Document" → S3 (Modal over S1)
                                      └── Save → S1 (refreshed)
                                      └── Cancel → S1
```

---

## S1 — Document Dashboard

### Purpose
Primary landing screen. Shows all tracked documents in a scannable list. Notification banner alerts Document Manager to aging documents.

### Layout — Desktop (1920×1080)

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER: Logo | Damco Document Tracker         [User: J. Smith] │
├─────────────────────────────────────────────────────────────────┤
│  [■ Dashboard]  [  Reports  ]                    ← Tab Nav      │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ ⚠ NOTIFICATION BANNER                                   │    │
│  │ 3 documents awaiting Damco response for 2+ business days│    │
│  │                                            [View] [✕]   │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Documents                                    [+ Add Document]   │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────┐        │
│  │ Filter: Status│  │ Filter: Type   │  │ Sort: Date ▼ │        │
│  │ [All      ▼] │  │ [All       ▼]  │  │              │        │
│  └──────────────┘  └────────────────┘  └──────────────┘        │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ Name              │ Type        │ Status        │ Updated │  │
│  ├───────────────────┼─────────────┼───────────────┼─────────┤  │
│  │ Auth Flow Spec    │ Requirement │ [●Feedback Sent]│ Apr 3  │  │
│  │ Security Policy   │ Policy      │ [●Under Review] │ Apr 2  │  │
│  │ API Test Plan     │ Test Plan   │ [●Received]     │ Apr 1  │  │
│  │ UI Prototype v2   │ Prototype   │ [●Closed]       │ Mar 30 │  │
│  │ Regression Tests  │ Test Case   │ [●Response Recv]│ Mar 29 │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  Showing 5 of 12 documents                                       │
└─────────────────────────────────────────────────────────────────┘
```

### Layout — Mobile (375px)

```
┌─────────────────────────────┐
│ [Logo] Damco Doc Tracker    │
│                   [Avatar]  │
├─────────────────────────────┤
│ [Dashboard] [Reports]       │
├─────────────────────────────┤
│ ⚠ 3 docs aging 2+ days [✕] │
├─────────────────────────────┤
│ Documents    [+ Add]        │
│ ┌─────────────────────────┐ │
│ │ Status [All ▼] Type[▼]  │ │
│ └─────────────────────────┘ │
│ ┌─────────────────────────┐ │
│ │ Auth Flow Spec          │ │
│ │ Requirement             │ │
│ │ [●Feedback Sent] Apr 3  │ │
│ ├─────────────────────────┤ │
│ │ Security Policy         │ │
│ │ Policy                  │ │
│ │ [●Under Review]  Apr 2  │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

### Key Components
- **Notification Banner** — Warning-colored (orange/amber), dismissible, with "View" link to aging docs
- **Filter Dropdowns** — Status filter (All, Received, Under Review, Feedback Sent, Response Received, Closed), Type filter (All, Policy, Requirement, Prototype, Test Plan, Test Case)
- **Sort Control** — Sort by Date (default desc) or Status
- **Document Table** — Rows are clickable → navigate to Document Detail (S2)
- **Status Pill** — Color-coded chip: Received (blue), Under Review (info blue), Feedback Sent (warning orange), Response Received (success green), Closed (neutral gray)
- **Add Document Button** — Primary blue CTA, top-right alignment

### User Interactions
- Click a row → opens Document Detail (S2)
- Click "+ Add Document" → opens Add Document Modal (S3)
- Change filter dropdown → table re-filters
- Click sort → toggles ascending/descending
- Dismiss notification banner → banner hides for session
- Click "View" on banner → filters to aging documents

---

## S2 — Document Detail

### Purpose
Shows complete document information: metadata, current status with visual milestone progress, full status history, and comment thread.

### Layout — Desktop

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER: Logo | Damco Document Tracker         [User: J. Smith] │
├─────────────────────────────────────────────────────────────────┤
│  ← Back to Dashboard                                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  DOCUMENT METADATA CARD                                  │    │
│  │  Name: Auth Flow Spec                                    │    │
│  │  Type: Requirement         Date Received: Apr 1, 2026    │    │
│  │  Notes: Initial auth flow spec from Damco team           │    │
│  │                                         [Update Status]  │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  MILESTONE TIMELINE (all statuses with completion dates) │    │
│  │                                                          │    │
│  │  ✔ Received ................ Apr 1, 2026                 │    │
│  │  ✔ Under Review ............ Apr 2, 2026                 │    │
│  │  ✔ Feedback Sent ........... Apr 3, 2026                 │    │
│  │  ○ Response Received ....... —                           │    │
│  │  ○ Closed .................. —                           │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌──────────────────────────┐ ┌────────────────────────────┐    │
│  │  STATUS HISTORY          │ │  COMMENTS                  │    │
│  │  ┌────────────────────┐  │ │  ┌──────────────────────┐  │    │
│  │  │ Apr 3 — Feedback   │  │ │  │ J. Smith  Apr 3      │  │    │
│  │  │ Sent               │  │ │  │ Sent feedback notes  │  │    │
│  │  │ by J. Smith        │  │ │  │ to Damco PM          │  │    │
│  │  ├────────────────────┤  │ │  ├──────────────────────┤  │    │
│  │  │ Apr 2 — Under      │  │ │  │ A. Jones  Apr 2      │  │    │
│  │  │ Review             │  │ │  │ Reviewing with the   │  │    │
│  │  │ by J. Smith        │  │ │  │ security team        │  │    │
│  │  ├────────────────────┤  │ │  └──────────────────────┘  │    │
│  │  │ Apr 1 — Received   │  │ │                            │    │
│  │  │ by J. Smith        │  │ │  ┌──────────────────────┐  │    │
│  │  └────────────────────┘  │ │  │ Add a comment...     │  │    │
│  └──────────────────────────┘ │  │                      │  │    │
│                                │  │          [Post]      │  │    │
│                                │  └──────────────────────┘  │    │
│                                └────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### Layout — Mobile

```
┌─────────────────────────────┐
│ ← Back to Dashboard        │
├─────────────────────────────┤
│ Auth Flow Spec              │
│ Requirement | Apr 1, 2026   │
│ Notes: Initial auth flow    │
│              [Update Status]│
├─────────────────────────────┤
│ Milestone Timeline          │
│ ✔ Received       Apr 1      │
│ ✔ Under Review   Apr 2      │
│ ✔ Feedback Sent  Apr 3      │
│ ○ Response Recv  —          │
│ ○ Closed         —          │
├─────────────────────────────┤
│ Status History              │
│ ┌─────────────────────────┐ │
│ │ Apr 3 — Feedback Sent   │ │
│ │ Apr 2 — Under Review    │ │
│ │ Apr 1 — Received        │ │
│ └─────────────────────────┘ │
├─────────────────────────────┤
│ Comments                    │
│ ┌─────────────────────────┐ │
│ │ J. Smith  Apr 3         │ │
│ │ Sent feedback to Damco  │ │
│ ├─────────────────────────┤ │
│ │ [Add a comment...]      │ │
│ │              [Post]     │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

### Key Components
- **Back Navigation** — Text link "← Back to Dashboard" returns to S1
- **Metadata Card** — Document name (title), type chip, date received, notes
- **Update Status Button** — Primary CTA, visible only to Document Manager role
- **Milestone Timeline** — Vertical list showing all 5 statuses, each with its completion date (or "—" if not yet reached). Completed milestones show a checkmark; pending milestones show an empty circle. This replaces the horizontal stepper to give clear date visibility per milestone.
- **Status History Feed** — Reverse-chronological list of status changes with timestamp and user
- **Comment Thread** — Reverse-chronological comments with author and timestamp
- **Comment Input** — Textarea with "Post" button

### User Interactions
- Click "← Back to Dashboard" → returns to S1
- Click "Update Status" → advances status to next milestone, prompts optional comment
- Type in comment box + click "Post" → adds comment to thread
- Stepper is read-only visual indicator

---

## S3 — Add Document Modal

### Purpose
Overlay modal to create a new document entry with minimal required fields.

### Layout — Desktop

```
┌──── MODAL OVERLAY (centered, 480px wide) ────┐
│                                                │
│  Add New Document                        [✕]   │
│  ─────────────────────────────────────────────  │
│                                                │
│  Document Name *                               │
│  ┌──────────────────────────────────────────┐  │
│  │                                          │  │
│  └──────────────────────────────────────────┘  │
│                                                │
│  Document Type *                               │
│  ┌──────────────────────────────────────────┐  │
│  │ Select type...                        ▼  │  │
│  └──────────────────────────────────────────┘  │
│  Options: Policy, Requirement, Prototype,      │
│           Test Plan, Test Case                 │
│                                                │
│  Date Received *                               │
│  ┌──────────────────────────────────────────┐  │
│  │ mm/dd/yyyy                           📅  │  │
│  └──────────────────────────────────────────┘  │
│                                                │
│  Notes (optional)                              │
│  ┌──────────────────────────────────────────┐  │
│  │                                          │  │
│  │                                          │  │
│  └──────────────────────────────────────────┘  │
│                                                │
│                    [Cancel]  [Save Document]    │
│                                                │
└────────────────────────────────────────────────┘
```

### Layout — Mobile

```
┌─────────────────────────────┐
│ Add New Document       [✕]  │
│ ───────────────────────────  │
│ Document Name *             │
│ ┌─────────────────────────┐ │
│ │                         │ │
│ └─────────────────────────┘ │
│ Document Type *             │
│ ┌─────────────────────────┐ │
│ │ Select type...       ▼  │ │
│ └─────────────────────────┘ │
│ Date Received *             │
│ ┌─────────────────────────┐ │
│ │ mm/dd/yyyy           📅 │ │
│ └─────────────────────────┘ │
│ Notes (optional)            │
│ ┌─────────────────────────┐ │
│ │                         │ │
│ └─────────────────────────┘ │
│       [Cancel] [Save]       │
└─────────────────────────────┘
```

### Key Components
- **Modal Overlay** — Semi-transparent backdrop, centered card, close button (✕)
- **Text Input** — Document Name (required)
- **Select Dropdown** — Document Type (required) — options from FR-2
- **Date Picker** — Date Received (required)
- **Textarea** — Notes (optional, multi-line)
- **Action Buttons** — "Cancel" (secondary/outlined), "Save Document" (primary blue)

### User Interactions
- Fill form fields → "Save Document" enabled when all required fields filled
- Click "Save Document" → creates document with status "Received", closes modal, refreshes S1
- Click "Cancel" or "✕" or backdrop → closes modal without saving
- Validation: required field errors shown inline below each field

---

## S4 — Reports View

### Purpose
Metrics dashboard showing document tracking KPIs: average Damco response time, document counts by status, and aging documents.

### Layout — Desktop

```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER: Logo | Damco Document Tracker         [User: J. Smith] │
├─────────────────────────────────────────────────────────────────┤
│  [  Dashboard  ]  [■ Reports]                    ← Tab Nav      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Reports                                                         │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  📊           │  │  📄           │  │  ⏰           │          │
│  │  Avg Response │  │  Total       │  │  Aging       │          │
│  │  Time         │  │  Documents   │  │  Documents   │          │
│  │               │  │              │  │              │          │
│  │  3.2 days     │  │  12          │  │  3           │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  STATUS BREAKDOWN                                        │    │
│  │                                                          │    │
│  │  Received        ████░░░░░░░░░░░░░░░░  2                │    │
│  │  Under Review    ██████░░░░░░░░░░░░░░  3                │    │
│  │  Feedback Sent   ████████░░░░░░░░░░░░  4                │    │
│  │  Response Recv   ██░░░░░░░░░░░░░░░░░░  1                │    │
│  │  Closed          ████░░░░░░░░░░░░░░░░  2                │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  AGING DOCUMENTS (2+ business days without response)     │    │
│  │  ┌───────────────┬────────────┬──────────┬────────────┐ │    │
│  │  │ Name          │ Type       │ Status   │ Days Aging │ │    │
│  │  ├───────────────┼────────────┼──────────┼────────────┤ │    │
│  │  │ Auth Flow Spec│ Requirement│ Feedback │ 3 days     │ │    │
│  │  │ API Contract  │ Requirement│ Feedback │ 5 days     │ │    │
│  │  │ Deploy Guide  │ Policy     │ Feedback │ 2 days     │ │    │
│  │  └───────────────┴────────────┴──────────┴────────────┘ │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### Layout — Mobile

```
┌─────────────────────────────┐
│ [Dashboard] [■ Reports]     │
├─────────────────────────────┤
│ Reports                     │
│ ┌─────────┐ ┌─────────┐    │
│ │Avg Resp │ │Total Docs│    │
│ │3.2 days │ │  12      │    │
│ └─────────┘ └─────────┘    │
│ ┌─────────────────────────┐ │
│ │ Aging Documents: 3      │ │
│ └─────────────────────────┘ │
├─────────────────────────────┤
│ Status Breakdown            │
│ Received       ████  2     │
│ Under Review   ██████ 3    │
│ Feedback Sent  ████████ 4  │
│ Response Recv  ██  1       │
│ Closed         ████  2     │
├─────────────────────────────┤
│ Aging Documents             │
│ ┌─────────────────────────┐ │
│ │ Auth Flow Spec  3 days  │ │
│ │ API Contract    5 days  │ │
│ │ Deploy Guide    2 days  │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

### Key Components
- **Metric Cards** — Three summary cards: Avg Response Time, Total Documents, Aging Document Count
- **Status Breakdown Chart** — Horizontal bar chart showing document count per status
- **Aging Documents Table** — List of documents past 2-business-day threshold with name, type, status, days aging

### User Interactions
- Tab navigation to switch between Dashboard/Reports
- Aging documents table rows are clickable → navigate to Document Detail (S2)
- Metrics are read-only, auto-calculated from document data

---

## Reusable Component Patterns

| Component | Used In | Description |
|-----------|---------|-------------|
| **StatusPill** | S1, S2, S4 | Color-coded chip showing document status. Colors: Received (#2196F3), Under Review (#02519B), Feedback Sent (#FF9800), Response Received (#4CAF50), Closed (#9E9E9E) |
| **NotificationBanner** | S1 | Dismissible warning banner at top of page. Warning-colored with icon + message + action |
| **MetricCard** | S4 | Elevated card with icon, label, and large value. Card BG #F3F9FF |
| **DocumentTable** | S1, S4 | Sortable, filterable data table with clickable rows |
| **MilestoneTimeline** | S2 | Vertical milestone list — each status shown with its completion date. Checkmark for completed, empty circle for pending. Dates displayed inline. |
| **HistoryFeedItem** | S2 | Timeline entry: timestamp + status change + user attribution |
| **CommentItem** | S2 | Comment card: author avatar/name + timestamp + text content |
| **CommentInput** | S2 | Textarea + Post button for adding comments |
| **FilterDropdown** | S1 | Select dropdown for filtering — matches MUI Select style |
| **ModalDialog** | S3 | Overlay dialog with header, body, footer actions |
| **AppHeader** | All | Fixed top header with logo, app title, user info |
| **TabNav** | All | Horizontal tab bar for Dashboard/Reports navigation |

---

## Responsive Behavior

| Breakpoint | Behavior |
|------------|----------|
| ≥1200px (Desktop) | Full layout — side-by-side panels on S2, 3-column metric cards on S4 |
| 768–1199px (Tablet) | Columns stack to 2-up, filter bar wraps |
| <768px (Mobile) | Single column, cards stack vertically, table becomes card list, modal goes full-width |

### Specific Responsive Rules
- **S1 Document Table**: Becomes stacked cards on mobile (name + type on line 1, status + date on line 2)
- **S2 History + Comments**: Side-by-side on desktop, stacked on mobile (history above comments)
- **S3 Modal**: Centered 480px on desktop, full-width bottom sheet on mobile
- **S4 Metric Cards**: 3 across on desktop, 2+1 on tablet, stacked on mobile
- **Tab Navigation**: Remains horizontal on all breakpoints (only 2 tabs)

---

## Accessibility Notes

| Area | Consideration |
|------|--------------|
| **Status Pills** | Color + text label — never color alone. Screen reader reads status text |
| **Notification Banner** | `role="alert"` with `aria-live="polite"`. Dismiss button labeled "Dismiss notification" |
| **Document Table** | Proper `<table>` semantics with `<th>` headers. Row click has `role="link"` or is a real `<a>` |
| **Status Stepper** | `aria-label="Document status progress"` with step labels readable by screen reader |
| **Modal** | Focus trapped inside modal. `aria-modal="true"`. Close on Escape key. Return focus to trigger on close |
| **Comment Input** | `<label>` associated with textarea. "Post" button disabled until content entered |
| **Tab Navigation** | `role="tablist"` / `role="tab"` / `role="tabpanel"` with `aria-selected` |
| **Color Contrast** | All text meets WCAG 2.1 AA — 4.5:1 minimum for body text against backgrounds |
| **Keyboard Navigation** | All interactive elements focusable via Tab. Enter/Space activates buttons. Arrow keys navigate tabs |

---

## Open Design Questions

| # | Question | Impact |
|---|----------|--------|
| DQ-1 | Should the Document Detail view be a separate page or a slide-in panel from the right? | Slide-in panel keeps context but limits width. Separate page allows more space for history + comments. **Prototype shows separate page view.** |
| DQ-2 | Should the Reports view auto-refresh or only refresh on navigation? | Low user count suggests on-navigation is sufficient. |
| DQ-3 | Should aging threshold (2 business days) be visible/configurable in the UI, or admin-only? | Spec says global threshold. Could add small settings icon on Reports view. **Prototype does not include settings UI.** |
