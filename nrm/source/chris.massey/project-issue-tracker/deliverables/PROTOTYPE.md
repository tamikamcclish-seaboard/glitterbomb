# Project Issue Tracker — Rapid Prototype

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🎨 Designer
> **Date:** 2026-04-06
> **Approved by:** Pending
> **Interactive Prototype:** [prototype/index.html](prototype/index.html)

---

## Interactive HTML Prototype

> **Mandatory for all UI projects.** The interactive HTML prototype is the primary review artifact.
> Open `prototype/index.html` in the user's **default external browser** (NOT VS Code's built-in browser) to see the full design with colors, typography, layout, and navigation.

| Aspect | Detail |
|--------|--------|
| **File** | `prototype/index.html` |
| **Design System** | Seaboard Foods tokens — `#02519B` primary, `#F0682E` accent, Lato typography, Material Icons |
| **Screens** | 12 screens — all navigable via clicks |
| **Responsive** | Desktop + mobile layouts (breakpoints at 900px and 600px) |
| **Interactions** | Navigation, AI Chat panel slide-up, modals, role selection, issue drill-down |
| **Sample Data** | 3 projects (HRDATA-01, FNCSYS-02, ITINFRA-03), 7 issues each, 3 milestones each, 5 team members |

---

## Screen Inventory

| # | Screen | Purpose | User Journey |
|---|--------|---------|-------------|
| 1 | Role Selection | Presented at login when user has multiple security roles; also via Switch Role in nav | UJ9 |
| 2 | Dashboard | Per-project and cross-project summary — issue counts, milestone health, workload KPIs | UJ1, UJ2, UJ6 |
| 3 | Issue List | Filterable, sortable list of project issues | UJ7 |
| 4 | Issue Detail | Full two-column issue view — fields, comments, attachments, resolution section, issue links | UJ3, UJ4, UJ5 |
| 5 | Create / Edit Issue | Form to create a new or edit an existing issue | UJ2 |
| 6 | Project Setup | Create or edit project metadata, team assignment, milestone setup | UJ1 |
| 7 | Project Members | Per-project team management — assign members, security roles, project roles | UJ1 |
| 8 | Milestones | Per-project milestone list — blocking issues, predecessor/successor links, status badges | UJ6 |
| 9 | Reports | Tabbed reports — R1 Project Issues, R2 Cross-Project (Admin), R3/R4 Workload, R5 Milestone Blocking, R6 My Issues | UJ7 |
| 10 | AI Chat Panel | Fixed bottom panel accessible from all screens — natural language Q&A | F51–F56 |
| 11 | App Settings — Teams | Admin-level org team management | UJ8 (Teams variant) |
| 12 | App Settings — Project Roles | Admin-level project role definition management | UJ8 |

---

## User Flow

```
  [Windows Auth — no login form]
           │
           ▼
  ┌──────────────────┐
  │ Has multiple     │──YES──▶ [Screen 1: Role Selection]
  │ security roles?  │               │
  └──────────────────┘               ▼
           │ NO              [Select Admin / Member / Viewer]
           │                         │
           └─────────────────────────┘
                         │
                         ▼
              [Screen 2: Dashboard]
              ┌───────────────────────────────────────┐
              │  Project Selector (top bar)           │
              │  ├─▶ [Screen 3: Issue List]           │
              │  │      └─▶ [Screen 4: Issue Detail]  │
              │  │            └─▶ [Screen 5: New/Edit]│
              │  ├─▶ [Screen 8: Milestones]           │
              │  ├─▶ [Screen 9: Reports — tabs R1–R6] │
              │  │                                     │
              │  Left Nav:                             │
              │  ├─▶ [Screen 6: Project Setup]        │
              │  ├─▶ [Screen 7: Project Members]      │
              │  ├─▶ [Screen 11: Settings — Teams]    │
              │  └─▶ [Screen 12: Settings — Roles]    │
              │                                         │
              │  Fixed Bottom:                          │
              │  └─▶ [Screen 10: AI Chat Panel]        │
              └─────────────────────────────────────────┘

  Nav Bar [Switch Role] ──▶ [Screen 1: Role Selection]
```

---

## Chrome & Navigation Design

### Top Bar (persistent — all screens)
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [Seaboard Logo]  Project Issue Tracker  │ [HRDATA-01 ▾ Project Selector]   │
│                                          │ [Admin ●] [Switch Role]  [CM ▾] │
└─────────────────────────────────────────────────────────────────────────────┘
```
- **App name** left-anchored
- **Project Selector** dropdown — center/right — switches active project context
- **Role badge** — color-coded pill (Admin=blue, Member=amber, Viewer=gray)
- **Switch Role** button — always visible; greyed out for single-role users
- **User avatar/initials** — right edge — links to profile/sign out

### Left Sidebar Nav (collapsible, 240px expanded / icon-only collapsed)
```
┌──────────────┐
│ 📊 Dashboard  │
│ 🗂 Issues     │  ← expands to: Issue List, New Issue
│ 🏁 Milestones │
│ 📈 Reports    │
│ ────────────  │
│ ⚙ Project    │  ← expands to: Setup, Members
│ ────────────  │
│ 🔧 Admin      │  ← expands to: Teams, Project Roles (Admin only)
└──────────────┘
```

---

## Design Tokens

### Color Tokens

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-primary` | `#02519B` | Primary blue — header gradient, primary CTAs, active nav, links |
| `--color-accent` | `#F0682E` | Accent orange — hover states, emphasis, notification highlights |
| `--color-page-bg` | `#F6F6F6` | Main content area background |
| `--color-card-bg` | `#F3F9FF` | Cards, panels, stat cards, elevated surfaces |
| `--color-header-bg` | `#F7FAFF` | Application header bar |
| `--color-body` | `#35353A` | All body text, form labels, data values |
| `--color-stroke` | `#E3E3E3` | Borders, table dividers, section separators |

### Status Colors

All status badges use a background tint + text color + left/top border. **Never color alone** — always paired with a text label.

| Status | Tint | Text / Border | Icon Label |
|--------|------|---------------|------------|
| **Open** | `#E3F2FD` | `#1565C0` (blue) | 🔵 Open |
| **In Progress** | `#FFF8E1` | `#F57F17` (amber) | 🟠 In Progress |
| **Resolved** | `#E8F5E9` | `#2E7D32` (green) | 🟢 Resolved |
| **Closed** | `#F5F5F5` | `#757575` (gray) | ⚪ Closed |

### Severity Colors

| Severity | Tint | Text / Border | Icon Label |
|----------|------|---------------|------------|
| **Critical** | `#FFEBEE` | `#C62828` (red) | 🔴 Critical |
| **High** | `#FFF3E0` | `#E65100` (orange) | 🟠 High |
| **Medium** | `#E3F2FD` | `#1565C0` (blue) | 🔵 Medium |
| **Low** | `#F5F5F5` | `#616161` (gray) | ⚪ Low |

### Milestone Status Colors

| Milestone Status | Color | Hex |
|------------------|-------|-----|
| **On Track** | Green | `#4CAF50` |
| **At Risk** | Amber | `#FF9800` |
| **Blocked** | Red | `#F44336` |
| **Completed** | Gray | `#9E9E9E` |

### Priority Colors

| Priority | Dot Color | Hex | Label |
|----------|-----------|-----|-------|
| **P1** | Red | `#F44336` | P1 — Urgent |
| **P2** | Orange | `#FF9800` | P2 — High |
| **P3** | Blue | `#2196F3` | P3 — Normal |
| **P4** | Gray | `#9E9E9E` | P4 — Low |

### Role Badge Colors

| Security Role | Background | Text |
|---------------|------------|------|
| **Admin** | `#02519B` (blue) | `#FFFFFF` |
| **Member** | `#FF9800` (amber) | `#FFFFFF` |
| **Viewer** | `#9E9E9E` (gray) | `#FFFFFF` |

### Typography Scale

| Element | Size | Weight | Notes |
|---------|------|--------|-------|
| Page Title | 22px | 900 | Tight letter-spacing, screen headings |
| Section Heading | 16px | 700 | Sub-screen grouping |
| Section Label | 12px | 700 uppercase | Wide letter-spacing, divider headers |
| Body / Data | 14px | 400 | Table cells, field values, descriptions |
| Nav Item | 13px | 600 | Sidebar navigation links |
| Badge / Chip | 12px | 700 | Status, severity, priority pills |
| Button Primary | 14px | 700 | CTA buttons: Save, Submit, Confirm |
| Meta / Date | 12px | 400 | Timestamps, created/resolved metadata |

---

## Screen Wireframes

### Screen 1 — Role Selection

**User Journey:** UJ9
**Purpose:** Allow a multi-role user to choose their session security role before reaching the Dashboard.

```
┌──────────────────────────────────────────────────────────┐
│                    [Seaboard Foods Logo]                  │
│                   Project Issue Tracker                   │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │          Welcome, Chris Massey                     │  │
│  │   You have access under multiple security roles.  │  │
│  │        Please select your role for this session.  │  │
│  │                                                    │  │
│  │   ┌──────────────────┐  ┌──────────────────────┐ │  │
│  │   │  ● Admin          │  │  ● Member            │ │  │
│  │   │  Full cross-      │  │  Contribute to       │ │  │
│  │   │  project access,  │  │  assigned projects.  │ │  │
│  │   │  team management, │  │  Create & edit       │ │  │
│  │   │  global reports.  │  │  issues.             │ │  │
│  │   └──────────────────┘  └──────────────────────┘ │  │
│  │                                                    │  │
│  │             [ Continue → ]                         │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

**Key interactions:**
- Clicking a role card selects it (highlighted border + checkmark)
- "Continue" navigates to Dashboard
- No nav bar visible — full-screen centered card

**Mobile layout:**
```
┌────────────────────────┐
│   [Seaboard Logo]      │
│  Project Issue Tracker │
│                        │
│  Welcome, Chris Massey │
│  Select your role:     │
│  ┌────────────────────┐│
│  │ ● Admin             ││
│  │ Full cross-project  ││
│  └────────────────────┘│
│  ┌────────────────────┐│
│  │ ● Member            ││
│  │ Contribute to...    ││
│  └────────────────────┘│
│  [ Continue → ]        │
└────────────────────────┘
```

---

### Screen 2 — Dashboard

**User Journey:** UJ1, UJ2, UJ6
**Purpose:** Top-level project health overview — issue counts by status/severity, milestone health, recent activity.

```
┌─ Top Bar ───────────────────────────────────────────────────────────────────┐
│ 🏠 Project Issue Tracker  │ [HRDATA-01 ▾]  [Admin ●] [Switch Role] [CM ▾] │
└────────────────────────────────────────────────────────────────────────────┘
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ 📊 Dashboard││  Dashboard — HR Data Migration (HRDATA-01)          [Admin] │
│ 🗂 Issues  ││                                                              │
│   List     ││  ┌───────────────────────────┐┌──────────────────┐┌────────┐│
│   New      ││  │ 🔵 Open Issues            ││ 🔴 Blocked       ││ 👤 My ││
│ 🏁 Mileston││  │        12                 ││    Milestones    ││ Issues ││
│ 📈 Reports ││  │  3 critical · 5 high      ││     2 of 3       ││   4   ││
│ ──────────  ││  └───────────────────────────┘└──────────────────┘└────────┘│
│ ⚙ Project  ││                                                              │
│   Setup    ││  ┌─ Workload Summary ──────────────────┐┌─ Milestone Health─┐│
│   Members  ││  │ Assignee     Open  InProg  Total    ││ Phase 1 Cutover  ││
│ ──────────  ││  │ Jane Smith    4      2      6       ││   🔴 BLOCKED 5  ││
│ 🔧 Admin   ││  │ Alex Lee      3      1      4       ││ UAT Sign-off    ││
│   Teams    ││  │ Sam Brown     2      2      4       ││   🟠 AT RISK  2 ││
│   Roles    ││  │ (unassigned)  3      0      3       ││ Data Validation ││
│            ││  └────────────────────────────────────┘│   🟢 ON TRACK  0││
│            ││                                         └──────────────────┘│
│            ││  ┌─ Recent Activity ─────────────────────────────────────┐   │
│            ││  │ HRDATA-01/#14 Cannot parse null dates    🔴 Critical  │   │
│            ││  │ HRDATA-01/#13 ETL timeout on large batch 🟠 High      │   │
│            ││  │ HRDATA-01/#12 Missing field mapping      🔵 Medium    │   │
│            ││  └───────────────────────────────────────────────────────┘   │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- Stat cards navigate to filtered Issue List (Open Issues → status=Open; Blocked Milestones → Milestones screen; My Issues → Reports R6)
- Workload Summary rows navigate to Assignee Workload report filtered to that person
- Milestone Health rows navigate to Milestones screen
- Recent Activity rows navigate to Issue Detail
- Project Selector dropdown switches active project and reloads dashboard

**Mobile layout:**
```
┌────────────────────────┐
│ ☰  Project Issue Trkr  │
├────────────────────────┤
│ HRDATA-01 ▾  [Admin ●] │
├────────────────────────┤
│ 🔵 Open Issues: 12     │
│ 🔴 Blocked Milestones:2│
│ 👤 My Issues: 4        │
├────────────────────────┤
│ Workload Summary       │
│ Jane Smith  4  2   6   │
│ Alex Lee    3  1   4   │
├────────────────────────┤
│ Milestone Health       │
│ Phase 1  🔴 BLOCKED    │
│ UAT      🟠 AT RISK    │
├────────────────────────┤
│ Recent Activity        │
│ #14 Cannot parse... 🔴 │
│ #13 ETL timeout...  🟠 │
└────────────────────────┘
```

---

### Screen 3 — Issue List

**User Journey:** UJ7
**Purpose:** Browse, filter, sort, and search all issues for the active project.

```
┌─ Top Bar ───────────────────────────────────────────────────────────────────┐
│ Project Issue Tracker  │ [HRDATA-01 ▾]  [Admin ●] [Switch Role] [CM ▾]    │
└────────────────────────────────────────────────────────────────────────────┘
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  Issues — HRDATA-01                        [+ New Issue]     │
│            ││                                                              │
│            ││  ┌─ Filters ─────────────────────────────────────────────┐  │
│            ││  │ [🔍 Search title/desc...]                              │  │
│            ││  │ Status: [All ▾]  Severity: [All ▾]  Priority: [All ▾] │  │
│            ││  │ Milestone: [All ▾]  Category: [All ▾]  Assignee: [All ▾]│ │
│            ││  │ Date From: [──────]  Date To: [──────]  [Clear Filters]│  │
│            ││  └────────────────────────────────────────────────────────┘  │
│            ││                                                              │
│            ││  ┌───────────────────────────────────────────────────────┐  │
│            ││  │ # ↕ │ Title ↕          │Status  │Severity │Pri │Assignee│ │
│            ││  ├─────┼──────────────────┼────────┼─────────┼────┼───────┤ │
│            ││  │ #14 │ Cannot parse...  │🔵 Open │🔴 Crit  │ P1 │J.Smith│ │
│            ││  │ #13 │ ETL timeout...   │🟠 InPrg│🟠 High  │ P1 │A.Lee  │ │
│            ││  │ #12 │ Missing mapping  │🔵 Open │🔵 Med   │ P2 │C.Brown│ │
│            ││  │ #11 │ Audit log gap    │🟢 Res  │🟠 High  │ P2 │J.Smith│ │
│            ││  │ #10 │ Schema drift     │⚪ Clsd │⚪ Low   │ P3 │A.Lee  │ │
│            ││  └───────────────────────────────────────────────────────┘  │
│            ││  Showing 5 of 14 issues                                      │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- "+ New Issue" opens Create Issue screen
- Clicking any row navigates to Issue Detail
- Column headers sort on click (toggle asc/desc)
- Filter dropdowns reduce visible rows (visual only in prototype)

**Mobile layout:**
```
┌────────────────────────┐
│ ☰  Issues — HRDATA-01  │
│             [+ New]    │
├────────────────────────┤
│ [🔍 Search...]         │
│ [Status ▾] [Severity ▾]│
├────────────────────────┤
│ #14 Cannot parse...    │
│ 🔴 Critical  P1  Open  │
│ Assignee: J.Smith      │
├────────────────────────┤
│ #13 ETL timeout...     │
│ 🟠 High  P1  In Prog   │
│ Assignee: A.Lee        │
└────────────────────────┘
```

---

### Screen 4 — Issue Detail

**User Journey:** UJ3, UJ4, UJ5
**Purpose:** Full issue view — all fields, comment thread, general attachments, resolution section with resolution attachments, issue links.

```
┌─ Top Bar ───────────────────────────────────────────────────────────────────┐
│ Project Issue Tracker  │ [HRDATA-01 ▾]  [Admin ●] [Switch Role] [CM ▾]    │
└────────────────────────────────────────────────────────────────────────────┘
┌─ Sidebar ──┐┌─ Main Content (2-column) ───────────────────────────────────┐
│ ...        ││  ← Back to Issues   HRDATA-01 / #14              [Edit Issue]│
│            ││  Cannot parse null date values in legacy HR extract          │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││  ┌─ Main (left, 65%) ──────────────┐ ┌─ Sidebar (right,35%)┐│
│            ││  │ Description                      │ │ Status              ││
│            ││  │ The ETL pipeline fails when      │ │ 🔵 Open        [▾] ││
│            ││  │ source records contain null in   │ │                     ││
│            ││  │ the HireDate column. Approx 400  │ │ Severity            ││
│            ││  │ records affected in legacy table.│ │ 🔴 Critical    [▾] ││
│            ││  │                                  │ │                     ││
│            ││  │ ─ Attachments ─────────────────  │ │ Priority            ││
│            ││  │ 📄 ETL_Error_Log.txt  45KB [↓]  │ │ P1              [▾] ││
│            ││  │ 📧 FWD_HR_confirm.msg 12KB [↓]  │ │                     ││
│            ││  │ [+ Attach File]                  │ │ Category            ││
│            ││  │                                  │ │ Bug             [▾] ││
│            ││  │ ─ Resolution ──────────────────  │ │                     ││
│            ││  │ [Not yet resolved]               │ │ Assignee            ││
│            ││  │                                  │ │ Jane Smith     [▾] ││
│            ││  │ ─ Issue Links ─────────────────  │ │                     ││
│            ││  │ Blocks: HRDATA-01/#8  [+ Link]  │ │ Milestone(s)        ││
│            ││  │                                  │ │ Phase 1 Cutover     ││
│            ││  │ ─ Comments / Activity ─────────  │ │                     ││
│            ││  │ [A.Lee] "Confirmed — 412 recs"   │ │ Created             ││
│            ││  │ 2026-04-01 09:15                 │ │ C.Massey 2026-04-01 ││
│            ││  │ [J.Smith] "Assigned to ETL team" │ │                     ││
│            ││  │ 2026-04-02 14:30                 │ │ Resolved            ││
│            ││  │ ┌─────────────────────────────┐  │ │ —                   ││
│            ││  │ │ Add a comment...             │  │ └─────────────────────┘│
│            ││  │ └─────────────────────────────┘  │                        │
│            ││  │ [Post Comment]                    │                        │
│            ││  └──────────────────────────────────┘                        │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- Status/Severity/Priority/Category/Assignee inline dropdowns
- "Edit Issue" opens Edit Issue form
- "+ Attach File" triggers file upload
- "+ Link" opens Add Issue Link modal
- Clicking a linked issue navigates to that Issue Detail
- "Post Comment" adds to the activity stream
- "Back to Issues" returns to the filtered Issue List

**Mobile layout:**
```
┌────────────────────────┐
│ ← HRDATA-01/#14  [Edit]│
│ Cannot parse null...   │
├────────────────────────┤
│ 🔴 Critical  P1  Open  │
│ Assignee: Jane Smith   │
│ Milestone: Phase 1     │
├────────────────────────┤
│ Description            │
│ The ETL pipeline fails │
│ when source records... │
├────────────────────────┤
│ Attachments (2)        │
│ 📄 ETL_Error_Log.txt   │
│ 📧 FWD_HR_confirm.msg  │
├────────────────────────┤
│ Comments               │
│ A.Lee: "Confirmed..."  │
│ [Add comment...]       │
└────────────────────────┘
```

---

### Screen 5 — Create / Edit Issue

**User Journey:** UJ2
**Purpose:** Form to create a new issue or edit an existing one.

```
┌─ Top Bar ─────────────────────────────────────────────────────────────────┐
│ Project Issue Tracker  │ [HRDATA-01 ▾]  [Admin ●] [Switch Role] [CM ▾]  │
└───────────────────────────────────────────────────────────────────────────┘
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  New Issue — HRDATA-01                                       │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││  Title *                                                      │
│            ││  ┌──────────────────────────────────────────────────────┐   │
│            ││  │ Enter a concise issue title...                        │   │
│            ││  └──────────────────────────────────────────────────────┘   │
│            ││                                                              │
│            ││  Description (rich text)                                     │
│            ││  ┌──────────────────────────────────────────────────────┐   │
│            ││  │ [B] [I] [U] [• List] [🔗]                            │   │
│            ││  │                                                       │   │
│            ││  │ Describe the issue in detail...                       │   │
│            ││  └──────────────────────────────────────────────────────┘   │
│            ││                                                              │
│            ││  ┌──────────────┐ ┌──────────────┐ ┌────────────────────┐  │
│            ││  │ Severity *   │ │ Priority *   │ │ Category *         │  │
│            ││  │ [Critical ▾] │ │ [P1 ▾]       │ │ [Bug ▾]            │  │
│            ││  └──────────────┘ └──────────────┘ └────────────────────┘  │
│            ││                                                              │
│            ││  Assignee                     Milestone(s) Blocking         │
│            ││  ┌──────────────────────┐     ┌──────────────────────────┐  │
│            ││  │ [Search AD users...] │     │ [Select milestones...  ▾]│  │
│            ││  └──────────────────────┘     └──────────────────────────┘  │
│            ││                                                              │
│            ││  Attachments                                                 │
│            ││  ┌──────────────────────────────────────────────────────┐   │
│            ││  │ [+ Add Files]  Drag and drop files here (max 25MB)   │   │
│            ││  └──────────────────────────────────────────────────────┘   │
│            ││                                                              │
│            ││  [Cancel]                              [Save Issue →]        │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- "Save Issue" validates required fields and navigates to Issue Detail
- "Cancel" returns to Issue List
- Assignee field is an AD user search (typeahead — visual only)
- Milestone(s) is a multi-select dropdown from the project's milestones

**Mobile layout:**
```
┌────────────────────────┐
│ ☰  New Issue           │
├────────────────────────┤
│ Title *                │
│ [Enter title...]       │
├────────────────────────┤
│ Description            │
│ [Rich text area...]    │
├────────────────────────┤
│ Severity *  [Crit ▾]   │
│ Priority *  [P1 ▾]     │
│ Category *  [Bug ▾]    │
├────────────────────────┤
│ Assignee: [Search...]  │
│ Milestone: [Select ▾]  │
├────────────────────────┤
│ [Cancel] [Save Issue →]│
└────────────────────────┘
```

---

### Screen 6 — Project Setup

**User Journey:** UJ1
**Purpose:** Create or edit project metadata, assign owning teams, and configure milestones.

```
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  Project Setup — HRDATA-01                                   │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││  ┌─ Project Details ─────────────────────────────────────┐   │
│            ││  │ Project Code *  ┌───────────┐  Name *  ┌───────────┐  │   │
│            ││  │                 │ HRDATA-01  │          │HR Data Mig│  │   │
│            ││  │                 └───────────┘           └───────────┘  │   │
│            ││  │ Description                                            │   │
│            ││  │ ┌─────────────────────────────────────────────────┐   │   │
│            ││  │ │ HR payroll data migration to new Azure SQL DB... │   │   │
│            ││  │ └─────────────────────────────────────────────────┘   │   │
│            ││  │ Start Date *  [2026-01-15]   Target End  [2026-06-30] │   │
│            ││  │ Status *      [Active ▾]                              │   │
│            ││  │ Owning Teams  [Data Engineering Team ×] [+ Add Team] │   │
│            ││  └────────────────────────────────────────────────────────┘   │
│            ││                                                              │
│            ││  ┌─ Milestones ──────────────────────────────────────────┐   │
│            ││  │ Name               Target Date   Predecessor  Actions  │   │
│            ││  │ Data Validation    2026-03-31    —            [✎][🗑] │   │
│            ││  │ Phase 1 Cutover    2026-05-15    Data Valid.  [✎][🗑] │   │
│            ││  │ UAT Sign-off       2026-06-15    Phase 1      [✎][🗑] │   │
│            ││  │ [+ Add Milestone]                                      │   │
│            ││  └────────────────────────────────────────────────────────┘   │
│            ││                                                              │
│            ││  [Cancel]                           [Save Project →]         │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- "+ Add Milestone" opens an inline form row
- "Save Project" validates required fields and saves
- "Owning Teams" is a multi-chip selector from the application team list

**Mobile layout:**
```
┌────────────────────────┐
│ ☰  Project Setup       │
├────────────────────────┤
│ Code: [HRDATA-01]      │
│ Name: [HR Data Mig...] │
│ Start: [2026-01-15]    │
│ End:   [2026-06-30]    │
│ Status: [Active ▾]     │
│ Teams: [Data Eng ×]    │
├────────────────────────┤
│ Milestones             │
│ Data Validation 03-31  │
│ Phase 1 Cutover 05-15  │
│ [+ Add Milestone]      │
├────────────────────────┤
│ [Cancel] [Save →]      │
└────────────────────────┘
```

---

### Screen 7 — Project Members

**User Journey:** UJ1
**Purpose:** Per-project team management — add/remove members, assign security roles and project roles.

```
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  Team Members — HRDATA-01                  [+ Add Member]   │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││  ┌──────────────────────────────────────────────────────────┐│
│            ││  │ Name          │Security Role│Project Role(s)    │Actions ││
│            ││  ├───────────────┼─────────────┼───────────────────┼────────┤│
│            ││  │ Chris Massey  │ Admin       │ Project Manager   │[✎][🗑]││
│            ││  │ Jane Smith    │ Member      │ Developer         │[✎][🗑]││
│            ││  │ Alex Lee      │ Member      │ Data Architect    │[✎][🗑]││
│            ││  │ Sam Brown     │ Member      │ Business Analyst  │[✎][🗑]││
│            ││  │ Taylor Wong   │ Viewer      │ —                 │[✎][🗑]││
│            ││  └──────────────────────────────────────────────────────────┘│
│            ││                                                              │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Add Member** opens a modal:
```
┌──────────────────────────────────────┐
│  Add Team Member                   X │
│  ──────────────────────────────────  │
│  Search AD User  [Search by name...] │
│  Security Role   [Member ▾]          │
│  Project Role(s) [Developer ×][+ ▾]  │
│  ──────────────────────────────────  │
│  [Cancel]              [Add Member →]│
└──────────────────────────────────────┘
```

**Key interactions:**
- "+ Add Member" opens the Add Member modal
- Edit icon opens the same modal pre-filled for editing
- Remove (🗑) asks for confirmation before soft-deleting

---

### Screen 8 — Milestones

**User Journey:** UJ6
**Purpose:** View all milestones for the active project, see blocking issues, manage predecessor/successor links.

```
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  Milestones — HRDATA-01                   [+ New Milestone] │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││                                                              │
│            ││  ┌─ Phase 1 Cutover ─────────────────────── 🔴 BLOCKED ────┐ │
│            ││  │ Target: 2026-05-15   Predecessor: Data Validation        │ │
│            ││  │ Days remaining: 39   Open blockers: 5                    │ │
│            ││  │ ──────────────────────────────────────────────────────   │ │
│            ││  │ Blocking Issues:                                         │ │
│            ││  │  #14 Cannot parse null dates  🔴 Crit  P1  J.Smith  →  │ │
│            ││  │  #13 ETL timeout on large...  🟠 High  P1  A.Lee    →  │ │
│            ││  │  #12 Missing field mapping    🔵 Med   P2  C.Brown  →  │ │
│            ││  └──────────────────────────────────────────────────────────┘ │
│            ││                                                              │
│            ││  ┌─ UAT Sign-off ─────────────────────────── 🟠 AT RISK ──┐  │
│            ││  │ Target: 2026-06-15   Predecessor: Phase 1 Cutover       │  │
│            ││  │ Days remaining: 70   Open blockers: 2                   │  │
│            ││  └─────────────────────────────────────────────────────────┘  │
│            ││                                                              │
│            ││  ┌─ Data Validation ───────────────────────── 🟢 ON TRACK ┐  │
│            ││  │ Target: 2026-03-31   Predecessor: —                     │  │
│            ││  │ Days remaining: —    Open blockers: 0  [COMPLETED]      │  │
│            ││  └─────────────────────────────────────────────────────────┘  │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- Milestone cards expand/collapse to show/hide blocking issues
- Clicking an issue row navigates to Issue Detail
- "+ New Milestone" opens a creation form
- Status badges auto-computed from blocking issues and target date proximity

---

### Screen 9 — Reports

**User Journey:** UJ7 (reporting variant)
**Purpose:** Tabbed reporting hub — 6 report tabs, each with filters and a data table.

```
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  Reports                                                     │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││  ┌──────────────────────────────────────────────────────────┐│
│            ││  │ [R1 Project Issues] [R2 Cross-Project*] [R3 Workload]   ││
│            ││  │ [R4 Workload XP*] [R5 Milestone Blocking] [R6 My Issues]││
│            ││  │                                           *Admin only    ││
│            ││  └──────────────────────────────────────────────────────────┘│
│            ││                                                              │
│            ││  ── R1: Project Issues Report — HRDATA-01 ─────────────────  │
│            ││  ┌─ Filters ──────────────────────────────────────────────┐  │
│            ││  │ Status [All ▾]  Milestone [All ▾]  Assignee [All ▾]   │  │
│            ││  │ Priority [All ▾]  Date From [────]  Date To [────]    │  │
│            ││  │ [Apply]  [Clear]                     [⬇ Export CSV]   │  │
│            ││  └────────────────────────────────────────────────────────┘  │
│            ││                                                              │
│            ││  Summary: 14 total │ 12 open │ 5 in progress │ 8 resolved   │
│            ││                                                              │
│            ││  ┌───────────────────────────────────────────────────────┐  │
│            ││  │ # │ Title          │Status │Severity│Pri│Assignee│Date │  │
│            ││  ├───┼────────────────┼───────┼────────┼───┼────────┼─────┤  │
│            ││  │#14│ Cannot parse.. │Open   │Crit    │P1 │J.Smith │04/01│  │
│            ││  │#13│ ETL timeout..  │InProg │High    │P1 │A.Lee   │04/02│  │
│            ││  └───────────────────────────────────────────────────────┘  │
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- Tab clicks switch report type; filters reset to defaults
- R2 and R4 tabs are greyed out for non-Admin sessions
- "Apply" re-fetches the dataset (visual only in prototype)
- "Export CSV" triggers a download action
- Row clicks navigate to Issue Detail

---

### Screen 10 — AI Chat Panel

**User Journey:** F51–F56
**Purpose:** Fixed bottom panel providing natural-language Q&A about issues, milestones, and workloads.

```
Every screen — bottom of viewport:
────────────────────────────────────────────────────────────────────────────
                                                 [🤖 AI Assistant ▲]
────────────────────────────────────────────────────────────────────────────

When expanded (slides up):
┌──────────────────────────────────────────────────────────────────────────┐
│  🤖 AI Assistant                                               [✕ Close] │
│  ─────────────────────────────────────────────────────────────────────── │
│  Scoped to: Admin session • All projects                                  │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │ 🤖 Hello Chris! I can answer questions about your projects, issues,  │ │
│  │    milestones, and team workloads. What would you like to know?       │ │
│  │                                                                       │ │
│  │ 👤 How many open issues do I have this week?                          │ │
│  │                                                                       │ │
│  │ 🤖 You currently have 3 open issues assigned to you this week         │ │
│  │    across all projects:                                               │ │
│  │    • HRDATA-01/#14 — Cannot parse null dates (Critical, P1)          │ │
│  │    • FNCSYS-02/#7 — AP run fails on weekend dates (High, P1)         │ │
│  │    • ITINFRA-03/#3 — SSL cert expires in 8 days (High, P2)           │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                           │
│  ┌─────────────────────────────────────────────────────────────────┐[→] │
│  │ Ask a question...                                                │     │
│  └─────────────────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- Fixed bottom bar always visible; click "AI Assistant ▲" to expand
- Panel slides up over content (does not push layout)
- "✕ Close" collapses the panel
- Typing and pressing Enter / clicking → sends a message
- Chat history visible for current session only

---

### Screen 11 — Application Settings: Teams

**User Journey:** UJ8 (Teams variant)
**Purpose:** Admin-level org team management — create, edit, deactivate application-level teams.

```
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  Settings — Organizational Teams          [+ New Team]      │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││  ┌──────────────────────────────────────────────────────────┐│
│            ││  │ Name                │ Description         │Active│Actions ││
│            ││  ├─────────────────────┼─────────────────────┼──────┼───────┤│
│            ││  │ Data Engineering    │ Data platform team  │  ✅  │[✎][⊘]││
│            ││  │ Finance IT          │ Finance systems team│  ✅  │[✎][⊘]││
│            ││  │ Infrastructure     │ IT infrastructure   │  ✅  │[✎][⊘]││
│            ││  │ Legacy Systems      │ Decommission team   │  ❌  │[✎][✓]││
│            ││  └──────────────────────────────────────────────────────────┘│
└────────────┘└────────────────────────────────────────────────────────────┘
```

**Key interactions:**
- "+ New Team" opens inline creation row
- Edit icon opens inline edit
- ⊘ deactivates (with confirmation); ✓ re-activates

---

### Screen 12 — Application Settings: Project Roles

**User Journey:** UJ8
**Purpose:** Admin-level project role definition management — create, edit, deactivate reusable project role definitions.

```
┌─ Sidebar ──┐┌─ Main Content ──────────────────────────────────────────────┐
│ ...        ││  Settings — Project Roles                  [+ New Role]     │
│            ││  ─────────────────────────────────────────────────────────── │
│            ││  ┌──────────────────────────────────────────────────────────┐│
│            ││  │ Name              │ Description               │Active │Act││
│            ││  ├───────────────────┼───────────────────────────┼───────┼───┤│
│            ││  │ Project Manager  │ Owns delivery timeline    │  ✅   │[✎]││
│            ││  │ Business Analyst │ Requirements & analysis    │  ✅   │[✎]││
│            ││  │ Developer        │ Coding & implementation    │  ✅   │[✎]││
│            ││  │ Data Architect   │ Data design & modeling    │  ✅   │[✎]││
│            ││  └──────────────────────────────────────────────────────────┘│
└────────────┘└────────────────────────────────────────────────────────────┘
```

---

## Component Inventory

| Component | Screens | Notes |
|-----------|---------|-------|
| **TopBar** | All | Logo, App title, Project Selector, Role badge, Switch Role btn, User avatar |
| **SidebarNav** | All (except Role Selection) | Collapsible, accordion sections, icon-only mode |
| **RoleSelectionCard** | 1 | Full-screen centered, clickable role cards |
| **KPICard** | 2, 9 | Stat number, label, optional trend indicator, clickable |
| **MilestoneHealthCard** | 2, 8 | Status badge, blocker count, expand/collapse |
| **IssueTable** | 3, 9 | Sortable columns, status/severity chips, row click navigation |
| **FilterBar** | 3, 9 | Multiple dropdown filters + date range + free-text search |
| **IssueDetailMain** | 4 | Rich text description, attachments panel, resolution section, comment thread, issue links |
| **IssueDetailSidebar** | 4 | Status/Severity/Priority/Category dropdowns, Assignee, Milestones, Created/Resolved metadata |
| **AttachmentPanel** | 4, 5 | File list with type icon (📄 file, 📧 email), size, download link |
| **CommentThread** | 4 | Chronological list of author+timestamp+body entries; add comment input |
| **IssueForm** | 5 | Title, rich text description, Severity/Priority/Category selects, Assignee typeahead, Milestone multi-select, attachment upload |
| **ProjectSetupForm** | 6 | ProjectCode, Name, Description, Start/End dates, Status select, Teams chip multi-select |
| **MilestoneList** | 6, 8 | Expandable cards, status badge, blocking issue list, predecessor chip |
| **MemberTable** | 7 | Name, Security Role, Project Role(s), Edit/Remove actions |
| **AddMemberModal** | 7 | AD user search, security role select, project role multi-select |
| **ReportTabs** | 9 | Tab strip with R1–R6; admin-gated tabs greyed for non-admin |
| **ReportFilterBar** | 9 | Report-specific filters, Apply/Clear/Export buttons |
| **AIChatPanel** | All | Fixed bottom, slide-up on toggle, chat bubble thread, text input |
| **StatusBadge** | Many | Color-coded pill (Open=blue, InProgress=amber, Resolved=green, Closed=gray) |
| **SeverityBadge** | Many | Color-coded pill (Critical=red, High=orange, Medium=blue, Low=gray) |
| **PriorityLabel** | Many | P1–P4 with colored dot |
| **SettingsTable** | 11, 12 | Name, Description, Active toggle, Edit/Deactivate actions |

---

## Interaction Notes

| Interaction | Behavior |
|-------------|----------|
| Role Selection | Clicking a card selects it; Continue enabled; navigates to Dashboard |
| Project Selector | Dropdown lists all user-accessible projects; selection reloads current screen for new project context |
| Switch Role | Always visible; greyed (pointer-events: none, opacity: 0.5) for single-role users; opens Role Selection screen |
| Issue row click | Navigates to Issue Detail |
| New Issue | Opens Create Issue screen |
| Save Issue | Validates required fields; navigates to Issue Detail |
| Comment post | Appends to activity thread immediately |
| File attach | Opens file picker; shows upload progress bar; adds to attachment list |
| AI Chat toggle | Fixed bottom button; panel slides up 400px; does not push page content |
| Milestone expand | Accordion — click header to toggle blocking issues list |
| Report tab switch | Loads appropriate filter set and table; R2/R4 inaccessible for non-Admin |
| Add/Edit Member | Modal with AD search; multi-select project roles; Save adds to table |
| Deactivate (teams/roles) | Confirmation dialog before soft-delete |

---

## Accessibility Notes

| Area | Consideration |
|------|--------------|
| Role Selection | Focus automatically set to first role card on load; keyboard arrow navigation between cards; Enter/Space selects |
| Navigation | Full keyboard navigation; ARIA landmarks for main, nav, aside; `aria-current="page"` on active nav item |
| Status badges | Color + text label (never color alone); meets 4.5:1 contrast ratio against card backgrounds |
| Issue table | `role="grid"` with row/columnheader roles; sortable headers announce sort direction via `aria-sort` |
| Modals | Focus trapped inside modal; Escape closes; focus returns to trigger element on close |
| AI Chat | Panel announced via `aria-live` region; toggle button has `aria-expanded` state |
| Forms | All inputs have associated `<label>`; required fields marked with `aria-required="true"`; error messages linked via `aria-describedby` |
| Switch Role | `aria-disabled="true"` when greyed out for single-role users |
| Severity/Status colors | Each badge has a text label alongside the color indicator |

---

## Open Design Questions

| # | Question | Impact |
|---|----------|--------|
| Q1 | Should the Project Selector in the top bar be a dropdown or a full project switcher page? The dropdown is shown in the prototype — confirm this is the right pattern for users managing 10+ projects. | Navigation UX |
| Q2 | Issue Detail "Edit Issue" — inline editable fields vs. a separate Edit form page? Prototype shows inline dropdowns for status/severity/priority + a separate Edit button for title/description editing. Confirm preferred pattern. | Issue editing UX |
| Q3 | AI Chat Panel height — 400px feels right for mid-complexity Q&A. Should it be resizable by dragging the top edge? | Chat usability |
| Q4 | Dashboard scope — when Admin is selected as session role, should the Dashboard default to "all projects" cross-project view, or to the last-selected single project? | Dashboard scope |
| Q5 | Milestone predecessor/successor visualization — linear list shown in prototype. Would a Gantt-style or dependency diagram view be valuable for the Milestones screen? | Milestone UX complexity |
| Q6 | Notification system (F23) — in-app notification bell icon in the top bar is not prototyped. Confirm scope for v1 placement before development. | Top bar real estate |
