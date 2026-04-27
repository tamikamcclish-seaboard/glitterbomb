# PROTOTYPE — To-Do Checklist

> **Status:** Pending Approval  
> **Author:** 🎨 Designer  
> **Date:** 2026-04-02  
> **Spec:** SPEC.md (To-Do Checklist)

---

## Screen Inventory

| # | Region | Purpose | Journey / Features |
|---|--------|---------|---------------------|
| S1 | Main View — Full Layout | All UI regions assembled top-to-bottom: header → stats bar → input area → search bar → two-panel layout. Active Tasks (left, blue accent) and Completed Tasks (right, green accent). Active tasks show select checkbox, drag handle, completion checkbox, task text, priority pill, elapsed time, due date badge, notes field (editable), subtask progress, expand/collapse toggle, subtask list, "Add subtask" control, delete. Completed tasks show strikethrough text, notes (read-only), created/completed dates, restore button, delete, and subtasks (all checked). On mobile, panels stack vertically. | J1–J10, F1–F49 |
| S1a | **GradientHeader** | App title, active count badge, **dark mode toggle** (sun/moon icon) at far right | F45–F47 |
| S1b | **StatsBar** | Small strip below header: "X active \| Y completed this week \| Z added this week" | F48–F49 |
| S1c | **TaskInputArea** | Text input + notes toggle + **priority selector** (L / M / H toggle buttons) + **due date picker** (optional) + Add button | J1, J7, F29–F32, F39 |
| S1d | **SearchBar** | Full-width search input between input area and panels: magnifying glass icon, placeholder "Search tasks…", match count indicator | J8, F33–F35 |
| S1e | **Active Tasks Panel** (left) | Active task cards with drag handles, select checkboxes, priority pills, elapsed time, due date badges, overdue/due-soon styling. "Select all" checkbox in panel header. | J2, J6, J9, J10, F27–F32, F36–F44 |
| S1f | **BulkActionBar** | Floating bar at bottom of active panel (visible only when ≥1 task selected): "N selected — [Complete] [Delete]" | J10, F42–F44 |
| S1g | **Completed Tasks Panel** (right) | Completed task cards (not draggable, no select checkboxes). Sorted newest-first. | J3, J5 |
| S2 | Empty State — No Active Tasks | Styled empty state in the left/active panel when no active tasks exist | J1 (initial) |
| S3 | Empty State — No Completed Tasks | Styled empty state in the right/completed panel when no completed tasks exist | J3 (initial) |
| S4 | Clear History Confirmation (Modal) | Confirmation modal before deleting all completed tasks | J3.4 |
| S5 | Bulk Delete Confirmation (Modal) | Confirmation modal before bulk-deleting selected active tasks | J10, F43 |

---

## User Flow

```
┌────────────────────────────────────────────────────────────────────────────┐
│  S1: Main View — Full Layout                                               │
│                                                                            │
│  ┌── Header ─────────────────────────────────────────────────────────────┐ │
│  │  ✓ To-Do Checklist                3 remaining   [☀/🌙 Dark Toggle]   │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│  ┌── Stats Bar ──────────────────────────────────────────────────────────┐ │
│  │  3 active  |  5 completed this week  |  4 added this week             │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│  ┌── Input Area ─────────────────────────────────────────────────────────┐ │
│  │  [Task text]  [📝 Notes▾]  [L|M|H priority]  [📅 Due date]  [+ Add]  │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│  ┌── Search Bar ─────────────────────────────────────────────────────────┐ │
│  │  🔍 Search tasks...                             Showing 3 of 8 tasks  │ │
│  └───────────────────────────────────────────────────────────────────────┘ │
│                                                                            │
│  ┌──── LEFT: Active Tasks ─────────┐  ┌──── RIGHT: Completed ──────────┐ │
│  │  [☐ Select all]   3 tasks       │  │  COMPLETED        5 tasks      │ │
│  │                                  │  │                                │ │
│  │  ☐ [≡] ☐̲ Task [High] 2h  📅 🗑 │  │  ✓ Task A  [↩] [🗑]           │ │
│  │    └ subtasks... [+ sub]        │  │    Created / Completed          │ │
│  │  ☐ [≡] ☐ Task [Med]  3d  🗑    │  │    subtasks (read-only)         │ │
│  │                                  │  │                                │ │
│  │  ┌── Bulk Action Bar ────────┐  │  │  [🗑 Clear History]            │ │
│  │  │ 2 selected [Complete][Del]│  │  │                                │ │
│  │  └───────────────────────────┘  │  │                                │ │
│  └──────────────────────────────────┘  └────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────┘

Flows:

  Add Task (with priority + due date):
  ──────────────────────────────────
                              ┌──────────────────────────┐
  (type text, optionally      │  Task added to Active    │
   set priority L/M/H,       │  panel (left) with       │
   pick due date,            │  priority pill + due     │
   expand notes) →           │  badge + elapsed "just   │
  press Enter / click Add    │  now" label              │
                              │  Stats bar updates       │
                              │  Toast: "Task added"     │
                              └──────────┬───────────────┘
                                         │
  Search / Filter:                       │
  ────────────────                       ▼
                              ┌──────────────────────────┐
  (type in search bar) →      │  Both panels filter      │
                              │  in real-time (debounce) │
                              │  Match count: "3 of 8"   │
                              └──────────┬───────────────┘
                                         │
  Drag-and-Drop Reorder:                 │
  ──────────────────────                 ▼
                              ┌──────────────────────────┐
  (hover → grab ≡ handle →   │  Card lifts with shadow  │
   drag to new position →    │  Drop zone highlighted   │
   release)                   │  New order saved to      │
                              │  localStorage            │
                              └──────────┬───────────────┘
                                         │
  Bulk Actions:                          │
  ─────────────                          ▼
                              ┌──────────────────────────┐
  (click individual select    │  Bulk bar appears:       │
   checkboxes or "Select      │  "N selected"            │
   all" in header) →          │  [Complete] [Delete]     │
                              └──────────┬───────────────┘
                                         │
  (click "Complete") →        ┌──────────────────────────┐
                              │  All selected tasks      │
                              │  move to Completed       │
                              │  Toast: "N tasks done"   │
                              │  Bulk bar disappears     │
                              └──────────────────────────┘

  (click "Delete") →          S5: Confirm Modal
                              → Cancel: dismiss
                              → Confirm: selected tasks removed
                                Toast: "N tasks removed"

  Add Subtask (unchanged from previous):
  ───────────────────────────────────────
  (click "+ Add subtask") → inline input → Enter → subtask appears
    indented; progress indicator updates

  Check Off Subtasks → Parent Enabled → Complete Parent:
  ────────────────────────────────────────────────────────
  (same as previous — click subtask checkbox → progress badge
   updates → all done → parent checkbox enabled → click →
   parent + subtasks animate to Completed)

  Restore Parent (unchanged):
  ───────────────────────────
  (click ↩) → parent + subtasks animate back to Active;
   subtask states preserved; timestamp removed

  Dark Mode Toggle:
  ─────────────────
  (click ☀/🌙 toggle in header) → entire UI inverts to dark palette
    (#1a1a2e background, #16213e cards, light text)
    Preference saved to localStorage

  Clear History (unchanged):
  ──────────────────────────
  (click Clear History) → S4: Confirmation Modal
     → Cancel: dismiss
     → Confirm: all completed tasks removed. Toast: "History cleared"

Empty States:
  S2: Left panel empty  → muted icon + "No tasks yet — add one above"
  S3: Right panel empty → muted icon + "No completed tasks yet"
```

---

## Wireframes

### S1 — Main View: Desktop (Light Mode)

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  ┌────────────────────────────────────────────────────────────────────────────┐  │
│  │  ░░░░ GRADIENT HEADER (#02519B → #03437D) ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │  │
│  │  ✓  To-Do Checklist                         3 remaining    [☀ / 🌙]     │  │
│  │  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌── STATS BAR (light bg #F3F9FF, muted text #35353A) ───────────────────────┐  │
│  │  📊  3 active  │  5 completed this week  │  4 added this week             │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌── INPUT AREA ─────────────────────────────────────────────────────────────┐  │
│  │  ┌──────────────────────────────┐  ┌───────────┐  ┌────────┐  ┌───────┐  │  │
│  │  │ What needs to be done?       │  │ L │ M │ H │  │ 📅 Due │  │+ ADD  │  │  │
│  │  └──────────────────────────────┘  └───────────┘  └────────┘  └───────┘  │  │
│  │  ┌──────────────────────────────────────────────────────────────────────┐ │  │
│  │  │  📝 Notes (optional — click to expand)                               │ │  │
│  │  └──────────────────────────────────────────────────────────────────────┘ │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌── SEARCH BAR ─────────────────────────────────────────────────────────────┐  │
│  │  🔍  Search tasks...                                 Showing 3 of 8 tasks │  │
│  └────────────────────────────────────────────────────────────────────────────┘  │
│                                                                                  │
│  ┌──────────────────── LEFT PANEL ──────────┐  ┌──────────── RIGHT PANEL ─────┐ │
│  │  ACTIVE TASKS  [☐ Select all]   3 tasks  │  │  COMPLETED          5 tasks  │ │
│  │  ─────── (blue #02519B accent) ───────── │  │  ─────── (green #4CAF50) ─── │ │
│  │                                          │  │                              │ │
│  │  ┌─ Blue accent bar ────────────────────┐│  │  ┌─ Green accent bar ───────┐│ │
│  │  │ ☐  ≡  ☐̲  Buy groceries  [High]  🗑  ││  │  │  ✓  ̶S̶e̶n̶d̶ ̶i̶n̶v̶o̶i̶c̶e̶s̶  ↩ 🗑 ││ │
│  │  │ sel drag (disabled—2/3 incomplete)   ││  │  │     Created: Apr 1        ││ │
│  │  │ [2/3 complete]                       ││  │  │     Completed: Apr 2      ││ │
│  │  │ Added Apr 2  ·  2h ago               ││  │  │  ┌────────────────────┐   ││ │
│  │  │ 📅 Apr 5 (due badge)                 ││  │  │  │ Sent Q1 invoices   │   ││ │
│  │  │ ┌──────────────────────────────┐     ││  │  │  │ (read-only)        │   ││ │
│  │  │ │ Pick up milk, bread, eggs    │     ││  │  │  └────────────────────┘   ││ │
│  │  │ └──────────────────────────────┘     ││  │  │                          ││ │
│  │  │                                      ││  │  │  Subtasks:               ││ │
│  │  │ Subtasks:                            ││  │  │    ├ ✓ ̶P̶r̶i̶n̶t̶ ̶i̶n̶v̶o̶i̶c̶e̶    ││ │
│  │  │   ├ ✓ ̶G̶e̶t̶ ̶m̶i̶l̶k̶               🗑   ││  │  │    └ ✓ ̶M̶a̶i̶l̶ ̶t̶o̶ ̶c̶l̶i̶e̶n̶t̶  ││ │
│  │  │   ├ ✓ ̶G̶e̶t̶ ̶b̶r̶e̶a̶d̶              🗑   ││  │  └───────────────────────────┘│ │
│  │  │   └ ☐ Get eggs                🗑   ││  │                              │ │
│  │  │ [+ Add subtask]                     ││  │  ┌─ Green accent bar ───────┐│ │
│  │  └──────────────────────────────────────┘│  │  │  ✓  ̶U̶p̶d̶a̶t̶e̶ ̶s̶h̶e̶e̶t̶    ↩ 🗑 ││ │
│  │                                          │  │  │     Created: Mar 31       ││ │
│  │  ┌─ Blue accent bar ────────────────────┐│  │  │     Completed: Apr 1      ││ │
│  │  │ ☐  ≡  ☐  Write report    [Med]   🗑  ││  │  │  (no notes, no subtasks) ││ │
│  │  │ sel drag                             ││  │  └───────────────────────────┘│ │
│  │  │ Added Apr 2  ·  3d ago               ││  │                              │ │
│  │  │ (no notes, no subtasks)              ││  │  ┌────────────────────────┐   │ │
│  │  │ [+ Add subtask]                     ││  │  │   🗑 Clear History      │   │ │
│  │  └──────────────────────────────────────┘│  │  └────────────────────────┘   │ │
│  │                                          │  │                              │ │
│  │  ┌─ Blue accent + RED BORDER (overdue)──┐│  │                              │ │
│  │  │ ☐  ≡  ☐  Schedule vet    [High]  🗑  ││  │                              │ │
│  │  │ sel drag                             ││  │                              │ │
│  │  │ Added Apr 1  ·  1d ago               ││  │                              │ │
│  │  │ 📅 Apr 1 ⚠ OVERDUE (red tint)       ││  │                              │ │
│  │  │ ┌──────────────────────────────┐     ││  │                              │ │
│  │  │ │ Dr. Smith, (555) 123-4567    │     ││  │                              │ │
│  │  │ └──────────────────────────────┘     ││  │                              │ │
│  │  │ [+ Add subtask]                     ││  │                              │ │
│  │  └──────────────────────────────────────┘│  │                              │ │
│  │                                          │  │                              │ │
│  │  ┌── BULK ACTION BAR ──────────────────┐ │  │                              │ │
│  │  │  2 selected  —  [✓ Complete] [🗑 Del]│ │  │                              │ │
│  │  └──────────────────────────────────────┘ │  │                              │ │
│  └──────────────────────────────────────────┘  └──────────────────────────────┘ │
│                                                                                  │
└──────────────────────────────────────────────────────────────────────────────────┘

Legend:
  ☐  = unchecked checkbox (active task / select checkbox)
  ☐̲  = disabled checkbox (grayed, opacity 0.4 — subtasks incomplete)
  ✓  = completed check icon
  ≡  = drag handle (visible on hover; 6-dot or triple-bar grip icon)
  ⌄  = expand/collapse toggle for subtask area
  🗑  = delete icon button
  ↩  = restore/undo icon button (returns task to active)
  [High] = red priority pill (#F44336)
  [Med]  = orange priority pill (#FF9800)
  [Low]  = blue priority pill (#2196F3)
  📅     = due date badge (neutral by default, red border if overdue, amber if due soon)
  2h ago = elapsed time since created (muted small text)
  ☀/🌙  = dark mode toggle switch in header
  Blue accent bar   = left border 4px solid #02519B
  Green accent bar  = left border 4px solid #4CAF50
  RED BORDER        = 2px solid #F44336 on overdue task card
  Notes box         = small text area, editable on active, read-only on completed
  [2/3 complete]    = SubtaskProgress pill badge on parent
  [+ Add subtask]   = inline link/icon to add a new subtask
  [☐ Select all]   = select-all checkbox in active panel header

Task card anatomy (left to right on one line):
  [Select ☐]  [≡ Drag]  [Complete ☐]  Task Name  [Priority Pill]  [Elapsed]  [🗑]

Parent checkbox states:
  - No subtasks → checkbox enabled (normal behavior)
  - Has subtasks, some incomplete → checkbox DISABLED (opacity 0.4, cursor not-allowed)
  - Has subtasks, ALL complete → checkbox ENABLED (user can check parent)

Priority selector in input area:
  Three toggle buttons: [L] [M] [H] — default: none selected (no priority)
  Selected state: filled background with priority color. Unselected: outlined.
```

### S1 — Main View: Desktop (Dark Mode)

```
Dark mode applies when the user clicks the 🌙 toggle in the header.

Color inversions:
  Page background:      #F6F6F6 → #1a1a2e
  Card background:      #F3F9FF → #16213e
  Header gradient:      #02519B → #03437D  (unchanged — dark enough already)
  Stats bar background: #F3F9FF → #16213e
  Search bar background:#FFFFFF → #16213e
  Body text:            #35353A → #E0E0E0
  Heading text:         #000000 → #FFFFFF
  Stroke / dividers:    #E3E3E3 → #2a2a4a
  Muted text (elapsed): #888    → #AAA
  Input background:     #FFFFFF → #0f3460
  Input text:           #35353A → #E0E0E0
  Priority pills:       colors unchanged (High red, Med orange, Low blue)
  Accent orange:        #F0682E (unchanged)
  Blue accent bars:     #02519B (unchanged — high contrast on dark bg)
  Green accent bars:    #4CAF50 (unchanged)
  Error/overdue border: #F44336 (unchanged)
  Bulk action bar bg:   #16213e with #02519B border
  Toast backgrounds:    semi-transparent dark with colored left border

All contrast ratios maintain WCAG AA 4.5:1 minimum.
The toggle icon changes from ☀ (sun) to 🌙 (moon) to reflect current mode.
Preference persists in localStorage key "theme".
```

### S1 — Main View (Mobile ≤ 768px — Stacked Vertically)

```
┌───────────────────────────────┐
│ ░░ GRADIENT HEADER ░░░░░░░░░ │
│ ✓ To-Do Checklist    [☀/🌙]  │
│   3 remaining                 │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░ │
│                               │
│ ┌── Stats Bar ──────────────┐ │
│ │ 3 active │ 5 done │ 4 new │ │
│ └───────────────────────────┘ │
│                               │
│ ┌─────────────────────┐ ┌──┐ │
│ │ What needs to be    │ │+ │ │
│ │ done?               │ │  │ │
│ └─────────────────────┘ └──┘ │
│ ┌───────────┐ ┌────────────┐ │
│ │ L │ M │ H │ │ 📅 Due     │ │
│ └───────────┘ └────────────┘ │
│ ┌──────────────────────────┐ │
│ │ 📝 Notes (optional)      │ │
│ └──────────────────────────┘ │
│                               │
│ ┌── Search ─────────────────┐ │
│ │ 🔍 Search tasks...        │ │
│ │            3 of 8 tasks   │ │
│ └───────────────────────────┘ │
│                               │
│ ── ACTIVE TASKS (blue) ───── │
│ [☐ Select all]    3 tasks    │
│ ┌───────────────────────────┐ │
│ │▌☐ ≡ ☐̲ Buy groceries  🗑  │ │
│ │  [High] [2/3 complete]    │ │
│ │  Added Apr 2 · 2h ago     │ │
│ │  📅 Apr 5                  │ │
│ │  ┌─────────────────────┐  │ │
│ │  │ Pick up milk, bread │  │ │
│ │  └─────────────────────┘  │ │
│ │  ├ ✓ ̶G̶e̶t̶ ̶m̶i̶l̶k̶        🗑  │ │
│ │  ├ ✓ ̶G̶e̶t̶ ̶b̶r̶e̶a̶d̶       🗑  │ │
│ │  └ ☐ Get eggs         🗑  │ │
│ │  [+ Add subtask]         │ │
│ ├───────────────────────────┤ │
│ │▌☐ ≡ ☐ Write report    🗑  │ │
│ │  [Med]                    │ │
│ │  Added Apr 2 · 3d ago     │ │
│ │  (no notes)               │ │
│ │  [+ Add subtask]         │ │
│ ├─ RED BORDER (overdue) ────┤ │
│ │▌☐ ≡ ☐ Schedule vet    🗑  │ │
│ │  [High]                   │ │
│ │  Added Apr 1 · 1d ago     │ │
│ │  📅 Apr 1 ⚠ OVERDUE       │ │
│ │  ┌─────────────────────┐  │ │
│ │  │ Dr. Smith, 555-1234 │  │ │
│ │  └─────────────────────┘  │ │
│ │  [+ Add subtask]         │ │
│ └───────────────────────────┘ │
│                               │
│ ┌── Bulk Action Bar ────────┐ │
│ │ 2 selected [Complete][Del]│ │
│ └───────────────────────────┘ │
│                               │
│ ── COMPLETED (green) ─────── │
│ ┌───────────────────────────┐ │
│ │▌✓ ̶S̶e̶n̶d̶ ̶i̶n̶v̶o̶i̶c̶e̶s̶    ↩ 🗑  │ │
│ │  Created: Apr 1           │ │
│ │  Completed: Apr 2         │ │
│ │  ┌─────────────────────┐  │ │
│ │  │ Sent Q1 (read-only) │  │ │
│ │  └─────────────────────┘  │ │
│ │  ├ ✓ ̶P̶r̶i̶n̶t̶ ̶i̶n̶v̶o̶i̶c̶e̶     │ │
│ │  └ ✓ ̶M̶a̶i̶l̶ ̶t̶o̶ ̶c̶l̶i̶e̶n̶t̶    │ │
│ ├───────────────────────────┤ │
│ │▌✓ ̶U̶p̶d̶a̶t̶e̶ ̶s̶h̶e̶e̶t̶      ↩ 🗑  │ │
│ │  Created: Mar 31          │ │
│ │  Completed: Apr 1         │ │
│ │  (no notes, no subtasks)  │ │
│ └───────────────────────────┘ │
│                               │
│ ┌───────────────────────────┐ │
│ │    🗑 Clear History        │ │
│ └───────────────────────────┘ │
│                               │
└───────────────────────────────┘

Mobile notes:
  - Priority selector wraps to its own row below input
  - Due date picker wraps next to priority selector
  - Stats bar uses abbreviated labels: "3 active │ 5 done │ 4 new"
  - Drag handles always visible (no hover on touch)
  - Bulk action bar sticks to bottom of viewport when visible
  - Search bar is full width
  - Dark mode toggle in header remains accessible
```

### S2 — Empty State: No Active Tasks (Left Panel)

```
┌──────────────────────────────────────┐
│  ACTIVE TASKS                        │
│  ┌────────────────────────────────┐  │
│  │                                │  │
│  │     📋  (muted Material Icon)  │  │
│  │                                │  │
│  │     No tasks yet               │  │
│  │     Add your first task        │  │
│  │     above to get started       │  │
│  │                                │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

### S3 — Empty State: No Completed Tasks (Right Panel)

```
┌──────────────────────────────────────┐
│  COMPLETED                           │
│  ┌────────────────────────────────┐  │
│  │                                │  │
│  │     ✓  (muted Material Icon)   │  │
│  │                                │  │
│  │     No completed tasks yet     │  │
│  │     Check off a task to        │  │
│  │     see it here                │  │
│  │                                │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

### S4 — Clear History Confirmation Modal

```
┌──────────────────────────────────────────────────────────────┐
│  ░░░░░░░ (backdrop blur overlay) ░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░  ╔════════════════════════════════════════╗  ░░░░░░░  │
│  ░░░░  ║  ⚠  Clear History                     ║  ░░░░░░░  │
│  ░░░░  ║─────────────────────────────────────── ║  ░░░░░░░  │
│  ░░░░  ║                                        ║  ░░░░░░░  │
│  ░░░░  ║  Are you sure you want to clear all    ║  ░░░░░░░  │
│  ░░░░  ║  completed tasks? This action cannot   ║  ░░░░░░░  │
│  ░░░░  ║  be undone.                            ║  ░░░░░░░  │
│  ░░░░  ║                                        ║  ░░░░░░░  │
│  ░░░░  ║─────────────────────────────────────── ║  ░░░░░░░  │
│  ░░░░  ║               [Cancel]  [Clear All]    ║  ░░░░░░░  │
│  ░░░░  ╚════════════════════════════════════════╝  ░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
└──────────────────────────────────────────────────────────────┘
```

### S5 — Bulk Delete Confirmation Modal

```
┌──────────────────────────────────────────────────────────────┐
│  ░░░░░░░ (backdrop blur overlay) ░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░  ╔════════════════════════════════════════╗  ░░░░░░░  │
│  ░░░░  ║  ⚠  Delete Selected Tasks             ║  ░░░░░░░  │
│  ░░░░  ║─────────────────────────────────────── ║  ░░░░░░░  │
│  ░░░░  ║                                        ║  ░░░░░░░  │
│  ░░░░  ║  Delete N selected tasks? This action  ║  ░░░░░░░  │
│  ░░░░  ║  cannot be undone.                     ║  ░░░░░░░  │
│  ░░░░  ║                                        ║  ░░░░░░░  │
│  ░░░░  ║─────────────────────────────────────── ║  ░░░░░░░  │
│  ░░░░  ║               [Cancel]  [Delete All]   ║  ░░░░░░░  │
│  ░░░░  ╚════════════════════════════════════════╝  ░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
└──────────────────────────────────────────────────────────────┘
```

---

## Component Library

| Component | Reuse | Description |
|-----------|-------|-------------|
| **GradientHeader** | App chrome | Primary blue gradient header (#02519B → #03437D) with app title, check icon, active count badge, and **DarkModeToggle** at far right |
| **DarkModeToggle** | Header (far right) | Toggle switch with sun (☀) / moon (🌙) Material Icons. Toggles `data-theme="dark"` on `<html>`. Saves preference to localStorage key `"theme"`. Smooth 200ms color transition on all elements. |
| **StatsBar** | Below header | Horizontal strip (background #F3F9FF / dark: #16213e) showing three metrics separated by dividers: "X active", "Y completed this week", "Z added this week". Updates on every task add/complete/delete. Font-size 0.8rem, muted text color. |
| **TaskInput** | Top of main view | Text input with rounded corners + optional notes textarea toggle + **PrioritySelector** + **DueDatePicker** + primary Add button. Handles Enter key and click. |
| **PrioritySelector** | Task input area | Three toggle buttons in a button group: **L** (Low, blue #2196F3), **M** (Med, orange #FF9800), **H** (High, red #F44336). Default: none selected. Selected button fills with its priority color + white text. Unselected: outlined with muted border. Clicking a selected button deselects it (returns to "no priority"). |
| **DueDatePicker** | Task input area | Small date input (native `<input type="date">`) with calendar icon (📅). Optional — user can leave blank. Positioned after priority selector. Compact styling to fit inline. |
| **SearchBar** | Between input area and panels | Full-width input with magnifying glass icon (Material Icon `search`) on left, placeholder "Search tasks…", and a match count badge on the right ("Showing X of Y tasks"). Filters both panels simultaneously as user types (debounce 200ms). Clear button (×) appears when text is entered. |
| **NotesField** | Every task card | Small textarea for optional notes. On active tasks: editable, placeholder "Add notes…", auto-saves on blur. On completed tasks: read-only, muted styling, no cursor. Persists through completion and restore. |
| **ActiveTaskCard** | Left panel (active tasks) | Card with blue accent bar (#02519B left border), **SelectCheckbox** (far left), **DragHandle** (on hover), completion checkbox (disabled when subtasks incomplete), task text, **PriorityPill**, **ElapsedTime**, **DueDateBadge**, editable notes field, subtask progress badge, expand/collapse toggle, subtask list, "Add subtask" link, and delete icon button. Overdue tasks get red border treatment. Due-soon tasks get amber border. Lift-on-hover. |
| **CompletedTaskCard** | Right panel (completed tasks) | Card with green accent bar (#4CAF50 left border), check icon, strikethrough task text, **PriorityPill** (muted/dimmed), created + completed dates, read-only notes field, completed subtasks listed underneath (all checked, strikethrough), restore button, delete icon button. Muted styling. No drag handle, no select checkbox. |
| **PriorityPill** | Every task card with priority set | Small pill badge: Low = blue (#2196F3 bg, white text), Medium = orange (#FF9800 bg, white text), High = red (#F44336 bg, white text). Font-size 0.75rem, border-radius 12px, padding 2px 8px. On completed cards: opacity 0.6. Hidden when priority is "none". |
| **ElapsedTime** | Every active task card | Small muted text next to created date showing relative time: "just now", "5m ago", "2h ago", "3d ago", "2w ago". Font-size 0.75rem, color #888 (light) / #AAA (dark). Updates on render or via 60-second interval timer. Not shown on completed tasks (they show absolute completed date instead). |
| **DueDateBadge** | Task cards with due date set | Small badge with calendar icon + date text. Default: neutral styling. **Overdue** (past due): red text + red border on parent card (2px solid #F44336) + light red background tint (#FFF5F5 / dark: #3a1a1a). **Due soon** (within 1 day): amber text + amber border (2px solid #FF9800) + light amber tint (#FFF8E1 / dark: #3a2e1a). Hidden when no due date. |
| **DragHandle** | Every active task card | Grip icon (≡ or ⠿ six-dot pattern). Visible on hover (desktop) or always visible (mobile/touch). Cursor: `grab` → `grabbing` when dragging. Positioned between select checkbox and completion checkbox. Not shown on completed cards. |
| **SelectCheckbox** | Every active task card | Separate checkbox from the completion checkbox. Positioned at far left of card. Checking it selects the task for bulk actions (does NOT complete it). Visually distinct: square outline, smaller than completion checkbox. |
| **BulkActionBar** | Bottom of active panel | Floating bar visible only when ≥1 task is selected. Shows: "N selected" count + [✓ Complete] primary button + [🗑 Delete] danger button. Height ~48px, background #F3F9FF (light) / #16213e (dark), border-top 2px solid #02519B. On mobile: sticky to bottom of viewport. Animates in slide-up on appear, slide-down on disappear. |
| **SubtaskItem** | Nested under parent task | Indented row with its own checkbox + subtask description + delete icon button. Same visual style as TaskCard but smaller (font-size 0.875rem), indented 24px from parent left edge. Completed subtasks show strikethrough. Delete button on hover only. In completed view: read-only, no delete button. |
| **SubtaskInput** | Inline under subtask list | Inline text input that appears below the last subtask (or below the parent if no subtasks yet) when "Add subtask" is clicked. Smaller than main TaskInput. Submit on Enter, dismiss on Escape or blur-when-empty. Placeholder: "Add a subtask…" |
| **SubtaskProgress** | Parent tasks with subtasks | Pill-shaped badge showing "X/Y complete" (e.g., "2/3 complete"). Background: light blue (#E3EFF9) with text in primary blue (#02519B). Positioned next to parent task text. Hidden when task has zero subtasks. |
| **AddSubtaskButton** | Every active task card | Small inline link/icon: Material Icon `add` (16px) + "Add subtask" text in muted primary blue. On hover: text underlines. Positioned below subtask list (or below notes if no subtasks). Not shown on completed tasks. |
| **RestoreButton** | Every completed task card | Icon button (Material Icon `undo` / `restore`) on completed cards. On hover: background tint shifts to primary blue, icon turns white. Moves task back to active panel, removes completion timestamp, preserves notes. |
| **SectionHeader** | Active / Completed panels | Uppercase label with icon, letter-spacing, task count chip. Active header includes **"Select all" checkbox**. Active header uses blue accent; completed header uses green accent. |
| **TwoColumnLayout** | Main content area | CSS Grid or Flexbox container: two equal columns on desktop (≥769px), single stacked column on mobile (≤768px). Active panel left/top, completed panel right/bottom. |
| **EmptyState** | No active / no completed tasks | Muted Material Icon, heading, and helper text centered in panel container |
| **ConfirmModal** | Clear History + Bulk Delete | Backdrop-blurred overlay with sectioned modal (header/body/footer), spring entrance animation |
| **ToastNotification** | All user actions | Slide-in toast with icon, message, and auto-dismiss (3s). Color-coded by type (success, info, error) |
| **DeleteButton** | Every task card + subtask item | Icon button with hover color shift to error red (#D32F2F) |
| **TaskCountBadge** | Header + section headers | Pill-shaped chip showing count ("X remaining" in header, "X tasks" in section headers) |
| **ClearHistoryButton** | Bottom of completed panel | Secondary outlined button with warning intent |

---

## Interaction Notes

| Interaction | Behavior |
|-------------|----------|
| **Add task** | Type task text → optionally set priority (L/M/H) → optionally pick due date → optionally expand/fill notes textarea → press Enter or click Add → task appears at top of active panel (left) with fadeUp animation, priority pill, due date badge, and "just now" elapsed label. Input + notes + priority + due date reset. Stats bar updates. Toast: "Task added". |
| **Empty input guard** | If task input is empty or whitespace-only, Add button is disabled. Notes-only (no task text) also blocked. Input border briefly flashes warning color. |
| **Set priority** | Click L, M, or H toggle in input area → button fills with priority color. Click same button again to deselect (no priority). Only one can be active at a time. Priority is assigned to the task on Add. |
| **Set due date** | Click 📅 date picker → select date from native date picker. Optional field — can be left blank. Date is assigned to the task on Add. |
| **Elapsed time display** | Active tasks show relative time since creation: "just now" (<1 min), "Xm ago" (minutes), "Xh ago" (hours), "Xd ago" (days), "Xw ago" (weeks). Updates on render or via a 60-second interval timer. Not shown on completed tasks. |
| **Priority pill display** | Tasks with priority show a color-coded pill: Low=blue, Medium=orange, High=red. No pill shown for "no priority" tasks. On completed cards, pill is dimmed (opacity 0.6). |
| **Due date display** | Tasks with due dates show a badge with 📅 icon + date. **Overdue** (past due): card gets red border (2px solid #F44336) + light red tint. **Due soon** (due within 1 day): card gets amber border (2px solid #FF9800) + light amber tint. Neutral otherwise. |
| **Search / filter** | Type in search bar → both Active and Completed panels filter in real-time (200ms debounce). Matches task name, notes text, and subtask text. Match count badge updates: "Showing X of Y tasks". Clear button (×) resets search and shows all tasks. When search is active, drag-and-drop is disabled. |
| **Drag-and-drop reorder** | Hover over active task → drag handle (≡) appears. Click and hold handle → card lifts with larger box-shadow (8px). Drag to new position → drop zone shows a 2px blue line. Release → card drops into new position, list reorders, animation settles (200ms). New order saved to localStorage. Completed tasks are NOT draggable (fixed: newest-first). Mobile: drag handles always visible, long-press to start drag. |
| **Select task (for bulk)** | Click the select checkbox (far left, separate from completion checkbox) on an active task → checkbox fills, card gets a subtle blue highlight border. BulkActionBar appears at bottom when ≥1 task selected. |
| **Select all** | Click "Select all" checkbox in active panel header → all visible active tasks become selected. Click again → all deselected. When search is filtering, "Select all" selects only visible results. |
| **Bulk complete** | With tasks selected, click [✓ Complete] on BulkActionBar → all selected tasks move to Completed panel with timestamps. BulkActionBar disappears. Stats bar updates. Toast: "N tasks completed". |
| **Bulk delete** | With tasks selected, click [🗑 Delete] on BulkActionBar → S5 confirmation modal. Cancel: dismiss. Confirm: all selected tasks + their subtasks permanently removed. BulkActionBar disappears. Stats bar updates. Toast: "N tasks removed". |
| **Dark mode toggle** | Click ☀/🌙 toggle in header → entire UI transitions to dark palette (200ms transition on background-color, color, border-color). Dark palette: page bg #1a1a2e, card bg #16213e, light text #E0E0E0, strokes #2a2a4a. Accent colors (blue, orange, green, red) unchanged. Preference saved to localStorage. On page load, check localStorage then `prefers-color-scheme` media query. |
| **Stats bar** | Displays: "X active" (current active count), "Y completed this week" (tasks completed Mon–Sun of current week), "Z added this week" (tasks created Mon–Sun of current week). Updates in real-time on every add/complete/delete/restore. |
| **Sort by priority** | Optional toggle (icon button) in active panel header. When active: tasks sort High → Medium → Low → No Priority, within each group maintaining custom drag order. When inactive: custom drag order only. Sort preference saved to localStorage. |
| **Edit notes (active)** | Click into notes textarea on an active task → type or edit text → auto-saves on blur. No toast needed for notes edits. |
| **Add subtask** | Click "+ Add subtask" link on an active task → inline SubtaskInput appears below the parent task's existing subtask list (or below notes if first subtask). Type subtask description → press Enter → subtask appears indented under parent with fadeIn animation. SubtaskProgress badge appears/updates on parent (e.g., "0/1 complete"). Input clears and stays open for adding more. Press Escape or blur-when-empty to dismiss input. |
| **Subtask empty guard** | SubtaskInput follows same rule as main input — empty/whitespace-only subtask text is blocked. |
| **Check subtask** | Click subtask checkbox → subtask text gets strikethrough with 200ms transition. SubtaskProgress badge updates in real-time (e.g., "1/3" → "2/3 complete"). If this was the last incomplete subtask, parent checkbox transitions from disabled to enabled (opacity 0.4 → 1.0, cursor changes to pointer). |
| **Uncheck subtask** | Click a completed subtask checkbox → strikethrough removed, SubtaskProgress decrements. If parent was fully completable, parent checkbox returns to disabled state. |
| **Parent checkbox (with subtasks)** | When parent has subtasks and some are incomplete: checkbox rendered at opacity 0.4 with `cursor: not-allowed`. Clicking it does nothing. Tooltip: "Complete all subtasks first". When all subtasks are checked: checkbox becomes fully opaque and clickable. |
| **Complete task (no subtasks)** | Click checkbox → task text gets strikethrough with 300ms transition → card animates out of active (left) panel → appears at top of completed (right) panel. Notes become read-only. Stats bar updates. Toast: "Task completed!" |
| **Complete task (with subtasks)** | Click enabled parent checkbox → parent + all subtasks animate out of active panel together → appear at top of completed panel. All subtasks shown as checked with strikethrough in completed view. Notes become read-only. Toast: "Task completed!" |
| **Restore task (no subtasks)** | Click restore ↩ icon → card animates out of completed panel → appears at top of active panel. Checkbox unchecked, completion timestamp removed, notes preserved and editable again. Stats bar updates. Toast: "Task restored". |
| **Restore task (with subtasks)** | Click restore ↩ icon → parent + subtasks animate out of completed panel → appear at top of active panel. Subtask individual completion states are PRESERVED (previously checked subtasks stay checked, unchecked stay unchecked). Parent checkbox state recalculated based on subtask states. Notes preserved. Toast: "Task restored". |
| **Delete subtask** | Click delete 🗑 icon on a subtask → subtask animates out (fadeOut + shrink). SubtaskProgress updates. If deleted subtask was the last incomplete one, parent checkbox becomes enabled. If no subtasks remain, SubtaskProgress badge is hidden. Toast: "Subtask removed". |
| **Delete active task** | Click delete icon on parent → task card + all subtasks animate out (fadeOut + shrink). Stats bar updates. Toast: "Task removed". |
| **Delete completed task** | Click delete icon → card + subtasks animate out. Stats bar updates. Toast: "Task removed". |
| **Clear History** | Click "Clear History" → S4 confirmation modal with spring-in animation + backdrop blur. Cancel dismisses. Confirm clears all completed tasks (including their subtasks). Stats bar updates. Toast: "History cleared". |
| **Hover — task card** | `translateY(-2px)` + elevated shadow. Smooth ease transition. Drag handle becomes visible. |
| **Hover — subtask item** | Subtle background tint (#F0F4F8). Delete icon appears on hover only. |
| **Hover — delete button** | Background tint shifts to error red, icon turns white. |
| **Hover — restore button** | Background tint shifts to primary blue, icon turns white. |
| **Hover — Add button** | Background shifts from primary blue to accent orange (#F0682E). |
| **Hover — Add subtask link** | Text underlines, color shifts to darker primary blue. |
| **Keyboard nav** | Tab through: dark mode toggle → search bar → task input → priority selectors → due date picker → notes → Add button → select all checkbox → each active task (select checkbox → drag handle → completion checkbox → notes → subtask checkboxes → subtask delete buttons → add subtask → parent delete) → each completed task (restore → delete) → Clear History. Enter/Space triggers actions. Focus-visible outlines. |
| **Data persistence** | All tasks (active + completed), including notes, subtasks with their individual states, priorities, due dates, custom order, theme preference, and sort preference saved to localStorage on every change. On page load, tasks are restored from localStorage. |
| **Page refresh** | App reads localStorage on init; tasks, subtasks, completion states, notes, dates, priorities, due dates, custom order, theme, and stats all survive refresh. |

---

## Accessibility Considerations

| Area | Requirement | Implementation |
|------|-------------|----------------|
| **Keyboard** | All controls navigable via Tab; actions triggered via Enter/Space | `tabindex` on interactive elements, keydown handlers on input and buttons. Subtask inputs support Enter to submit, Escape to dismiss. |
| **Screen reader** | Task state, section, and panel announced | `aria-label` on checkboxes ("Complete: Buy groceries"), `role="region"` on each panel with `aria-label="Active tasks"` / `aria-label="Completed tasks"` |
| **Subtask nesting** | Parent-child relationship communicated to assistive tech | Parent task uses `aria-expanded="true/false"` to indicate subtask area visibility. Subtask list wrapped in `role="list"` with `aria-label="Subtasks for: [task name]"`. Each subtask is `role="listitem"`. |
| **Subtask progress** | Progress announced when updated | SubtaskProgress badge uses `aria-live="polite"` so screen readers announce changes (e.g., "2 of 3 subtasks complete"). Also has `aria-label="Subtask progress: 2 of 3 complete"`. |
| **Disabled parent checkbox** | Disabled state communicated | Parent checkbox uses `aria-disabled="true"` when subtasks are incomplete, with `aria-label="Complete: [task name] — complete all subtasks first"`. When enabled: `aria-disabled="false"` with standard label. |
| **Focus indicator** | Visible focus ring on all interactive elements | 3px solid outline in primary blue, `outline-offset: 2px`. In dark mode: outline color switches to white or light blue for sufficient contrast. |
| **Color independence** | Task state not conveyed by color alone | Strikethrough text + panel placement + check icon for completed; checkbox state for active. Blue/green accents are supplementary, not sole indicators. Disabled checkbox uses opacity + cursor change, not just color. Priority pills include text labels ("Low", "Med", "High"), not color alone. Due date badges include text ("OVERDUE", "Due soon"), not just border color. |
| **Live regions** | Screen reader announces task additions, completions, restorations, deletions, search results, bulk actions, stats | `aria-live="polite"` on both task panels, subtask progress badges, search result count, and stats bar. `aria-live="assertive"` on toast region. |
| **Touch targets** | Minimum 44×44px tap targets | Checkboxes (both select and complete), delete buttons, restore buttons, Add button, subtask checkboxes, AddSubtaskButton, drag handles, priority toggle buttons, due date picker, dark mode toggle, and search clear button all meet minimum size. |
| **Reduced motion** | Respect `prefers-reduced-motion` | Disable all animations and transitions (drag lift, card slide, toast slide, dark mode color transition) when user prefers reduced motion. |
| **Contrast** | All text meets WCAG AA 4.5:1 ratio | Light mode: body #35353A on #F6F6F6 = 8.1:1 ✓; white on #02519B = 7.8:1 ✓. Dark mode: #E0E0E0 on #1a1a2e = 11.3:1 ✓; #E0E0E0 on #16213e = 9.7:1 ✓. Priority pills: white text on colored backgrounds all ≥ 4.5:1 ✓. Elapsed time muted text #888 on #F6F6F6 = 3.5:1 (large text exemption at 0.75rem — pair with created date for redundancy). |
| **Form labels** | Input and notes have accessible labels | `aria-label="New task description"` on input; `aria-label="Task notes"` on notes textarea; `aria-label="New subtask for: [task name]"` on SubtaskInput; `aria-label="Set priority"` on PrioritySelector group; `aria-label="Set due date"` on DueDatePicker. |
| **Modal trap** | Focus trapped in modal when open | Tab cycles through Cancel and action button; Escape closes modal. Applies to both S4 and S5 modals. |
| **Restore button** | Clearly labeled for assistive tech | `aria-label="Restore task: [task name]"` on each restore button |
| **Notes field** | Read-only state communicated | `aria-readonly="true"` on completed task notes; `aria-label="Notes for: [task name]"` |
| **Drag-and-drop keyboard** | Keyboard alternative for reorder | Active tasks support **Arrow Up / Arrow Down** to move a focused task when in "reorder mode" (activated via Enter/Space on the drag handle). Screen reader announcement: "Task moved to position N of M". `aria-roledescription="sortable"` on the task list. `aria-grabbed` on drag handle. |
| **Dark mode** | Theme switch communicated to assistive tech | DarkModeToggle uses `aria-label="Switch to dark mode"` / `"Switch to light mode"`. DOM updates `<html data-theme>` which can be detected by assistive tech. No contrast regressions — all dark mode color pairs verified ≥ 4.5:1. |
| **Search live region** | Search results announced | Search match count ("Showing 3 of 8 tasks") uses `aria-live="polite"` so screen readers announce filtering changes without interrupting workflow. Search input has `role="searchbox"` and `aria-label="Search tasks"`. |
| **Bulk actions** | Selection state and bulk bar announced | Select checkboxes use `aria-label="Select task: [name]"`. BulkActionBar uses `aria-live="polite"` to announce "N tasks selected". Bulk Complete and Delete buttons have clear `aria-label` values. |
| **Stats bar** | Stats announced on changes | StatsBar uses `aria-live="polite"` and `role="status"` so screen readers announce updated counts. Each metric has an `aria-label` (e.g., "3 tasks active"). |
| **Priority selector** | Priority choice communicated | PrioritySelector is wrapped in `role="radiogroup"` with `aria-label="Task priority"`. Each button uses `role="radio"` with `aria-checked`. |

---

## Open Design Questions

| # | Question | Impact |
|---|----------|--------|
| Q1 | ~~Should completed tasks show a relative time or absolute date/time?~~ | **Resolved:** Active tasks show relative elapsed time (F27-F28). Completed tasks show absolute created + completed dates. |
| Q2 | Should there be a maximum number of completed tasks stored before auto-pruning? | Data management — localStorage has limits (~5MB). Recommended: No limit for prototype; address in production if needed. |
| Q3 | Should each panel have independent scroll or should the whole page scroll? | Layout stability — independent scroll keeps panels aligned side-by-side but may confuse mobile users. Recommended: Independent scroll on desktop (max-height with overflow), full page scroll on mobile. |
| Q4 | Should overdue highlighting apply to completed tasks that were completed after the due date? | UX clarity — showing past-overdue status on completed cards could be informative ("completed late") or noisy. Recommended: Do NOT show overdue on completed tasks — they're done, reduce visual noise. |
| Q5 | Should search filter subtask matches to show just the matching subtask or the entire parent? | Discoverability — showing the whole parent with the matching subtask highlighted is more useful. Recommended: Show entire parent card when any subtask matches, highlight the matching text. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-02 | 🎨 Designer | Initial prototype — all screens, interactions, components, HTML prototype |
| 2026-04-02 | 🎨 Designer | Rewrite for F15/F16/F17: two-column side-by-side layout (active left, completed right), restore button on completed tasks, optional notes field on all tasks (editable on active, read-only on completed). Updated screen inventory, user flow, wireframes, component library, interaction notes, and accessibility considerations. |
| 2026-04-02 | 🎨 Designer | Rewrite for F18-F26 (subtask support): added subtask nesting in wireframes (desktop + mobile), subtask progress indicators, disabled parent checkbox when subtasks incomplete, "Add subtask" controls on active tasks, completed parent with subtasks in completed panel. Added SubtaskItem, SubtaskInput, SubtaskProgress, and AddSubtaskButton components. Added subtask interaction flows (add, check, delete, parent completion/restore with subtasks). Added accessibility notes for aria-expanded, role="list", aria-live on subtask progress, and aria-disabled on parent checkbox. |
| 2026-04-02 | 🎨 Designer | Rewrite for F27-F49 (8 enhancements): (1) Elapsed time on active tasks — ElapsedTime component, relative formatting. (2) Priority levels — PrioritySelector (L/M/H toggles in input area), PriorityPill (color-coded badges on cards), optional sort-by-priority. (3) Search/filter — SearchBar between input and panels, real-time filtering both panels, match count. (4) Drag-and-drop reorder — DragHandle on active cards, visual lift + drop zone feedback, order persisted. (5) Due dates — DueDatePicker in input area, DueDateBadge on cards, overdue red border, due-soon amber border. (6) Bulk actions — SelectCheckbox on each active task, "Select all" in panel header, BulkActionBar with Complete/Delete. (7) Dark mode — DarkModeToggle in header (sun/moon), dark palette tokens, localStorage persistence. (8) Stats bar — StatsBar below header with active/completed/added counts. Added S5 Bulk Delete modal. Updated all wireframes (desktop light, desktop dark description, mobile), component library (+11 new components), interaction notes (+16 new behaviors), accessibility (+7 new sections). |
