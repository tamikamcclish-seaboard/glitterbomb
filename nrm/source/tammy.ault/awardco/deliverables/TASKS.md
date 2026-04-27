# TASKS.md — 1471-HR Award System (Blink Recognition Platform)

> **Status:** Draft — Awaiting User Approval
> **Author:** 📌 Project Manager
> **Created:** 2026-04-10
> **Project:** 1471-HR Award System
> **Phase:** 5 — Tasks
> **Source:** SPEC.md, PLATFORM.md, PLAN.md (All Draft)

---

## Progress

| Metric | Value |
|--------|-------|
| Total Tasks | 55 |
| Completed | 54 |
| In Progress | 0 |
| Not Started | 1 |
| Current Milestone | 14 (Security Audit & Release) |

---

## Milestone 1 — Walking Skeleton (Infrastructure + Empty App + Auth)

Goal: Deployable infrastructure with an empty React app and .NET API connected through SWA auth.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | 🏗️ Platform Engineer | Create Bicep modules: main.bicep, swa.bicep, appservice.bicep, sql.bicep, functions.bicep, keyvault.bicep, monitoring.bicep per PLAN.md §9 | `az bicep build` succeeds on all modules; parameter files for dev/staging/prod | ⬜ |
| 2 | ⚡ Developer | Scaffold .NET 8 Web API project (Award.Api) with folder structure per PLAN.md §6: Controllers, Services, Repositories, Models, DTOs, Validators, Middleware, Auth. Add NuGet packages: EF Core, FluentValidation, Serilog, Microsoft.Graph, Swashbuckle, QuestPDF. Configure Program.cs with DI, Serilog, Swagger, CORS. | `dotnet build` succeeds; Swagger UI loads at /swagger | ✅ |
| 3 | ⚡ Developer | Implement SWA auth middleware: SwaAuthHandler to parse X-MS-CLIENT-PRINCIPAL header. Implement TokenAuthMiddleware for reward claim token validation (HMAC-signed, 30-day expiry). Implement RoleAuthorizationMiddleware for role checking (Employee, Manager, HR Admin, Payroll). | Auth middleware parses test principal; token auth validates/rejects correctly; unauthorized returns 401 | ✅ |
| 4 | ⚡ Developer | Create EF Core DbContext (AwardDbContext) with all 12 entities per PLAN.md §3: Employees, RecognitionEvents, RewardTransactions, PayrollExports, PayrollExportLines, BudgetAllocations, RewardSchedule, RecognitionRules, PhysicalCardQueue, IntegrationLogs, EmailLogs, SystemSettings. Include configurations, indexes, relationships, seed data for recognition rules and default budgets. | `dotnet ef migrations add InitialCreate` succeeds; `dotnet ef database update` creates schema | ✅ |
| 5 | ⚡ Developer | Scaffold React + TypeScript + Vite frontend project per PLAN.md §5. Install MUI, React Router, Recharts, Axios, QRCode.react. Create MUI theme with Seaboard design tokens. Configure SWA auth helpers and token-based auth context. | `npm run build` succeeds; `npm run dev` serves empty shell | ✅ |
| 6 | ⚡ Developer | Build AppShell layout: GradientHeader, SidebarNav with role-based navigation (HR Admin sees all screens; Manager sees Manager Calendar; Payroll sees Payroll Exports + Reports). Wire up AuthContext and TokenAuthContext. | App shell renders with sidebar nav, role-based menu items, gradient header | ✅ |
| 7 | ⚡ Developer | Scaffold Azure Functions project (Award.Functions): RecognitionEngineFunction, AdpSyncFunction, PayrollExportFunction, ManagerNotificationFunction. Configure isolated worker, EF Core, and Graph SDK. | `dotnet build` succeeds on functions project; all 4 functions registered | ✅ |
| 8 | ⚡ Developer | Configure SWA CLI for local 3-process dev stack: swa-cli.config.json linking .NET backend, Vite frontend, SWA CLI proxy. Add npm scripts. | `swa start` boots all processes; localhost:4280 shows React app with emulated auth | ✅ |
| 9 | 🧪 Tester | Write Milestone 1 tests: Backend — xUnit tests for SWA auth middleware, token auth (generation, validation, expiry, tampering), role authorization. Frontend — Vitest tests for auth contexts, AppShell rendering, sidebar nav role filtering. | All tests pass; `dotnet test` and `npm test` both green | ✅ |

---

## Milestone 2 — ADP Integration & Employee Data Layer

Goal: Employee data sync from ADP HRIS with full CRUD API.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 10 | ⚡ Developer | Implement EmployeesController + EmployeeService + EmployeeRepository: GET /api/employees (filterable by cost center, email status, active), GET /api/employees/{id}. HR Admin only. | Employee list/detail endpoints return correct data with filtering | ✅ |
| 11 | ⚡ Developer | Implement AdpSyncService: POST /api/employees/sync (trigger on-demand sync), GET /api/employees/sync/status. Build ADP HRIS API client (design for API-first with SFTP file fallback per OQ-03). Upsert employees with birthday, hire date, email, manager, cost center, pay group, file #. Log to IntegrationLogs. | Sync endpoint callable by admin; employees upserted from ADP; integration log created | ✅ |
| 12 | ⚡ Developer | Implement AdpSyncFunction (Azure Functions timer trigger): Daily scheduled sync at 2:00 AM CST. Calls same AdpSyncService logic. Handles pagination for large employee sets. Error handling with retry. | Function runs on timer; employees synced; errors logged | ✅ |
| 13 | 🧪 Tester | Write Milestone 2 tests: Integration tests for employee endpoints. Unit tests for AdpSyncService (upsert logic, duplicate handling, manager relationship mapping). Mock ADP API client. | All tests pass; sync logic verified with mocks | ✅ |

---

## Milestone 3 — Recognition Engine (Core Feature)

Goal: Automated recognition event detection and delivery for all 4 event types.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 14 | ⚡ Developer | Implement RecognitionService: event detection logic — query Employees for today's birthdays, hire anniversaries (all years), milestone anniversaries (every 5 years per FR-05), and first days. Create RecognitionEvent records with correct type, delivery method, and reward flag. | Service correctly identifies all 4 event types; milestone years detected accurately | ✅ |
| 15 | ⚡ Developer | Implement EmailService: send recognition emails via Microsoft Graph API. Branded templates for each event type. Manager notification emails with employee name, event type, and date. Log all email deliveries to EmailLogs. | Recognition emails sent via Graph API; email logs created; error handling works | ✅ |
| 16 | ⚡ Developer | Implement RecognitionEngineFunction (Azure Functions daily timer): Run at midnight CST. Call RecognitionService to detect events. For email employees: trigger EmailService. For production workers: queue PhysicalCardQueue entry. For milestone events: create pending RewardTransaction with redemption token. | Function detects events; emails sent; cards queued; rewards created with tokens | ✅ |
| 17 | ⚡ Developer | Implement ManagerNotificationFunction (Azure Functions daily timer): Query for recognition events 7 days ahead. Send manager notification emails via Graph API. Track ManagerNotified flag. | Manager notifications sent ~7 days before events; notifications logged | ✅ |
| 18 | ⚡ Developer | Implement RecognitionEventsController: GET /api/recognition-events (filterable by type, date range, status, cost center), GET /api/recognition-events/upcoming (managers: team only), POST /api/recognition-events/manual (HR admin manual trigger per FR-26). | All endpoints work with proper role-based filtering | ✅ |
| 19 | 🧪 Tester | Write Milestone 3 tests: Unit tests for recognition engine (date matching, milestone detection, first-day one-time logic). Unit tests for email service (mocked Graph client). Integration tests for recognition endpoints. Test edge cases: leap year birthdays, same-day hire, multiple events for one employee. | All tests pass; edge cases covered; 100% detection accuracy | ✅ |

---

## Milestone 4 — Reward Selection & Token-Based Redemption

Goal: Complete reward selection flow with token-based access for production workers.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 20 | ⚡ Developer | Implement TokenService: generate HMAC-signed redemption tokens (30-day expiry, maps to employee + recognition event), validate tokens, reject expired/tampered tokens. Single-use for selection (token remains valid for viewing but selection locks). | Token generation/validation works; expired tokens rejected; tampered tokens rejected | ✅ |
| 21 | ⚡ Developer | Implement RewardService + RewardsController: GET /api/rewards/claim/{token} (get reward details), POST /api/rewards/claim/{token} (submit selection — gift card, catalog item, or cash/payroll). Log all required fields per FR-14. Send confirmation email. Deduct from budget. | Reward claim flow works end-to-end; all fields logged; budget deducted; confirmation sent | ✅ |
| 22 | ⚡ Developer | Implement RewardSchedule management: GET/PUT /api/rewards/schedule. HR admin configures milestone year → reward amount mapping. Seed default schedule (configurable). | Reward schedule CRUD works; engine uses schedule for milestone amounts | ✅ |
| 23 | ⚡ Developer | Implement reward list/detail for HR admin: GET /api/rewards (filterable by status, date range, cost center, employee), GET /api/rewards/{id}. | HR admin can view all reward transactions with filtering | ✅ |
| 24 | 🧪 Tester | Write Milestone 4 tests: Token generation/validation/expiry/tampering tests. Reward claim integration tests (submit selection, verify logging, budget deduction). Reward schedule CRUD tests. Authorization tests (token-based vs. Entra). | All tests pass; token security verified; claim flow validated | ✅ |

---

## Milestone 5 — Payroll Integration

Goal: Reward transaction export to ADP and UKG payroll systems.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 25 | ⚡ Developer | Implement PayrollExportService: build export payload with all required fields (Employee ID, Name, Date, Amount, Cost Center, File #, Pay Group). Support ADP and UKG as target systems. Generate CSV and Excel files via CsvHelper/ClosedXML. Log to PayrollExports and PayrollExportLines. | Export generates correct payloads; CSV/Excel files valid; all fields present | ✅ |
| 26 | ⚡ Developer | Implement PayrollController: POST /api/payroll/export (trigger export, specify target), GET /api/payroll/exports (list history), GET /api/payroll/exports/{id} (detail with line items), GET /api/payroll/exports/{id}/download (download CSV/Excel). HR Admin + Payroll roles. | All endpoints work; export history tracked; files downloadable | ✅ |
| 27 | ⚡ Developer | Implement PayrollExportFunction (Azure Functions): Scheduled export (weekly or configurable) and on-demand via HTTP trigger. Build API/SFTP transmission logic (with manual CSV fallback per FR-18). Comprehensive error handling and retry. | Function runs on schedule; transmits to ADP/UKG or generates manual export; errors logged | ✅ |
| 28 | 🧪 Tester | Write Milestone 5 tests: Unit tests for payroll export service (payload building, CSV/Excel generation, field validation). Integration tests for payroll endpoints. Test export with various reward types and data combinations. | All tests pass; export files validated for correctness | ✅ |

---

## Milestone 6 — Physical Card Generation

Goal: PDF card generation and print queue management for production workers.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 29 | ⚡ Developer | Implement PdfCardGenerator: Generate branded PDF recognition cards using QuestPDF. Include employee name, milestone details, congratulations message, and QR code (linking to reward claim portal for milestones). Templates per event type (birthday, anniversary, milestone, first day). | PDF generated with correct content; QR code links to valid claim URL; branded design | ✅ |
| 30 | ⚡ Developer | Implement CardService + CardsController: GET /api/cards/queue (list pending), GET /api/cards/{id}/pdf (download PDF), PATCH /api/cards/{id}/status (update: printed, distributed), POST /api/cards/batch-print (generate PDFs for multiple queued cards). | Card queue management works; PDFs downloadable; status tracking accurate | ✅ |
| 31 | 🧪 Tester | Write Milestone 6 tests: Unit tests for PDF generation (content validation, QR code correctness). Integration tests for card endpoints. Test batch generation. | All tests pass; PDFs validated | ✅ |

---

## Milestone 7 — Budget Tracking

Goal: Cost center budget management with utilization tracking.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 32 | ⚡ Developer | Implement BudgetService + BudgetsController: GET /api/budgets (all), GET /api/budgets/{costCenter} (detail with transactions), PUT /api/budgets/{costCenter} (update allocation), GET /api/budgets/summary (utilization across all). Seed default budgets: Animal Ops $31,500, Plant Ops $31,500, KC $7,000. | Budget CRUD works; utilization calculation accurate; seeded defaults present | ✅ |
| 33 | 🧪 Tester | Write Milestone 7 tests: Unit tests for budget calculations (spending aggregation, utilization %). Integration tests for budget endpoints. Test budget deduction on reward selection (cross-service). | All tests pass; budget math verified | ✅ |

---

## Milestone 8 — Configuration & Admin APIs

Goal: Recognition rules, system settings, and integration health monitoring.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 34 | ⚡ Developer | Implement ConfigService + ConfigController: GET/PUT /api/config/recognition-rules (enable/disable events, email templates, card message templates, manager notification days). GET/PUT /api/config/settings (system settings). HR Admin only. | Config endpoints work; changes persist; only admins can access | ✅ |
| 35 | ⚡ Developer | Implement IntegrationsController: GET /api/integrations/status (dashboard data — last sync time, last export time, error counts, system health for ADP, Graph API, payroll). | Integration health endpoint returns accurate status for all integrations | ✅ |
| 36 | 🧪 Tester | Write Milestone 8 tests: Unit tests for config service. Integration tests for config and integration status endpoints. | All tests pass | ✅ |

---

## Milestone 9 — Reports APIs

Goal: Operational, financial, and compliance reporting with export.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 37 | ⚡ Developer | Implement ReportService + ReportsController: GET /api/reports/operational (upcoming events, reward selections by type, integration status). GET /api/reports/financial (budget utilization by cost center, spending trends, avg reward by milestone). GET /api/reports/compliance (all reward transactions with tax data, payroll audit trail). All support filtering per FR-32. | All 3 report types return correct filtered data | ✅ |
| 38 | ⚡ Developer | Implement report metrics: GET /api/reports/metrics (events/month, selection breakdown %, budget utilization %, cost per event, claim rate per FR-34). Implement report export: GET /api/reports/export?format={csv\|xlsx} per FR-33. | Metrics calculated correctly; CSV/Excel exports valid | ✅ |
| 39 | 🧪 Tester | Write Milestone 9 tests: Unit tests for report calculations and aggregations. Integration tests for all report endpoints. Export file validation. | All tests pass; reports and exports verified | ✅ |

---

## Milestone 10 — Frontend: HR Dashboard & Recognition Events Pages

Goal: Core HR admin-facing pages.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 40 | ⚡ Developer | Build shared UI components per PLAN.md §5: StatusChip (semantic colors for event/card/reward/export statuses), MetricCard, DataGrid (sortable/filterable/paginated), FilterPanel, ExportDropdown, ToastNotification, ConfirmModal, EmptyState, TimelineView. | Components render correctly with Seaboard design tokens; all responsive | ✅ |
| 41 | ⚡ Developer | Build HR Dashboard page (S2): MetricCards for today's events, pending cards, pending rewards, budget utilization. TimelineView for recent integration events. Quick links to recognition events, card queue, payroll exports. | Dashboard loads data from APIs; metrics accurate; responsive | ✅ |
| 42 | ⚡ Developer | Build Recognition Events page (S3): RecognitionCalendar component (calendar view of upcoming events). DataGrid with event list (filterable by type, date, cost center, status). Manual trigger button (ConfirmModal). | Events page shows calendar and list; filtering works; manual trigger works | ✅ |
| 43 | 🧪 Tester | Write Milestone 10 tests: Vitest + RTL tests for all shared components, dashboard, recognition events page. | All component and page tests pass | ✅ |

---

## Milestone 11 — Frontend: Reward Management & Card Queue Pages

Goal: Reward tracking and physical card management UI.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 44 | ⚡ Developer | Build Reward Management page (S4): DataGrid of all reward transactions (filterable by status, date, cost center, type). Reward detail expandable rows. Reward schedule configuration panel. | Reward list with filtering; schedule config works; responsive | ✅ |
| 45 | ⚡ Developer | Build Card Print Queue page (S5): DataGrid of pending physical cards with status tracking. CardPreview thumbnail component. Batch print button. Status update buttons (printed, distributed). | Card queue management works; PDFs downloadable; batch print works | ✅ |
| 46 | ⚡ Developer | Build Reward Claim Portal page (S11): Token-based access (no Entra ID required). Shows recognition message, milestone details. RewardSelector component: gift card, catalog item, cash/payroll selection. Confirmation step. Mobile-optimized for production workers on phone. | Claim flow works end-to-end via token; mobile responsive; confirmation displayed | ✅ |
| 47 | 🧪 Tester | Write Milestone 11 tests: Vitest tests for reward management, card queue, and claim portal pages. Test token-based auth flow. | All tests pass | ✅ |

---

## Milestone 12 — Frontend: Payroll, Budget & Reports Pages

Goal: Financial tracking and reporting UI.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 48 | ⚡ Developer | Build Payroll Exports page (S6): Export history DataGrid. Trigger export button (select target: ADP, UKG, Both). Download CSV/Excel buttons. Export detail with line items. | Export management works; downloads function; history tracked | ✅ |
| 49 | ⚡ Developer | Build Budget Dashboard page (S7): BudgetGauge components for each cost center. MetricCards for totals. Transaction history DataGrid. Budget edit capability for HR admin. | Budget visualization accurate; edit works; responsive | ✅ |
| 50 | ⚡ Developer | Build Reports page (S8): Report type tabs (operational, financial, compliance, metrics). FilterPanel with all filter criteria. DataGrid with sortable results. ExportDropdown for CSV/Excel. | All report types render; filtering works; export downloads | ✅ |
| 51 | 🧪 Tester | Write Milestone 12 tests: Vitest tests for payroll, budget, and reports pages. | All tests pass | ✅ |

---

## Milestone 13 — Frontend: Configuration & Manager Pages

Goal: Admin configuration and manager-facing views.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 52 | ⚡ Developer | Build Configuration page (S9): Recognition rules editor (enable/disable, email templates, card messages, notification timing). System settings. Integration health monitoring dashboard. Build Manager Calendar page (S10): Calendar view of team upcoming events. Build Login page (S1): Seaboard branding, SSO button. | All config, manager, and login pages functional and responsive | ✅ |
| 53 | 🧪 Tester | Write Milestone 13 tests: Vitest tests for config, manager calendar, and login pages. Full regression: run ALL tests from all milestones. | Full test suite passes — 100% green | ✅ |

---

## Milestone 14 — Security Audit & Release

Goal: Security validation, documentation, and push to dev.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 54 | 🛡️ Auditor | OWASP Top 10 code review + Snyk scans. Produce AUDIT.md with findings. Validate token security, input validation, role enforcement, data immutability. | AUDIT.md written; all Critical/High findings resolved | ✅ |
| 55 | 🚀 Release Manager | Commit all source code + deliverables and push to dev branch | Code pushed to dev; pipeline succeeds | ⬜ |

---

*End of TASKS.md*
