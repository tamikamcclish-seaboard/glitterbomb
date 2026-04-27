# Guymon Visitor Sign-In Kiosk — Tasks

> **Status:** In Progress
> **Spec:** [SPEC.md](SPEC.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Date:** 2026-04-09
> **Approved by:** _Pending_

---

## Progress

- **Total:** 42
- **Complete:** 4 ✅
- **In Progress:** 0 🔄
- **Blocked:** 0 🚫
- **Remaining:** 38 ⬜

---

## Milestone 1 — Foundation & Scaffold

> Walking skeleton: project structure, infrastructure-as-code, authentication, database, and local dev stack. All downstream milestones depend on this foundation.

| # | Agent | Task | Done Condition | Reqs | Status |
|---|-------|------|----------------|------|--------|
| 1 | 🏗️ Platform Engineer | **Bicep modules** — Create `infra/main.bicep` orchestrator + `modules/swa.bicep`, `modules/appservice.bicep`, `modules/mysql.bicep`, `modules/insights.bicep`, `modules/keyvault.bicep`. All resources per PLAN.md Infrastructure section (SKUs, naming, region, TLS 1.2, HTTPS-only, diagnostic settings, managed identity). | `az bicep build --file main.bicep` succeeds; all 5 modules compile without errors | NF5, NF6, NF8 | ✅ |
| 2 | 🧪 Tester | **Bicep validation tests** — Verify module outputs, resource types, SKU selections, HTTPS enforcement, TLS settings, and diagnostic settings via `az bicep build` and what-if deployment dry-run. | All validation checks pass | NF5, NF6, NF8 | ✅ |
| 3 | ⚡ Developer | **Scaffold .NET 8 Minimal API** — Create `GuymonVisitorApi` project with `Program.cs` (DI, Swagger, CORS, rate limiting middleware), `SwaAuthHandler.cs`, `DevAuthHandler.cs`, `GET /api/health` endpoint (DB connectivity check). Configure `appsettings.json` + `appsettings.Development.json`. Port 5296. Swagger gated to `IsDevelopment()`. Rate limit: fixed window 10 req/min per IP on POST /api/visitors. | `dotnet build` succeeds; `dotnet run` starts; GET /api/health returns 200; Swagger UI renders in dev mode | F10, F18, NF3, NF7, NF9 | ✅ |
| 4 | 🧪 Tester | **Backend scaffold tests** — xUnit tests: `SwaAuthHandler` decodes valid/invalid `X-MS-CLIENT-PRINCIPAL` header; `DevAuthHandler` auto-authenticates; rate limiter returns 429 after 10 requests; health endpoint returns 200; Swagger loads in dev only. | xUnit tests pass 100% | F10, F18, NF3, NF7, NF9 | ✅ |
| 5 | ⚡ Developer | **EF Core data model** — Create `AppDbContext`, entities (`Visitor`, `Contact`, `Purpose` per PLAN.md Data Model), Pomelo MySQL provider, initial migration, `HasData()` seed (6 purposes + 4 sample contacts matching PROTOTYPE.md: S. Martinez, M. Chen, T. Wilson, B. Adams). Indexes per PLAN.md. | `dotnet ef migrations add` succeeds; `dotnet ef database update` applies to local MySQL; seed data present in all 3 tables | F2, F4, F6, F16, NF8 | ⬜ |
| 6 | 🧪 Tester | **Data model tests** — xUnit tests: DbContext creates all tables; entity constraints enforced (NOT NULL, UNIQUE email, FK relationships); seed data present (6 purposes, 4 contacts); indexes exist. Use in-memory or test container. | xUnit tests pass 100% | F2, F4, F6, F16, NF8 | ⬜ |
| 7 | ⚡ Developer | **Scaffold React + TypeScript + Vite** — Create frontend project with Vite 6.x, React 19, TypeScript 5.x, MUI 6.x. Create `seaboardTheme.ts` with all design tokens from PLAN.md (palette, typography, 44px button heights). Configure routing: `/`, `/sign-in`, `/confirmation` (anonymous), `/dashboard`, `/log`, `/contacts` (authenticated). Create `staticwebapp.config.json` per PLAN.md. | `npm run build` succeeds; `npm run dev` renders app at localhost:5173; all 6 routes resolve | F1, NF1, NF2, NF4, NF11 | ⬜ |
| 8 | 🧪 Tester | **Frontend scaffold tests** — Vitest tests: App component renders; all 6 routes resolve to correct page stubs; Seaboard theme tokens applied (primary color, font family); staticwebapp.config.json has correct route rules. | Vitest tests pass 100% | F1, NF1, NF2, NF4, NF11 | ⬜ |
| 9 | ⚡ Developer | **SWA auth integration** — Create `swaAuth.ts` (getSwaUser, toCurrentUser, logout helpers), `UserProvider.tsx` (React context, redirect to `/.auth/login/aad` if unauthenticated), `apiClient.ts` (Axios instance, baseURL empty, no auth interceptor). Wrap admin routes in `<UserProvider>`. | Admin routes redirect to login when unauthenticated; `UserProvider` exposes user context; `apiClient` makes relative API calls | F10, F18 | ⬜ |
| 10 | 🧪 Tester | **Auth integration tests** — Vitest tests: `getSwaUser` parses mock `/.auth/me` response; `UserProvider` redirects when unauthenticated; `UserProvider` provides user when authenticated; `apiClient` uses correct baseURL. | Vitest tests pass 100% | F10, F18 | ⬜ |
| 11 | 🧪 Tester | **Milestone 1 — Full suite verification** — Run all backend (xUnit) and frontend (Vitest) tests from tasks 2–10. Confirm zero regressions across the entire M1 test suite. | All M1 tests pass; zero failures, zero skips | — | ⬜ |

---

## Milestone 2 — Kiosk Flow (Screens 1–3)

> Public-facing visitor sign-in experience: form submission, host notification, confirmation with auto-return. No authentication required for kiosk screens.

| # | Agent | Task | Done Condition | Reqs | Status |
|---|-------|------|----------------|------|--------|
| 12 | ⚡ Developer | **Backend — Kiosk endpoints** — Implement `VisitorsController.POST /api/visitors` (anonymous, rate-limited, validates DTO, persists record, sets server-side date/time, triggers notification), `PurposesController.GET /api/purposes` (anonymous, returns all purposes), `ContactsController.GET /api/contacts/active` (anonymous, returns active contacts only). Create `IVisitorService` / `VisitorService` with create logic. Request DTOs with `[Required]`, `[MaxLength]` validation. | All 3 endpoints return correct status codes; POST persists visitor with server-side timestamp; GET /purposes returns 6 items; GET /contacts/active excludes inactive | F2, F4, F6, F8, F10 | ⬜ |
| 13 | 🧪 Tester | **Kiosk endpoint tests** — xUnit integration tests: POST /api/visitors persists record, returns 201; POST with missing fields returns 400; POST rate-limited returns 429; GET /api/purposes returns seeded purposes; GET /api/contacts/active excludes inactive contacts; POST succeeds without auth header (anonymous). | xUnit tests pass 100% | F2, F4, F6, F8, F10 | ⬜ |
| 14 | ⚡ Developer | **Backend — NotificationService** — Implement `INotificationService` / `NotificationService`. On visitor creation: look up host contact email, send email via Graph API (SMTP fallback), update `NotificationStatus` (Sent/Failed). Email template per PLAN.md (subject: "Visitor Arrival — {Name}", body with visitor details). Failure is non-blocking. | Service sends email (or logs mock in dev); NotificationStatus updated to Sent or Failed; visitor sign-in succeeds regardless of notification outcome | F7, F20 | ⬜ |
| 15 | 🧪 Tester | **NotificationService tests** — xUnit unit tests: email uses correct template with interpolated fields; successful send updates status to Sent; failed send updates status to Failed; failure does not throw (non-blocking); email sent to correct host contact. | xUnit tests pass 100% | F7, F20 | ⬜ |
| 16 | ⚡ Developer | **Frontend — WelcomePage (Screen 1)** — Read `prototype/index.html` for exact visual design. Build `WelcomePage.tsx`: Seaboard Foods logo, branded gradient header, "Welcome to Seaboard Foods" heading, Sign In primary CTA (44px+ height). Responsive for iPad landscape and portrait. Navigates to `/sign-in` on tap. | Page renders matching prototype; Sign In button navigates to /sign-in; responsive on iPad dimensions; touch target ≥ 44px. On Sign In tap, button animates to display "Is McClain a Better Dev Than Stace?" for ~1-2s, then auto-navigates to /sign-in (F21). | F1, F21, NF2, NF11 | ⬜ |
| 17 | 🧪 Tester | **WelcomePage tests** — Vitest + RTL: page renders logo and heading; Sign In button present with correct text; click navigates to /sign-in; button meets 44px minimum height. | Vitest tests pass 100%. Easter egg animation appears on Sign In click and auto-navigates after ~1-2s. | F1, F21, NF2, NF11 | ⬜ |
| 18 | ⚡ Developer | **Frontend — SignInPage (Screen 2)** — Read `prototype/index.html` for exact visual design. Build `SignInPage.tsx`: Back button (→ /), BrandHeader, form with First Name, Last Name, Company (TextInput), Purpose (DropdownSelect from /api/purposes), Host Contact (SearchableDropdown from /api/contacts/active, type-ahead filter), read-only Date/Time display (auto-populated). Submit button POSTs to /api/visitors, navigates to /confirmation on success. Client-side validation (all fields required). Responsive iPad layout. | Form renders all fields; validation fires on empty submit; SearchableDropdown filters contacts on keystroke; submit calls POST, navigates to /confirmation; date/time auto-displayed | F2, F3, F4, F5, F8, F19, NF2, NF11 | ⬜ |
| 19 | 🧪 Tester | **SignInPage tests** — Vitest + RTL: all form fields render; required validation shows errors on empty submit; DropdownSelect shows purpose options; SearchableDropdown filters on keystroke; date/time displayed as read-only; successful submit navigates to /confirmation; Back button navigates to /. | Vitest tests pass 100% | F2, F3, F4, F5, F8, F19, NF2, NF11 | ⬜ |
| 20 | ⚡ Developer | **Frontend — ConfirmationPage (Screen 3)** — Read `prototype/index.html` for exact visual design. Build `ConfirmationPage.tsx`: SuccessIcon (green checkmark), "Thank you, {FirstName}" message, "{HostContact} has been notified" text, "Please have a seat" text, CountdownText (5→0 seconds), auto-navigate to `/` on countdown end. Responsive iPad layout. | Page renders success icon and personalized message; countdown ticks from 5 to 0; auto-navigates to / after countdown; respects prefers-reduced-motion | F9, NF2, NF11 | ⬜ |
| 21 | 🧪 Tester | **ConfirmationPage tests** — Vitest + RTL: success icon renders; personalized thank-you message displays visitor name; host contact name displayed; countdown text decrements; auto-navigation to / after countdown completes. | Vitest tests pass 100% | F9, NF2, NF11 | ⬜ |
| 22 | 🧪 Tester | **Milestone 2 — Full suite verification** — Run all backend (xUnit) and frontend (Vitest) tests from M1 + M2 (tasks 2–21). Confirm zero regressions across the entire suite. | All M1 + M2 tests pass; zero failures, zero skips | — | ⬜ |

---

## Milestone 3 — Admin Flow (Screens 4–6)

> Authenticated receptionist and admin views: today's dashboard, historical log with export, and contact management CRUD.

| # | Agent | Task | Done Condition | Reqs | Status |
|---|-------|------|----------------|------|--------|
| 23 | ⚡ Developer | **Frontend — AdminLayout** — Read `prototype/index.html` for exact visual design. Build `AdminLayout.tsx` + `SidebarNav.tsx`: collapsible left sidebar with icon + label nav items (Dashboard, Historical Log, Contact Repository), hamburger toggle, content wrapper. BrandHeader with user identity display. Active route highlighted. | Layout renders with sidebar; nav items route correctly; sidebar toggles between full and icon-only; active route highlighted | F11, F13, F15, NF1 | ⬜ |
| 24 | 🧪 Tester | **AdminLayout tests** — Vitest + RTL: sidebar renders 3 nav items; click navigates to correct routes; hamburger toggles sidebar width; active route gets highlight styling; BrandHeader shows user name. | Vitest tests pass 100% | F11, F13, F15, NF1 | ⬜ |
| 25 | ⚡ Developer | **Backend — Visitor query endpoints** — Implement `VisitorsController.GET /api/visitors/today` (Receptionist + Admin role), `GET /api/visitors` (Admin role, query params: from, to, search, company, purposeId, hostContactId, page, pageSize), `GET /api/visitors/export` (Admin role, CSV streaming, same filters). Add query methods to `VisitorService`. `[Authorize]` attributes per PLAN.md. | GET /today returns today's records; GET /visitors filters by all params + paginates; GET /export streams valid CSV; all endpoints require auth | F11, F13, F14, F18 | ⬜ |
| 26 | 🧪 Tester | **Visitor query endpoint tests** — xUnit integration tests: GET /today returns only today's records; GET /visitors filters by date range, search, company, purpose, host; pagination works (page/pageSize); GET /export returns CSV content-type with correct headers/rows; all 3 endpoints return 401 without auth. | xUnit tests pass 100% | F11, F13, F14, F18 | ⬜ |
| 27 | ⚡ Developer | **Backend — Contacts CRUD endpoints** — Implement `ContactsController.GET /api/contacts` (Admin, includes inactive), `POST /api/contacts` (Admin, validates DTO), `PUT /api/contacts/{id}` (Admin, validates DTO), `PATCH /api/contacts/{id}/status` (Admin, toggle IsActive). Add CRUD methods to `IContactService` / `ContactService`. Unique email validation. | All CRUD operations return correct status codes; duplicate email returns 409; deactivated contact excluded from GET /contacts/active; all endpoints require Admin role | F15, F16, F17, F18 | ⬜ |
| 28 | 🧪 Tester | **Contacts CRUD tests** — xUnit integration tests: POST creates contact, returns 201; PUT updates contact; PATCH toggles IsActive; GET returns all (including inactive); duplicate email returns 409; deactivated contact excluded from /contacts/active; all endpoints return 401/403 without Admin role. | xUnit tests pass 100% | F15, F16, F17, F18 | ⬜ |
| 29 | ⚡ Developer | **Frontend — DashboardPage (Screen 4)** — Read `prototype/index.html` for exact visual design. Build `DashboardPage.tsx`: "Today's Visitors" heading with date, SearchBar, DataTable (columns: Time, Visitor, Company, Purpose, Host, Notification Status with StatusBadge). Fetch from GET /api/visitors/today. Sort by column headers. | Page renders today's visitors in DataTable; search filters rows; column sort works; StatusBadge shows Sent (green) / Failed (red); empty state handled | F11, F12, NF1 | ⬜ |
| 30 | 🧪 Tester | **DashboardPage tests** — Vitest + RTL: page renders with heading and date; DataTable displays visitor rows with correct columns; SearchBar filters table; StatusBadge renders correct color for Sent/Failed; empty state message shown when no visitors. | Vitest tests pass 100% | F11, F12, NF1 | ⬜ |
| 31 | ⚡ Developer | **Frontend — HistoricalLogPage (Screen 5)** — Read `prototype/index.html` for exact visual design. Build `HistoricalLogPage.tsx`: DateRangePicker (from/to), SearchBar, ExportButton (triggers CSV download from /api/visitors/export), DataTable (columns: Date, Time, Visitor, Company, Purpose, Host), pagination controls. Fetch from GET /api/visitors with query params. | Page renders with filters; date range filters results; search filters results; Export CSV triggers download; pagination navigates pages; data loads from API | F13, F14, NF1 | ⬜ |
| 32 | 🧪 Tester | **HistoricalLogPage tests** — Vitest + RTL: DateRangePicker renders; search input filters; Export button triggers download; DataTable displays correct columns; pagination controls navigate pages; empty state shown when no results. | Vitest tests pass 100% | F13, F14, NF1 | ⬜ |
| 33 | ⚡ Developer | **Frontend — ContactsPage (Screen 6)** — Read `prototype/index.html` for exact visual design. Build `ContactsPage.tsx`: "Contact Repository" heading, Add Contact button, SearchBar, DataTable (columns: Name, Email, Phone, Department, Status with StatusBadge), edit icon per row opens ModalDialog (pre-filled), deactivate/reactivate toggle. ModalDialog for Add/Edit (Full Name, Email, Phone, Department fields). Fetch from GET /api/contacts, mutate via POST/PUT/PATCH. ToastNotification on success/error. | Page renders contacts table; Add opens empty modal, Save calls POST; Edit opens pre-filled modal, Save calls PUT; Status toggle calls PATCH; toast confirms actions; search filters table | F15, F16, F17, NF1 | ⬜ |
| 34 | 🧪 Tester | **ContactsPage tests** — Vitest + RTL: DataTable renders contacts with all columns; Add Contact opens modal with empty fields; Edit opens modal with pre-filled data; Save button calls correct API (POST or PUT); deactivate toggle calls PATCH; toast appears on success; search filters table rows. | Vitest tests pass 100% | F15, F16, F17, NF1 | ⬜ |
| 35 | 🧪 Tester | **Milestone 3 — Full suite verification** — Run all backend (xUnit) and frontend (Vitest) tests from M1 + M2 + M3 (tasks 2–34). Confirm zero regressions across the entire suite. | All M1 + M2 + M3 tests pass; zero failures, zero skips | — | ⬜ |

---

## Milestone 4 — Polish, Documentation, Security & Release

> Final quality gates: seed data for realistic local testing, documentation, pre-release verification, user local test gate, security audit, and release.

| # | Agent | Task | Done Condition | Reqs | Status |
|---|-------|------|----------------|------|--------|
| 36 | ⚡ Developer | **Seed data script for dev** — Extend EF Core seed data to include 10–15 sample visitor records across multiple dates (matching PROTOTYPE.md sample data: J. Smith/Acme, R. Jones/TechCorp, A. Lee/SafetyPro, P. Davis/BuildIt, etc.) with varied purposes, hosts, and notification statuses (Sent, Failed). Environment-guarded (dev only). Idempotent. | Seed data loads on `dotnet ef database update`; dashboard shows realistic data; historical log has multi-day entries; both Sent and Failed statuses present | F6, F11, F13 | ⬜ |
| 37 | 🧪 Tester | **Seed data tests** — Verify seed data loads correctly: expected visitor count, varied dates, varied statuses, all purposes represented, all sample contacts referenced. Verify idempotency (re-running does not duplicate). | xUnit tests pass 100% | F6, F11, F13 | ⬜ |
| 38 | 📋 Documentor | **Documentation** — Create `README.md` (project overview, architecture diagram, tech stack, local dev setup), deployment guide (Bicep provisioning, SWA + App Service deployment, MySQL migration), operational runbook (health monitoring, log queries, contact management, data retention). Write to `deliverables/something-matters/docs/`. | All 3 documents written; README includes local dev quick-start (3-process stack); deployment guide covers both dev and prod environments | NF5, NF6, NF12 | ⬜ |
| 39 | 🧪 Tester | **Pre-release full suite verification** — Run ALL backend (xUnit) and frontend (Vitest) tests across all milestones. This is the release gate — zero failures allowed. | All tests pass; zero failures, zero skips; test count reported | — | ⬜ |
| 40 | ⚡ Developer | **Local test environment** — Start the 3-process dev stack: .NET API (port 5296), Vite (port 5173), SWA CLI (port 4280). Ensure seed data is loaded. Open two browser windows: Frontend UX (http://localhost:4280) + Backend Swagger (http://localhost:5296/swagger). User local test gate — PM waits for user approval. | All 3 processes running; seed data visible in UI; both browser windows open; user can test all 6 screens | NF12, F1–F20 | ⬜ |
| 41 | 🛡️ Auditor | **Security audit** — Batch 1: OWASP Top 10 code review (A01–A10) across backend + frontend. Batch 2: Snyk dependency + static analysis scans. Batch 3: Produce `AUDIT.md` in deliverables/. Batch 4: Fix Critical/High findings if any (Developer fixes → Tester re-tests → Auditor re-scans). | AUDIT.md produced; zero unresolved Critical/High findings; all scan results documented | NF3, NF9, F10, F18 | ⬜ |
| 42 | 🚀 Release Manager | **Final commit and push** — Stage all source code, deliverables (SPEC.md, PROTOTYPE.md, PLATFORM.md, PLAN.md, TASKS.md, AUDIT.md), and documentation. Commit with conventional message. Push to `dev` branch on user approval. | All artifacts committed; push to dev succeeds; commit includes AUDIT.md | — | ⬜ |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| 🚫 | Blocked |
| ⏭️ | Skipped |

---

## Blocker Log

| Date | Task # | Blocker Description | Resolution | Resolved |
|------|--------|---------------------|------------|----------|
| — | — | — | — | — |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-09 | 📌 Project Manager | Initial task decomposition — 42 tasks across 4 milestones |
| 2026-04-09 | 📌 Project Manager | Added F21 Easter egg to Task 16 and Task 17 done conditions |
