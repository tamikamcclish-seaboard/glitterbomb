# PROTOTYPE.md — Executive Work Cockpit
**Version:** 1.0  
**Date:** 2026-04-07  
**Author:** 🎨 Designer  
**Status:** Awaiting Approval  
**Based on:** SPEC.md v1.0

---

## 1. Screen Inventory

| # | Screen | Purpose | User Journeys | Key Components |
|---|--------|---------|---------------|----------------|
| S-01 | **Dashboard** | Full portfolio view; KPI risk strip + work item table | UJ-07 | Sidebar nav, KPI strip (5 cards), filter bar, work item table with aging bands |
| S-02 | **Work Item Detail** | Slide-over panel showing full item context, metrics, and history | UJ-04, UJ-05 | Header w/ status/priority, aging metrics grid, assignee section, update log, status control |
| S-03 | **Quick Add Modal** | Capture a new work item in < 30 seconds | UJ-01 | Modal, title input, priority chips, source field, description, assignee picker, cadence input |
| S-04 | **Status Change Dropdown** | Enforce status state machine; present only valid next states | UJ-02 | Grouped status option list (Active States / Paused / Closed), inline on item |
| S-05 | **Hold Reason Modal** | Require hold reason before confirming On Hold transition | UJ-03 | Modal, textarea w/ char counter, snapshot preview, Confirm/Cancel |
| S-06 | **Delegation Decay View** | Surface delegated items with missed update cadence | UJ-08 | Hero banner, decay table, Nudge + View buttons, empty state |
| S-07 | **Log Update Modal** | Allow delegate to log progress without opening full detail | UJ-06 | Modal, textarea w/ char counter, optional status change dropdown, Submit |

---

## 2. User Flow

```mermaid
flowchart TD
    AUTH[Login — Entra ID] --> S01[S-01 Dashboard]

    S01 -->|+ New Work Item| S03[S-03 Quick Add Modal]
    S03 -->|Submit| S01

    S01 -->|Row click| S02[S-02 Work Item Detail]
    S01 -->|Decay nav item| S06[S-06 Delegation Decay View]

    S02 -->|Click Status badge| S04[S-04 Status Change Dropdown]
    S04 -->|Select On Hold| S05[S-05 Hold Reason Modal]
    S05 -->|Confirm| S02
    S05 -->|Cancel| S02
    S04 -->|Select other status| S02

    S02 -->|Log Update button| S07[S-07 Log Update Modal]
    S07 -->|Submit| S02
    S07 -->|Cancel| S02

    S06 -->|View button| S02
    S06 -->|Nudge button| S06

    S02 -->|Close / Back| S01
    S06 -->|Back| S01
```

---

## 3. ASCII Wireframes

---

### S-01 — Dashboard

#### Desktop (1366px+)

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  ░░░ HEADER ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  [≡ Logo]  Executive Work Cockpit              [🔍 Search...]    [👤 Doug E.  ▾]   │
├──────────────┬──────────────────────────────────────────────────────────────────────┤
│              │                                                                      │
│  SIDEBAR     │  ┌── RISK SUMMARY KPI STRIP ─────────────────────────────────────┐  │
│  ─────────   │  │                                                               │  │
│  ▶ Dashboard │  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐         │  │
│  ▶ Decay 🔴3 │  │  │ TOTAL OPEN   │ │   BLOCKED    │ │    DECAY     │         │  │
│  ▶ My Items  │  │  │              │ │              │ │              │         │  │
│  ▶ Completed │  │  │     11       │ │      1       │ │      3       │         │  │
│              │  │  │  work items  │ │  risk: high  │ │ delegations  │         │  │
│              │  │  └──────────────┘ └──────────────┘ └──────────────┘         │  │
│              │  │  ┌──────────────┐ ┌──────────────┐                          │  │
│              │  │  │ OVERDUE HOLD │ │ HIGH PRIORITY│                          │  │
│              │  │  │              │ │              │                          │  │
│              │  │  │      2       │ │      5       │                          │  │
│              │  │  │ > 14 days    │ │  items       │                          │  │
│              │  │  └──────────────┘ └──────────────┘                          │  │
│              │  └───────────────────────────────────────────────────────────────┘  │
│              │                                                                      │
│              │  ┌── FILTERS ────────────────────────────────────────────────────┐  │
│              │  │ Status [All ▾]  Priority [All ▾]  Assignee [All ▾]           │  │
│              │  │ Risk [All ▾]    Source [All ▾]    [🔍 Search items...]       │  │
│              │  │                                    [Sort: Risk ▾]  [+ New]   │  │
│              │  └───────────────────────────────────────────────────────────────┘  │
│              │                                                                      │
│              │  ┌── WORK ITEM TABLE ─────────────────────────────────────────────┐ │
│              │  │ ░ Title              Status       Pri  Assignee  Age  Flags  ░ │ │
│              │  │ ─────────────────────────────────────────────────────────────  │ │
│              │  │ █ ERP Migration…   [BLOCKED    ]  H    VP Tech   62d  🔴     │ │
│              │  │ █ Q2 Capital…      [DELEGATED  ]  H    CFO       30d  🟡DECAY│ │
│              │  │ █ New Carrier…     [DELEGATED  ]  H    VP Log    21d  🟡DECAY│ │
│              │  │   OnHold: Data…    [ON HOLD    ]  M    Fac Dir   38d  🟠     │ │
│              │  │   OnHold: IT Sec…  [ON HOLD    ]  H    CISO      32d  🟠     │ │
│              │  │   Portal Launch…   [ACTIVE     ]  H    —         12d  🟢     │ │
│              │  │   Sustainability…  [ACTIVE     ]  M    —         18d  🟡     │ │
│              │  │   Dist Center…     [WAITING    ]  H    —         35d  🟠     │ │
│              │  │   Annual Benefits  [DELEGATED  ]  M    HR Dir    45d  —      │ │
│              │  │   IT Budget…       [DELEGATED  ]  L    VP IT     14d  —      │ │
│              │  │   AI Pilot…        [NEW        ]  M    —          2d  —      │ │
│              │  │ ─────────────────────────────────────────────────────────────  │ │
│              │  │                              Showing 11 of 13 items           │ │
│              │  └───────────────────────────────────────────────────────────────┘ │
│              │                                                                      │
└──────────────┴──────────────────────────────────────────────────────────────────────┘
```

**Legend — Aging row prefix:**  
`█` = Red ≥60d  `░` = Orange 30–59d  `▒` = Yellow 14–29d  `(none)` = Green <14d  

---

#### Mobile (375px)

```
┌────────────────────────────┐
│ [≡]  Work Cockpit  [👤][+] │
├────────────────────────────┤
│                            │
│  ┌────────┐  ┌────────┐    │
│  │ OPEN   │  │BLOCKED │    │
│  │  11    │  │   1    │    │
│  └────────┘  └────────┘    │
│  ┌────────┐  ┌────────┐    │
│  │ DECAY  │  │O.HOLD  │    │
│  │   3    │  │   2    │    │
│  └────────┘  └────────┘    │
│  ┌────────────────────┐    │
│  │  HIGH PRIORITY: 5  │    │
│  └────────────────────┘    │
│                            │
│  [Status ▾] [Priority ▾]   │
│  [🔍 Search items...    ]  │
│                            │
│  ─────────────────────── │
│  █ ERP Migration Phase 2  │
│    BLOCKED · H · VP Tech  │
│    Age: 62d  🔴           │
│  ─────────────────────── │
│  ▒ Q2 Capital Budget…     │
│    DELEGATED · H · CFO    │
│    Age: 30d  🟡 DECAY     │
│  ─────────────────────── │
│  ▒ New Carrier Contract…  │
│    DELEGATED · H · VP Log │
│    Age: 21d  🟡 DECAY     │
│  ─────────────────────── │
│        [Load more]        │
└────────────────────────────┘
```

---

### S-02 — Work Item Detail (Slide-over Panel)

#### Desktop (slides in from right, ~560px wide)

```
┌────────────────────────────────────────────────────────────────────────────────┐
│  BACKDROP (dim)                   ┌──────────────────────────────────────────┐ │
│                                   │ [✕ Close]                                │ │
│                                   │ ──────────────────────────────────────── │ │
│                                   │ ERP Migration Phase 2 — Kickoff Gate     │ │
│                                   │                                          │ │
│                                   │ [BLOCKED    ▾]  [HIGH ▾]                 │ │
│                                   │  Status          Priority                │ │
│                                   │                                          │ │
│                                   │ ── AGING METRICS ─────────────────────── │ │
│                                   │  ┌──────────┐ ┌──────────┐              │ │
│                                   │  │ TOTAL AGE│ │ACTIVE TM │              │ │
│                                   │  │   62 d   │ │   58 d   │              │ │
│                                   │  └──────────┘ └──────────┘              │ │
│                                   │  ┌──────────┐ ┌──────────┐              │ │
│                                   │  │HOLD CYCLS│ │ TM IN ST │              │ │
│                                   │  │    0     │ │ 3 d blkd │              │ │
│                                   │  └──────────┘ └──────────┘              │ │
│                                   │  ████████████████░░░░  Aging band: RED   │ │
│                                   │                                          │ │
│                                   │ ── ASSIGNEE / DELEGATION ──────────────── │ │
│                                   │  Assignee:  VP of Technology             │ │
│                                   │  Cadence:   Every 5 days                 │ │
│                                   │  Last upd:  3 days ago  ✓ On cadence     │ │
│                                   │  [↗ Nudge Assignee]                      │ │
│                                   │                                          │ │
│                                   │ ── SOURCE / DESCRIPTION ───────────────── │ │
│                                   │  Source: Legal escalation 3/15           │ │
│                                   │  Vendor contract held in Legal for        │ │
│                                   │  3 weeks.                                │ │
│                                   │                                          │ │
│                                   │ ── UPDATE LOG ─────────────────────────── │ │
│                                   │  [+ Log Update]                          │ │
│                                   │                                          │ │
│                                   │  ● 2026-04-04  Doug E.  [User Update]    │ │
│                                   │    "Legal confirmed no movement until    │ │
│                                   │     contract terms resolved."            │ │
│                                   │                                          │ │
│                                   │  ● 2026-03-25  System   [Status Change]  │ │
│                                   │    Active → Blocked                      │ │
│                                   │                                          │ │
│                                   │  ● 2026-03-15  Doug E.  [User Update]    │ │
│                                   │    "Vendor kicked to Legal."             │ │
│                                   │                                          │ │
│                                   │ ── STATUS HISTORY ─────────────────────── │ │
│                                   │  New → Active (3/1)  Active → Blocked    │ │
│                                   │  (3/25)                                  │ │
│                                   └──────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────┘
```

#### Mobile (375px — full screen takeover)

```
┌────────────────────────────┐
│ [← Back]        [⋮ More]  │
├────────────────────────────┤
│ ERP Migration Ph 2         │
│ Kickoff Gate               │
│                            │
│ [BLOCKED ▾]  [HIGH ▾]      │
│                            │
│ ┌──────────┬──────────┐    │
│ │TOTAL AGE │ACTIVE TM │    │
│ │  62 d    │  58 d    │    │
│ ├──────────┼──────────┤    │
│ │HOLD CYCL │ IN STATUS│    │
│ │    0     │  3d blkd │    │
│ └──────────┴──────────┘    │
│ ████████████  Aging: RED   │
│                            │
│ Assignee: VP Technology    │
│ Cadence: 5d · 3d ago ✓     │
│ [↗ Nudge]                  │
│                            │
│ Source: Legal escalation   │
│ 3/15                       │
│                            │
│ ─────────────────────────  │
│ UPDATE LOG  [+ Log Update] │
│ ─────────────────────────  │
│ 04-Apr  Doug E.            │
│ Legal confirmed no mov…    │
│                            │
│ 25-Mar  System             │
│ Active → Blocked           │
│                            │
│ 15-Mar  Doug E.            │
│ Vendor kicked to Legal.    │
└────────────────────────────┘
```

---

### S-03 — Quick Add Modal

#### Desktop

```
┌────────────────────────────────────────────────────────────┐
│  BACKDROP (dim)                                            │
│            ┌────────────────────────────────────┐          │
│            │  + New Work Item            [✕]    │          │
│            │  ────────────────────────────────  │          │
│            │                                    │          │
│            │  Title *                           │          │
│            │  ┌────────────────────────────┐   │          │
│            │  │ e.g. Board action item…    │   │          │
│            │  └────────────────────────────┘   │          │
│            │                                    │          │
│            │  Priority                          │          │
│            │  [ HIGH ]  [● MEDIUM ]  [ LOW ]    │          │
│            │  (chips — MEDIUM selected)         │          │
│            │                                    │          │
│            │  Source / Origin (optional)        │          │
│            │  ┌────────────────────────────┐   │          │
│            │  │ e.g. Board meeting 4/7…    │   │          │
│            │  └────────────────────────────┘   │          │
│            │                                    │          │
│            │  Description (optional)            │          │
│            │  ┌────────────────────────────┐   │          │
│            │  │                            │   │          │
│            │  │                            │   │          │
│            │  └────────────────────────────┘   │          │
│            │                                    │          │
│            │  Assignee (optional)               │          │
│            │  ┌────────────────────────────┐   │          │
│            │  │ 🔍 Search people…         │   │          │
│            │  └────────────────────────────┘   │          │
│            │                                    │          │
│            │  Update Cadence (days)             │          │
│            │  ┌──────┐  (required if Assignee) │          │
│            │  │  7   │  days                   │          │
│            │  └──────┘                          │          │
│            │                                    │          │
│            │       [Cancel]  [✓ Add Item]       │          │
│            └────────────────────────────────────┘          │
└────────────────────────────────────────────────────────────┘
```

#### Mobile (375px — bottom sheet, spring animation up)

```
┌────────────────────────────┐
│                            │
│  ────────────────────────  │
│  + New Work Item    [✕]   │
│  ────────────────────────  │
│  Title *                   │
│  ┌──────────────────────┐  │
│  │ e.g. Action item…    │  │
│  └──────────────────────┘  │
│                            │
│  Priority                  │
│  [ HIGH ] [●MED] [ LOW ]   │
│                            │
│  Source (optional)         │
│  ┌──────────────────────┐  │
│  │                      │  │
│  └──────────────────────┘  │
│                            │
│  Description (optional)    │
│  ┌──────────────────────┐  │
│  │                      │  │
│  └──────────────────────┘  │
│                            │
│  Assignee (optional)       │
│  ┌──────────────────────┐  │
│  │ 🔍 Search…           │  │
│  └──────────────────────┘  │
│                            │
│  Cadence:  [7] days        │
│                            │
│  [Cancel]  [✓ Add Item]    │
└────────────────────────────┘
```

---

### S-04 — Status Change Dropdown

#### Desktop (inline popover on Status badge click)

```
                    ┌─────────────────────────────┐
  [ACTIVE ▾]  ───▶  │  CHANGE STATUS              │
                    │  ─────────────────────────  │
                    │  ACTIVE STATES              │
                    │    ● Active        (current)│
                    │    ○ Delegated               │
                    │    ○ Waiting                 │
                    │    ○ Blocked                 │
                    │  ─────────────────────────  │
                    │  PAUSED                     │
                    │    ○ On Hold  →  ⚠ reason  │
                    │  ─────────────────────────  │
                    │  CLOSED                     │
                    │    ○ Completed               │
                    │    ○ Cancelled               │
                    └─────────────────────────────┘
```

**State machine rules visible in the UI:**
- Only reachable states from current status are rendered (non-reachable states are absent, not greyed)
- `On Hold` row shows ⚠ icon indicating a reason prompt will follow
- `Completed` and `Cancelled` show 📝 icon indicating optional closure note prompt

#### From `NEW` status — valid transitions only:

```
                    ┌──────────────────────────┐
  [NEW ▾]  ───▶    │  CHANGE STATUS           │
                    │  ────────────────────    │
                    │  ACTIVE STATES          │
                    │    ○ Active              │
                    │    ○ Delegated           │
                    │  ────────────────────    │
                    │  CLOSED                 │
                    │    ○ Completed           │
                    │    ○ Cancelled           │
                    └──────────────────────────┘
```

#### Mobile (375px — bottom sheet)

```
┌────────────────────────────┐
│  ────                      │
│  Change Status      [✕]   │
│  ─────────────────────     │
│  ACTIVE STATES             │
│    ● Active   (current)    │
│    ○ Delegated             │
│    ○ Waiting               │
│    ○ Blocked               │
│  ─────────────────────     │
│  PAUSED                    │
│    ○ On Hold  ⚠            │
│  ─────────────────────     │
│  CLOSED                    │
│    ○ Completed             │
│    ○ Cancelled             │
└────────────────────────────┘
```

---

### S-05 — Hold Reason Modal

#### Desktop

```
┌────────────────────────────────────────────────────────────┐
│  BACKDROP (dim)                                            │
│            ┌────────────────────────────────────┐          │
│            │  Place Item On Hold          [✕]   │          │
│            │  ────────────────────────────────  │          │
│            │                                    │          │
│            │  ⚠  This will pause the active     │          │
│            │     clock and log a hold event.    │          │
│            │                                    │          │
│            │  Hold Reason *                     │          │
│            │  ┌────────────────────────────┐   │          │
│            │  │                            │   │          │
│            │  │                            │   │          │
│            │  │                            │   │          │
│            │  └────────────────────────────┘   │          │
│            │  0 / 500 characters (min: 10)     │          │
│            │                                    │          │
│            │  ── Context Snapshot (read-only) ─ │          │
│            │  Status:    Active                 │          │
│            │  Assignee:  VP of Technology       │          │
│            │  Priority:  High                   │          │
│            │  Captured:  2026-04-07 14:32 UTC   │          │
│            │                                    │          │
│            │       [Cancel]  [⏸ Confirm Hold]  │          │
│            └────────────────────────────────────┘          │
└────────────────────────────────────────────────────────────┘
```

**Validation states:**
- Confirm Hold button disabled until ≥ 10 characters entered  
- Char counter turns red when approaching 500-char limit (>450)
- Error inline message if submit attempted with empty field

#### Mobile (375px)

```
┌────────────────────────────┐
│  Place On Hold      [✕]   │
│  ─────────────────────     │
│  ⚠ Clock will pause.      │
│                            │
│  Hold Reason *             │
│  ┌──────────────────────┐  │
│  │                      │  │
│  │                      │  │
│  └──────────────────────┘  │
│  0 / 500  (min 10)         │
│                            │
│  ── Snapshot ──────────    │
│  Status:   Active          │
│  Assignee: VP Technology   │
│  Priority: High            │
│  Time:     2026-04-07      │
│                            │
│  [Cancel]  [⏸ On Hold]    │
└────────────────────────────┘
```

---

### S-06 — Delegation Decay View

#### Desktop (full page)

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  ░░░ HEADER ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  [≡ Logo]  Executive Work Cockpit              [🔍 Search...]    [👤 Doug E.  ▾]   │
├──────────────┬──────────────────────────────────────────────────────────────────────┤
│              │                                                                      │
│  SIDEBAR     │  ┌── DELEGATION DECAY ───────────────────────────────────────────┐  │
│  ─────────   │  │                                                               │  │
│  ▶ Dashboard │  │  ┌─────────────────────────────────────────────────────────┐  │  │
│  ● Decay 🔴3 │  │  │ 🔴  3 delegated items have missed their update cadence  │  │  │
│  ▶ My Items  │  │  │     Nudge assignees or review status to resolve.        │  │  │
│  ▶ Completed │  │  └─────────────────────────────────────────────────────────┘  │  │
│              │  │                                                               │  │
│              │  │  ┌─ DECAY TABLE ──────────────────────────────────────────┐  │  │
│              │  │  │ Title          Assignee   Cadence  Since Upd  Overdue   Age  Actions │
│              │  │  │ ─────────────────────────────────────────────────────────── │  │
│              │  │  │ New Carrier…   VP Log     5d       15d        +10d      21d  [Nudge][View] │
│              │  │  │ Q2 Capital…    CFO        7d       12d         +5d      30d  [Nudge][View] │
│              │  │  │ IBMi AS/400…   Ent Arch   7d        8d         +1d      90d  [Nudge][View] │
│              │  │  └────────────────────────────────────────────────────────────┘  │  │
│              │  └───────────────────────────────────────────────────────────────┘  │
│              │                                                                      │
└──────────────┴──────────────────────────────────────────────────────────────────────┘
```

**Empty state (when no items in decay):**

```
│              │  ┌── DELEGATION DECAY ───────────────────────────────────────────┐  │
│              │  │                                                               │  │
│              │  │            ✓                                                  │  │
│              │  │   All delegations are on cadence                              │  │
│              │  │   No missed updates — check back later.                       │  │
│              │  │                                                               │  │
│              │  └───────────────────────────────────────────────────────────────┘  │
```

#### Mobile (375px)

```
┌────────────────────────────┐
│ [←]  Delegation Decay      │
├────────────────────────────┤
│  🔴 3 items missed cadence │
│  Nudge or escalate.        │
│                            │
│  ─────────────────────     │
│  New Carrier Contract…     │
│  VP Logistics · 5d cadence │
│  Last: 15d ago · +10d over │
│  Age: 21d                  │
│  [Nudge]  [View]           │
│  ─────────────────────     │
│  Q2 Capital Budget…        │
│  CFO · 7d cadence          │
│  Last: 12d ago · +5d over  │
│  Age: 30d                  │
│  [Nudge]  [View]           │
│  ─────────────────────     │
│  IBMi AS/400 Decom…        │
│  Ent Arch · 7d cadence     │
│  Last: 8d ago · +1d over   │
│  Age: 90d                  │
│  [Nudge]  [View]           │
└────────────────────────────┘
```

---

### S-07 — Log Update Modal

#### Desktop

```
┌────────────────────────────────────────────────────────────┐
│  BACKDROP (dim)                                            │
│            ┌────────────────────────────────────┐          │
│            │  Log Update                  [✕]   │          │
│            │  Item: ERP Migration Ph 2          │          │
│            │  ────────────────────────────────  │          │
│            │                                    │          │
│            │  Update *                          │          │
│            │  ┌────────────────────────────┐   │          │
│            │  │                            │   │          │
│            │  │                            │   │          │
│            │  │                            │   │          │
│            │  └────────────────────────────┘   │          │
│            │  0 / 2000 characters (min: 10)    │          │
│            │                                    │          │
│            │  Also change status? (optional)    │          │
│            │  ┌──────────────────────────┐     │          │
│            │  │  No status change  ▾     │     │          │
│            │  └──────────────────────────┘     │          │
│            │  (dropdown shows valid next states │          │
│            │   same rules as S-04)              │          │
│            │                                    │          │
│            │       [Cancel]  [✓ Submit Update]  │          │
│            └────────────────────────────────────┘          │
└────────────────────────────────────────────────────────────┘
```

#### Mobile (375px)

```
┌────────────────────────────┐
│  Log Update         [✕]   │
│  ERP Migration Ph 2        │
│  ─────────────────────     │
│  Update *                  │
│  ┌──────────────────────┐  │
│  │                      │  │
│  │                      │  │
│  └──────────────────────┘  │
│  0 / 2000  (min 10)        │
│                            │
│  Change status? (optional) │
│  ┌──────────────────────┐  │
│  │ No change  ▾         │  │
│  └──────────────────────┘  │
│                            │
│  [Cancel]  [✓ Submit]      │
└────────────────────────────┘
```

---

## 4. Component Library

| Component | Reused In | Description |
|-----------|-----------|-------------|
| **AppHeader** | All screens | Logo, global search bar, user avatar + dropdown; `#F7FAFF` background |
| **SidebarNav** | S-01, S-06 | Left accordion; Dashboard, Decay (with badge), My Items, Completed; icon-only collapse mode |
| **KpiCard** | S-01 | Flat card (`#F3F9FF` bg) with large numeric value, label, optional click-through to filtered view; five variants matching risk categories |
| **FilterBar** | S-01, S-06 | Row of dropdown filters (Status, Priority, Assignee, Risk, Source) + free-text search; persisted in session |
| **WorkItemTable** | S-01 | Sortable table; rows have left-border aging band color; columns: Title, Status, Priority, Assignee, Age, Active Time, Last Update, Flags |
| **AgingBandBar** | S-01 rows, S-02 | Thin horizontal color bar (Green/Yellow/Orange/Red) conveying active time bucket |
| **StatusBadge** | S-01, S-02, S-06 | Pill badge with status label and status-mapped background color; clickable to open S-04 |
| **PriorityBadge** | S-01, S-02, S-03 | Pill badge: High=`#F44336`, Medium=`#FF9800`, Low=`#4CAF50` |
| **RiskFlagIcon** | S-01, S-06 | Color-coded icon cluster: 🔴 Blocked, 🟡 Decay, 🟠 Overdue Hold |
| **SlideOverPanel** | S-02 | Right-side panel that slides in over backdrop; 560px wide desktop, full-screen mobile |
| **AgingMetricGrid** | S-02 | 2×2 card grid: Total Age, Active Time, Hold Cycles, Time in Current Status |
| **UpdateLogEntry** | S-02 | Date + author + type chip + text block; newest first; system entries use muted style |
| **StatusChangeDropdown** | S-02, S-04, S-07 | Popover (desktop) / bottom sheet (mobile); grouped sections; only valid transitions shown |
| **PriorityChips** | S-03 | Segmented chip selector: High/Medium/Low; single-select; MEDIUM default |
| **AssigneePicker** | S-02, S-03 | Entra ID-backed search combobox; shows avatar + display name in results |
| **HoldReasonModal** | S-05 | Modal with textarea, char counter, validator, read-only context snapshot |
| **ContextSnapshot** | S-05 | Read-only tile showing: Status, Assignee, Priority, Timestamp at hold-set moment |
| **DecayTable** | S-06 | Table: Title, Assignee, Cadence, Days Since Update, Overdue By, Delegation Age; sortable by Overdue By |
| **NudgeButton** | S-06 | Accent-colored outlined button; logs system entry on click; optional custom message popover |
| **LogUpdateModal** | S-07 | Modal with update textarea, char counter, optional status change dropdown |
| **CharCounter** | S-05, S-07 | `n / max chars (min: x)` display below textarea; turns red approaching limit |
| **EmptyState** | S-06 | Centered icon + heading + sub-text when no items match current filter/view |
| **GlobalFab** | All screens | Floating `+` action button (mobile); triggers S-03 Quick Add from any screen |
| **Toast / Snackbar** | All screens | Dismissible notification sliding down from top; Success/Warning/Error/Info variants |

---

## 5. Interaction Notes

### 5.1 Status Transition Flow

```
User clicks Status badge (S-02 or S-01 row)
  └▶ S-04 Status Change Dropdown opens
       ├── If target = "On Hold"
       │     └▶ S-05 Hold Reason Modal opens
       │           ├── User enters reason (≥10 chars)
       │           ├── Confirm Hold button enables
       │           └── User confirms → status saved, clock paused, hold cycle +1
       ├── If target = "Completed" or "Cancelled"
       │     └▶ Inline closure note prompt appears below dropdown
       │           ├── User may enter optional note
       │           └── Confirm → status saved, clock stopped, closure note logged
       └── All other targets
             └▶ User selects → status saved immediately, clock rule applied
```

**Clock rules summary:**

| Status | Clock |
|--------|-------|
| New | Stopped (never starts) |
| Active | Running |
| Delegated | Running |
| Blocked | Running |
| Waiting | Paused |
| On Hold | Paused |
| Completed / Cancelled | Stopped |

---

### 5.2 Hold Flow

1. `On Hold` selected from S-04 → S-05 modal springs in  
2. Char counter shows `0 / 500 (min: 10)`; Confirm button disabled  
3. At 10 chars: Confirm Hold button enables (primary blue `#02519B`)  
4. Context snapshot captured at moment modal opens (status, assignee, priority, UTC timestamp)  
5. On confirm: prior status stored for auto-suggest on resume; hold cycle counter increments  
6. On resume: system auto-suggests prior working state; prior context snapshot displayed  

---

### 5.3 Nudge Interaction (S-06)

1. Executive clicks **[Nudge]** next to a decayed item  
2. Popover appears: pre-filled message "An update is needed on this item" with optional edit field  
3. Executive clicks Send Nudge  
4. System logs `Nudge Sent` entry in Update Log with timestamp + message  
5. In-app notification sent to assignee  
6. Nudge button shows brief "✓ Sent" confirmation state for 2 seconds, then reverts  
7. **Important:** Nudge does NOT reset the decay clock — only a genuine update log entry from the assignee resets it  

---

### 5.4 Update Log Behavior (S-02, S-07)

- Log entries appear newest first; no pagination on first 20 entries; "Load more" for entries 21+  
- Entry types have distinct visual treatment:
  - `User Update` — standard body text, author prominent  
  - `Status Change` — muted/secondary style with arrow icon `→`  
  - `System Event` (Hold, Nudge, Delegation) — italicized, system icon prefix  
  - `Closure Note` — bordered callout box at top of log  
- Delegation decay clock resets the moment any `User Update` entry is saved by the assignee  
- All entries are immutable — no edit/delete affordances shown  

---

### 5.5 Aging Bands

| Active Time | Color | Hex | Row treatment |
|-------------|-------|-----|---------------|
| < 14 days | Green | `#4CAF50` | Left border only |
| 14 – 29 days | Yellow | `#FF9800` left border | Left border, subtle yellow tint on row |
| 30 – 59 days | Orange | `#F0682E` | Left border, subtle orange tint |
| ≥ 60 days | Red | `#F44336` | Left border, subtle red tint, bold title |

- Color used with text labels — never color alone (WCAG NFR-06)  
- AgingBandBar component in S-02 shows filled progress-style bar with text: "Aging band: RED — 58 active days"  

---

### 5.6 Quick Add — Spring Animation (S-03)

- Desktop: modal slides down from top with spring easing (overshoot ~4px, settles 200ms)  
- Mobile: bottom sheet springs up from bottom with same easing  
- Backdrop fades in behind modal at 0.3 opacity, black  
- Dismissible by clicking backdrop or pressing Escape  
- Cadence field only appears / is required when Assignee is set  

---

## 6. Accessibility Considerations

### 6.1 Contrast

| Element | Foreground | Background | Ratio | Status |
|---------|-----------|------------|-------|--------|
| Body text | `#35353A` | `#F6F6F6` | 8.5:1 | ✅ Pass AA |
| Primary button | `#FFFFFF` | `#02519B` | 7.4:1 | ✅ Pass AA |
| Status badge — Blocked | `#FFFFFF` | `#F44336` | 4.7:1 | ✅ Pass AA |
| Status badge — New | `#FFFFFF` | `#607D8B` | 4.8:1 | ✅ Pass AA |
| Aging band Red row tint | `#35353A` | `#FFF1F0` | 6.2:1 | ✅ Pass AA |
| Accent orange on white | `#F0682E` | `#FFFFFF` | 3.2:1 | ⚠ Fail AA — use as accent/hover only, never for text |

> **Action:** Accent orange (`#F0682E`) must never be used as foreground text color on white. Restrict to button hover background, interactive borders, and iconography only.

### 6.2 Keyboard Navigation

- **Tab order:** Header → Sidebar → Filter Bar → Table rows → KPI cards  
- All interactive elements reachable via Tab; destructive actions (Delete) require two key interactions  
- Modal (S-03, S-05, S-07): focus traps inside modal while open; Escape closes without submitting; focus returns to trigger element on close  
- Slide-over (S-02): opens with focus set to panel heading; Tab cycles through panel controls; Escape closes panel  
- StatusChangeDropdown (S-04): Arrow keys navigate options; Enter selects; Escape cancels  

### 6.3 Screen Reader / ARIA

- KPI cards: `role="region"` with `aria-label="Risk Summary: Total Open 11"`  
- Status badges: status text readable — no color-only representation; include `aria-label="Status: Blocked"`  
- Aging band rows: `aria-label="Aging: Red — 58 active days"` on the band indicator  
- Modal dialogs: `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to modal title  
- Update log entries: `role="log"` on the container; entries announced as they are added (live region for new saves)  
- Char counter: `aria-live="polite"` on counter span so screen readers announce remaining characters  
- Nudge button: `aria-label="Nudge VP Logistics for New Carrier Contract"` (contextual per row)  

### 6.4 Touch Targets (Mobile)

- All interactive elements ≥ 44×44px touch target (WCAG 2.5.5)  
- [Nudge] and [View] buttons in decay table have minimum 44px height with adequate horizontal padding  
- Bottom sheet drag handle (S-03 mobile) is full-width touch region, not just the visual pill  

### 6.5 Color-Independent Information

Per NFR-06, **every indicator that uses color also uses:**
- Status: text label in badge ("BLOCKED", not just red)  
- Aging band: text label ("Red — 58 days") on AgingBandBar; row tint is supplemental only  
- Risk flags: icon + color (🔴, 🟡, 🟠) — icon shape differentiates, not just color  
- Decay table: "Overdue By +10d" text — not just orange row highlight  

### 6.6 Reduced Motion

- Spring animation on Quick Add modal: respects `prefers-reduced-motion` — falls back to instant appear/disappear  
- Slide-over animation: same fallback  

---

## 7. Open Design Questions

| # | Question | Impact | Needed From |
|---|----------|--------|-------------|
| OQ-01 | **Sidebar collapse behavior on mobile:** Should the sidebar be a hamburger-triggered drawer, or should mobile use a bottom tab bar (Dashboard / Decay / My Items)? Bottom tab bar has better thumb reach but changes desktop↔mobile navigation mental model. | Navigation consistency | Product Owner |
| OQ-02 | **KPI card click-through behavior:** Should clicking a KPI card (e.g., "Blocked: 1") filter the Work Item Table in place, or navigate to a dedicated filtered view page? In-place filtering preserves context; separate page is bookmark-friendly. | Dashboard layout | Product Owner |
| OQ-03 | **Status Change Dropdown placement:** Inline popover anchored to the badge vs. always-open panel section in the slide-over. Inline keeps interaction fast; panel section is more discoverable for new users. | S-02 / S-04 experience | Product Owner |
| OQ-04 | **Nudge custom message:** Is the optional custom message on Nudge a full-screen text field, or an inline editable chip? Low text = inline chip. >2 sentences = mini modal expansion. Recommend inline chip with expand affordance. | S-06 interaction | Designer preference → confirm |
| OQ-05 | **Closure note on Completed / Cancelled:** Spec says "optional but encouraged." Should the UI show a brief nudge message ("Add a note — it helps future you") before the no-thanks dismiss? | S-04 UX polish | Product Owner |
| OQ-06 | **"My Items" view for Delegate persona:** The sidebar shows "My Items" but no wireframe was scoped for this prototype. P-02 Delegate needs a filtered view of their assigned items with Log Update as primary CTA. Should this reuse the Dashboard layout with a baked-in Assignee=me filter, or have a distinct simpler layout? | Delegate UX (P-02) | Product Owner |
| OQ-07 | **Completed / Cancelled items view:** Items 13 and 14 (seed data) are closed. Where does a user browse closed items — a dedicated "Completed" sidebar link, a Dashboard toggle ("Show closed"), or both? | Information architecture | Product Owner |
| OQ-08 | **Hold resume auto-suggest:** When resuming from On Hold, the prior working state is auto-suggested. Should this pre-select the dropdown (user just confirms), or should it highlight it as the recommended choice while leaving the dropdown at its default state? | S-04 / resume UX | Designer + Developer |
| OQ-09 | **Delegation Decay — Overdue By sorting:** When an item crosses from 0 to 1 day overdue, should it appear immediately in the Decay view, or is there a 1-hour grace period buffer to prevent flicker during batch updates? | FR-17 / data freshness | Architect + Developer |
| OQ-10 | **Session filter persistence:** NFR spec says "dashboard state persists across sessions (last used filter set is remembered)." Should this be localStorage (simple, no server) or user preference saved server-side (synced across devices)? | NFR-08 / architecture | Architect |

---

*End of PROTOTYPE.md*
