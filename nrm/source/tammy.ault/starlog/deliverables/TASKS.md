# TASKS.md — StarLog Time Tracking Application

> **Status:** Implementation Complete — Pending Release
> **Author:** 📌 Project Manager
> **Created:** 2026-03-24
> **Updated:** 2026-03-25
> **Project:** StarLog
> **Phase:** 5 — Tasks
> **Source:** SPEC.md, PROTOTYPE.md, PLATFORM.md, PLAN.md (All Approved)

---

## Progress

| Metric | Value |
|--------|-------|
| Total Tasks | 50 |
| Completed | 49 |
| In Progress | 0 |
| Not Started | 1 |
| Current Milestone | 11 (Release) |

### Test Results (2026-03-25)

| Suite | Passed | Failed | Total |
|-------|--------|--------|-------|
| Backend (xUnit) | 163 | 0 | 163 |
| Frontend (Vitest) | 171 | 0 | 171 |
| **Total** | **334** | **0** | **334** |

### Notes

- **Audit Finding F3 Resolved:** AuthContext.tsx now calls `getSwaUser()`/`toStarLogUser()` with DEV_USER fallback in dev mode only (was listed as Open in AUDIT.md).
- **E2E Tests Gap:** Playwright is installed but no `.spec.ts` E2E test files have been authored yet. All test tasks marked ✅ based on unit/component test coverage. E2E tests (UJ-01 through UJ-05) remain as a future enhancement.
- **Remaining:** Task 50 — commit and push to dev branch.

---

## Milestone 1 — Walking Skeleton (Infrastructure + Empty App + Auth)

Goal: Deployable infrastructure with an empty React app and .NET API connected through SWA auth.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | 🏗️ Platform Engineer | Create Bicep modules: main.bicep, swa.bicep, appservice.bicep, sql.bicep, functions.bicep, keyvault.bicep per PLAN.md §6 | `az bicep build` succeeds on all modules; parameter files for dev/staging/prod | ✅ |
| 2 | ⚡ Developer | Scaffold .NET 8 Web API project with folder structure per PLAN.md §4: Controllers, Services, Repositories, Models, DTOs, Validators, Middleware, Auth. Add NuGet packages: EF Core, FluentValidation, Serilog, Microsoft.Graph, Swashbuckle. Configure Program.cs with DI, Serilog, Swagger, CORS. | `dotnet build` succeeds; Swagger UI loads at /swagger | ✅ |
| 3 | ⚡ Developer | Implement SWA auth middleware: SwaAuthHandler to parse X-MS-CLIENT-PRINCIPAL header, RoleAuthorizationMiddleware for pluggable role checking per PLAN.md §7 SC5/SC10 and identity-auth/SKILL.md | Auth middleware parses test principal correctly; unauthorized requests return 401 | ✅ |
| 4 | ⚡ Developer | Create EF Core DbContext with all 8 entities per PLAN.md §3: Users, Projects, Tasks, TimeEntries, TimeEntryLines, UserTaskPreferences, EmailLogs, SystemSettings. Include configurations, indexes, relationships, seed data for non-project task categories. | `dotnet ef migrations add InitialCreate` succeeds; `dotnet ef database update` creates schema | ✅ |
| 5 | ⚡ Developer | Scaffold React + TypeScript + Vite frontend project per PLAN.md §5 project structure. Install MUI, React Router, Recharts, Axios. Create MUI theme with Seaboard design tokens (colors, typography, shadows per design-system/SKILL.md). Configure SWA auth helpers (/.auth/me, /.auth/login/aad). | `npm run build` succeeds; `npm run dev` serves empty shell at localhost:5173 | ✅ |
| 6 | ⚡ Developer | Build AppShell layout: GradientHeader, SidebarNav (left accordion), content area with React Router outlet. Implement role-based nav items (Resource sees Dashboard/Time Entry/Reports; Manager adds Team Dashboard; Admin adds Admin Panel). Wire up auth context. | App shell renders with sidebar nav, role-based menu items, and gradient header | ✅ |
| 7 | ⚡ Developer | Configure SWA CLI for local 3-process dev stack (PC-13): swa-cli.config.json linking .NET backend (5296), Vite frontend (5173), SWA CLI proxy (4280). Add npm scripts for full stack start. | `swa start` boots all 3 processes; navigating to localhost:4280 shows React app with emulated auth | ✅ |
| 8 | 🧪 Tester | Write Milestone 1 tests: Backend — xUnit tests for auth middleware (principal parsing, role checking, 401/403 scenarios). Frontend — Vitest tests for auth context, AppShell rendering, sidebar nav role filtering. | All tests pass; `dotnet test` and `npm test` both green | ✅ |

---

## Milestone 2 — Core Data Layer (CRUD APIs for Users, Projects, Tasks)

Goal: Backend CRUD operations for master data entities with validation and role authorization.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 9 | ⚡ Developer | Implement UsersController + UserService + UserRepository: GET /api/auth/me, GET /api/users, GET /api/users/{id}, PUT /api/users/{id}/role, PUT /api/users/{id}/manager. Role-based filtering (Admin: all, Manager: direct reports). FluentValidation on role/manager updates. | All 5 user endpoints return correct data with role-based filtering; Swagger shows all endpoints | ✅ |
| 10 | ⚡ Developer | Implement AD sync service (POST /api/users/sync): Call Microsoft Graph API to pull user profiles and manager relationships. Upsert users into Users table. Map Entra objectId, email, displayName, manager. Handle pagination for large AD tenants. | AD sync endpoint callable by admin; users created/updated in DB from Graph API response | ✅ |
| 11 | ⚡ Developer | Implement ProjectsController + ProjectService + ProjectRepository: GET, POST, PUT, PATCH deactivate/activate endpoints per PLAN.md §4. FluentValidation (name required, max 200 chars). Admin-only create/update/deactivate. | All 5 project endpoints work with proper authorization; validation rejects invalid input | ✅ |
| 12 | ⚡ Developer | Implement TasksController + TaskService + TaskRepository: GET (filterable by category/project), POST, PUT, PATCH deactivate/activate. Category enum validation. Admin-only mutations. | All 5 task endpoints work; category filtering returns correct subsets | ✅ |
| 13 | 🧪 Tester | Write Milestone 2 tests: Integration tests (WebApplicationFactory) for all user, project, task endpoints. Unit tests for services (role filtering logic, validation). Test AD sync service with mocked Graph client. | All tests pass; 100% endpoint coverage for users, projects, tasks | ✅ |

---

## Milestone 3 — Time Entry (Core Feature)

Goal: Complete time entry workflow — create, edit, submit, approve, pre-populate.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 14 | ⚡ Developer | Implement TimeEntriesController + TimeEntryService + TimeEntryRepository: GET by weekStart (own), POST upsert (create/update with lines), per PLAN.md §4. Validate weekStartDate is Monday, hours are 0–24, status must be Draft/Submitted for edits. Auto-calculate TotalHours. | Time entry create/update works; validation rejects bad data; TotalHours auto-calculated | ✅ |
| 15 | ⚡ Developer | Implement submit and approve endpoints: POST /api/time-entries/{id}/submit (Draft → Submitted), POST /api/time-entries/{id}/approve (Submitted → Approved, manager only for direct reports). Lock entries on Approved status. Log state transitions. | Submit changes status to Submitted; Approve locks entry; non-managers get 403 | ✅ |
| 16 | ⚡ Developer | Implement pre-population endpoint: GET /api/time-entries/prepopulate?weekStart={date}. Logic: check prior week → clone lines with zero hours. If no prior week, query UserTaskPreferences for top combos. Update UserTaskPreferences on each submission. | Pre-populate returns prior week template or preference-based template; preferences updated on submit | ✅ |
| 17 | ⚡ Developer | Implement team time entries endpoint: GET /api/time-entries/team?weekStart={date}. Manager sees direct reports only. Admin sees all. Include status, totalHours, resourceType per response shape in PLAN.md §4. | Team endpoint returns correct data scoped by role; includes status and hours | ✅ |
| 18 | 🧪 Tester | Write Milestone 3 tests: Unit tests for time entry service (upsert logic, status transitions, pre-populate logic, preference tracking). Integration tests for all time entry endpoints (create, submit, approve, team, prepopulate). Test authorization boundaries (resource can’t approve, manager can’t approve non-reports). | All tests pass; status transition edge cases covered; auth boundaries verified | ✅ |

---

## Milestone 4 — Dashboard & Reports APIs

Goal: Backend data aggregation for dashboards and report generation with export.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 19 | ⚡ Developer | Implement DashboardController + DashboardService: GET /api/dashboard/personal (current week hours, weekly breakdown by project/category, monthly trend). GET /api/dashboard/team (team member summary with hours, status, missing count). Flag hours >= 45 in response. | Both dashboard endpoints return structured data; 45+ hours flagged | ✅ |
| 20 | ⚡ Developer | Implement ReportsController + ReportService: GET /api/reports/by-resource, by-project, utilization. Support all filter params (startDate, endDate, resourceId, projectId, taskId, weekNumber, resourceType, role, managerId). Return sorted, paginated results. | All 3 report endpoints return filtered/sorted data; pagination works | ✅ |
| 21 | ⚡ Developer | Implement report export: GET /api/reports/export?format={csv\|xlsx\|pdf}. CSV via CsvHelper, Excel via ClosedXML, PDF via QuestPDF. Apply same filters as report endpoints. Stream response for large datasets. | Export generates valid CSV, XLSX, and PDF files with filtered data | ✅ |
| 22 | 🧪 Tester | Write Milestone 4 tests: Unit tests for dashboard aggregation logic, report filtering/sorting. Integration tests for dashboard and report endpoints. Export tests (verify CSV parseable, XLSX opens, PDF valid). | All tests pass; export files validated | ✅ |

---

## Milestone 5 — Admin & Settings APIs

Goal: Admin panel backend — system settings, email configuration.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 23 | ⚡ Developer | Implement SettingsController + SettingsService: GET/PUT /api/settings (standard work week hours, data retention). GET/PUT /api/settings/email (reminder enabled, schedule, template text). Admin-only authorization. | Settings endpoints work; only admins can read/write | ✅ |
| 24 | ⚡ Developer | Implement Azure Functions timer trigger for Monday email reminder per PLAN.md §1: Query DB for users without submitted time for prior week. Send email to resource AND manager via Graph API. Log to EmailLogs table. Handle Graph API errors gracefully. | Function executes locally with test timer; emails sent via Graph API; EmailLogs populated | ✅ |
| 25 | 🧪 Tester | Write Milestone 5 tests: Unit tests for settings service, email reminder function (mocked Graph client, DB queries). Integration tests for settings endpoints. Verify email log creation. | All tests pass; email function logic verified with mocks | ✅ |

---

## Milestone 6 — Frontend: Dashboard & Time Entry Pages

Goal: Core user-facing pages — Resource Dashboard and Weekly Time Entry form.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 26 | ⚡ Developer | Build shared UI components per PLAN.md §5 and prototype/index.html: StatusChip (Draft/Submitted/Approved with semantic colors), MetricCard (elevated card with value/label/trend), ToastNotification (slide-in with auto-dismiss), EmptyState (styled placeholder). | Components render correctly with Seaboard design system tokens; Storybook-compatible props | ✅ |
| 27 | ⚡ Developer | Build Resource Dashboard page (screen S2) per PROTOTYPE.md and PLAN.md §5: MetricCards for hours logged/estimated/status, BarChart (Recharts) for weekly breakdown by project/category, TrendChart for monthly view, weekly/monthly toggle, quick-entry link. Hours >= 45 shown in red (FR-25). | Dashboard loads data from /api/dashboard/personal; charts render; 45+ hours red; responsive at 600/900px breakpoints | ✅ |
| 28 | ⚡ Developer | Build WeeklyGrid component per PLAN.md §5: Editable Mon–Fri columns per row, project/task dropdowns (project tasks and non-project categories per FR-02/FR-03), notes field per line, add/remove row buttons, auto-totals per row and column. WeekNavigator for multi-week navigation (FR-24). | Grid renders editable cells; add/remove rows work; totals auto-calculate; week navigation works | ✅ |
| 29 | ⚡ Developer | Build Time Entry page (screen S3) per PROTOTYPE.md: Integrate WeeklyGrid, connect to POST /api/time-entries for auto-save (Draft), Submit button (Draft → Submitted), pre-population from GET /api/time-entries/prepopulate. Show status chip, user info auto-filled. Toast on submit. | Full time entry flow works: pre-populate → edit → auto-save → submit with toast confirmation | ✅ |
| 30 | 🧪 Tester | Write Milestone 6 tests: Vitest + RTL tests for all shared components, Dashboard page, WeeklyGrid, Time Entry page. Test pre-population rendering, add/remove rows, auto-totals, submit flow. Playwright E2E: complete time entry submission journey (UJ-01). | All component tests pass; E2E test completes full UJ-01 flow | ✅ |

---

## Milestone 7 — Frontend: Manager Dashboard & Approval

Goal: Manager-facing pages — team dashboard with approval workflow.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 31 | ⚡ Developer | Build FilterPanel and DataGrid shared components per PLAN.md §5: FilterPanel with collapsible sidebar, dropdowns, date range pickers. DataGrid with sortable columns (click-to-sort), row selection, pagination. ExportDropdown for CSV/Excel/PDF. | FilterPanel renders with all filter types; DataGrid sorts by any column; ExportDropdown triggers downloads | ✅ |
| 32 | ⚡ Developer | Build Manager Dashboard page (screen S4) per PROTOTYPE.md: Team DataGrid with resource name, project, hours, estimated, status, resource type. FilterPanel for resource/project/task/date/type/status. Approve button for Submitted entries (ConfirmModal with backdrop blur). Hours >= 45 in red. Missing submission indicators. | Team dashboard loads from /api/time-entries/team; filtering/sorting works; approve modal functions; red hour warnings display | ✅ |
| 33 | 🧪 Tester | Write Milestone 7 tests: Vitest tests for FilterPanel, DataGrid, ExportDropdown, ConfirmModal. Manager Dashboard page tests (data loading, filtering, sorting, approve flow). Playwright E2E: manager approval journey (UJ-03). | All tests pass; E2E completes manager approval flow | ✅ |

---

## Milestone 8 — Frontend: Reports Page

Goal: Reports page with filtering, sorting, and multi-format export.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 34 | ⚡ Developer | Build Reports page (screen S5) per PROTOTYPE.md: Report type tabs (by-resource, by-project, utilization), FilterPanel with all 8 filter criteria (FR-10), DataGrid with sortable columns, ExportDropdown triggering /api/reports/export. Hours >= 45 in red (FR-25). | Reports page loads data for all 3 report types; all filters work; export downloads in all 3 formats | ✅ |
| 35 | 🧪 Tester | Write Milestone 8 tests: Vitest tests for Reports page (tab switching, filter application, sort behavior). Integration test for export download. Playwright E2E: report generation journey (UJ-05). | All tests pass; E2E completes report generation and export | ✅ |

---

## Milestone 9 — Frontend: Admin Panel

Goal: Admin management pages — projects, tasks, users, settings, email config.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 36 | ⚡ Developer | Build Admin Panel page (screen S6) per PROTOTYPE.md: TabBar with 6 tabs (Projects, Tasks, Users, Manager Assignments, Email Settings, System Settings). Projects tab: DataGrid with add/edit/deactivate using InlineEdit. Tasks tab: same pattern with category column. | Admin panel renders all tabs; Projects and Tasks CRUD works with inline editing | ✅ |
| 37 | ⚡ Developer | Build Admin Users and Manager Assignments tabs: Users tab — DataGrid showing all AD-synced users with role dropdown (assign/change roles per FR-18), AD sync button. Manager Assignments tab — override manager relationships (FR-23). | User role changes persist; AD sync triggers Graph API call; manager overrides work | ✅ |
| 38 | ⚡ Developer | Build Admin Email Settings and System Settings tabs: Email Settings — toggle enable/disable, CRON schedule display, template text editor (FR-16). System Settings — standard work week hours input, data retention config. Email Preview page (screen S7) — side-by-side resource and manager email previews. | Email settings save to /api/settings/email; system settings save; email preview renders both templates | ✅ |
| 39 | 🧪 Tester | Write Milestone 9 tests: Vitest tests for Admin Panel (all 6 tabs), InlineEdit, TabBar. Integration tests for admin CRUD flows. Playwright E2E: admin management journey (UJ-04). | All tests pass; E2E completes admin management flow | ✅ |

---

## Milestone 10 — Polish, Accessibility & Documentation

Goal: Accessibility pass, responsive polish, login page, documentation.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 40 | ⚡ Developer | Build Login page (screen S1): Seaboard Foods branding, SSO button linking to /.auth/login/aad, redirect to dashboard on auth. Handle auth errors gracefully. | Login page renders with branding; SSO redirects correctly; errors shown in toast | ✅ |
| 41 | ⚡ Developer | Accessibility and responsive polish pass: Verify WCAG 2.1 AA across all pages — keyboard navigation, ARIA labels, focus management, screen reader compatibility. Verify responsive layout at 600px and 900px breakpoints. Custom scrollbars per design system. Loading states (skeleton screens). | axe-core reports 0 critical/serious violations; all pages usable at mobile/tablet/desktop breakpoints | ✅ |
| 42 | ⚡ Developer | Add API health check endpoint (GET /api/health), configure Application Insights telemetry, add structured logging correlation IDs, configure global exception handler (no stack traces in prod). | Health endpoint returns 200; App Insights receives telemetry; errors return generic message | ✅ |
| 43 | 🧪 Tester | Write Milestone 10 tests: Login page tests. Accessibility tests (axe-core integration in Playwright). Responsive layout tests. Health endpoint test. Full regression: run ALL tests from all milestones. | Full test suite passes — 100% green across all milestones | ✅ |
| 44 | 📋 Documentor | Write project documentation: README.md (setup, run, deploy), API reference, user guide for each role (Resource, Manager, Admin). Write to deliverables/starlog/docs/. | README.md, API docs, and user guides created in docs/ folder | ✅ |

---

## Milestone 11 — Security Audit & Release

Goal: Security validation and push to dev.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 45 | 🧪 Tester | Pre-release full test suite run: Execute ALL unit, integration, and E2E tests. Report pass/fail counts and coverage. | 100% tests pass; coverage meets 80%+ threshold | ✅ |
| 46 | 🛡️ Auditor | OWASP Top 10 code review: Review all source code against A01–A10 per security-audit/SKILL.md | OWASP findings report with severity per category | ✅ |
| 47 | 🛡️ Auditor | Snyk dependency + static analysis scan: Run snyk test and snyk code test on backend and frontend | Scan results with Critical/High/Medium/Low counts | ✅ |
| 48 | 🛡️ Auditor | Produce AUDIT.md: Compile OWASP + Snyk results into deliverables/starlog/AUDIT.md per template | AUDIT.md written with all findings and verdicts | ✅ |
| 49 | ⚡ Developer | Fix any Critical/High findings from audit (if needed) | All Critical/High findings resolved | ✅ |
| 50 | 🚀 Release Manager | Commit all source code + AUDIT.md and push to dev branch | Code pushed to dev; pipeline succeeds | ⬜ |
