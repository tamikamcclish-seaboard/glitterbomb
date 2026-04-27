# To-Do Checklist

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-04-02
> **Approved by:** —

---

## Overview

A lightweight, personal to-do checklist application that lets a single user quickly add tasks, check them off as complete, and review a history of resolved items with completion details. The app prioritizes simplicity and speed — no accounts, no servers, no complexity. Open it, add tasks, get things done. Data persists locally in the browser so tasks survive page refreshes.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Innovation & Digital Transformation |
| **Level 2 Capability** | Digital Prototyping (R&D) |
| **Rationale** | Standalone personal productivity prototype — a small utility app outside core business domains. Exercises front-end development patterns in a contained, low-risk context. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Task Owner | Single user running the app locally | Quickly capture tasks, mark them done, and review what was accomplished |

---

## User Journeys

### Journey 1 — Add a Task

**Persona:** Task Owner
**Trigger:** User thinks of something they need to do

1. User opens the app (or is already on it) and sees the task input area prominently at the top
2. User types a task description into the input field (e.g., "Buy groceries")
3. User optionally expands or fills in a notes field to add brief details about the task (notes can also be added or edited later)
4. User presses Enter or clicks the Add button
5. The new task appears immediately at the top of the active task list with an unchecked checkbox
6. The input field clears, ready for the next task

**Success:** A task can be added in under 3 seconds with minimal clicks/keystrokes.

> **Note:** After adding a task, the user can optionally break it into subtasks (see Journey 6).

### Journey 2 — Complete a Task

**Persona:** Task Owner
**Trigger:** User finishes a task and wants to check it off

1. User sees the active task list with unchecked items
2. User clicks the checkbox (or the task row) next to the completed task
3. The task visually transitions to a "done" state (strikethrough, muted styling)
4. The task moves from the active list to the history/completed section
5. A completion timestamp is recorded automatically

**Success:** Completing a task is a single click. The task moves to history with a recorded timestamp.

> **Note:** If a task has subtasks, all subtasks must be complete before the parent task's checkbox can be checked (see Journey 6).

> **Note:** Completed tasks can be restored back to the active list via a restore/undo button (see Journey 5).

### Journey 3 — View Completion History

**Persona:** Task Owner
**Trigger:** User wants to see what they've accomplished

1. User navigates to or scrolls to the history/completed section
2. User sees a list of completed tasks, each showing:
   - The task description
   - The date and time it was completed
   - The date it was originally added
3. User can scroll through the history to review past accomplishments
4. User can optionally clear the history to start fresh

**Success:** Completed tasks are visible with completion timestamps and creation dates.

### Journey 4 — Delete a Task

**Persona:** Task Owner
**Trigger:** User added a task by mistake or it's no longer relevant

1. User sees a delete/remove control on a task (active or completed)
2. User clicks the delete control
3. The task is removed from the list permanently

**Success:** Unwanted tasks can be removed without completing them.

### Journey 5 — Restore a Completed Task

**Persona:** Task Owner
**Trigger:** User completed a task prematurely or needs to rework it

1. User sees a restore/undo control on a completed task in the completed/history panel
2. User clicks the restore button
3. The task moves back to the active list with its checkbox unchecked
4. The completion timestamp is removed
5. Any notes attached to the task are preserved

**Success:** A completed task can be restored to active with one click; notes are retained.

### Journey 6 — Manage Subtasks

**Persona:** Task Owner
**Trigger:** User needs to break a task into smaller steps

1. User sees an "Add subtask" control (+ icon or link) on an active task
2. User clicks it and a small inline input appears nested under the task
3. User types the subtask description and presses Enter
4. The subtask appears indented under the parent task with its own checkbox
5. User can add multiple subtasks to the same parent
6. User checks off individual subtasks as they complete them
7. The parent task shows progress (e.g., "2/3 complete")
8. Once all subtasks are checked, the parent task's checkbox becomes enabled
9. User checks the parent task — it moves to completed along with all subtasks

**Success:** Subtasks can be added, individually completed, and the parent task only completes when all children are done.

### Journey 7 — Set Priority

**Persona:** Task Owner
**Trigger:** User wants to flag a task as high, medium, or low priority

1. User adds a new task or views an existing active task
2. User clicks the priority selector (dropdown or toggle buttons) near the task input or on the task card
3. User selects a priority level: Low, Medium, or High
4. A color-coded pill badge appears on the task — blue for Low, orange for Medium, red for High
5. User can change or remove the priority at any time

**Success:** Priority is set in one interaction and visually distinguishable by color.

### Journey 8 — Search Tasks

**Persona:** Task Owner
**Trigger:** User wants to find a specific task among many

1. User clicks into the search input at the top of the app
2. User types a search term (e.g., "groceries")
3. The active and completed task lists filter in real-time as the user types
4. Matching tasks are shown; non-matching tasks are hidden
5. A result count displays (e.g., "Showing 3 of 8 tasks")
6. User clears the search box to restore the full list

**Success:** Tasks are filtered instantly as the user types; clearing the search restores all tasks.

### Journey 9 — Reorder Tasks

**Persona:** Task Owner
**Trigger:** User wants to change the order of active tasks

1. User hovers over an active task and sees a drag handle
2. User clicks and holds the drag handle
3. User drags the task to a new position in the active list
4. The task drops into the new position and the list reorders
5. The custom order is saved and persists after page refresh

**Success:** Task position changes via drag-and-drop and the order survives a page refresh.

### Journey 10 — Bulk Complete

**Persona:** Task Owner
**Trigger:** User has finished several tasks and wants to complete them at once

1. User clicks the "Select all" checkbox in the active tasks panel header, or individually checks selection boxes on multiple tasks
2. A bulk action bar appears showing the count of selected items (e.g., "3 selected")
3. User clicks the "Complete" bulk action button
4. All selected tasks move to the completed/history section with timestamps
5. The bulk action bar disappears

**Success:** Multiple tasks are completed in one action instead of clicking each individually.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | The system must display a text input field and an Add button for creating new tasks | Must |
| F2 | The system must add a new task to the active list when the user presses Enter or clicks Add | Must |
| F3 | The system must not allow adding empty/whitespace-only tasks | Must |
| F4 | The system must display active (incomplete) tasks in a list with checkboxes | Must |
| F5 | The system must mark a task as complete when the user clicks its checkbox | Must |
| F6 | The system must move completed tasks from the active list to a completed/history section | Must |
| F7 | The system must record and display a completion timestamp for each completed task | Must |
| F8 | The system must record and display the creation date for each task | Must |
| F9 | The system must persist all tasks (active and completed) in browser local storage so data survives page refresh | Must |
| F10 | The system must allow deleting any task (active or completed) with a delete control | Must |
| F11 | The system should display completed tasks with a visual distinction (strikethrough or muted styling) | Should |
| F12 | The system should provide a "Clear History" action to remove all completed tasks at once | Should |
| F13 | The system should display a count of active tasks remaining (e.g., "3 tasks remaining") | Should |
| F14 | The system could allow editing an existing task's description inline | Could |
| F15 | The system must display active tasks and completed tasks in a side-by-side layout — active tasks on the left panel, completed tasks on the right panel. On mobile viewports, panels stack vertically (active on top, completed below). | Must |
| F16 | The system must allow restoring a completed task back to the active list (undo completion). The completion timestamp is removed when restored. | Must |
| F17 | Each task must have an optional notes field — a small text area where the user can add brief notes or details about the task. Notes persist with the task through completion and are visible in both active and completed views. | Must |
| F18 | The system must allow adding subtasks to any active task. Each subtask has its own description and optional notes. | Must |
| F19 | The system must display subtasks nested under their parent task with visual indentation. | Must |
| F20 | The system must allow individually checking off subtasks. A checked subtask shows as complete with a strikethrough style. | Must |
| F21 | The system must display a subtask progress indicator on the parent task (e.g., "2/3 subtasks complete"). | Must |
| F22 | The parent task's checkbox must only be checkable when all subtasks are complete. If a task has incomplete subtasks, the parent checkbox is disabled with a visual indicator. | Must |
| F23 | The system should allow deleting individual subtasks without deleting the parent task. | Should |
| F24 | The system should allow adding subtasks to a task at any time (not just at creation). An "Add subtask" control should be available on each active task. | Should |
| F25 | When a parent task is completed (moved to history), all its subtasks move with it and are displayed in the completed view. | Must |
| F26 | When a completed parent task is restored to active, its subtasks are also restored and their individual completion states are preserved. | Must |
| **Enhancement: Elapsed Time Since Added** | | |
| F27 | Each active task must display the elapsed time since it was created (e.g., "2h ago", "3 days ago"). This updates in real-time or on each render. | Must |
| F28 | The elapsed time display must use human-readable relative formatting: "just now" (under 1 min), "Xm ago" (minutes), "Xh ago" (hours), "Xd ago" (days), "Xw ago" (weeks). | Must |
| **Enhancement: Priority Levels** | | |
| F29 | Each task must have an optional priority level: Low, Medium, or High. Default is no priority (none). | Must |
| F30 | Priority must be visually indicated with color-coded pill badges — Low=blue (#2196F3), Medium=orange (#FF9800), High=red (#F44336). | Must |
| F31 | The task input area should include a priority selector (dropdown or toggle buttons) when adding a new task. | Should |
| F32 | Active tasks should be sortable by priority (High first). | Should |
| **Enhancement: Search/Filter** | | |
| F33 | The system must provide a search input that filters active tasks and completed tasks by text match (task name, notes, subtask text). | Must |
| F34 | Search should be real-time (filter as you type) with debounce. | Should |
| F35 | The system should show how many results matched (e.g., "Showing 3 of 8 tasks"). | Should |
| **Enhancement: Drag-and-Drop Reorder** | | |
| F36 | Active tasks must be manually reorderable via drag-and-drop. The user can drag a task to change its position in the list. | Must |
| F37 | The custom order must persist in localStorage. | Must |
| F38 | Tasks should show a drag handle on hover to indicate draggability. | Should |
| **Enhancement: Due Dates with Overdue Highlighting** | | |
| F39 | Each task may have an optional due date set via a date picker. | Should |
| F40 | Overdue tasks (past due date) must be visually highlighted with error/red accent treatment (red border or background tint). | Must |
| F41 | Tasks approaching their due date (within 1 day) should show a warning/amber indicator. | Should |
| **Enhancement: Bulk Actions** | | |
| F42 | The system must provide a "Select all" checkbox in the active tasks panel header to select all active tasks. | Must |
| F43 | Selected tasks can be completed or deleted in bulk via action buttons that appear when tasks are selected. | Must |
| F44 | The bulk action bar should show the count of selected items (e.g., "3 selected"). | Should |
| **Enhancement: Dark Mode Toggle** | | |
| F45 | The system must provide a dark mode toggle in the header. | Must |
| F46 | Dark mode must invert the color scheme appropriately — dark backgrounds (#1a1a2e, #16213e), light text, adjusted card colors, while maintaining brand accent colors. | Must |
| F47 | The dark/light mode preference must persist in localStorage. | Must |
| **Enhancement: Task Count Stats** | | |
| F48 | The system should display a small stats bar showing: tasks added this week, tasks completed this week, and current active count. | Should |
| F49 | Stats should update in real-time as tasks are added/completed. | Should |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | Page must load and be interactive in under 1 second on a modern browser |
| NF2 | Responsiveness | Layout must adapt cleanly to mobile (≥320px), tablet, and desktop viewports |
| NF3 | Accessibility | All controls must be keyboard-navigable; checkboxes and buttons must have appropriate ARIA labels |
| NF4 | Accessibility | Color is not the sole indicator of task state — text styling (strikethrough) and section placement must convey meaning |
| NF5 | Hosting | Static files only — no backend server required. Deployable to any static host or opened as a local file |
| NF6 | Browser Support | Must work in latest Chrome, Edge, Firefox, and Safari |
| NF7 | Tech Stack | Lightweight framework preferred — user wants to explore a framework approach rather than vanilla HTML/CSS/JS. Architect to recommend specifics. |
| NF8 | Data | All data stored in browser local storage. No server-side persistence. |

---

## Out of Scope

- **User accounts / authentication** — single-user local app, no login needed
- **Server-side storage or sync** — all data lives in the browser
- **Multi-device sync** — data is local to the browser instance
- **Collaboration / shared lists** — single user only
- **Reminders or push notifications** — this is a checklist, not a calendar
- **Native mobile app** — web only, responsive design covers mobile use
- **Offline service worker** — browser local storage is sufficient without PWA complexity

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | User can add a task and see it in the active list | Manual walkthrough — add 3 tasks, all appear correctly |
| S2 | User can complete a task and it moves to history with a timestamp | Manual walkthrough — complete a task, verify it appears in history with date/time |
| S3 | Data persists across page refresh | Add tasks, refresh the page, verify tasks are still present |
| S4 | User can delete tasks from both active and history sections | Manual walkthrough — delete from each section, verify removal |
| S5 | History section shows completion details (task name, created date, completed date) | Manual walkthrough — verify all fields display correctly |
| S6 | App is usable on a mobile viewport | Open on a 375px-wide viewport, verify layout is functional |
| S7 | User can restore a completed task back to active | Manual walkthrough — complete a task, restore it, verify it returns to active list without a completion timestamp |
| S8 | User can add/edit notes on a task | Manual walkthrough — add a note at creation, edit it later, verify notes persist through completion and restore |
| S9 | User can add subtasks to a task, check them off individually, and only complete the parent when all subtasks are done | Manual walkthrough — add subtasks, complete them individually, verify parent checkbox is disabled until all subtasks are done, then complete the parent |
| S10 | Elapsed time displays correctly on active tasks | Add a task, verify relative time label shows (e.g., "just now"), wait or adjust clock and verify it updates |
| S11 | Priority pills display with correct colors | Add tasks with Low/Medium/High priority, verify blue/orange/red pill badges render |
| S12 | Search filters tasks in real-time | Add several tasks, type in search box, verify list filters as you type |
| S13 | Drag-and-drop reorder persists after refresh | Drag a task to a new position, refresh the page, verify the custom order is maintained |
| S14 | Overdue tasks show red highlighting | Set a task due date in the past, verify red accent treatment appears |
| S15 | Bulk select and complete works for multiple tasks | Select 3+ tasks via checkboxes or "Select all", click Complete, verify all move to history |
| S16 | Dark mode toggle works and persists | Toggle dark mode, verify colors invert, refresh the page, verify preference is retained |
| S17 | Stats bar shows accurate counts | Add and complete tasks, verify the stats bar updates with correct counts |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| Q1 | Should the Architect target vanilla HTML/CSS/JS (like tic-tac-toe) or a lightweight framework? | Architect | **Resolved:** User prefers exploring a lightweight framework approach. Architect to recommend a suitable lightweight framework (not vanilla HTML/CSS/JS). |
| Q2 | Should completed tasks sort newest-first or oldest-first in history? | User | **Resolved:** Newest-first (most recent completions at top). Confirmed by user. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-02 | 🔍 Business Analyst | Initial draft |
| 2026-04-02 | 🔍 Business Analyst | Resolved Q1 (lightweight framework preference) and Q2 (newest-first history sort) |
| 2026-04-02 | 🔍 Business Analyst | Added F15 (side-by-side layout), F16 (restore task), F17 (task notes) per prototype review feedback |
| 2026-04-02 | 🔍 Business Analyst | Added F18-F26 (subtask support) per prototype review feedback |
| 2026-04-02 | 🔍 Business Analyst | Added F27-F49 (elapsed time, priority, search, drag-and-drop, due dates, bulk actions, dark mode, stats) per prototype review |
