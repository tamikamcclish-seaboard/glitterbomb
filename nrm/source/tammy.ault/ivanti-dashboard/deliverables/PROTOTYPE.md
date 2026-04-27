# PROTOTYPE.md — Ivanti IT Leadership Dashboard

> **Status:** Draft — Awaiting User Approval
> **Author:** 🎨 Designer
> **Created:** 2026-04-16
> **Project:** Ivanti Dashboard
> **Spec Reference:** `deliverables/ivanti-dashboard/SPEC.md`

---

## 1. Screen Inventory

| # | Screen | Purpose | User Journey |
|---|--------|---------|-------------|
| S-01 | **Login (Entra ID SSO)** | Authenticate user via organizational SSO | Pre-UJ — gate to all content |
| S-02 | **Dashboard (Main)** | Single-page view of Sev 1 incidents and problem tickets | UJ-01, UJ-02 |

> **Note:** This is a single-page dashboard. Login is handled by Entra ID redirect — no custom login form. The prototype shows the authenticated dashboard state.

---

## 2. User Flow

```
┌─────────────┐     ┌───────────────────────┐
│  User opens  │────▶│  Entra ID SSO Login   │
│  Dashboard   │     │  (redirect, no custom │
│  URL         │     │   form needed)        │
└─────────────┘     └───────────┬───────────┘
                                │
                                ▼
                    ┌───────────────────────┐
                    │  S-02: Dashboard      │
                    │  ┌─────────────────┐  │
                    │  │ Header Bar      │  │
                    │  ├─────────────────┤  │
                    │  │ Summary Cards   │  │
                    │  ├─────────────────┤  │
                    │  │ Sev 1 Table     │  │
                    │  ├─────────────────┤  │
                    │  │ Problems Table  │  │
                    │  ├─────────────────┤  │
                    │  │ Footer          │  │
                    │  └─────────────────┘  │
                    └───────────────────────┘
```

---

## 3. Wireframes

### S-02: Dashboard — Desktop (1920×1080)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Logo] Ivanti IT Leadership Dashboard              Last refresh: Apr 16     │
│                                                    6:00 AM CST   [JD ●]    │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────────────────┐  ┌──────────────────────────────┐         │
│  │  ⚠  5 Active Sev 1          │  │  🔧 4 Open Problem           │         │
│  │     Incidents                │  │     Tickets                  │         │
│  └──────────────────────────────┘  └──────────────────────────────┘         │
│                                                                              │
│  ── Severity 1 Incidents ────────────────────────────────────────────────── │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ Ticket #▼ │ Title        │ Description      │ Status  │Owner│Created│   │
│  ├───────────┼──────────────┼──────────────────┼─────────┼─────┼───────┤   │
│  │ INC-12345 │ Prod ERP... │ Users unable...  │[Active] │J.S. │Apr 14 │   │
│  │ INC-12340 │ VPN Gate... │ Multiple VPN...  │[In Prg] │M.K. │Apr 13 │   │
│  │ INC-12338 │ Email Se... │ Exchange ser...  │[Active] │R.T. │Apr 12 │   │
│  │ INC-12335 │ SAP Batc... │ Overnight ba...  │[Reslvd] │L.P. │Apr 11 │   │
│  │ INC-12330 │ Network ... │ Plant 2 lose...  │[Closed] │T.H. │Apr 10 │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ── Problem Management Tickets ──────────────────────────────────────────── │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ Ticket #▼ │ Title        │ Description      │ Status  │Owner│Created│   │
│  ├───────────┼──────────────┼──────────────────┼─────────┼─────┼───────┤   │
│  │ PRB-00456 │ Recurring... │ Intermittent...  │[Open  ] │J.D. │Mar 20 │   │
│  │ PRB-00452 │ AD Sync ...  │ Active Dir...    │[Under ] │S.W. │Mar 15 │   │
│  │ PRB-00448 │ Print Se...  │ Print queue...   │[RC ID ] │M.L. │Mar 01 │   │
│  │ PRB-00445 │ Backup F...  │ Monthly bac...   │[Closed] │K.R. │Feb 20 │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ── Data refreshed: April 16, 2026 6:00 AM CST │ Snapshot for: Monday ──── │
└──────────────────────────────────────────────────────────────────────────────┘
```

### S-02: Dashboard — Mobile / Tablet (< 900px)

```
┌────────────────────────────┐
│ [Logo] Ivanti Dashboard    │
│ Last refresh: Apr 16 6AM   │
│                      [JD●] │
├────────────────────────────┤
│                              │
│ ┌──────────────────────────┐│
│ │ ⚠ 5 Active Sev 1        ││
│ │   Incidents              ││
│ └──────────────────────────┘│
│ ┌──────────────────────────┐│
│ │ 🔧 4 Open Problem       ││
│ │   Tickets                ││
│ └──────────────────────────┘│
│                              │
│ ── Sev 1 Incidents ──────── │
│ ┌──────────────────────────┐│
│ │ INC-12345     [Active]   ││
│ │ Prod ERP system down     ││
│ │ Owner: John Smith        ││
│ │ Apr 14 → Apr 15          ││
│ │ ▼ Show description       ││
│ ├──────────────────────────┤│
│ │ INC-12340     [In Prg]   ││
│ │ VPN Gateway failure      ││
│ │ Owner: Maria Kim         ││
│ │ Apr 13 → Apr 15          ││
│ │ ▼ Show description       ││
│ └──────────────────────────┘│
│                              │
│ ── Problem Tickets ──────── │
│ ┌──────────────────────────┐│
│ │ PRB-00456      [Open]    ││
│ │ Recurring network lat... ││
│ │ Owner: Jane Doe          ││
│ │ Mar 20 → Apr 10          ││
│ │ ▼ Show description       ││
│ └──────────────────────────┘│
│                              │
│ Refreshed: Apr 16, 6AM CST │
│ Snapshot: Monday Apr 14     │
└────────────────────────────┘
```

---

## 4. Component Inventory

| Component | Reused? | Description |
|-----------|---------|-------------|
| **AppHeader** | 1× | Gradient header bar with logo, title, user avatar, refresh timestamp |
| **SummaryCard** | 2× | Count card with icon, number, and label (Sev 1 count, Problem count) |
| **SectionHeader** | 2× | Section title with left accent bar |
| **DataTable** | 2× | Sortable table with columns: Ticket #, Title, Description, Status, Owner, Created, Updated |
| **StatusBadge** | Many | Pill-shaped chip with semantic color coding per status value |
| **DescriptionCell** | Many | Truncated text with expand/collapse toggle |
| **AppFooter** | 1× | Refresh timestamp and snapshot date |
| **RefreshButton** | 1× | Compact "Refresh Now" button next to timestamp in header. Primary Blue bg, white text, hover accent orange. Click triggers loading spinner then updates timestamp. |
| **UserAvatar** | 1× | Initials avatar with ring highlight in header |

---

## 5. Interaction Patterns

| Interaction | Behavior |
|-------------|----------|
| **Column sort** | Click column header to sort ascending; click again for descending. Sort indicator arrow shows direction. Default: Last Updated descending. |
| **Description expand** | Click "Show more" to expand truncated description to full text. Click "Show less" to collapse. Smooth height transition. |
| **Hover on table row** | Row background tints slightly on hover for scanability. |
| **Hover on summary card** | Card lifts with shadow elevation change. |
| **Status badge** | Color-coded pill: Open/Active = red, In Progress/Under Investigation = orange, Resolved/Root Cause Identified = green, Closed = gray. Always includes text label — never color alone. |
| **Responsive collapse** | Below 900px: tables switch to card layout; summary cards stack vertically. |
| **Refresh Now click** | Click "Refresh Now" button → button shows spinning icon + "Refreshing…" text (disabled) → after 1–2 seconds, timestamp updates to current time and button resets. |

---

## 6. Status Badge Color Mapping

| Status Value | Color | Background Tint | Text Color |
|-------------|-------|-----------------|------------|
| Open | Error Red `#F44336` | `#FDE8E8` | `#D32F2F` |
| Active | Error Red `#F44336` | `#FDE8E8` | `#D32F2F` |
| In Progress | Warning Orange `#FF9800` | `#FFF3E0` | `#E65100` |
| Under Investigation | Warning Orange `#FF9800` | `#FFF3E0` | `#E65100` |
| Resolved | Success Green `#4CAF50` | `#E8F5E9` | `#2E7D32` |
| Root Cause Identified | Success Green `#4CAF50` | `#E8F5E9` | `#2E7D32` |
| Closed | Neutral Gray | `#F0F0F0` | `#757575` |

---

## 7. Accessibility Considerations

| Area | Implementation |
|------|---------------|
| **Color contrast** | All text meets WCAG 2.1 AA (4.5:1 body text, 3:1 large text). Status badges use background tint + text color — never color alone. |
| **Keyboard navigation** | Tab through sortable column headers; Enter to activate sort. Tab through expand/collapse links. |
| **Screen reader** | Tables use `<th scope="col">` headers. Sort direction announced via `aria-sort`. Status badges include text label. Summary cards use proper heading hierarchy. |
| **Focus indicators** | Visible focus-visible outlines on all interactive elements. |
| **Responsive** | Card layout on mobile maintains logical reading order. Touch targets ≥ 44px. |
| **Semantic structure** | `<header>`, `<main>`, `<section>`, `<footer>` landmarks. `<h1>` for page title, `<h2>` for section headers. |

---

## 8. Design Decisions & Rationale

| Decision | Rationale |
|----------|-----------|
| **Single-page layout** | Leadership needs a "Monday morning glance" — no navigation, no clicks to reach data. Everything visible on scroll. |
| **Table over cards for desktop** | Data-dense view that leadership can scan quickly. Tables support sorting and comparison. Cards used only on mobile where table columns don't fit. |
| **Summary cards at top** | "How many?" is the first question leadership asks. Counts answer this before scrolling to details. |
| **Description truncation at ~200 chars** | Keeps table rows compact. Expand for full context without leaving the page. |
| **Sort by Last Updated default** | Most recent activity is most relevant for Monday review — "what changed last?" |
| **No pagination** | Typical volume is < 20 tickets per section. Scroll is faster than pagination for this volume. If volume grows, pagination can be added. |
| **Gradient header** | Per design system Premium Visual Quality standard — not flat. Brand presence. |

---

## 9. Open Design Questions

| # | Question | Impact |
|---|----------|--------|
| DQ-01 | ~~Should the header include a manual "Refresh Now" button for leadership, or only show last refresh timestamp?~~ | ✅ Resolved — Yes. A compact "Refresh Now" button appears next to the timestamp in the header. Leadership and admins can trigger an on-demand refresh. |
| DQ-02 | Should the summary cards link/scroll to their respective table sections? | Aids navigation on longer pages, but this is a short single-page dashboard. |
| DQ-03 | Is there a Seaboard Foods logo asset available for the header, or should we use text-only branding? | Prototype uses text-only. Production will need logo asset. |

---

## 10. Interactive Prototype

**Location:** `deliverables/ivanti-dashboard/prototype/index.html`

The prototype is a self-contained HTML file that demonstrates:
- Full dashboard layout with header, summary cards, two data tables, and footer
- Realistic sample data (5 Sev 1 incidents, 4 problem tickets)
- Working column sorting (click any column header)
- Working description expand/collapse
- Status badges with semantic color coding
- Responsive layout (desktop + tablet + mobile)
- Seaboard Foods design system tokens applied

**To view:** Open `prototype/index.html` in any modern browser.

---

*End of PROTOTYPE.md*
