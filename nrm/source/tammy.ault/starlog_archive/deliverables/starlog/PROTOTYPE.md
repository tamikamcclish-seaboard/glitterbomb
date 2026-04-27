# PROTOTYPE.md — StarLog Time Tracking Application

> **Status:** Draft — Awaiting User Approval  
> **Author:** 🎨 Designer  
> **Created:** 2026-03-24  
> **Project:** StarLog  
> **Phase:** 2 — Rapid Prototype  
> **Source:** SPEC.md (Approved)

---

## 1. Screen Inventory

| # | Screen | Purpose | User Journey | Roles |
|---|--------|---------|--------------|-------|
| S1 | Login | Entra ID SSO authentication | UJ-01 (step 1) | All |
| S2 | Resource Dashboard (Home) | Personal hours overview, weekly/monthly views, quick-entry shortcut | UJ-02 | Resource, Manager, Admin |
| S3 | Time Entry Form (Weekly) | Log hours per project/task per day (Mon–Fri), submit weekly time | UJ-01, UJ-07 | Resource, Manager, Admin |
| S4 | Manager Dashboard & Approval | Team view of direct reports, filter/sort/approve/export | UJ-03 | Manager, Admin |
| S5 | Reports | Multi-type reports with filters, sorting, and export | UJ-05 | All |
| S6 | Admin Panel | Manage projects, tasks, users, roles, email settings, system config | UJ-04 | Admin |
| S7 | Email Preview | Preview Monday noon reminder email content | UJ-06 | Admin |

---

## 2. User Flow

```mermaid
flowchart TD
    A[Login - S1] -->|Entra ID SSO| B{Role?}
    B -->|Resource| C[Resource Dashboard - S2]
    B -->|Manager| C
    B -->|Manager| D[Manager Dashboard - S4]
    B -->|Admin| C
    B -->|Admin| F[Admin Panel - S6]

    C -->|Quick Entry| E[Time Entry Form - S3]
    C -->|View Reports| G[Reports - S5]
    C -->|Click Week| E

    D -->|Drill into Resource| E
    D -->|Export| D
    D -->|Approve| D

    E -->|Submit| E
    E -->|Back to Dashboard| C
    E -->|Navigate Weeks| E

    G -->|Apply Filters| G
    G -->|Export| G

    F -->|Projects Tab| F
    F -->|Tasks Tab| F
    F -->|Users Tab| F
    F -->|Manager Assignments Tab| F
    F -->|Email Settings Tab| F
    F -->|System Settings Tab| F
    F -->|Preview Email| H[Email Preview - S7]

    %% Sidebar navigation (always available)
    C -.->|Sidebar Nav| D
    C -.->|Sidebar Nav| G
    C -.->|Sidebar Nav| F
    D -.->|Sidebar Nav| C
    D -.->|Sidebar Nav| G
    G -.->|Sidebar Nav| C
    G -.->|Sidebar Nav| D
```

### Navigation Notes
- Left sidebar accordion navigation is persistent across all screens (post-login)
- Role-based visibility: Manager Dashboard only visible to Manager/Admin roles; Admin Panel only visible to Admin role
- Resource Dashboard is the default landing page for all roles after login

---

## 3. Screen Wireframes

### S1 — Login

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                     ┌───────────────────────────────┐                       │
│                     │                               │                       │
│                     │    ★  SEABOARD FOODS          │                       │
│                     │       [Full Logo]              │                       │
│                     │                               │                       │
│                     ├───────────────────────────────┤                       │
│                     │                               │                       │
│  ░░░ Brand ░░░░░░   │   Welcome to StarLog          │    ░░░ Brand ░░░░░░  │
│  ░░░ Imagery ░░░░   │   Time Tracking System        │    ░░░ Imagery ░░░░  │
│  ░░░░░░░░░░░░░░░░   │                               │    ░░░░░░░░░░░░░░░░  │
│                     │  ┌───────────────────────────┐ │                       │
│                     │  │  🔒 Sign in with Microsoft │ │                       │
│                     │  └───────────────────────────┘ │                       │
│                     │                               │                       │
│                     │  Powered by Entra ID SSO       │                       │
│                     │                               │                       │
│                     └───────────────────────────────┘                       │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Mobile Layout:** Centered card, brand imagery hidden, full-width sign-in button.

---

### S2 — Resource Dashboard (Home)

```
┌──────┬──────────────────────────────────────────────────────────────────────┐
│ NAV  │  ░░░ Gradient Header ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│      │  STARLOG    [Search...]                          👤 Tammy Ault ▼   │
│ ┌──┐ ├──────────────────────────────────────────────────────────────────────┤
│ │📊│ │                                                                      │
│ │Da│ │  Good morning, Tammy!              Week 13 · Mar 23–27, 2026        │
│ │sh│ │                                                                      │
│ └──┘ │  ┌─────────────────────┐  ┌─────────────────────┐                   │
│ ┌──┐ │  │ HOURS THIS WEEK     │  │ WEEKLY SUMMARY      │                   │
│ │📝│ │  │                     │  │                     │                   │
│ │Ti│ │  │   32 / 40 hrs       │  │  ████████ ERP  16h  │                   │
│ │me│ │  │   ████████░░ 80%    │  │  ██████   CRM  12h  │                   │
│ └──┘ │  │                     │  │  ████     PTO   4h  │                   │
│ ┌──┐ │  │ [⚡ Enter Time]     │  │                     │                   │
│ │👥│ │  └─────────────────────┘  └─────────────────────┘                   │
│ │Te│ │                                                                      │
│ │am│ │  ┌───────────────────────────────────────────────────────────┐       │
│ └──┘ │  │ MONTHLY TREND                    [Weekly ▼] [Monthly]    │       │
│ ┌──┐ │  │                                                           │       │
│ │📈│ │  │  45 ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ RED THRESHOLD ─   │       │
│ │Re│ │  │  40 ─ █ ─ ─ █ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─   │       │
│ │pt│ │  │  35 ─ █ ─ ─ █ ─ █ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─   │       │
│ └──┘ │  │  30 ─ █ ─ ─ █ ─ █ ─ █ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─   │       │
│ ┌──┐ │  │      Wk10  Wk11  Wk12  Wk13                             │       │
│ │⚙️│ │  └───────────────────────────────────────────────────────────┘       │
│ │Ad│ │                                                                      │
│ │mn│ │                                                                      │
│ └──┘ │                                                                      │
└──────┴──────────────────────────────────────────────────────────────────────┘
```

**Mobile Layout:** Sidebar collapses to hamburger menu. Cards stack vertically. Chart becomes scrollable.

---

### S3 — Time Entry Form (Weekly)

```
┌──────┬──────────────────────────────────────────────────────────────────────┐
│ NAV  │  ░░░ Gradient Header ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│      │  STARLOG    [Search...]                          👤 Tammy Ault ▼   │
│      ├──────────────────────────────────────────────────────────────────────┤
│      │                                                                      │
│      │  TIME ENTRY                     ◀ Prev Week  Wk 13  Next Week ▶    │
│      │  Mar 23–27, 2026               [Draft]  Tammy Ault · FTE · Dev     │
│      │                                                                      │
│      │  ┌────────────────────────────────────────────────────────────────┐  │
│      │  │ Project/Category │ Task       │ Mon │ Tue │ Wed │ Thu │ Fri │ 📝│  │
│      │  ├──────────────────┼────────────┼─────┼─────┼─────┼─────┼─────┼──┤  │
│      │  │ ERP Modernize    │ API Dev    │  8  │  8  │  4  │  0  │  0  │ ✎│  │
│      │  │ CRM Phase 2      │ UI Design  │  0  │  0  │  4  │  8  │  0  │ ✎│  │
│      │  │ [Non-Project ▼]  │ PTO (EMPL) │  0  │  0  │  0  │  0  │  8  │ ✎│  │
│      │  ├──────────────────┼────────────┼─────┼─────┼─────┼─────┼─────┼──┤  │
│      │  │                  │ DAILY TOTAL│  8  │  8  │  8  │  8  │  8  │   │  │
│      │  │                  │ WEEK TOTAL │              40 hrs              │  │
│      │  └────────────────────────────────────────────────────────────────┘  │
│      │                                                                      │
│      │  [+ Add Row]                                    [Submit ▶]          │
│      │                                                                      │
└──────┴──────────────────────────────────────────────────────────────────────┘
```

**Notes:**
- Each row has an expand icon (✎) that reveals a notes text area below that row
- Status chip shows Draft (blue), Submitted (orange), or Approved (green, locked)
- Week navigation: ◀/▶ arrows; also a date picker for jumping to any week
- Auto-filled fields: Resource Name, Resource Type, Role, Manager, Week Number appear as read-only header info
- Pre-populated from prior week when opening a new week
- Daily totals calculated automatically
- Hours ≥ 45 in red

**Mobile Layout:** Horizontally scrollable table. Project column fixed. Week nav full-width.

---

### S4 — Manager Dashboard & Approval

```
┌──────┬──────────────────────────────────────────────────────────────────────┐
│ NAV  │  ░░░ Gradient Header ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│      │  STARLOG    [Search...]                          👤 Jane Smith ▼   │
│      ├──────────────────────────────────────────────────────────────────────┤
│      │                                                                      │
│      │  TEAM DASHBOARD              Week 13 · Mar 23–27, 2026              │
│      │                                                                      │
│      │  ┌──────────────────────────────────────────────────────────────┐    │
│      │  │ 🔍 FILTERS   [Resource ▼] [Project ▼] [Status ▼]           │    │
│      │  │              [Type ▼] [Date Range 📅] [Task ▼]  [Clear All]│    │
│      │  └──────────────────────────────────────────────────────────────┘    │
│      │                                                                      │
│      │  ┌──────────────────────────────────────────────────────────────┐    │
│      │  │ Resource     │ Project    │ Hours │ Est │ Type │ Status    │ ⚡│  │
│      │  ├──────────────┼────────────┼───────┼─────┼──────┼──────────┼──┤  │
│      │  │ Tammy Ault   │ ERP Modern │  40   │ 40  │ FTE  │ ●Submit  │ 🔍│  │
│      │  │ John Davis   │ CRM Ph. 2  │  46   │ 40  │ FTE  │ ●Submit  │ 🔍│  │
│      │  │              │            │  RED! │     │      │          │   │  │
│      │  │ Lisa Chen    │ Data Migr  │  38   │ 40  │ CNTR │ ●Draft   │ 🔍│  │
│      │  │ Mike Brown   │ —          │   0   │ 40  │ FTE  │ ⚠ Missing│ 🔍│  │
│      │  └──────────────┴────────────┴───────┴─────┴──────┴──────────┴──┘  │
│      │                                                                      │
│      │  [✓ Approve Selected]                   [Export ▼ CSV|Excel|PDF]    │
│      │                                                                      │
└──────┴──────────────────────────────────────────────────────────────────────┘
```

**Notes:**
- Hours ≥ 45 highlighted in red with visual indicator
- Missing submissions show ⚠ warning icon with orange highlight
- Status chips: Draft = blue pill, Submitted = orange pill, Approved = green pill
- Drill-down (🔍) opens the resource's time entry in read-only or approval mode
- Approve button triggers confirmation modal
- All columns sortable (click header)
- Export dropdown with CSV, Excel, PDF options

**Mobile Layout:** Cards replace table rows. Filter panel collapsible. Approve/Export as floating action buttons.

---

### S5 — Reports

```
┌──────┬──────────────────────────────────────────────────────────────────────┐
│ NAV  │  ░░░ Gradient Header ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│      │  STARLOG    [Search...]                          👤 Tammy Ault ▼   │
│      ├──────────────────────────────────────────────────────────────────────┤
│      │                                                                      │
│      │  REPORTS                                                             │
│      │                                                                      │
│      │  Report Type: [Time by Resource ▼] [Time by Project] [Utilization]  │
│      │                                                                      │
│      │  ┌──────────────────────────────────────────────────────────────┐    │
│      │  │ 🔍 FILTERS                                                   │    │
│      │  │ [Resource ▼] [Project ▼] [Task ▼] [Date Range 📅]          │    │
│      │  │ [Week # ▼]  [Type ▼]    [Role ▼] [Manager ▼]  [Generate]  │    │
│      │  └──────────────────────────────────────────────────────────────┘    │
│      │                                                                      │
│      │  ┌──────────────────────────────────────────────────────────────┐    │
│      │  │ Resource   │ Project  │ Task     │ Week │ Hours │ Type│Role │    │
│      │  ├────────────┼──────────┼──────────┼──────┼───────┼─────┼─────┤    │
│      │  │ Tammy Ault │ ERP Mod  │ API Dev  │ Wk13 │  24   │ FTE │ Dev │    │
│      │  │ Tammy Ault │ CRM Ph2  │ UI Design│ Wk13 │  12   │ FTE │ Dev │    │
│      │  │ John Davis │ ERP Mod  │ Testing  │ Wk13 │  46   │ FTE │ QA  │    │
│      │  │            │          │          │      │ RED!  │     │     │    │
│      │  │ Lisa Chen  │ Data Mig │ ETL Build│ Wk13 │  38   │CNTR │ Dev │    │
│      │  └──────────────┴──────────┴──────────┴──────┴───────┴─────┴─────┘  │
│      │                                                                      │
│      │  Showing 4 of 120 results                  [Export ▼ CSV|Excel|PDF] │
│      │                                                                      │
└──────┴──────────────────────────────────────────────────────────────────────┘
```

**Mobile Layout:** Filter panel collapses to expandable accordion. Table scrolls horizontally. Export floats bottom-right.

---

### S6 — Admin Panel

```
┌──────┬──────────────────────────────────────────────────────────────────────┐
│ NAV  │  ░░░ Gradient Header ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│      │  STARLOG    [Search...]                          👤 Admin User ▼   │
│      ├──────────────────────────────────────────────────────────────────────┤
│      │                                                                      │
│      │  ADMINISTRATION                                                      │
│      │                                                                      │
│      │  ┌─────────┬────────┬───────┬──────────┬───────────┬──────────┐     │
│      │  │ Projects│ Tasks  │ Users │ Managers │ Email Cfg │ System   │     │
│      │  └─────────┴────────┴───────┴──────────┴───────────┴──────────┘     │
│      │  ═══════════════════════════════════════════════════════════════      │
│      │                                                                      │
│      │  PROJECTS                                    [+ Add Project]        │
│      │  ┌──────────────────────────────────────────────────────────────┐    │
│      │  │ Project Name      │ Status   │ Created    │ Actions         │    │
│      │  ├───────────────────┼──────────┼────────────┼─────────────────┤    │
│      │  │ ERP Modernization │ ●Active  │ 2026-01-15 │ [Edit][Deactiv] │    │
│      │  │ CRM Phase 2       │ ●Active  │ 2026-02-01 │ [Edit][Deactiv] │    │
│      │  │ Data Migration    │ ●Active  │ 2026-03-01 │ [Edit][Deactiv] │    │
│      │  │ Legacy Reporting  │ ○Inactive│ 2025-06-01 │ [Edit][Activate]│    │
│      │  └───────────────────┴──────────┴────────────┴─────────────────┘    │
│      │                                                                      │
│      │  Inline editing: click any cell to edit in-place. Save on blur.     │
│      │                                                                      │
└──────┴──────────────────────────────────────────────────────────────────────┘
```

**Tab Contents:**
- **Projects:** CRUD for projects with status toggle
- **Tasks:** CRUD for task names (project-linked and non-project categories)
- **Users:** Read-only list from AD + role assignment dropdowns
- **Manager Assignments:** Override manager relationships (resource → manager mapping)
- **Email Settings:** Toggle reminder on/off, schedule editor, template preview (links to S7)
- **System Settings:** Default work week hours, data retention period

**Mobile Layout:** Tabs become a dropdown selector. Data grids scroll horizontally. Actions collapse to icon-only buttons.

---

### S7 — Email Preview

```
┌──────┬──────────────────────────────────────────────────────────────────────┐
│ NAV  │  ░░░ Gradient Header ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│      │  STARLOG    [Search...]                          👤 Admin User ▼   │
│      ├──────────────────────────────────────────────────────────────────────┤
│      │                                                                      │
│      │  EMAIL PREVIEW                              [← Back to Admin]       │
│      │                                                                      │
│      │  ┌──────────────────────────────────────────────────────────────┐    │
│      │  │ RESOURCE EMAIL PREVIEW                                       │    │
│      │  │                                                              │    │
│      │  │ To: tammy.ault@seaboardfoods.com                             │    │
│      │  │ Subject: ⏰ StarLog Reminder — Time Not Submitted            │    │
│      │  │                                                              │    │
│      │  │ ┌──────────────────────────────────────────────────────────┐ │    │
│      │  │ │  ★ SEABOARD FOODS                                        │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  Hi Tammy,                                               │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  Your time entry for Week 12 (Mar 16–20, 2026)          │ │    │
│      │  │ │  has not been submitted.                                 │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  Please submit your hours before end of day.             │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  [Submit My Time →]                                      │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  — StarLog Time Tracking System                          │ │    │
│      │  │ └──────────────────────────────────────────────────────────┘ │    │
│      │  └──────────────────────────────────────────────────────────────┘    │
│      │                                                                      │
│      │  ┌──────────────────────────────────────────────────────────────┐    │
│      │  │ MANAGER EMAIL PREVIEW                                        │    │
│      │  │                                                              │    │
│      │  │ To: jane.smith@seaboardfoods.com                             │    │
│      │  │ Subject: ⏰ StarLog Alert — Direct Report Missing Time       │    │
│      │  │                                                              │    │
│      │  │ ┌──────────────────────────────────────────────────────────┐ │    │
│      │  │ │  ★ SEABOARD FOODS                                        │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  Hi Jane,                                                │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  The following direct report has not submitted time      │ │    │
│      │  │ │  for Week 12 (Mar 16–20, 2026):                         │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  • Tammy Ault — No submission                            │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  [View Team Dashboard →]                                 │ │    │
│      │  │ │                                                          │ │    │
│      │  │ │  — StarLog Time Tracking System                          │ │    │
│      │  │ └──────────────────────────────────────────────────────────┘ │    │
│      │  └──────────────────────────────────────────────────────────────┘    │
│      │                                                                      │
└──────┴──────────────────────────────────────────────────────────────────────┘
```

**Mobile Layout:** Email preview cards stack vertically. Full-width rendering.

---

## 4. Component Library

| # | Component | Used In | Description |
|---|-----------|---------|-------------|
| C1 | **AppShell** | All screens (S2–S7) | Gradient header + left sidebar nav + main content area |
| C2 | **SidebarNav** | All screens (S2–S7) | Left accordion nav with icons, collapsible, role-based items |
| C3 | **GradientHeader** | All screens (S2–S7) | Primary blue gradient, logo, search bar, user avatar dropdown |
| C4 | **StatusChip** | S3, S4, S5, S6 | Pill-shaped badge: Draft (blue), Submitted (orange), Approved (green), Inactive (gray) |
| C5 | **MetricCard** | S2 | Elevated card with number, label, progress bar, accent color bar |
| C6 | **BarChart** | S2 | Horizontal bar chart for hours by project/category |
| C7 | **TrendChart** | S2 | Line/bar chart for monthly hour trends with 45hr red threshold |
| C8 | **WeeklyGrid** | S3 | Editable table: rows = project/task, columns = Mon–Fri, auto-totals |
| C9 | **WeekNavigator** | S3 | Prev/Next arrows + week label + date picker for jumping to any week |
| C10 | **FilterPanel** | S4, S5 | Collapsible filter bar with dropdowns, date range picker, clear-all |
| C11 | **DataGrid** | S4, S5, S6 | Sortable table with column headers, hover rows, pagination |
| C12 | **ExportDropdown** | S4, S5 | Button dropdown with CSV, Excel, PDF options |
| C13 | **ConfirmModal** | S4, S6 | Spring-animated modal with backdrop blur for approve/delete confirmations |
| C14 | **ToastNotification** | All screens | Slide-in notification with icon, message, dismiss, auto-timeout |
| C15 | **TabBar** | S6 | Horizontal tabs for admin panel sections |
| C16 | **InlineEdit** | S6 | Click-to-edit cell in data grid |
| C17 | **EmailPreviewCard** | S7 | Styled email rendering card with sender, subject, body content |
| C18 | **LoginCard** | S1 | Centered card with logo, title, SSO button |
| C19 | **EmptyState** | S4, S5 | Muted icon + heading + helper text for no-data scenarios |
| C20 | **AddRowButton** | S3 | "+" button to insert a new project/task row in the weekly grid |

---

## 5. Interaction Notes

### S1 — Login
- Single click "Sign in with Microsoft" redirects to Entra ID
- On success, redirect to Resource Dashboard (S2)
- On failure, error toast with retry option

### S2 — Resource Dashboard
- **Quick Entry button** navigates to Time Entry Form (S3) for current week
- **Toggle Weekly/Monthly** switches chart view (no page reload)
- **Click any week** in trend chart navigates to that week's time entry
- Hours ≥ 45 in trend chart render bar in red
- Cards have lift-on-hover effect

### S3 — Time Entry Form
- **Pre-populated** from prior week on first load of a new week
- **Add Row** inserts new blank project/task row at bottom
- **Remove Row** (trash icon, far right on hover) with confirmation
- **Notes expand** — click ✎ icon to toggle notes text area below that row
- **Auto-save** as Draft on any cell change (debounced)
- **Submit** button changes status from Draft → Submitted; success toast
- **Week Navigation** — prev/next arrows; status updates per week
- **Approved entries** — entire form becomes read-only with green Approved chip
- **Hours validation** — daily total shown per column; weekly total at bottom; ≥ 45 = red

### S4 — Manager Dashboard
- **Filter panel** — multiple concurrent filters; results update immediately
- **Column sort** — click any column header to toggle asc/desc
- **Approve** — select one or more Submitted entries → click Approve → confirmation modal → success toast
- **Missing indicator** — resources with 0 hours or no submission show ⚠ warning row
- **Drill-down** — click magnifier icon to open resource's time entry detail (read-only)
- **Export** — dropdown opens; click format to trigger download
- Hours ≥ 45 in red with bold styling

### S5 — Reports
- **Report type selector** — tab-style buttons at top; changes grid columns
- **Filters** — same FilterPanel component as S4; Generate button re-queries
- **Persistent filters** — filters maintain state within session
- **Sort** — any column header clickable
- **Export** — same ExportDropdown component as S4
- Hours ≥ 45 in red

### S6 — Admin Panel
- **Tab navigation** — 6 tabs, one active at a time
- **Add** — button opens inline row or modal form depending on entity type
- **Edit** — inline click-to-edit for simple fields; modal for complex edits
- **Deactivate/Activate** — confirmation modal; deactivated items grayed out
- **Users tab** — read-only list from AD; only role dropdown is editable
- **Email Settings** — toggle switch for enable/disable; cron-style schedule edit; "Preview" button navigates to S7

### S7 — Email Preview
- **Read-only** — no editing in preview (edit template in S6 Email Settings tab)
- **Back button** returns to Admin Panel Email Settings tab
- Shows both Resource and Manager email versions

---

## 6. Accessibility Considerations

| Area | Implementation |
|------|---------------|
| **Keyboard Navigation** | All interactive elements reachable via Tab. Enter/Space to activate buttons. Arrow keys for sidebar nav, grid cells, and tab bars. Escape closes modals. |
| **Focus Indicators** | Visible focus ring (2px solid `#02519B`) on all focusable elements. Never removed. |
| **Screen Reader** | Semantic HTML: `<nav>`, `<main>`, `<table>`, `<form>`, `<dialog>`. ARIA landmarks on all major regions. `aria-label` on icon-only buttons. `aria-live` on toast notifications and status changes. |
| **Color Contrast** | Primary blue (#02519B) on white = 7.2:1 ✓. Body text (#35353A) on page bg (#F6F6F6) = 7.8:1 ✓. Red highlight (#F44336) always paired with text label or icon — never color alone. Status chips use contrasting text + background. |
| **Form Accessibility** | All inputs have visible labels. Required fields marked with asterisk + `aria-required`. Validation errors displayed as text below field + `aria-describedby`. |
| **Data Grid** | Column headers are `<th>` with `scope="col"`. Sortable columns have `aria-sort` attribute. Row selection communicated via `aria-selected`. |
| **Touch Targets** | Minimum 44×44px touch targets on all interactive elements per WCAG 2.5.5. |
| **Responsive** | Content reflows at 900px and 600px breakpoints. No horizontal scrolling at desktop widths. Tables scroll within container on mobile with sticky first column. |

---

## 7. Open Design Questions

| # | Question | Options | Impact |
|---|----------|---------|--------|
| DQ-01 | Should the Resource Dashboard show **all-time** history or a configurable lookback period in the trend chart? | A) Rolling 12 weeks B) Rolling 6 months C) User-selectable | Affects chart density and data load |
| DQ-02 | For the Manager Dashboard, should batch approval be **checkbox per row** or **select all matching filter**? | A) Individual checkboxes B) Select all visible C) Both | Affects workflow speed for large teams |
| DQ-03 | Should the Admin Panel's email template editor support **rich text / HTML** or just plain text? | A) Plain text only B) Rich text (WYSIWYG) C) HTML with preview | Affects complexity of email settings |
| DQ-04 | What **logo asset** should be used for the login screen and header? Need actual SVG/PNG asset from brand team. | Awaiting asset | Blocks final visual polish |
| DQ-05 | Should non-project categories be **expandable** by Admins, or fixed to the 9 specified categories in the spec? | A) Fixed list B) Admin-configurable | Affects Admin Panel scope |

---

*End of PROTOTYPE.md*
