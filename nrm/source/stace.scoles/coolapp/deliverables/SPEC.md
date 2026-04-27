# Task Tracker

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-03-26
> **Approved by:** Pending

---

## Overview

A lightweight internal task tracker for a three-person team to create, assign, prioritize, and track work items through a simple status workflow. This is a small proof-of-concept — not a production PMO system — designed to replace ad-hoc tracking methods (sticky notes, spreadsheets) with a shared web application. The tool allows the team lead and two team members to manage daily work with minimal ceremony, using priorities, due dates, and a To Do → In Progress → Done workflow.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Innovation & Digital Transformation |
| **Level 2 Capability** | Digital Prototyping (R&D) |
| **Rationale** | Small-team internal tool / proof-of-concept — not a production PMO system. Falls under R&D prototyping for team productivity tooling. |

---

## Users & Personas

### P1 — Team Lead

| Attribute | Detail |
|-----------|--------|
| **Name** | Team Lead |
| **Role** | Manages the team's work queue, assigns tasks, monitors progress |
| **Goals** | See all tasks at a glance, assign work to team members, track completion, reprioritize as needed |
| **Access** | Full CRUD on all tasks; can reassign any task |

### P2 — Team Member

| Attribute | Detail |
|-----------|--------|
| **Name** | Team Member |
| **Role** | Executes assigned work, updates task status |
| **Goals** | See their own assignments, move tasks through the workflow, create new tasks, update priorities and due dates |
| **Access** | Full CRUD on all tasks (small trusted team — no permission restrictions between members) |

> **Note:** With only 3 users on a trusted team, there is no need for role-based access control beyond Entra ID authentication. All authenticated users have equal permissions within the app.

---

## User Journeys

### UJ1 — Create a New Task

| Step | Actor | Action |
|------|-------|--------|
| 1 | Any user | Clicks "New Task" button on the dashboard |
| 2 | System | Displays a task creation form |
| 3 | User | Enters title (required), description (optional), priority (High/Medium/Low — defaults to Medium), due date (optional), and assignee (optional — defaults to unassigned) |
| 4 | User | Clicks "Create" |
| 5 | System | Saves the task with status "To Do", creator set to current user, created timestamp recorded |
| 6 | System | Returns to the dashboard; new task appears in the list |

### UJ2 — Update and Reassign a Task

| Step | Actor | Action |
|------|-------|--------|
| 1 | Any user | Clicks on a task in the dashboard to open the detail view |
| 2 | System | Displays the task detail/edit form with all fields populated |
| 3 | User | Modifies any combination of: title, description, priority, due date, assignee |
| 4 | User | Clicks "Save" |
| 5 | System | Saves changes with an updated timestamp |
| 6 | System | Returns to the dashboard; changes reflected immediately |

### UJ3 — Move a Task Through the Workflow

| Step | Actor | Action |
|------|-------|--------|
| 1 | Any user | From the dashboard or task detail view, clicks a status transition button |
| 2 | System | Advances the task to the next status: To Do → In Progress → Done |
| 3 | System | Records the transition timestamp |
| 4 | System | Updates the dashboard view to reflect the new status |

> **Allowed transitions:** To Do → In Progress, In Progress → Done, In Progress → To Do (revert), Done → In Progress (reopen). Direct To Do → Done is not allowed.

### UJ4 — Filter and Search Tasks

| Step | Actor | Action |
|------|-------|--------|
| 1 | Any user | Uses the filter controls on the dashboard |
| 2 | User | Applies one or more filters: by status, by assignee, by priority, by due date range |
| 3 | System | Displays only tasks matching the selected filters |
| 4 | User | Optionally types a keyword in the search box |
| 5 | System | Filters the task list to tasks whose title or description contains the keyword |
| 6 | User | Clears filters to return to the full list |

### UJ5 — View Dashboard Overview

| Step | Actor | Action |
|------|-------|--------|
| 1 | Any user | Navigates to the app (or clicks "Dashboard" in the nav bar) |
| 2 | System | Displays all tasks in a list/card view grouped or sortable by status |
| 3 | System | Shows summary counts: total tasks, tasks by status, overdue tasks |
| 4 | User | Sorts tasks by priority, due date, assignee, or status |
| 5 | User | Clicks any task to drill into the detail view (UJ2) |

---

## Functional Requirements

### Task Management

| ID | Requirement |
|----|-------------|
| **F1** | The system shall allow authenticated users to create a task with a title (required, max 200 characters), description (optional, max 2000 characters), priority, due date, and assignee. |
| **F2** | The system shall allow authenticated users to view a list of all tasks on the dashboard. |
| **F3** | The system shall allow authenticated users to edit any field of any existing task. |
| **F4** | The system shall allow authenticated users to delete a task, with a confirmation prompt before deletion. |

### Status Workflow

| ID | Requirement |
|----|-------------|
| **F5** | Each task shall have a status of exactly one of: To Do, In Progress, or Done. New tasks default to "To Do." |
| **F6** | The system shall enforce the following status transitions: To Do → In Progress, In Progress → Done, In Progress → To Do, Done → In Progress. No other transitions are allowed. |
| **F7** | The system shall record a timestamp each time a task's status changes. |

### Priority & Due Dates

| ID | Requirement |
|----|-------------|
| **F8** | Each task shall have a priority of High, Medium, or Low. New tasks default to "Medium." |
| **F9** | Each task shall have an optional due date. The system shall visually highlight tasks that are past their due date ("overdue"). |

### Assignment

| ID | Requirement |
|----|-------------|
| **F10** | Each task may be assigned to one user (or left unassigned). The system shall populate the assignee dropdown from the list of 3 authenticated users. |
| **F11** | Any authenticated user may reassign any task to any other user or to unassigned. |

### Search & Filter

| ID | Requirement |
|----|-------------|
| **F12** | The system shall provide a text search box that filters tasks by matching against title and description (case-insensitive substring match). |
| **F13** | The system shall provide filter controls for: status (multi-select), assignee (multi-select), and priority (multi-select). Filters combine with AND logic. |
| **F14** | The system shall provide sort controls for: priority, due date, status, and created date. Default sort is by created date descending. |

### Dashboard

| ID | Requirement |
|----|-------------|
| **F15** | The dashboard shall display summary counts: total tasks, count by status (To Do / In Progress / Done), and count of overdue tasks. |
| **F16** | The dashboard shall be the default landing page after authentication. |

### Data Integrity

| ID | Requirement |
|----|-------------|
| **F17** | The system shall record `created_by`, `created_at`, `updated_at` metadata for every task automatically. |
| **F18** | The system shall validate required fields (title) server-side before persisting. |

---

## Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| **NF1** | **Performance** | Dashboard shall load within 2 seconds for up to 500 tasks. API responses shall return within 500ms under normal load. |
| **NF2** | **Security** | All users must authenticate via Microsoft Entra ID (enterprise standard — no exceptions). The backend API shall validate Entra ID JWT tokens on every request. No anonymous access is permitted. |
| **NF3** | **Accessibility** | The frontend shall meet WCAG 2.1 Level AA. All interactive elements must be keyboard-navigable. Color is not the sole means of conveying information (e.g., overdue indicators use both color and icon/text). |
| **NF4** | **Hosting** | Frontend: Azure Static Web Apps. Backend: Azure App Service (Linux, Node.js runtime). SQLite database stored on App Service filesystem. |
| **NF5** | **Data** | Persistence via SQLite — single-file database, no external database server. Adequate for a 3-user team with low concurrency. |
| **NF6** | **Responsive Design** | The frontend shall be usable on desktop browsers (Chrome, Edge, Firefox). Tablet/mobile is nice-to-have but not required. Minimum supported viewport: 1024px wide. |
| **NF7** | **Reliability** | SQLite database file shall be included in Azure App Service backup configuration. Data loss of more than 24 hours is acceptable for this non-critical tool. |

---

## Out of Scope

The following are explicitly **not** included in this project:

| Item | Rationale |
|------|-----------|
| Email / push notifications | Overkill for 3 users who communicate directly |
| Calendar integration | Not needed for a simple task tracker |
| Mobile-native app | Desktop browser is sufficient; responsive down to 1024px covers tablets |
| Recurring / repeating tasks | Adds complexity with no immediate need |
| File attachments on tasks | Keeps the data model simple; use Teams/SharePoint for file sharing |
| Time tracking / effort logging | Not a project management tool — just task tracking |
| Reporting / analytics dashboards | Summary counts on the dashboard are sufficient |
| Admin panel / user management | Only 3 users, managed via Entra ID — no in-app admin needed |
| Role-based access control | Trusted 3-person team; all authenticated users have equal access |
| Audit trail / change history | Not required for a non-critical internal tool |
| Comments / discussion threads on tasks | Team communicates directly; description field is sufficient |

---

## Success Criteria

| ID | Criterion | Measurement |
|----|-----------|-------------|
| **S1** | All 5 user journeys execute end-to-end without errors | Manual walkthrough of UJ1–UJ5 succeeds |
| **S2** | All 3 team members can sign in via Entra ID and access the app | Each user authenticates and reaches the dashboard |
| **S3** | Unit and integration tests pass with ≥80% code coverage | Test suite runs green in CI pipeline |
| **S4** | Application is deployed and accessible via Azure Static Web Apps (frontend) and App Service (backend) | Production URLs respond with HTTP 200 |
| **S5** | Tasks persist across sessions — data survives browser refresh and app restart | Create a task, restart the backend, verify the task is still present |

---

## Open Questions

None — all decisions have been made. The user delegated all choices to defaults, and the PM has resolved every open item:

- Domain: Innovation & Digital Transformation → Digital Prototyping (R&D)
- Tech stack: React + Node.js (Express) + SQLite
- Auth: Entra ID (enterprise standard)
- Hosting: Azure SWA + App Service
- All out-of-scope items confirmed

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-26 | 🔍 Business Analyst | Initial draft |
