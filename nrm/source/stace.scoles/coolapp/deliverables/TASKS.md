# Task Tracker — Tasks

> **Status:** In Progress
> **Spec:** [SPEC.md](SPEC.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Date:** 2026-03-26
> **Approved by:** Pending

---

## Progress

- **Total:** 24
- **Complete:** 0
- **In Progress:** 0
- **Blocked:** 0
- **Remaining:** 24

---

## Milestone 1 — Foundation (Walking Skeleton)

> Infrastructure, project scaffolds, database schema, auth middleware — a deployable empty app with auth working end-to-end.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | Platform Engineer | Create Bicep modules: SWA, App Service Plan + App, MySQL Flexible Server. Write main.bicep orchestrator and dev.bicepparam. | az bicep build succeeds with no errors | ? |
| 2 | Developer | Scaffold React frontend: Vite + TypeScript + MUI. Create theme.ts with Seaboard design tokens, staticwebapp.config.json (auth routes, API proxy), App.tsx shell with Layout.tsx (header, user display, sign-out). | npm run build succeeds, app renders header at localhost | ? |
| 3 | Developer | Scaffold Express backend: TypeScript + Express. Create app.ts, server.ts, EasyAuth auth.ts middleware, errorHandler.ts middleware, health endpoint (GET /api/health), MySQL connection.ts pool, migrate.ts runner. | npm run build succeeds, GET /api/health returns 200 | ? |
| 4 | Developer | Create MySQL migration 001_create_tasks.sql with the tasks table DDL (10 columns, 4 indexes, ENUM constraints). Wire migration runner into server startup. | Migration runs without errors, table exists in test DB | ? |
| 5 | Developer | Create SWA auth client (swaAuth.ts), UserProvider.tsx context, useAuth.ts hook. Wire into App.tsx — unauthenticated users redirect to /.auth/login/aad. | Auth context provides user identity; unauthenticated renders login redirect | ? |
| 6 | Tester | Write unit tests for Milestone 1: EasyAuth middleware (valid/invalid/missing header), health endpoint, migration runner, UserProvider (authenticated/unauthenticated states). | All tests pass, npm test green | ? |
| 7 | Tester | Milestone 1 full suite verification. | 100% pass, zero regressions | ? |

---

## Milestone 2 — Backend API (CRUD + Business Logic)

> All REST endpoints built with validation, status transitions, filtering, and search.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 8 | Developer | Build Task Repository: taskRepository.ts with parameterized MySQL queries — findAll (with filter/search/sort), findById, create, update, updateStatus, delete, getSummary. | All repository methods work against test MySQL, parameterized queries only | ? |
| 9 | Developer | Build Task Service: taskService.ts with business logic — input validation (title required, max lengths, enum checks), status transition enforcement (4 valid transitions, reject all others), overdue calculation. | Service validates inputs, enforces transitions, rejects invalid data with descriptive errors | ? |
| 10 | Developer | Build Task Routes: tasks.ts — GET /api/tasks (list+filter+search+sort), GET /api/tasks/summary, GET /api/tasks/:id, POST /api/tasks, PUT /api/tasks/:id, PATCH /api/tasks/:id/status, DELETE /api/tasks/:id. Wire auth middleware. Build users.ts — GET /api/users (hardcoded 3-user list). | All 9 endpoints respond correctly, auth enforced, error responses structured | ? |
| 11 | Tester | Write unit tests for Task Service: all 4 valid status transitions, all invalid transitions rejected, title required validation, max length checks, priority enum validation, overdue logic. | All tests pass | ? |
| 12 | Tester | Write integration tests with supertest: all 9 endpoints — happy path + error cases (400, 401, 404). Create task, read back, update, change status, filter, search, sort, get summary, delete. | All tests pass against test DB | ? |
| 13 | Tester | Milestone 2 full suite verification (includes M1 tests). | 100% pass, zero regressions | ? |

---

## Milestone 3 — Frontend UI (Dashboard + CRUD)

> All React components built, connected to API, matching prototype design.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 14 | Developer | Build api.ts HTTP service, TypeScript types (task.ts), and useTasks.ts hook (fetch tasks, create, update, delete, change status, get summary, get users). | Hook provides all CRUD operations, handles loading/error states | ? |
| 15 | Developer | Build SummaryCards.tsx and Dashboard.tsx — summary count cards (total, To Do, In Progress, Done, overdue), task list rendering with TaskCard.tsx (title, status badge, priority badge, assignee, due date, overdue highlighting). | Dashboard renders with real API data, summary counts correct, overdue tasks highlighted | ? |
| 16 | Developer | Build FilterBar.tsx — text search input, status/assignee/priority multi-select dropdowns, sort dropdown, clear filters button. Wire to useTasks hook to re-fetch with query params. | Filters update task list in real-time, AND logic works, sort works, clear resets | ? |
| 17 | Developer | Build CreateTaskModal.tsx — form with title (required), description, priority (default Medium), due date, assignee dropdown. Validation feedback. Success toast on create. | Modal opens, validates, creates task via API, closes with toast, dashboard refreshes | ? |
| 18 | Developer | Build TaskDetailModal.tsx — edit all fields, status transition buttons (context-aware: only show valid transitions), metadata display (created by, created at, updated at). Save and cancel. | Modal opens with task data, edits save via API, status transitions work, metadata displayed | ? |
| 19 | Developer | Build DeleteConfirmDialog.tsx — confirmation prompt with task title, Cancel and Delete (danger) buttons. Wire delete to API. Success toast. | Dialog shows task name, delete calls API, dashboard refreshes, toast confirms | ? |
| 20 | Tester | Write frontend unit tests: Dashboard renders tasks, SummaryCards shows correct counts, FilterBar updates query, CreateTaskModal validates required title, TaskDetailModal shows correct transition buttons, DeleteConfirmDialog shows task title, StatusBadge/PriorityBadge render correct styles, overdue highlighting. | All tests pass | ? |
| 21 | Tester | Milestone 3 full suite verification (includes M1 + M2 tests). | 100% pass, zero regressions | ? |

---

## Milestone 4 — Polish, Audit and Release

> E2E tests, security audit, final push.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 22 | Tester | Write Playwright E2E tests for all 5 user journeys: UJ1 create task, UJ2 update/reassign, UJ3 status workflow, UJ4 filter/search, UJ5 dashboard overview. Pre-release full suite run (unit + integration + E2E). | All E2E tests pass, full suite 100% green — release gate cleared | ? |
| 23 | Auditor | Security audit — OWASP Top 10 validation, Snyk scan, produce AUDIT.md. Verify: parameterized queries (A03), auth on all endpoints (A07), no hardcoded secrets (A02), input validation (A03), error handling (A09). | AUDIT.md produced, 0 Critical/High findings | ? |
| 24 | Release Manager | Final commit and push to dev. Include all source code, infrastructure, tests, deliverables (SPEC, PROTOTYPE, PLATFORM, PLAN, TASKS, AUDIT). | Pushed to dev branch | ? |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ? | Not started |
| @ | In progress |
| ! | Complete |
| X | Blocked — see notes |
| S | Skipped — reason noted |

---

## Blocker Log

> Record any blockers encountered during implementation and how they were resolved.

| Task # | Blocker | Resolution | Resolved |
|--------|---------|------------|----------|
| — | — | — | — |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-26 | Project Manager | Initial task breakdown |
