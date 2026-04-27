# TASKS ┬ù USDA Report Management

> **Status:** Pending Approval
> **Created:** April 14, 2026
> **Author:** ?? Project Manager
> **Artifacts:** SPEC.md ? | PROTOTYPE.md ? | PLATFORM.md ? | PLAN.md ?

---

## Progress

| Total | Complete | In Progress | Blocked | Remaining |
|-------|----------|-------------|---------|-----------|
| 44 | 27 | 0 | 11 | 6 |

---

## Prerequisites (must be confirmed before implementation begins)

| # | Item | Owner | Status |
|---|------|-------|--------|
| P1 | Azure resource group `rg-usda-rpt-dev` created; Platform Engineer service principal has Contributor + User Access Administrator | ??? Platform Engineer / Azure Admin | ? |
| P2 | Fabric notebook `nb_usda_mpr_bronze_ingest` parameterized to accept `report_id` (GUID string) | ?? Integrator | ? |
| P3 | Fabric warehouse table renamed `usda_mpr_reports` ? `usda_reports`, `report_program` column added | Data Engineer | ? |
| P4 | Fabric notebook item GUID retrieved and stored in Key Vault as `FabricNotebookId` | ??? Platform Engineer | ? |

> P2 and P4 block the "Run Now" live path only. All other tasks proceed unblocked. `FabricService` is implemented against a stub until P2 confirmed.

---

## Milestone 0 ┬ù Infrastructure

> Azure resources provisioned. Managed Identity wired. Secrets populated. Dev environment live.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ??? Platform Engineer | Create Bicep module `keyvault.bicep` ┬ù Key Vault with soft-delete, purge protection, Managed Identity access policy | `az bicep build` succeeds; Key Vault deployed to `rg-usda-rpt-dev` | Γ£à |
| 2 | ??? Platform Engineer | Create Bicep module `sql.bicep` ┬ù Azure SQL Server + Database (GP_S_Gen5_2), firewall rule for App Service outbound IPs, no SQL credentials | SQL Database accessible from App Service; Managed Identity `db_datareader` + `db_datawriter` granted | Γ£à |
| 3 | ??? Platform Engineer | Create Bicep module `appservice.bicep` ┬ù App Service Plan (B2 Linux) + App Service (.NET 8), system-assigned Managed Identity, HTTPS-only, TLS 1.2 min | App Service deployed; Managed Identity assigned; `dotnet --version` returns 8.x | Γ£à |
| 4 | ??? Platform Engineer | Create Bicep module `swa.bicep` ┬ù Static Web App (Standard SKU), linked backend to App Service | SWA deployed at Standard SKU; `/api/*` proxied to App Service | Γ£à |
| 5 | ??? Platform Engineer | Create Bicep module `monitoring.bicep` ┬ù Log Analytics Workspace + Application Insights; wire diagnostic settings on all resources | App Insights instrumentation key in Key Vault; log categories enabled | Γ£à |
| 6 | ??? Platform Engineer | Create `main.bicep` orchestrator + `parameters/dev.bicepparam`; run full deployment with `az deployment group create --what-if` then live deploy | All 5 modules deploy cleanly; no ARM errors | Γ£à |
| 7 | ??? Platform Engineer | Populate Key Vault secrets: SQL connection string (Managed Identity format), CORS allowed origins (SWA URL + localhost:4280), Fabric workspace GUID, `FabricNotebookId` placeholder | All secrets retrievable via `az keyvault secret show` | Γ£à |

---

## Milestone 1 ┬ù Backend Core

> .NET API scaffold, auth middleware, EF Core entities + migration, service layer, endpoints, Swagger live.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 8 | ? Developer | Scaffold .NET 8 Minimal API project at `source/usda-report-managment/api/` ┬ù `Program.cs` DI skeleton, Swashbuckle, CORS policy (allowlist from config), `appsettings.json`, `appsettings.Development.json` | `dotnet build` succeeds; Swagger UI loads at `http://localhost:5296/swagger` | ≡ƒÜ½ |
| 9 | ? Developer | EF Core entities + `AppDbContext` ┬ù `UsdaReport.cs`, `ReportInactivation.cs`, entity config (unique index on `UPPER(report_name)`, FK constraint), `AppDbContext.cs`, `AddDbContext` registration | `dotnet build` succeeds; entity classes compile | ≡ƒÜ½ |
| 10 | ? Developer | Initial EF Core migration `InitialSchema` ┬ù run `dotnet ef migrations add InitialSchema`, verify generated SQL creates both tables + unique index, run `dotnet ef database update` against local dev DB | Both tables exist in dev SQL; unique index confirmed via SQL query | ≡ƒÜ½ |
| 11 | ? Developer | Auth middleware ┬ù `SwaAuthHandler.cs` (decodes `X-MS-CLIENT-PRINCIPAL` Base64 ? `ClaimsPrincipal`), `DevAuthHandler.cs` (local dev bypass), `ClaimsPrincipalExtensions.ToUserIdentity()`, registered in `Program.cs` per environment | API returns 401 on missing principal header; returns user identity on valid header | ≡ƒÜ½ |
| 12 | ? Developer | `IReportService` / `ReportService` ┬ù `GetActiveAsync()`, `GetInactiveAsync()`, `AddAsync()` (duplicate name throws `DuplicateReportNameException`), `InactivateAsync()` (atomic transaction: UPDATE + INSERT in single `IDbContextTransaction`) | All methods return correct data; atomic inactivation confirmed via rollback test | ≡ƒÜ½ |
| 13 | ? Developer | `IFabricService` / `FabricService` stub ┬ù interface with `TriggerNotebookAsync(Guid reportId)`, stub returns a fake run ID, real implementation deferred until P2 confirmed. Register with DI. | Stub compiles; DI resolves `IFabricService`; returns deterministic fake run ID | ≡ƒÜ½ |
| 14 | ? Developer | FluentValidation validators ┬ù `AddReportRequestValidator` (required fields, URL must be `https://`, max lengths, frequency enum), `InactivateReportRequestValidator` (reason required, min 10 chars, max 500 chars). Register validators. | Validation errors returned as `400 Bad Request` with field-level messages | ≡ƒÜ½ |
| 15 | ? Developer | Global exception middleware ┬ù maps `DuplicateReportNameException` ? 409, `ReportNotFoundException` ? 404, unhandled ? 500 generic message (no stack trace). Structured JSON `ErrorResponse`. | `GET /api/reports/nonexistent` returns `{ "error": "...", "code": "NOT_FOUND" }` with no stack trace | ≡ƒÜ½ |
| 16 | ? Developer | API endpoints ┬ù `ReportsEndpoints.cs` (`GET /api/reports`, `POST /api/reports`), `InactivationsEndpoints.cs` (`POST /api/reports/{id}/inactivate`, `POST /api/reports/{id}/trigger`). All require auth. `.RequireAuthorization()` wired. | All four endpoints appear in Swagger; 401 returned without auth header | ≡ƒÜ½ |
| 17 | ?? Tester | Backend unit tests ┬ù `ReportServiceTests.cs` (8 test cases: GetActive, GetInactive, AddAsync happy path, AddAsync duplicate ? 409, InactivateAsync transaction committed, InactivateAsync reason < 10 chars ? 400, ReportNotFound ? 404, FabricService stub returns fake run ID), `SwaIdentityExtensionsTests.cs` (valid decode, missing header ? 401) | `dotnet test` green; 10 tests pass | ≡ƒÜ½ |
| 18 | ?? Tester | Backend integration tests ┬ù `ReportsEndpointsTests.cs` (`GET /api/reports` 200 + 401, `POST /api/reports` 201 + 400 bad URL + 409 duplicate, `POST /api/reports/{id}/inactivate` 200 + 400 short reason + 404 unknown + atomic commit verified, `POST /api/reports/{id}/trigger` 202 + graceful Fabric failure), CORS preflight blocked for non-allowlisted origin | `dotnet test` green; 12 integration tests pass | ≡ƒÜ½ |

---

## Milestone 2 ┬ù Frontend Core

> React scaffold, SWA auth, MUI theme, apiClient, hooks, AppShell. Authenticated shell loads end-to-end.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 19 | ? Developer | Scaffold React + TypeScript project at `source/usda-report-managment/web/` via Vite. Add `staticwebapp.config.json` (auth redirect `/.auth/login/aad`, nav fallback, `/api/*` exclusions). Add Lato font `<link>` to `index.html`. | `npm run build` succeeds; `index.html` loads Lato from Google Fonts | Γ£à |
| 20 | ? Developer | MUI theme ┬ù `src/theme/theme.ts` per Designer ┬º5.1 (authoritative). `ORANGE_DARK = '#D45A27'` for hover contrast. All palette keys, typography scale, component overrides. Wrap `main.tsx` in `<ThemeProvider>`. | MUI `Button` renders `#02519B`; hover flips to `#D45A27`; Lato applied globally | Γ£à |
| 21 | ? Developer | TypeScript types ┬ù `src/types/reports.ts`: `UsdaReport`, `InactiveReportView`, `AddReportFormValues`, `AddReportPayload`, `InactivateReportPayload`, `CurrentUser`, `SwaUser` | `tsc --noEmit` succeeds with no errors | Γ£à |
| 22 | ? Developer | SWA auth utilities ┬ù `src/auth/swaAuth.ts` (`getSwaUser()`, `toCurrentUser()`, `logout()`), `UserProvider.tsx` (mount calls `getSwaUser()`, redirects to `/.auth/login/aad` if null, exposes `useCurrentUser()` hook), `NotificationContext.tsx` (`showNotification()`, `useNotification()`) | `useCurrentUser()` returns `CurrentUser` with `displayName`, `email`, `initials` | Γ£à |
| 23 | ? Developer | `apiClient.ts` ┬ù typed native `fetch` wrapper (`get`, `post`, `delete`), `ApiError` class with `status` + `message`, no auth headers (SWA cookie is automatic) | `apiClient.get<UsdaReport[]>('/api/reports')` compiles; `ApiError` thrown on non-2xx | Γ£à |
| 24 | ? Developer | Data hooks ┬ù `useReports()` (fetches active reports, exposes `reports`, `loading`, `error`, `refetch()`), `useInactiveReports()` (same shape for inactive), `addReport()` and `inactivateReport()` mutation functions returned from hooks | Hooks compile; `loading ? false` after fetch resolves | Γ£à |
| 25 | ? Developer | `AppShell.tsx` ┬ù MUI AppBar with `linear-gradient(135deg, #013d76, #02519B)`, app title, user avatar chip (initials from `useCurrentUser()`), permanent Drawer (240px), two `NavItem` components with active state and count badges, `<Outlet>` for route content, `React Router v6` config in `App.tsx` | Shell renders at `localhost:4280`; nav highlights active route; avatar shows initials | Γ£à |
| 26 | ? Developer | `Notification.tsx` ┬ù MUI `Snackbar` + `Alert`, anchored top-right, auto-dismiss at 5s, slide-in animation, types: success/error/info/warning with icons. Wired to `NotificationContext`. | `showNotification('success', 'Test', 'Works')` shows green toast, auto-dismisses | Γ£à |
| 27 | ?? Tester | Frontend unit tests ┬ù `swaAuth.test.ts` (mock fetch `/.auth/me`: authenticated user, unauthenticated null, `toCurrentUser()` initials derivation), `Notification.test.tsx` (renders on `showNotification()`, auto-dismisses, dismiss button works) | `npm run test` green; 6 tests pass | Γ£à |

---

## Milestone 3 ┬ù Active Reports Feature

> Full Add + Inactivate workflows working against dev SQL. All form validation and modal interactions complete.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 28 | ? Developer | `ActiveReportsPage` + `ReportsTable` ┬ù MUI `Table` with `stickyHeader`, sortable columns (Report ID, Name, Program, Category, Frequency, Source URL as link `target="_blank"`, Date Added), `ProgramChip` (MPR=blue, MARS=green), `FrequencyChip` (purple), client-side search filter on Name + Category + slug_id, checkbox column with select-all, empty state styled per design system | Reports load from `/api/reports`; sort works; search filters by slug_id | Γ£à |
| 29 | ? Developer | `AddReportModal` Step 1 ┬ù MUI `Dialog`, form fields (Report Name, Report Program dropdown MPR/MARS, USDA Category, Source URL, Description, Frequency, Data Start Date), inline field validation, URL `https://` check, `POST /api/reports` on save, `409` ? inline duplicate name error, store `reportId` on `201`, advance to Step 2 | Form validates all fields; submit calls API; 409 shows inline error on name field | Γ£à |
| 30 | ? Developer | `AddReportModal` Step 2 ┬ù two card selectors ("Run Now" / "Schedule with Next Run"), Confirm button disabled until selection, on Run Now calls `POST /api/reports/{id}/trigger` (stub), success notification with Fabric run ID, on Schedule shows success notification without run ID, close + `refetch()` + update count badges | Both run paths show correct notification; report appears in table after close | Γ£à |
| 31 | ? Developer | `InactivateModal` ┬ù MUI `Dialog`, report name in accent box, `Alert severity="warning"`, reason `TextField multiline` (maxLength 500), live char counter (green at =10 chars), Confirm button disabled until valid, on confirm calls `POST /api/reports/{id}/inactivate`, close + `refetch()` active + inactive + update badges | Confirm disabled < 10 chars; inactivation removes report from active table | Γ£à |
| 32 | ?? Designer | Design QA ┬ù Active Reports screen: verify gradient AppBar, drawer width 240px, chip colors (MPR `#1565C0`, MARS `#2E7D32`, Frequency `#4527A0`), hover states on table rows (`#F7FBFF`), modal backdrop blur, spring animation on Dialog open, char counter colors, danger button `#F44336`, empty state styling | All checklist items pass; no WCAG AA violations on primary interactive elements | Γ£à |
| 33 | ?? Tester | Frontend unit tests ┬ù `ReportsTable.test.tsx` (renders rows, search filters by slug_id, sort toggles asc/desc, empty state shows on no match, checkbox select-all), `AddReportModal.test.tsx` (Step 1 validation: required fields, invalid URL, duplicate 409 inline error; Step 2: both run paths, confirm disabled until selection), `InactivateModal.test.tsx` (char counter, confirm disabled < 10 chars, submit calls inactivate endpoint) | `npm run test` green; 18 new tests pass | Γ£à |

---

## Milestone 4 ┬ù Inactive Reports + Bulk Actions

> Inactive Reports view complete. Bulk action toolbar for multi-report run/deactivate.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 34 | ? Developer | `InactiveReportsPage` + `InactiveTable` ┬ù read-only MUI Table, columns: Report ID (slug_id + slug_number stacked), Name, Program chip, USDA Category, Frequency chip, Data Range (start_date ┬ù inactivated_date, two-line stacked format), Inactivated By, Reason (truncated with tooltip), Status chip (Inactive = red). No Add button, no Actions column. Search by Name + Category + slug_id. | Inactive reports load from `/api/reports?status=inactive`; date range format correct; no action buttons visible | Γ£à |
| 35 | ? Developer | `BulkActionBar` ┬ù appears when =1 checkbox selected (animated `fadeUp`), shows count label, "Run Selected" button (triggers notification with all slug_ids + fake run ID), "Deactivate Selected" (1 selected ? opens `InactivateModal`; 2+ selected ? warning notification requiring one-at-a-time), "Clear" button | Bar animates in on first checkbox; Run Selected notification lists all slug_ids; Deactivate 2+ shows warning | Γ£à |
| 36 | ?? Designer | Design QA ┬ù Inactive Reports screen: date range two-line format, Status chip red tint, read-only table (no hover action affordance), BulkActionBar blue background `#EFF6FF`, Run Selected vs Deactivate button color distinction | All checklist items pass | Γ£à |
| 37 | ?? Tester | Frontend unit tests ┬ù `InactiveReportsPage.test.tsx` (renders inactive rows, date range format displayed, no action column, search works), `BulkActionBar.test.tsx` (hidden at 0 selected, shows at 1+, count label updates, Run Selected fires notification, Deactivate 1?modal, Deactivate 2+?warning) | `npm run test` green; 10 new tests pass | Γ£à |

---

## Milestone 5 ┬ù Seed Data

> 13 existing MPR reports migrated into dev Azure SQL so the app launches with realistic data.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 38 | ? Developer | Create `api/Data/Seeds/seed_initial_reports.sql` ┬ù 13 MPR report `INSERT` statements sourced from `wh_analytics_operational.usda_mpr_reports`. Each row includes: `report_id` (GUID), `report_name`, `report_program = 'MPR'`, `usda_category`, `source_url`, `frequency`, `data_start_date`, `status = 'Active'`, `added_date`, `added_by_upn = 'system@seaboardfoods.com'`, `slug_id`, `slug_number`. Script is idempotent (`IF NOT EXISTS`). No prod execution guard required at SQL level ┬ù deployment process gates environment. | Script executes cleanly against dev SQL; 13 rows visible in `GET /api/reports`; no duplicates on re-run | Γ£à |

---

## Milestone 6 ┬ù End-to-End Tests

> Playwright E2E tests covering all 4 SPEC user journeys. 100% pass gate.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 39 | ?? Tester | E2E scaffold ┬ù `source/usda-report-managment/e2e/` folder, `playwright.config.ts` (base URL `http://localhost:4280`, auth state stored in `playwright/.auth/`), Playwright login fixture (navigates `/.auth/login/aad` mock via SWA CLI dev mode) | `npx playwright install` succeeds; auth fixture logs in and saves state | ? |
| 40 | ?? Tester | `journey1-view-catalog.spec.ts` ┬ù authenticated load, active count badge shows 13, search by slug_id `SL-3457` filters to 1 row, sort by Name asc/desc toggles, Inactive nav item loads inactive view | All assertions pass; run time < 30s | ? |
| 41 | ?? Tester | `journey2-add-report.spec.ts` + `journey2b-schedule.spec.ts` ┬ù Add Report modal opens, form validation fires on empty submit, valid form submits, Step 2 shows, Run Now path: notification contains "Job ID:", report appears in table. Schedule path: notification says "next scheduled run", report appears. `IFabricService` mocked via environment flag until P2 confirmed. | Both E2E specs green; run time < 60s each | ? |
| 42 | ?? Tester | `journey3-inactivate.spec.ts` ┬ù select 1 report via checkbox, Bulk bar appears, Deactivate Selected opens modal, reason < 10 chars = Confirm disabled, valid reason enables Confirm, confirm removes from active table, report appears in Inactive tab | E2E spec green; run time < 30s | ? |
| 43 | ?? Tester | `journey4-inactive-log.spec.ts` ┬ù navigate to Inactive tab, table shows 3 seeded inactive rows, date range format displayed (`MM/DD/YYYY ┬ù MM/DD/YYYY`), Frequency column present in position 5, no Actions column, search filters correctly | E2E spec green; run time < 20s | ? |

---

## Milestone 7 ┬ù Fabric Live Integration (blocked on P2)

> ?? Blocked until Integrator confirms P2 (notebook parameterization) and P4 (notebook GUID in Key Vault).

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 44 | ? Developer | Implement live `FabricService` ┬ù `System.Net.Http.HttpClient` typed client, `DefaultAzureCredential` ? Fabric REST API bearer token, POST to Fabric Job Scheduler endpoint with `{ "configuration": { "parameters": { "report_id": "<guid>" } } }`, captures job run ID, non-blocking failure (catches exception, logs, returns null run ID). Swap stub registration in DI. | `POST /api/reports/{id}/trigger` calls live Fabric API in dev; Fabric job run ID returned in response; failure does not return HTTP 500 | ? |

---

## Blocker Log

| # | Task Blocked | Blocker | Resolution |
|---|-------------|---------|------------|
| B1 | Tasks 30, 44 | P2 ┬ù Fabric notebook not yet parameterized | Implement stub; de-mock when P2 confirmed |
| B2 | Task 44 | P4 ┬ù Fabric notebook GUID not in Key Vault | Platform Engineer stores placeholder; real value added when P2 done |
| B3 | Tasks 8-18 | .NET 8 SDK not installed on dev machine (7.0.306 found; 8.0.x required). All code and tests written ┬ù cannot build or run until SDK installed. | Install from https://dotnet.microsoft.com/download/dotnet/8.0 |

---

## Agent Summary

| Agent | Tasks | Milestones |
|-------|-------|------------|
| ??? Platform Engineer | 1┬û7 | M0 |
| ? Developer | 8┬û16, 19┬û26, 28┬û31, 34┬û35, 38, 44 | M1, M2, M3, M4, M5, M7 |
| ?? Designer | 32, 36 | M3, M4 |
| ?? Tester | 17┬û18, 27, 33, 37, 39┬û43 | M1, M2, M3, M4, M6 |


