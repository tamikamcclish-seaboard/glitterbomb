# Task Tracker — Rapid Prototype

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🎨 Designer
> **Date:** 2026-03-26
> **Approved by:** Pending
> **Interactive Prototype:** [prototype/index.html](prototype/index.html)

---

## Interactive HTML Prototype

| Property | Value |
|----------|-------|
| **File** | `prototype/index.html` |
| **Design System** | Seaboard Foods — Lato, Primary Blue `#02519B`, Accent Orange `#F0682E`, Material Icons |
| **Screens** | 5 (Login, Dashboard, Task Detail/Edit, Create Task, Delete Confirmation) |
| **Responsive** | Desktop 1024px+, mobile 600px breakpoint |
| **Interactions** | Navigation, modal open/close, filter toggles, status transitions, toast notifications, hover states |

---

## Screen Inventory

| # | Screen | Purpose | User Journeys |
|---|--------|---------|---------------|
| S1 | Login | Authenticate via Entra ID | Pre-auth entry |
| S2 | Dashboard | Landing page — task list, summary counts, filters, search | UJ4, UJ5 |
| S3 | Task Detail / Edit | View and edit all task fields, transition status | UJ2, UJ3 |
| S4 | Create Task | Form to create a new task | UJ1 |
| S5 | Delete Confirmation | Confirm destructive delete action | F4 |

---

## User Flow

```mermaid
graph TD
    A[Login Screen] -->|Entra ID Auth| B[Dashboard]
    B -->|Click 'New Task'| C[Create Task Modal]
    C -->|Create| B
    C -->|Cancel| B
    B -->|Click Task Card| D[Task Detail / Edit Modal]
    D -->|Save| B
    D -->|Cancel| B
    D -->|Delete| E[Delete Confirmation Dialog]
    E -->|Confirm Delete| B
    E -->|Cancel| D
    D -->|Status Transition| D
    B -->|Filter / Search| B
    B -->|Sort| B
```

---

## Screen Wireframes

### S1 — Login (Desktop)

```
┌──────────────────────────────────────────────────────────┐
│                     Page BG #F6F6F6                      │
│                                                          │
│            ┌──────────────────────────┐                  │
│            │    Card BG #F3F9FF       │                  │
│            │    ┌──────────────────┐  │                  │
│            │    │  SEABOARD FOODS  │  │                  │
│            │    │    [Full Logo]   │  │                  │
│            │    └──────────────────┘  │                  │
│            │                          │                  │
│            │    Task Tracker          │                  │
│            │    ───────────────       │                  │
│            │    Manage your team's    │                  │
│            │    work in one place.    │                  │
│            │                          │                  │
│            │  ┌────────────────────┐  │                  │
│            │  │ ◉ Sign in with     │  │                  │
│            │  │   Microsoft        │  │                  │
│            │  └────────────────────┘  │                  │
│            │         Primary CTA      │                  │
│            └──────────────────────────┘                  │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

### S1 — Login (Mobile ≤600px)

```
┌────────────────────────┐
│     Page BG #F6F6F6    │
│                        │
│  ┌──────────────────┐  │
│  │  SEABOARD FOODS  │  │
│  │   [Full Logo]    │  │
│  │                  │  │
│  │  Task Tracker    │  │
│  │  ─────────────   │  │
│  │  Manage your     │  │
│  │  team's work.    │  │
│  │                  │  │
│  │ ┌──────────────┐ │  │
│  │ │ Sign in with │ │  │
│  │ │ Microsoft    │ │  │
│  │ └──────────────┘ │  │
│  └──────────────────┘  │
│                        │
└────────────────────────┘
```

### S2 — Dashboard (Desktop)

```
┌──────────────────────────────────────────────────────────────────┐
│ ▓▓▓▓ HEADER — Gradient #02519B ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│  [Logo]  Task Tracker                          [Avatar] Logout  │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │
│  │ Total   │ │ To Do   │ │ In Prog │ │ Done    │ │ Overdue │  │
│  │   10    │ │    4    │ │    3    │ │    3    │ │    2    │  │
│  │ ░░░░░░░ │ │ ░blue░░ │ │ ░warn░░ │ │ ░succ░░ │ │ ░err░░░ │  │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ 🔍 Search tasks...  │ Status ▼ │ Assignee ▼ │ Priority ▼ │  │
│  │                      │          │            │            │  │
│  │ Sort: Created ▼                       [+ New Task] (CTA) │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ ▌Task Card ─────────────────────────────────────────────  │  │
│  │ │ [●] Setup CI/CD pipeline                              │  │
│  │ │ [HIGH] pill   [In Progress] pill   👤 Alice           │  │
│  │ │ Due: Mar 20 ⚠ OVERDUE              Updated: Mar 25   │  │
│  │ └──────────────────────────────────────────────────────── │  │
│  │                                                            │  │
│  │ ▌Task Card ─────────────────────────────────────────────  │  │
│  │ │ [●] Design landing page                               │  │
│  │ │ [MEDIUM] pill  [To Do] pill        👤 Bob             │  │
│  │ │ Due: Apr 5                          Updated: Mar 24   │  │
│  │ └──────────────────────────────────────────────────────── │  │
│  │                                                            │  │
│  │ ▌Task Card (repeats for each task...)                     │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### S2 — Dashboard (Mobile ≤600px)

```
┌──────────────────────────┐
│ ▓▓ HEADER gradient ▓▓▓▓ │
│ [☰]  Task Tracker  [👤] │
├──────────────────────────┤
│                          │
│ ┌──────┐ ┌──────┐       │
│ │Total │ │To Do │       │
│ │  10  │ │  4   │       │
│ └──────┘ └──────┘       │
│ ┌──────┐ ┌──────┐       │
│ │ Prog │ │ Done │       │
│ │  3   │ │  3   │       │
│ └──────┘ └──────┘       │
│ ┌──────────────────────┐ │
│ │ Overdue: 2           │ │
│ └──────────────────────┘ │
│                          │
│ [🔍 Search...]           │
│ [Filters ▼] [Sort ▼]    │
│                          │
│ [+ New Task] full-width  │
│                          │
│ ┌──────────────────────┐ │
│ │ Setup CI/CD pipeline │ │
│ │ [HIGH] [In Progress] │ │
│ │ 👤 Alice  Mar 20 ⚠  │ │
│ └──────────────────────┘ │
│ ┌──────────────────────┐ │
│ │ Design landing page  │ │
│ │ [MED] [To Do]        │ │
│ │ 👤 Bob    Apr 5      │ │
│ └──────────────────────┘ │
│                          │
└──────────────────────────┘
```

### S3 — Task Detail / Edit Modal (Desktop)

```
┌──────────────────────────────────────────────────────────────────┐
│                    ░░ Backdrop Blur ░░                            │
│                                                                  │
│     ┌──────────────────────────────────────────────────┐         │
│     │ HEADER ─ gradient #02519B                        │         │
│     │  Task Detail                              [✕]    │         │
│     ├──────────────────────────────────────────────────┤         │
│     │                                                  │         │
│     │  Title *                                         │         │
│     │  ┌──────────────────────────────────────────┐    │         │
│     │  │ Setup CI/CD pipeline                     │    │         │
│     │  └──────────────────────────────────────────┘    │         │
│     │                                                  │         │
│     │  Description                                     │         │
│     │  ┌──────────────────────────────────────────┐    │         │
│     │  │ Configure GitHub Actions for auto-deploy │    │         │
│     │  │ to Azure on push to main branch.         │    │         │
│     │  └──────────────────────────────────────────┘    │         │
│     │                                                  │         │
│     │  ┌──────────────┐  ┌────────────────────┐       │         │
│     │  │ Priority [▼] │  │ Assignee [▼]       │       │         │
│     │  │   High       │  │   Alice Johnson    │       │         │
│     │  └──────────────┘  └────────────────────┘       │         │
│     │                                                  │         │
│     │  Due Date                                        │         │
│     │  ┌──────────────┐                                │         │
│     │  │ 2026-03-20   │                                │         │
│     │  └──────────────┘                                │         │
│     │                                                  │         │
│     │  Status: [In Progress] pill                       │         │
│     │  ┌────────────┐  ┌────────────┐                  │         │
│     │  │ ← To Do    │  │ Done →     │                  │         │
│     │  └────────────┘  └────────────┘                  │         │
│     │  (transition buttons based on current status)    │         │
│     │                                                  │         │
│     │  ─── Metadata ────────────────────────           │         │
│     │  Created by: Alice Johnson                       │         │
│     │  Created:    Mar 18, 2026 9:30 AM                │         │
│     │  Updated:    Mar 25, 2026 2:15 PM                │         │
│     │                                                  │         │
│     ├──────────────────────────────────────────────────┤         │
│     │  [🗑 Delete]          [Cancel]  [Save] (CTA)     │         │
│     └──────────────────────────────────────────────────┘         │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### S3 — Task Detail / Edit Modal (Mobile ≤600px)

```
┌──────────────────────────┐
│ ░░ Backdrop Blur ░░      │
│ ┌──────────────────────┐ │
│ │ Task Detail    [✕]   │ │
│ ├──────────────────────┤ │
│ │ Title *              │ │
│ │ ┌──────────────────┐ │ │
│ │ │ Setup CI/CD...   │ │ │
│ │ └──────────────────┘ │ │
│ │ Description          │ │
│ │ ┌──────────────────┐ │ │
│ │ │ Configure GH...  │ │ │
│ │ └──────────────────┘ │ │
│ │ Priority [▼]         │ │
│ │ Assignee [▼]         │ │
│ │ Due Date [📅]        │ │
│ │                      │ │
│ │ Status: [In Prog]    │ │
│ │ [← To Do] [Done →]  │ │
│ │                      │ │
│ │ Created: Alice       │ │
│ │ Mar 18 · Mar 25     │ │
│ ├──────────────────────┤ │
│ │ [🗑] [Cancel] [Save] │ │
│ └──────────────────────┘ │
└──────────────────────────┘
```

### S4 — Create Task Modal (Desktop)

```
┌──────────────────────────────────────────────────────────────────┐
│                    ░░ Backdrop Blur ░░                            │
│                                                                  │
│     ┌──────────────────────────────────────────────────┐         │
│     │ HEADER ─ gradient #02519B                        │         │
│     │  New Task                                 [✕]    │         │
│     ├──────────────────────────────────────────────────┤         │
│     │                                                  │         │
│     │  Title *                                         │         │
│     │  ┌──────────────────────────────────────────┐    │         │
│     │  │                                          │    │         │
│     │  └──────────────────────────────────────────┘    │         │
│     │                                                  │         │
│     │  Description                                     │         │
│     │  ┌──────────────────────────────────────────┐    │         │
│     │  │                                          │    │         │
│     │  │                                          │    │         │
│     │  └──────────────────────────────────────────┘    │         │
│     │                                                  │         │
│     │  ┌──────────────┐  ┌────────────────────┐       │         │
│     │  │ Priority [▼] │  │ Assignee [▼]       │       │         │
│     │  │   Medium     │  │   Unassigned       │       │         │
│     │  └──────────────┘  └────────────────────┘       │         │
│     │                                                  │         │
│     │  Due Date                                        │         │
│     │  ┌──────────────┐                                │         │
│     │  │ yyyy-mm-dd   │                                │         │
│     │  └──────────────┘                                │         │
│     │                                                  │         │
│     ├──────────────────────────────────────────────────┤         │
│     │                       [Cancel]  [Create] (CTA)   │         │
│     └──────────────────────────────────────────────────┘         │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### S5 — Delete Confirmation Dialog (Desktop)

```
┌──────────────────────────────────────────────────────────────────┐
│                    ░░ Backdrop Blur ░░                            │
│                                                                  │
│          ┌──────────────────────────────────────┐                │
│          │                                      │                │
│          │    ⚠  Delete Task?                   │                │
│          │                                      │                │
│          │    Are you sure you want to delete:  │                │
│          │    "Setup CI/CD pipeline"             │                │
│          │                                      │                │
│          │    This action cannot be undone.      │                │
│          │                                      │                │
│          │    [Cancel]    [Delete] (danger red)  │                │
│          │                                      │                │
│          └──────────────────────────────────────┘                │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

---

## Component Library

| Component | Description | Screens Used |
|-----------|-------------|--------------|
| **AppHeader** | Gradient header bar with logo, app title, user avatar, logout | S2 |
| **SummaryCard** | Stat card with count, label, and accent color bar | S2 |
| **FilterBar** | Search input + multi-select dropdowns + sort control | S2 |
| **TaskCard** | Card with title, status pill, priority pill, assignee, due date, overdue indicator, hover lift | S2 |
| **StatusPill** | Pill-shaped chip with semantic color (To Do = blue, In Progress = warning, Done = success) | S2, S3 |
| **PriorityPill** | Pill-shaped chip (High = red, Medium = warning, Low = muted) | S2, S3 |
| **Modal** | Backdrop-blur overlay + spring-animated card with header/body/footer | S3, S4, S5 |
| **FormField** | Label + input/textarea/select with validation state | S3, S4 |
| **StatusTransitionButtons** | Contextual buttons based on current status and allowed transitions | S3 |
| **ConfirmDialog** | Small modal with warning icon, message, cancel + danger action | S5 |
| **Toast** | Slide-in notification with icon, message, dismiss, auto-timeout | All screens |
| **LoginCard** | Centered card with logo, tagline, sign-in button | S1 |

---

## Interaction Notes

| Interaction | Behavior | Trigger |
|-------------|----------|---------|
| **Login** | Click "Sign in with Microsoft" → simulates auth → navigates to Dashboard | S1 button click |
| **Create Task** | Click "New Task" → Create modal opens with spring animation → fill form → "Create" saves + shows toast + closes modal | S2 → S4 |
| **View Task** | Click any task card → Detail modal opens with all fields populated | S2 → S3 |
| **Edit Task** | Modify fields in detail modal → "Save" updates data + shows toast + closes modal | S3 |
| **Status Transition** | Click transition button → status updates immediately → pill color changes → toast confirms | S3 |
| **Delete Task** | Click "Delete" in detail modal → Delete confirmation opens → "Confirm Delete" removes task + shows toast | S3 → S5 |
| **Filter** | Toggle filter dropdowns → task list filters with AND logic → "Clear Filters" resets | S2 |
| **Search** | Type in search box → live filter on title + description (debounced) | S2 |
| **Sort** | Select sort option → task list reorders | S2 |
| **Toast** | Appears top-right, slide-in animation, auto-dismiss after 4s, manual dismiss via ✕ | All |
| **Card Hover** | `translateY(-2px)` + elevated shadow on hover | S2 |
| **Overdue Indicator** | Due date in error red + warning icon for past-due tasks | S2, S3 |

---

## Accessibility Considerations

| Area | Implementation |
|------|---------------|
| **Keyboard Navigation** | All interactive elements focusable via Tab. Escape closes modals. Enter activates buttons. Arrow keys navigate dropdowns. |
| **Screen Reader** | Semantic HTML (header, main, nav, dialog). ARIA labels on modals (`role="dialog"`, `aria-labelledby`). Live regions for toast announcements (`aria-live="polite"`). |
| **Color Contrast** | Primary Blue `#02519B` on white = 7.2:1 (passes AAA). Body text `#35353A` on `#F6F6F6` = 8.1:1 (passes AAA). All status pills use contrasting text+background combos. |
| **Non-Color Indicators** | Overdue uses both red color AND ⚠ icon + "OVERDUE" text. Status pills include text labels, not just color. Priority pills include text. |
| **Focus Management** | Modal open moves focus to first field. Modal close returns focus to trigger element. Focus trap inside modal dialogs. |
| **Touch Targets** | All buttons minimum 44×44px. Card click areas span full card width. |
| **Responsive** | Desktop 1024px+ is primary. Mobile breakpoint at 600px — stacked layout, full-width buttons, hamburger nav. |

---

## Open Design Questions

| # | Question | Recommendation |
|---|----------|----------------|
| 1 | Task cards: list view or grid view? | List view for density and scanability — data-heavy dashboards work better as lists. Grid available as future enhancement. |
| 2 | Task detail: modal or side panel? | Modal — simpler implementation, clear focus context, matches small-app scope. |
| 3 | Empty state: what shows on first login with zero tasks? | Styled empty state with illustration icon, "No tasks yet" heading, and "Create your first task" CTA button. |
