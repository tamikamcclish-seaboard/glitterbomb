# Claude API Spend Dashboard — Tasks

> **Status:** Not Started
> **Spec:** [SPEC.md](SPEC.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Date:** 2026-04-17
> **Approved by:** User on 2026-04-17

---

## Progress

- **Total:** 40
- **Complete:** 40 ✅
- **In Progress:** 0 🔄
- **Blocked:** 0 🚫
- **Remaining:** 0 ⬜

---

## Milestone 1 — Scaffold & Backend Core

> Project skeleton, Express server, auth routes, OS keyring integration, Anthropic API proxy, SQLite cache. At end of M1 the backend is running and the key setup flow works end-to-end.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | Create monorepo scaffold: `source/anthropicSpend/frontend/` and `source/anthropicSpend/backend/` with `package.json`, `tsconfig.json`, `.env.example`, `.gitignore`, and `concurrently` root runner | `npm run dev` at repo root starts both servers without error | 🔄 |
| 2 | ⚡ Developer | Scaffold React 18 + Vite + TypeScript frontend with Tailwind CSS, Recharts, Luxon, Zustand, and axios installed | `npm run build` in `frontend/` succeeds; Vite dev server starts at `localhost:5173` | ✅ |
| 3 | ⚡ Developer | Scaffold Node.js 20 + Express + TypeScript backend with `better-sqlite3`, `keytar`, `axios`, `uuid`, `cors` installed; create `backend/src/index.ts` entry point with health route | `GET /api/health` returns `{ status: "ok" }` | ✅ |
| 4 | ⚡ Developer | Implement all TypeScript interfaces in `backend/src/types/index.ts` (`AnthropicUsageRecord`, `SpendRecord`, `DailyBucket`, `Group`, `ApiKey`, `AuthStatus`, `CacheEntry`, `GroupsConfig`) | TypeScript compiles with zero errors | ✅ |
| 5 | ⚡ Developer | Implement `AuthService` — in-memory key storage, `validate()`, `getKey()`, `getMasked()`, `hasKey()`, `clearKey()`; `sanitize.ts` middleware with `[REDACTED]` regex; `errorHandler.ts` central middleware | `AuthService.validate()` calls Anthropic probe and stores key; key never appears in logs | ✅ |
| 6 | ⚡ Developer | Implement `KeyringService` — wrap `keytar` v7 with `saveKey()`, `loadKey()`, `deleteKey()`; document fallback chain (`@keytarjs/keytar` → `@napi-rs/keyring` → PowerShell subprocess) in code comments | `KeyringService.saveKey()` stores to Windows Credential Manager; `loadKey()` retrieves it | ✅ |
| 7 | ⚡ Developer | Implement `CacheService` — SQLite via `better-sqlite3`; schema `cache_entries`; `get()`, `set()`, `invalidate()`, `buildCacheKey()` with SHA-256; JSON file fallback when `CACHE_DRIVER=json` | Cache stores and retrieves a test payload; TTL expiry returns null | ✅ |
| 8 | ⚡ Developer | Implement `/api/auth` routes — `POST /validate`, `GET /load-from-keyring`, `POST /save-to-keyring`, `DELETE /clear-from-keyring` with auth middleware guard; return `{ masked, valid, source }` shape | All 4 auth routes return correct HTTP status codes and shapes; raw key never in response body | ✅ |
| 9 | 🧪 Tester | Write unit tests for M1 backend: `AuthService` (validate success/failure, key masking, clearKey), `KeyringService` (save/load/delete with mocked keytar), `CacheService` (get hit/miss, TTL, invalidate, JSON fallback), `sanitize` middleware (key redaction regex) | Vitest: all M1 backend unit tests pass 100% | ✅ |
| 10 | 🧪 Tester | Write integration tests for `/api/auth` routes via supertest — `POST /validate` (nock mocks Anthropic probe: 200 and 401 scenarios), `GET /load-from-keyring` (mocked keytar), `POST /save-to-keyring`, `DELETE /clear-from-keyring` | Vitest + supertest: all auth route integration tests pass 100% | ✅ |
| 11 | 🧪 Tester | Milestone 1 full suite verification | Vitest: 100% pass, zero failures, zero regressions | ✅ |

---

## Milestone 2 — Data Layer & API

> Spend data endpoints with time-zone bucketing, groups CRUD, demo mode mock data, and all 13 routes operational. At end of M2 the full backend API is functional.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 12 | ⚡ Developer | Implement `SpendService` — `getSpend()`, `fetchFromAnthropicWithPagination()` with cursor-based pagination guard (`MAX_PAGES=10`), `bucketByDay()` using Luxon IANA tz (no fixed-offset math), `buildCacheKey()` delegation | `bucketByDay()` correctly assigns a UTC midnight event to the prior calendar day in `America/Chicago` | ✅ |
| 13 | ⚡ Developer | Implement `GroupService` — read/write `backend/data/groups.json`; `listGroups()`, `createGroup()`, `renameGroup()`, `deleteGroup()` (reassigns keys to null), `assignKey()`, `getAssignment()`; initialize empty config if file missing | Group assignment survives a backend restart (persisted to `groups.json`) | ✅ |
| 14 | ⚡ Developer | Implement `/api/spend` routes — `GET /api/spend` (DailyBucket[] with tz param), `GET /api/spend/keys` (per-key spend summary), `POST /api/spend/refresh` (cache invalidate + re-fetch); wire auth middleware guard | `GET /api/spend?tz=America/Chicago&start=2025-01-01&end=2025-01-31` returns shaped `DailyBucket[]`; returns 401 without a loaded key | ✅ |
| 15 | ⚡ Developer | Implement `/api/groups` and `/api/keys` routes — full CRUD for groups; `GET /api/keys`, `PATCH /api/keys/:id/group`; write group changes immediately to `groups.json` | All 6 routes return correct shapes; `DELETE /api/groups/:id` reassigns affected keys to Ungrouped | ✅ |
| 16 | ⚡ Developer | Create `backend/src/mock/mockData.json` — 8 keys, 4 groups, 90 days of synthetic daily spend spanning `2025-03-09` (DST spring-forward) and `2025-11-02` (fall-back); wire `DEMO_MODE=true` short-circuit in `SpendService` | `DEMO_MODE=true` returns mock data from all spend endpoints; no Anthropic API calls made | ✅ |
| 17 | 🧪 Tester | Write unit tests for M2 backend: `SpendService.bucketByDay()` (UTC→Central bucketing, DST spring-forward 2025-03-09, DST fall-back 2025-11-02), `GroupService` CRUD operations, `SpendService.fetchFromAnthropicWithPagination()` pagination guard (mocked axios) | Vitest: DST boundary tests confirm events at `2025-03-09T08:00:00Z` assign to the correct Central date; all M2 unit tests pass 100% | ✅ |
| 18 | 🧪 Tester | Write integration tests for M2 routes via supertest — `GET /api/spend` (cache hit, cache miss, tz recompute), `POST /api/spend/refresh`, all `/api/groups` CRUD, `PATCH /api/keys/:id/group`, demo mode response (no Anthropic call with DEMO_MODE=true) | Vitest + supertest: all M2 route integration tests pass 100% | ✅ |
| 19 | 🧪 Tester | Milestone 2 full suite verification — M1 + M2 combined | Vitest: 100% pass, zero regressions across all backend tests | ✅ |

---

## Milestone 3 — Frontend Core

> React app scaffold, Zustand stores, API client, key setup screen, tab navigation shell, and demo mode entry point. At end of M3 the frontend renders and the auth/setup flow works end-to-end with the live backend.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 20 | ⚡ Developer | Implement Zustand stores — `useAuthStore`, `useSpendStore`, `useGroupStore`, `useUiStore` with all state shapes and async actions as defined in PLAN.md §3.2 | TypeScript compiles; `useAuthStore.validate()` calls backend and updates store state | ✅ |
| 21 | ⚡ Developer | Implement API client layer — `frontend/src/services/apiClient.ts` (axios instance, 30s timeout, CORS-safe, 401 interceptor); `authService.ts`, `spendService.ts`, `groupService.ts`, `keyService.ts` typed wrappers | `validateKey()` from `authService.ts` successfully calls `POST /api/auth/validate` and returns `AuthStatus` | ✅ |
| 22 | ⚡ Developer | Implement `App.tsx` root — conditional render: `SetupPage` when `auth.isValid === false && !auth.isDemo`; dashboard shell (`AppHeader` + active page) otherwise; load-from-keyring check on mount | App renders `SetupPage` on fresh launch; switches to dashboard after successful validation | ✅ |
| 23 | ⚡ Developer | Implement `AppHeader` (C01) with `TabNav` (C02), `TimezoneDropdown` (C11), Refresh button, last-refreshed timestamp display; `DemoModeBanner` (C03); `ErrorBanner` (C04) | Header renders with all controls; tab clicks update `useUiStore.activeTab`; TZ dropdown updates `useUiStore.timezone` | ✅ |
| 24 | ⚡ Developer | Implement `SetupPage` and `ApiKeySetupCard` (C05) with `ApiKeyInput` (C06) and `ValidationStatusBadge` (C07) — key masking (last-4 visible after blur), "Remember on this machine" checkbox, "Validate & Connect" with loading spinner, "Use Demo Mode" shortcut | Correct key triggers backend validation and transitions to dashboard; invalid key shows error badge; demo mode shows banner | ✅ |
| 25 | 🧪 Tester | Write frontend unit tests for M3: `useAuthStore` (validate success, validate failure, enterDemoMode, loadFromKeyring), `useUiStore` (setActiveTab, setTimezone, setDateRange), `ApiKeySetupCard` (renders masked input, shows spinner on submit, shows error on 401, "Use Demo Mode" button) | Vitest + RTL: all M3 frontend unit tests pass 100% | ✅ |
| 26 | 🧪 Tester | Milestone 3 full suite verification — M1 + M2 + M3 combined | Vitest: 100% pass, zero regressions across all backend + frontend unit + integration tests | ✅ |

---

## Milestone 4 — Frontend Views & Polish

> All 4 dashboard views with charts, Key Management tab, responsive layout, and full application polish. At end of M4 the app is feature-complete per SPEC.md.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 27 | ⚡ Developer | Implement `OverviewPage` (S2) — `DateRangePicker` (C08), three `SummaryCard` (C12) tiles (Total/MTD/Prior Month), `SpendLineChart` (C13) Recharts wrapper, `TopKeysTable` (C16) with spend % bars | Overview page renders with live or demo data; date range change triggers new `fetchSpend` call | ✅ |
| 28 | ⚡ Developer | Implement `ByKeyPage` (S3) — `KeyMultiSelect` (C09), `SpendStackedBarChart` (C14) Recharts stacked bars with one color per key, `ChartTooltip` (C15); deterministic color palette for key IDs | Stacked bar chart renders per-key spend; toggling a key chip hides/shows its bar series | ⬜ |
| 29 | ⚡ Developer | Implement `GroupsPage` (S4) — `GroupSelector` (C10) group pill strip including "Ungrouped" bucket, `SummaryCard` (C12) for group total, `SpendStackedBarChart` (C14) filtered to selected group's keys | Selecting a group re-renders chart with only that group's keys; "Ungrouped" shows unassigned keys | ⬜ |
| 30 | ⚡ Developer | Implement `KeyManagementPage` (S5) — `KeyManagementTable` (C17) with `InlineGroupDropdown` (C18) per row (auto-save on change), `GroupsPanel` (C19) with inline rename and delete, `ConfirmationModal` (C20) focus-trapped on delete; "New Group" add field | Group assignment change in dropdown calls `PATCH /api/keys/:id/group` and updates `useGroupStore`; deletion reassigns keys to Ungrouped in UI immediately | ⬜ |
| 31 | ⚡ Developer | Implement time zone recompute — `TimezoneDropdown` change dispatches `setTimezone` in `useUiStore`, triggers `fetchSpend` re-request with new `tz` param; last-refreshed timestamp re-renders in new tz; all chart dates update | Switching UTC ↔ US Central causes chart X-axis dates to shift for events near midnight UTC | ⬜ |
| 32 | ⚡ Developer | Implement Refresh flow — Refresh button calls `POST /api/spend/refresh` (cache invalidate + re-fetch); spinner on button during fetch; `lastRefreshed` timestamp updates; `ErrorBanner` shown on fetch failure with cached data retained | Refresh updates `lastRefreshed` to current time in selected tz; clicking again within TTL returns cached data without new Anthropic call | ⬜ |
| 33 | ⚡ Developer | Apply Seaboard design system polish — Tailwind tokens matching design system (`#02519B` primary, `#F0682E` accent, `#F6F6F6` page bg, `#F3F9FF` card bg); gradient header, elevated card shadows, hover effects, smooth transitions; responsive layout (mobile: stacked cards, hamburger/drawer nav) | App matches prototype visual quality at both desktop (1280px) and mobile (375px) breakpoints | ⬜ |
| 34 | 🧪 Tester | Write frontend unit tests for M4: `SpendLineChart` (renders with data, empty state), `SpendStackedBarChart` (renders series, toggles visibility), `SummaryCard` (renders USD value), `TopKeysTable` (renders rows, % bars), `KeyManagementTable` (inline dropdown saves on change), `ConfirmationModal` (focus trap, cancel default) | Vitest + RTL: all M4 frontend unit tests pass 100% | ✅ |
| 35 | 🧪 Tester | Write E2E tests (Playwright) — `uj1-key-setup.spec.ts` (setup → validate → dashboard), `uj2-overview.spec.ts` (overview renders, date range change), `uj4-groups.spec.ts` (group assignment persists across reload), `uj6-tz-refresh.spec.ts` (tz switch recomputes buckets, SC-4), `uj7-demo-mode.spec.ts` (DEMO_MODE=true, no network calls to api.anthropic.com, demo banner visible) | Playwright: all 5 E2E specs pass 100% with backend running locally | ⬜ |
| 36 | 🧪 Tester | Milestone 4 full suite verification — complete suite: backend unit + integration + frontend unit + E2E | 100% pass, zero regressions — all 40 SPEC.md functional requirements covered | ⬜ |

---

## Post-Implementation

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 37 | 📋 Documentor | Write `README.md` — setup steps, how to supply the Admin key (paste-in + OS keyring), how to run in demo mode, dependency prerequisites (Node 20, npm), first-launch walkthrough | README covers all setup paths; a new user can follow it without prior context | ⬜ |
| 38 | ⚡ Developer | User local test gate — start full app locally (`npm run dev` at root), open browser to `localhost:5173` | User confirms all 4 views render, key setup works, demo mode works, group assignment persists — explicit user approval required before proceeding | ⬜ |
| 39 | 🛡️ Auditor | Security audit — OWASP Top 10 validation, Snyk dependency scan; produce `deliverables/AUDIT.md` | AUDIT.md produced; zero Critical or High findings; all NF1–NF3 controls verified | ⬜ |
| 40 | 🚀 Release Manager | Commit and push all source + deliverables (SPEC, PROTOTYPE, PLATFORM, PLAN, TASKS, AUDIT, README) | Code pushed to remote with all 6 required artifacts committed | ⬜ |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| 🚫 | Blocked — see Blocker Log |
| ⏭️ | Skipped — reason noted |

---

## Blocker Log

| Task # | Blocker | Resolution | Resolved |
|--------|---------|------------|----------|
| — | No blockers yet | — | — |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-17 | 📌 Project Manager | Initial task breakdown — 40 tasks across 4 milestones + post-implementation |












