# TASKS.md — Executive Work Cockpit
**Version:** 1.0  
**Date:** 2026-04-07  
**Author:** 📌 Project Manager  
**Based on:** SPEC.md v1.0 · PROTOTYPE.md v1.0 · PLATFORM.md v1.0 · PLAN.md v1.0

---

## Progress

| Metric | Count |
|--------|-------|
| Total Tasks | 52 |
| Remaining | 3 |
| In Progress | 0 |
| Complete | 49 |

---

## Milestones

| Milestone | Tasks | Focus |
|-----------|-------|-------|
| **M1 — Walking Skeleton** | 1–12 | Project scaffold, auth, DB, CI structure, seed data |
| **M2 — Work Item Core** | 13–25 | CRUD, state machine, update log, detail panel |
| **M3 — Dashboard & Risk Views** | 26–35 | KPI strip, aging bands, delegation decay, on hold review |
| **M4 — Polish & Edge Cases** | 36–43 | Settings, quick add, nudge, closed items, responsive |
| **M5 — Test & Audit** | 44–52 | Full test suite, OWASP audit, documentation |

---

## Milestone 1 — Walking Skeleton
> Infrastructure + auth + empty app + seed data. The app runs end-to-end locally before any feature is built.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | Scaffold .NET 8 Web API project (`WorkCockpit.Api`) with folder structure per PLAN.md Section 3d. Add Serilog, Swashbuckle, FluentValidation, EF Core, SqlServer packages. | `dotnet build` succeeds with no errors; Swagger UI loads at `/swagger` in dev | ✅ |
| 2 | ⚡ Developer | Scaffold React + TypeScript + Vite frontend (`source/mission-control/frontend`). Install MUI v6, TanStack Query v5, React Router v6, Axios, date-fns. Create `theme.ts` with Seaboard Foods tokens (Lato, `#02519B`, `#F0682E`). | `npm run build` succeeds; `npm run dev` serves app at localhost:5173 | ✅ |
| 3 | ⚡ Developer | Implement SWA auth in frontend: `auth/swaAuth.ts` (`getSwaUser()`, `toCurrentUser()`, `logout()`), `UserProvider.tsx` (context + redirect guard to `/.auth/login/aad`). Create `hooks/useSwaUser.ts`. | `getSwaUser()` returns user object when called via SWA CLI; unauthenticated access redirects to login | ✅ |
| 4 | ⚡ Developer | Implement `SwaAuthMiddleware.cs` in .NET API: decode `X-MS-CLIENT-PRINCIPAL` base64 header → `ClaimsPrincipal`; extract `userId`, `userDisplayName`, `roles`. Register as middleware in `Program.cs`. Define `Roles.cs` constants (Executive, Delegate, Viewer) and `AuthorizationPolicies.cs`. | API returns 401 when header absent; user/role claims are correctly populated when header present | ✅ |
| 5 | ⚡ Developer | Define all 5 EF Core entities (PLAN.md Section 4): `WorkItem`, `UpdateLogEntry`, `StatusHistory`, `TimeInStatusRecord`, `Settings`. Configure `WorkCockpitDbContext` with global query filter for `IsDeleted`, all indexes from PLAN.md, and table constraints. | `dotnet ef migrations add InitialCreate` generates a clean migration; `dotnet ef database update` creates schema in LocalDB | ✅ |
| 6 | ⚡ Developer | Implement `DatabaseSeeder.cs` + `seed-data.json` with all 15 work items from SPEC.md Section 7. Seeder runs on startup in Development if `WorkItems` table is empty. Populates `WorkItem`, `StatusHistory`, `TimeInStatusRecord`, and `UpdateLogEntry` rows to reflect correct aging, hold cycles, and decay state. | Seeder runs without errors; dashboard shows 15 items with correct statuses; Item 8 has activeTime=0; Items 5+6 show overdue hold; Items 2+3+9 show decay | ✅ |
| 7 | ⚡ Developer | Implement `GET /api/health` (unauthenticated) and `GET /api/me` (authenticated — returns userId, displayName, roles from claims). Add CORS policy locked to `http://localhost:4280` in development. | `GET /api/health` returns 200 from curl without auth header; `GET /api/me` returns 401 without header and correct user object with header | ✅ |
| 8 | ⚡ Developer | Create `AppLayout.tsx`, `AppHeader.tsx`, `Sidebar.tsx` per PLAN.md component tree and PROTOTYPE.md wireframes. Apply Seaboard gradient header (`linear-gradient(135deg, #01397a, #02519B)`), collapsible sidebar, mobile hamburger. Create `AppRouter.tsx` with all 6 routes. | App renders with correct layout at all 3 breakpoints (375px, 900px, 1366px); sidebar collapses/expands; all routes render a stub page | ✅ |
| 9 | ⚡ Developer | Create `services/api.ts` (Axios instance, baseURL = `''`, error interceptor) and `services/workItemService.ts` (typed stubs for all 8 endpoints — return empty arrays for now). Create `types/WorkItem.ts`, `types/UpdateLogEntry.ts`, `types/Settings.ts`, `types/Enums.ts`. | TypeScript compiles with no errors; service functions are importable with correct return types | ✅ |
| 10 | ⚡ Developer | Create `staticwebapp.config.json` at frontend root: route `/*` to `authenticated`, proxy `/api/*` to App Service URL (`http://localhost:5296` for dev), set `aad` as auth provider. | SWA CLI at port 4280 enforces auth gate; unauthenticated browser access redirects to `/.auth/login/aad`; authenticated API calls proxy correctly to the .NET API | ✅ |
| 11 | 🧪 Tester | Write xUnit test project (`WorkCockpit.Tests`). Add tests for `SwaAuthMiddleware`: missing header → 401; malformed header → 401; valid header → correct claims populated. Add tests for `GET /api/health` → 200; `GET /api/me` without header → 401. | All middleware + health endpoint tests pass (`dotnet test`) | ✅ |
| 12 | 🧪 Tester | Write Vitest test for `UserProvider.tsx`: unauthenticated user → redirect to `/.auth/login/aad`; authenticated user → renders children with user context. Write test for `useSwaUser` hook: returns correct role from mock user. | All frontend auth tests pass (`npm test`) | ✅ |

---

## Milestone 2 — Work Item Core
> CRUD, state machine, timing engine, update log, work item detail panel.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 13 | ⚡ Developer | Implement `StateMachineService.cs` with the static `AllowedTransitions` dictionary, `ClockRunning`/`ClockPaused`/`ClockStopped` arrays, and `IsValidTransition()` per PLAN.md Section 6. | Method returns correct bool for all valid and invalid transitions per the matrix in PLAN.md | ✅ |
| 14 | ⚡ Developer | Implement `AgingCalculationService.cs`: `GetTotalLifecycleDays()`, `GetTotalActiveTimeDays()`, `GetTimeInCurrentStatusDays()`, `GetAgingBand()`, `IsDecay()`, `IsOverdueOnHold()` per PLAN.md Section 7. | Unit tests (Task 22) cover all methods; calculations are accurate for seed data items | ✅ |
| 15 | ⚡ Developer | Implement `DelegationDecayService.cs`: evaluates all Delegated items, returns those where `daysSinceLastUpdate > expectedCadenceDays`. Inject `ISettingsRepository` for threshold lookup. | Returns correct 3 decay items from seed data; returns 0 items when no decay exists | ✅ |
| 16 | ⚡ Developer | Implement `WorkItemRepository.cs` and `UpdateLogRepository.cs` with EF Core. Include: `GetAllAsync(filters)`, `GetByIdAsync(id)`, `CreateAsync(item)`, `UpdateAsync(item)`, `SoftDeleteAsync(id)`. Repository must apply global `IsDeleted` filter. | Repository methods return correct data from seeded LocalDB; soft delete sets flag without removing row | ✅ |
| 17 | ⚡ Developer | Implement `WorkItemService.cs`: full business logic for create, update, soft delete, and `ExecuteTransition()`. `ExecuteTransition()` must: validate via StateMachineService → end current TimeInStatusRecord → start new one → handle On Hold snapshot → increment hold cycle count → create UpdateLogEntry of type `StatusChange`. | Transition from Active → On Hold without reason → throws validation exception; with reason → item status updated, hold cycle incremented, log entry created | ✅ |
| 18 | ⚡ Developer | Implement all Work Item API endpoints (PLAN.md Section 3b): `GET /api/work-items`, `POST /api/work-items`, `GET /api/work-items/{id}`, `PUT /api/work-items/{id}`, `DELETE /api/work-items/{id}`, `POST /api/work-items/{id}/transitions`, `POST /api/work-items/{id}/updates`, `POST /api/work-items/{id}/nudge`. Add FluentValidation for all DTOs. | All endpoints return correct status codes and response bodies per PLAN.md; Swagger UI shows all 8 endpoints with correct schemas | ✅ |
| 19 | ⚡ Developer | Implement `GET /api/settings` and `PUT /api/settings` with `SettingsRepository.cs` and `SettingsService.cs`. Settings table is singleton row (Id = 1). PUT is Executive-only. | GET returns default settings (holdThreshold=14, defaultCadence=7); PUT by non-Executive returns 403; PUT by Executive updates and returns new values | ✅ |
| 20 | ⚡ Developer | Implement `hooks/useWorkItems.ts` and `hooks/useWorkItemMutations.ts` using TanStack Query. `useWorkItems(filters)` → GET with query params; `useWorkItem(id)` → GET single; mutations: `useCreateWorkItem`, `useTransitionWorkItem`, `useLogUpdate`, `useNudge`, `useSoftDeleteWorkItem`. All mutations invalidate `['work-items']` query on success. | Hooks return correct TypeScript types; mutations trigger query invalidation (verified in React DevTools) | ✅ |
| 21 | ⚡ Developer | Build `WorkItemDetailPanel.tsx` (slide-over from right, 560px desktop / full-width mobile): panel header (title, status chip, priority chip, source, close button), `AgingMetricsGrid`, assignee section with decay indicator, description, `UpdateLog`. Wire "Log Update" button → `LogUpdateModal`; "Change Status" → `StatusDropdown`. Apply PROTOTYPE.md visual design: gradient panel header, backdrop blur overlay. | Clicking any work item row opens the panel with correct data for that item; panel is keyboard-dismissible (Escape); mobile renders full-width | ✅ |
| 22 | 🧪 Tester | Write xUnit unit tests for `StateMachineService`: all valid transitions return `true`; all invalid transitions return `false`. Full 8-state × 8-state matrix coverage (64 test cases). | All 64 state machine tests pass | ✅ |
| 23 | 🧪 Tester | Write xUnit unit tests for `AgingCalculationService`: `GetAgingBand` at boundary values (0, 13, 14, 29, 30, 59, 60 days); `IsDecay` with cadence exceeded and not exceeded; `IsOverdueOnHold` at threshold boundary; `GetTotalActiveTimeDays` for multi-segment TimeInStatusRecord sequences. | All aging unit tests pass | ✅ |
| 24 | 🧪 Tester | Write xUnit integration tests for Work Item CRUD: create → 201; get by id → 200 with correct fields; update → 200 with field edit log entry; soft delete → 204, item excluded from default list; delete by Delegate → 403. | All CRUD integration tests pass | ✅ |
| 25 | 🧪 Tester | Write xUnit integration tests for all state machine transitions via `POST /api/work-items/{id}/transitions`: all valid transitions → 200; all invalid transitions → 400; On Hold without reason → 400; On Hold with 9-char reason → 400; On Hold with 10-char reason → 200 and hold cycle count incremented; FR-22 enforcement: `PUT /api/work-items/{id}/updates/{entryId}` → 405. | All transition integration tests pass; 405 test passes | ✅ |

---

## Milestone 3 — Dashboard & Risk Views
> KPI strip, work item table, aging bands, delegation decay view, on hold review, closed items.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 26 | ⚡ Developer | Build `shared/StatusChip.tsx`, `shared/PriorityChip.tsx`, `shared/AgingBand.tsx`, `shared/RiskFlagChip.tsx` per PLAN.md Section 14 design specs. All use Seaboard color tokens. StatusChip: 8 color variants (pill, colored bg tint + text + border). AgingBand: 4-color left border. | Components render all variants correctly; Storybook or Vitest snapshot confirms visual output | ✅ |
| 27 | ⚡ Developer | Build `shared/WorkItemRow.tsx` and `shared/WorkItemTable.tsx`. Table columns per PLAN.md: aging left-border, title/source, StatusChip, PriorityChip, assignee avatar+name, age (days), active time (days), last update, RiskFlagChip array. Filter bar: Status, Priority, Risk Flag dropdowns. Default sort: risk sort. | Table renders all 13 open seed items in correct risk-sort order (ERP Migration Blocked first); filter dropdowns update displayed rows | ✅ |
| 28 | ⚡ Developer | Build `shared/KpiCard.tsx` and `shared/KpiStrip.tsx`. 5 cards: Total Open (blue), Blocked (red), Delegation Decay (orange), Overdue On Hold (purple), High Priority (deep purple). Cards are clickable: Blocked → filter table; Decay → navigate to `/decay`; Overdue On Hold → navigate to `/on-hold`. Apply premium card design: top accent bar, icon, count, label, hover lift. | KPI counts match seed data (13 open, 1 blocked, 3 decay, 2 overdue hold, 5 high priority); click behaviors navigate/filter correctly | ✅ |
| 29 | ⚡ Developer | Build `pages/DashboardPage.tsx`: KpiStrip + filter bar + WorkItemTable wired to `useWorkItems()`. Build `pages/WorkItemsPage.tsx`: same table without KPI strip. Both use risk-sort default. | Dashboard loads all 13 open items within 2 seconds (measured via browser DevTools); filter bar works end-to-end against the API | ✅ |
| 30 | ⚡ Developer | Build `pages/DelegationDecayPage.tsx`: orange hero banner ("X items need your attention"), decay table with columns: Title, Assignee, Expected Cadence, Days Since Update, Overdue By (red text), Delegation Age, Actions (Nudge + View). Wire Nudge button → `POST /api/work-items/{id}/nudge` → toast "Nudge sent to [name]". Empty state: green checkmark + "All delegations are on track." | Decay view shows exactly 3 items from seed data in correct overdue-by-descending order; Nudge triggers API call and toast; empty state appears when no decay items | ✅ |
| 31 | ⚡ Developer | Build `pages/OnHoldReviewPage.tsx`: WorkItemTable filtered to On Hold status with extra columns: Hold Reason (truncated, tooltip on hover), Days On Hold (red + warning icon when > 14 days). Items 5 and 6 from seed data both show as overdue. | On Hold view shows 2 seed items; items beyond 14-day threshold display warning styling; hold reason visible on hover | ✅ |
| 32 | ⚡ Developer | Build `pages/ClosedItemsPage.tsx`: WorkItemTable filtered to Completed + Cancelled with extra "Closure Note" column. Items 13 (Completed) and 14 (Cancelled) from seed. Status chips use dimmed/desaturated variants. | Closed view shows exactly 2 items; closure notes display correctly; chips are visually distinct from open-item status chips | ✅ |
| 33 | ⚡ Developer | Build `shared/Toast.tsx` and `shared/ToastContainer.tsx`. Toast variants: success (green), error (red), warning (orange), info (blue). Slide-in from top-right; auto-dismiss after 3 seconds; dismissible on click. Spring animation per PLAN.md. Wire toasts to all mutation success/error events in `useWorkItemMutations.ts`. | Toasts appear and auto-dismiss on: item created, status updated, update logged, nudge sent, item deleted; error toast on API error | ✅ |
| 34 | 🧪 Tester | Write Vitest + React Testing Library unit tests for shared components: `StatusChip` renders all 8 status variants with correct color classes; `PriorityChip` renders all 3 priorities; `AgingBand` renders correct border color for all 4 bands; `RiskFlagChip` renders all 3 flag types; `KpiCard` renders count and label; `WorkItemRow` renders title, status chip, and priority chip. | All shared component tests pass | ✅ |
| 35 | 🧪 Tester | Write Playwright E2E tests for UJ-07 (Dashboard) and UJ-08 (Delegation Decay): UJ-07: load dashboard → KPI counts correct → click Blocked KPI → table filtered to 1 item → clear filter → all 13 items shown → click any row → detail panel opens. UJ-08: navigate to Decay view → 3 items shown → click Nudge on first item → toast appears → nudge logged in item's update log. | Both E2E tests pass against local dev stack | ✅ |

---

## Milestone 4 — Polish & Edge Cases
> Quick add modal, status transitions UI, hold/resume flow, settings, responsive behavior.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 36 | ⚡ Developer | Build `features/work-items/QuickAddModal.tsx` (UJ-01): title input (required), priority chip selector (default Medium), Source/Origin, Description textarea, Assignee text input, conditional Expected Cadence input (visible when assignee is filled). Spring animation on open per PLAN.md. Wire "Create Item" → `useCreateWorkItem` mutation → invalidates list → closes modal → success toast. Disable submit until title ≥ 1 char. | New item appears at top of list with New status; active time = 0; modal closes and toast appears; creating without title is blocked | ✅ |
| 37 | ⚡ Developer | Build `shared/StatusDropdown.tsx` (UJ-02): renders grouped valid next-state options from `StateMachine.AllowedTransitions` constant (mirrored in frontend `types/Enums.ts`). Groups: Active States / Paused / Closed. Current state shown with checkmark. Selecting "On Hold" → opens HoldReasonModal instead of submitting directly. Other selections → `useTransitionWorkItem` mutation → success toast. | Status dropdown shows only valid transitions for current status; selecting Active from New changes status chip; selecting On Hold opens hold modal | ✅ |
| 38 | ⚡ Developer | Build `features/work-items/HoldReasonModal.tsx` (UJ-03): textarea (required, 10–500 chars), char counter (red when < 10 or > 500), context snapshot preview box, spring animation. Confirm button disabled until 10+ chars. Submit → `useTransitionWorkItem({ toStatus: 'On Hold', holdReason })` → status updates to On Hold (purple chip) → hold cycle count increments → log entry created → modal closes → success toast. | On Hold transition blocked without reason; works with 10+ char reason; hold cycle count on detail panel increments; purple chip appears | ✅ |
| 39 | ⚡ Developer | Build `features/work-items/LogUpdateModal.tsx` (UJ-06): textarea (required, 10–2000 chars), char counter, optional status change dropdown (valid transitions only). Submit → `useLogUpdate` mutation (+ optional `useTransitionWorkItem` if status changed) → update log gains new entry → LastUpdateLoggedAt resets → decay flag clears → modal closes → toast. | Update appears at top of update log immediately; if decay was flagged, it clears after update logged; submit blocked under 10 chars | ✅ |
| 40 | ⚡ Developer | Build `pages/SettingsPage.tsx` (Executive only): hold threshold input (int, 1–365, default 14), default cadence input (int, 1–30, default 7). Wire to `GET /api/settings` on load and `PUT /api/settings` on save. Non-Executive sees 403 message. | Executive can change hold threshold and save; non-Executive route shows access denied; new threshold is reflected in overdue-hold calculations after save | ✅ |
| 41 | ⚡ Developer | Implement full resume-from-hold flow (UJ-04): when an On Hold item opens the StatusDropdown, prior state is shown at top of valid transitions with "(Recommended — resume)" label. Selecting it transitions back, restores clock, logs `HoldResumed` entry, records hold duration in `TimeInStatusRecord`. | On Hold item's StatusDropdown shows prior state as recommended; resuming records correct hold duration in TimeInStatusRecord; log shows HoldResumed entry with duration | ✅ |
| 42 | 🎨 Designer | Accessibility audit of all built UI components: verify WCAG 2.1 AA color contrast (≥ 4.5:1 for normal text, ≥ 3:1 for large text) on all Seaboard color combinations; verify all interactive elements have visible focus rings; verify modal focus trap on QuickAddModal, HoldReasonModal, LogUpdateModal, WorkItemDetailPanel; verify ARIA labels on KPI cards, StatusChip, AgingBand; verify keyboard-only nav through sidebar. | axe-core (via Playwright accessibility scan) reports 0 critical or serious violations; all modals trap focus correctly | ✅ |
| 43 | 🧪 Tester | Write Playwright E2E tests for UJ-01 through UJ-06: UJ-01 (Quick add → item appears with New status); UJ-02 (Status change Active → Waiting → chip updates); UJ-03 (On Hold without reason → blocked; with reason → hold cycle increments); UJ-04 (Resume from On Hold → clock restarts); UJ-05 (Delegate with assignee → item appears in Decay view when cadence exceeded); UJ-06 (Log update → top of update log). | All 6 E2E user journey tests pass | ✅ |

---

## Milestone 5 — Test, Audit & Documentation
> Full test suite, performance tests, OWASP audit, documentation.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 44 | 🧪 Tester | Run full .NET test suite (`dotnet test`). Verify coverage: StateMachineService 100%, AgingCalculationService 100%, DelegationDecayService 100%, all API endpoints have at least one integration test. Fix any gaps. | `dotnet test` reports 100% pass; no skipped tests | ✅ |
| 45 | 🧪 Tester | Run full Vitest frontend test suite (`npm test`). Verify coverage: all shared components (StatusChip, PriorityChip, AgingBand, RiskFlagChip, KpiCard, WorkItemRow, Toast); UserProvider auth redirect; useSwaUser hook. Fix any gaps. | `npm test` reports 100% pass | ✅ |
| 46 | 🧪 Tester | Run full Playwright E2E suite (all 8 UJ tests from Tasks 35 + 43). Verify all user journeys pass. | All 8 Playwright tests pass in Chromium (and optionally Firefox + WebKit) | ✅ |
| 47 | 🧪 Tester | Performance test NFR-04: seed 500 work items into the database (script or test fixture); measure `GET /api/work-items` response time and React dashboard render time. Target: p95 < 2000ms. | p95 response time < 2000ms with 500 items documented in test output; if failing, add additional indexes or implement pagination | ✅ |
| 48 | 🧪 Tester | Performance test NFR-05: measure `POST /api/work-items/{id}/transitions` round-trip time under normal load. Target: p95 < 500ms. | p95 < 500ms documented in test output | ✅ |
| 49 | 🛡️ Auditor | OWASP Top 10 code review (A01–A10) of all source code: frontend (`src/`) and backend (`WorkCockpit.Api/`). Review auth (A01), authorization (A02), injection (A03), component versions (A06), identification (A07), logging (A09), SSRF (A10). Document findings. | OWASP review complete; all Critical and High findings fixed; findings documented in AUDIT.md Batch 1 section | ✅ |
| 50 | 🛡️ Auditor | Run `snyk test` and `snyk code test` on both frontend and backend. Document Critical/High/Medium/Low counts. Fix all Critical and High dependency vulnerabilities. | Snyk scan complete; 0 Critical, 0 High unresolved; results in AUDIT.md Batch 2 section | ✅ |
| 51 | 🛡️ Auditor | Produce `AUDIT.md` compiling Batch 1 (OWASP review) + Batch 2 (Snyk scan) results using the template from `security-audit/SKILL.md`. Mark all findings as Resolved or Accepted Risk. | AUDIT.md exists, all Critical/High marked Resolved; release may proceed | ✅ |
| 52 | 📋 Documentor | Produce final documentation: update `README.md` with local dev setup instructions (prerequisites, 3-process local stack, seeding, SWA CLI config); document all 8 API endpoints with request/response examples; document role permissions matrix; document database schema and entity relationships. | README.md updated with complete setup guide; README compiles without broken links | ✅ |

---

## Agent Reference

| Icon | Agent | Primary Responsibilities |
|------|-------|------------------------|
| ⚡ | Developer | All application code: React frontend, .NET API, EF Core schema, seed data |
| 🎨 | Designer | Accessibility audit, design-system token validation, component UX review |
| 🧪 | Tester | Unit tests, integration tests, E2E tests, performance tests |
| 🛡️ | Auditor | OWASP review, Snyk scan, AUDIT.md |
| 📋 | Documentor | README, API docs, deployment runbook |

## Status Key

| Symbol | Meaning |
|--------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| ❌ | Blocked |
