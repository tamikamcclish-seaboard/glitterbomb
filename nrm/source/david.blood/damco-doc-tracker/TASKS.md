# TASKS — Damco Document Tracker

> **Phase:** 5 — Tasks
> **Spec:** [SPEC.md](SPEC.md) | **Prototype:** [PROTOTYPE.md](PROTOTYPE.md) | **Platform:** [PLATFORM.md](PLATFORM.md) | **Plan:** [PLAN.md](PLAN.md)
> **Owner:** 📌 Project Manager
> **Status:** ✅ Approved (Apr 7, 2026)
> **Date:** 2026-04-07

---

## Milestone 1 — Foundation

> Project scaffolding, auth wiring, database schema, health check. After this milestone the app starts, authenticates, and connects to the database.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | 🏗️ Platform Engineer | Create Bicep templates (`infra/main.bicep` + modules: `staticWebApp.bicep`, `appService.bicep`, `mysql.bicep`, `keyVault.bicep`, `monitoring.bicep`, `diagnostics.bicep`) per PLAN.md §6. | `az bicep build --file infra/main.bicep` succeeds with no errors | ✅ |
| 2 | ⚡ Developer | Scaffold .NET 8 backend: solution file, `DamcoDocTracker.Api` project, `DamcoDocTracker.Api.Tests` project. Add NuGet packages per PLAN.md §2 (Pomelo EF Core, Swashbuckle, Serilog). Configure `Program.cs` with DI, Swagger, CORS, health check at `/api/health`. | `dotnet build` succeeds; `GET /api/health` returns 200 | ✅ |
| 3 | ⚡ Developer | Create EF Core data layer: `AppDbContext`, entity models (`Document`, `StatusHistory`, `Comment`, `AppSetting`), entity configurations, initial migration. MySQL schema per PLAN.md §4 (all indexes, constraints, CHECK constraints, seed data for `app_settings`). | `dotnet ef migrations list` shows initial migration; `dotnet ef database update` creates schema; tables verified | ✅ |
| 4 | ⚡ Developer | Wire SWA auth on backend: `SwaAuthHandler` (parses `X-MS-CLIENT-PRINCIPAL` header), `DevAuthHandler` (auto-auth for local dev), `StubAuthorizationProvider` (reads `roles.json`), `MeController` (`GET /api/me`, `GET /api/me/permissions`). Per PLAN.md §7 + `identity-auth` skill. | Unit test: `SwaAuthHandler` parses valid principal; `StubAuthorizationProvider` returns correct permissions per role; `GET /api/me` returns user info | ✅ |
| 5 | ⚡ Developer | Scaffold React frontend: Vite + TypeScript project in `frontend/`. Add npm packages per PLAN.md §2 (React 18, MUI 6, React Router 7, axios, date-fns). Create `theme.ts` with Seaboard design system tokens. Create `staticwebapp.config.json` with auth routes and `/api/*` proxy. | `npm run build` succeeds; `npm run dev` starts dev server | ✅ |
| 6 | ⚡ Developer | Wire SWA auth on frontend: `swaAuth.ts` helpers, `UserProvider.tsx` (blocks render until authenticated), `AuthorizationContext.tsx`, `useAuthorization.ts` hook, `Authorized.tsx` wrapper component. `apiClient.ts` axios instance with global 401 → redirect interceptor. Per PLAN.md §3.1 + `identity-auth` skill. | App blocks unauthenticated users; `useAuthorization()` returns permissions; 401 response triggers redirect to `/.auth/login/aad` | ✅ |
| 7 | ⚡ Developer | Create `App.tsx` with React Router routes (`/`, `/documents/:id`, `/reports`). Create stub page components (`DashboardPage`, `DocumentDetailPage`, `ReportsPage`) that render page title only. | App renders at all 3 routes; browser navigation works | ✅ |

---

## Milestone 2 — Core CRUD

> Document list, create, and detail views — full stack. After this milestone users can create documents and view them.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 8 | ⚡ Developer | Backend: Create repository interfaces + implementations (`IDocumentRepository` / `DocumentRepository`, `ICommentRepository` / `CommentRepository`). Register in DI. | Unit test: repository methods return expected data from in-memory DB | ✅ |
| 9 | ⚡ Developer | Backend: Create `IDocumentService` / `DocumentService` — `GetAll(filters, sort)`, `GetById(id)`, `Create(dto)`. `Create` sets status to "Received" and adds initial `status_history` entry. Validation per PLAN.md §5 (`name` required/max 255, `documentType` enum, `dateReceived` not future, `notes` max 2000). | Unit tests: create document returns Received status + history entry; validation rejects invalid input; GetAll with filters returns correct subset | ✅ |
| 10 | ⚡ Developer | Backend: Create `DocumentsController` — `GET /api/documents` (list with query params: `status`, `type`, `sort`, `order`), `GET /api/documents/{id}` (detail with history + comments), `POST /api/documents` (create, Document Manager only). DTOs per PLAN.md §5. Error responses per standard shape. | Integration tests: all 3 endpoints return correct response shapes; POST returns 403 for Team Viewer; 404 for missing doc | ✅ |
| 11 | ⚡ Developer | Frontend: Create shared components — `AppHeader.tsx`, `TabNav.tsx`, `StatusPill.tsx`, `FilterDropdown.tsx`, `ModalDialog.tsx`. Props/tokens per PLAN.md §3.1 component specs. Accessibility: `role="tablist"`, `aria-modal`, focus trap on modal. | Unit tests: each component renders correctly; TabNav shows active state; ModalDialog traps focus and closes on Escape | ✅ |
| 12 | ⚡ Developer | Frontend: Create `DocumentTable.tsx` — sortable, clickable rows, responsive (table on desktop, card list on mobile). Create `useDocuments.ts` hook (fetches `GET /api/documents`, supports filter/sort state). Create `documentService.ts` API wrapper. | Unit tests: table renders rows from mock data; sort toggles; row click fires `onRowClick`; hook sets loading/error states | ✅ |
| 13 | ⚡ Developer | Frontend: Create `AddDocumentModal.tsx` (uses `ModalDialog`) — form with name, type dropdown, date picker, notes textarea. Validation (required fields). Calls `POST /api/documents` on save. Create `DashboardPage.tsx` — integrates `FilterDropdown` ×2, `DocumentTable`, `AddDocumentModal`. | Unit tests: modal validates required fields; Save disabled until valid; submit calls API; DashboardPage renders table + filters + Add button | ✅ |
| 14 | ⚡ Developer | Frontend: Create `DocumentDetailPage.tsx` — metadata card, `StatusPill`, back navigation. Create `useDocument.ts` hook (fetches `GET /api/documents/{id}`). Page loads document data and renders metadata. | Unit tests: page renders doc name, type, date, notes; back link navigates to `/`; loading state shown | ✅ |

---

## Milestone 3 — Status & Comments

> Status update workflow, milestone timeline, status history feed, and comment thread. After this milestone UJ-2 and UJ-3 are complete.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 15 | ⚡ Developer | Backend: Add `UpdateStatus(id, dto)` to `DocumentService` — advances to next sequential status, rejects out-of-order or already-Closed transitions, creates `status_history` entry. Add `PUT /api/documents/{id}/status` to `DocumentsController` (Document Manager only). | Unit tests: valid transition succeeds; skip/reverse transition returns 409; Closed doc returns 409; Team Viewer gets 403 | ✅ |
| 16 | ⚡ Developer | Backend: Create `ICommentService` / `CommentService` — `Create(documentId, dto)`, validates body (required, max 2000, trimmed). Add `POST /api/documents/{id}/comments` to `CommentsController` (all authenticated). | Unit test: create comment persists; empty body rejected; Integration test: endpoint returns 201 + comment shape | ✅ |
| 17 | ⚡ Developer | Frontend: Create `MilestoneTimeline.tsx` — horizontal stepper on desktop (completed=primary check, current=accent pulse, pending=gray circle, connector lines between icons). Label + date below each icon. Responsive: vertical layout on mobile (<768px). Per horizontal layout from approved prototype. | Unit tests: completed steps show check icon; current step pulses; pending steps show empty circle; dates displayed for completed steps | ✅ |
| 18 | ⚡ Developer | Frontend: Create `HistoryFeedItem.tsx` and `CommentItem.tsx` / `CommentInput.tsx`. History feed: reverse-chronological status changes with timestamp + user. Comment thread: reverse-chronological with author avatar, name, timestamp, body. CommentInput: textarea + Post button (disabled when empty). | Unit tests: history items render in order; comment Post calls onSubmit with text; Post clears textarea; Post disabled when empty | ✅ |
| 19 | ⚡ Developer | Frontend: Integrate status + comments into `DocumentDetailPage` — `MilestoneTimeline`, history feed panel, comment panel (side by side on desktop, stacked on mobile). "Update Status" button (visible to Document Manager only via `useAuthorization`). Update Status opens confirm prompt, calls `PUT /api/documents/{id}/status`, refreshes page data. | Unit tests: Update Status button hidden for Team Viewer; status update refreshes timeline; comment post appears in thread | ✅ |

---

## Milestone 4 — Notifications & Reports

> Aging document notifications (S1 banner) and reports dashboard (S4). After this milestone all user journeys (UJ-1 through UJ-6) are functional.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 20 | ⚡ Developer | Backend: Create `IReportService` / `ReportService` — `GetMetrics()` calculates avg response time (business days between Feedback Sent → Response Received), status breakdown counts, aging documents (past threshold from `app_settings`). Add `GET /api/reports/metrics` to `ReportsController`. Add `GET /api/notifications/aging` to `NotificationsController`. | Unit tests: avg response time correct for known data; business day calc excludes weekends; aging threshold read from app_settings; Integration test: endpoints return correct shapes | ✅ |
| 21 | ⚡ Developer | Frontend: Create `NotificationBanner.tsx` — warning-colored banner with aging count, "View" action (filters dashboard to aging docs), dismiss button (hides for session). Create `useNotifications.ts` hook. Integrate banner into `DashboardPage` (shown when aging count > 0). | Unit tests: banner renders count; View triggers filter callback; Dismiss hides banner; `role="alert"` present | ✅ |
| 22 | ⚡ Developer | Frontend: Create `MetricCard.tsx` — icon, label, value, sub-label. Create `useReportMetrics.ts` hook. Create `ReportsPage.tsx` — 3 metric cards (avg response time, total docs, aging count), status breakdown bar chart, aging documents table (reuses `DocumentTable`). Per PLAN.md §3.1 component specs. | Unit tests: metric cards render values; status bars render proportionally; aging table rows clickable → navigate to detail | ✅ |

---

## Milestone 5 — Polish & Deploy

> Responsive layout, accessibility, Bicep deployment, E2E tests, security audit. After this milestone the app is ready for release.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 23 | 🎨 Designer | Responsive review + polish: Verify all 4 screens at desktop (≥1200px), tablet (768–1199px), and mobile (<768px) breakpoints. Fix any layout issues. Verify MUI theme tokens match design system. Verify horizontal milestone stepper collapses to vertical on mobile. | All screens render correctly at all 3 breakpoints; no overflow or truncation; milestone timeline switches layout correctly | ✅ |
| 24 | 🎨 Designer | Accessibility audit: Verify all WCAG 2.1 AA items from PLAN.md §7 accessibility notes — `aria-*` attributes, `role` attributes, keyboard navigation (Tab, Enter/Space, Escape), focus management (modal focus trap, return focus on close), color contrast (4.5:1 minimum), screen reader labels. | All interactive elements keyboard-accessible; modal focus trapped; `aria-modal`, `role="alert"`, `role="tablist"` verified; axe-core scan returns 0 violations | ✅ |
| 25 | 🧪 Tester | Write frontend unit tests: All 19 test files per PLAN.md §8. Run full suite with `npm run test`. | All 19 test files exist; `npm run test` passes with 0 failures | ✅ |
| 26 | 🧪 Tester | Write backend unit tests: All 4 test files per PLAN.md §8 (DocumentServiceTests, CommentServiceTests, ReportServiceTests, StubAuthorizationProviderTests). Run with `dotnet test --filter Category=Unit`. | All 4 test classes exist; `dotnet test` passes with 0 failures | ✅ |
| 27 | 🧪 Tester | Write backend integration tests: All 5 test files per PLAN.md §8 (DocumentsEndpoint, CommentsEndpoint, ReportsEndpoint, NotificationsEndpoint, AuthorizationTests). Uses `WebApplicationFactory` + in-memory MySQL. | All 5 test classes exist; `dotnet test --filter Category=Integration` passes with 0 failures | ✅ |
| 28 | 🧪 Tester | Write E2E tests (Playwright): All 6 test files per PLAN.md §8 — dashboard, create-document, update-status, add-comment, notifications, reports. Tests run against local dev server. | All 6 spec files exist; `npx playwright test` passes with 0 failures | ✅ |
| 29 | 🛡️ Auditor | Security audit: OWASP Top 10 validation per PLAN.md §7, Snyk scan of npm + NuGet dependencies, produce AUDIT.md. | AUDIT.md produced with all checks passing; no critical or high vulnerabilities | ✅ |
| 30 | 🚀 Release Manager | Stage, commit, and push all code to `dev` branch. Verify CI pipeline passes (build + test). | All files committed; CI pipeline green; code on `dev` branch | ✅ |

---

## Summary

| Milestone | Tasks | Agents |
|-----------|-------|--------|
| M1 — Foundation | 1–7 | 🏗️ Platform Engineer, ⚡ Developer |
| M2 — Core CRUD | 8–14 | ⚡ Developer |
| M3 — Status & Comments | 15–19 | ⚡ Developer |
| M4 — Notifications & Reports | 20–22 | ⚡ Developer |
| M5 — Polish & Deploy | 23–30 | 🎨 Designer, 🧪 Tester, 🛡️ Auditor, 🚀 Release Manager |

**Total:** 30 tasks across 5 agents, 5 milestones.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-07 | 📌 Project Manager | Initial task decomposition |
