# Ivanti IT Leadership Dashboard — TASKS.md

> **Status:** Draft — Pending Approval
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Author:** 📌 Project Manager
> **Date:** 2026-04-16

---

## Progress Summary

| Milestone | Tasks | Completed | Status |
|-----------|-------|-----------|--------|
| M1: Project Scaffold | 3 | 0 | Not Started |
| M2: Backend Core | 10 | 0 | Not Started |
| M3: Frontend Core | 14 | 0 | Not Started |
| M4: Integration & Polish | 2 | 0 | Not Started |
| M5: Infrastructure | 2 | 0 | Not Started |
| M6: Documentation & Release | 4 | 0 | Not Started |
| **Total** | **35** | **0** | **Not Started** |

---

## Milestone 1: Project Scaffold

### T-01: Scaffold frontend project

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create the Vite + React + TypeScript frontend project at `source/ivanti-dashboard/frontend/`. Install all dependencies from PLAN.md §1 Key Dependencies (react 19, MUI 6, emotion, axios). Configure `tsconfig.json` (strict mode), `vite.config.ts` (proxy `/api/*` to `localhost:7071`), `vitest.config.ts` (jsdom env, RTL setup), `package.json` (dev/build/test/swa scripts). Create the `src/` directory skeleton with empty placeholder files for all subdirectories listed in PLAN.md §1 Project Structure: `auth/`, `components/`, `pages/`, `services/`, `hooks/`, `types/`, `__tests__/components/`, `__tests__/hooks/`. Create `index.html` with Lato font import. |
| **Done Criteria** | `npm install` succeeds with zero errors. `npm run dev` starts Vite on port 5173. `npm run test` executes vitest with no failures (0 tests is OK). TypeScript strict mode enabled in `tsconfig.json`. All directory folders exist per PLAN.md structure. |
| **Dependencies** | None |
| **SPEC Coverage** | NFR-08 (browser support via Vite modern build), NFR-01 (Vite fast build foundation) |
| **Status** | Not Started |

---

### T-02: Scaffold backend project

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create the Azure Functions .NET 8 Isolated Worker project at `source/ivanti-dashboard/backend/`. Create `IvantiDashboard.Functions.sln` solution with two projects: `IvantiDashboard.Functions` (main) and `IvantiDashboard.Functions.Tests` (xUnit). Install NuGet packages from PLAN.md §2 Key NuGet Dependencies. Create directory structure: `Functions/`, `Services/`, `Models/`, `Auth/` in the main project; `Functions/`, `Services/`, `TestData/` in the test project. Configure `host.json`, `local.settings.json` (with placeholder config keys for `Ivanti:BaseUrl`, `AzureWebJobsStorage`). Create minimal `Program.cs` with host builder stub. |
| **Done Criteria** | `dotnet build` succeeds for both projects. `dotnet test` runs with zero failures (0 tests is OK). Solution file references both projects. `func start` launches the Functions host (no functions yet). `local.settings.json` exists with `IsEncrypted: false` and placeholder config values. |
| **Dependencies** | None |
| **SPEC Coverage** | FR-04 (REST API integration foundation), NFR-03 (no secrets in code — placeholders only) |
| **Status** | Not Started |

---

### T-03: Create shared types and models

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create the TypeScript interfaces in `src/types/dashboard.ts` (frontend) and C# DTOs in `Models/` (backend) per PLAN.md §§1–2. **Frontend:** `Incident`, `Problem`, `DashboardData`, `RefreshStatus` interfaces matching the API response contract. **Backend:** `Incident.cs`, `Problem.cs`, `DashboardData.cs`, `RefreshStatus.cs`, `IvantiApiResponse.cs` (OData `value[]` wrapper) — all as records or POCOs with `System.Text.Json` serialization attributes. Field names and types must match SPEC §11 Data Model and PLAN.md §3 Response Mapping. |
| **Done Criteria** | Frontend: `dashboard.ts` exports `Incident`, `Problem`, `DashboardData`, `RefreshStatus` interfaces with all fields from SPEC §11. Backend: all 5 model classes compile. Frontend and backend field names align (camelCase in TS, PascalCase in C# with `[JsonPropertyName]` for camelCase serialization). |
| **Dependencies** | T-01, T-02 |
| **SPEC Coverage** | FR-03 (required fields: TicketId, Title, Description, Status, Owner, CreatedDate, LastUpdated), FR-07 (RefreshStatus model) |
| **Status** | Not Started |

---

## Milestone 2: Backend Core

### T-04: Build BlobCacheService

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Implement `IBlobCacheService` interface and `BlobCacheService` class per PLAN.md §2. The service manages a blob container `ivanti-dashboard-cache` with two blobs: `dashboard-data.json` and `refresh-status.json`. Methods: `ReadDashboardDataAsync`, `WriteDashboardDataAsync`, `ReadRefreshStatusAsync`, `WriteRefreshStatusAsync`. Use `Azure.Storage.Blobs` SDK. Read returns `null` when blob doesn't exist (graceful cold start). JSON serialization via `System.Text.Json`. |
| **Done Criteria** | `IBlobCacheService.cs` and `BlobCacheService.cs` compile. All 4 methods implemented. Read methods return `null` for non-existent blobs (no exception). Write methods serialize DTOs to JSON and upload. Container name and blob names match PLAN.md spec. |
| **Dependencies** | T-03 |
| **SPEC Coverage** | NFR-07 (current snapshot only — overwrite on each refresh), FR-05 (cache storage for daily refresh) |
| **Status** | Not Started |

---

### T-05: Test BlobCacheService

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Write xUnit unit tests for `BlobCacheService` per PLAN.md §7 Backend Test Scenarios. Mock `BlobContainerClient` and `BlobClient` via Moq. Test scenarios: writes JSON blob successfully; reads existing blob and deserializes correctly; returns `null` when blob doesn't exist (cold start); overwrites existing blob on refresh; writes and reads refresh status (timestamp, status). |
| **Done Criteria** | All tests pass. Coverage: all 4 public methods tested for happy path + cold start (null blob). At least 5 test cases. `dotnet test` passes 100%. |
| **Dependencies** | T-04 |
| **SPEC Coverage** | NFR-07 (verify snapshot overwrite behavior) |
| **Status** | Not Started |

---

### T-06: Build IvantiApiClient

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Implement `IIvantiApiClient` interface and `IvantiApiClient` class per PLAN.md §§2–3. Two methods: `GetSev1IncidentsAsync` and `GetProblemsAsync`. Build OData query URLs with `$filter=Priority eq '1'` for incidents, `$select` for needed fields, `$orderby=LastModDateTime desc`. Map Ivanti OData response (`value[]` array) to `Incident`/`Problem` DTOs per PLAN.md §3 Response Mapping table. Handle pagination via `@odata.nextLink` (max 10 pages safety limit). Inject `HttpClient` (typed client) and `IvantiCredentialService` for auth header. Create `IvantiCredentialService` class that reads API credentials from Key Vault via `Azure.Security.KeyVault.Secrets` + `DefaultAzureCredential`. |
| **Done Criteria** | `IIvantiApiClient.cs`, `IvantiApiClient.cs`, and `IvantiCredentialService.cs` compile. OData filter URL matches PLAN.md §3 Request 1 and Request 2 exactly. Response mapping covers all fields from PLAN.md §3 Response Mapping tables. Pagination loop implemented with safety limit. Auth header set per request from credential service. |
| **Dependencies** | T-03 |
| **SPEC Coverage** | FR-01 (retrieve Sev 1 incidents filtered by Priority=1), FR-02 (retrieve problem tickets), FR-03 (extract all required fields), FR-04 (REST API access method) |
| **Status** | Not Started |

---

### T-07: Test IvantiApiClient

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Write xUnit unit tests for `IvantiApiClient` per PLAN.md §7 Backend Test Scenarios. Mock `HttpMessageHandler` to intercept HTTP calls. Test scenarios: correct OData filter URL for incidents (`Priority eq '1'`); correct URL for problems; maps API response JSON to DTOs (all 7 fields); handles HTTP 401/403 (meaningful error, no retry); handles HTTP 500/timeout (error without crash); handles empty result set (returns empty list, not null); handles malformed JSON (returns error); handles pagination via `@odata.nextLink`. Use realistic JSON fixtures in `TestData/`. |
| **Done Criteria** | All tests pass. At least 8 test cases covering happy path, auth failure, server error, empty results, malformed JSON, and pagination. `dotnet test` passes 100%. |
| **Dependencies** | T-06 |
| **SPEC Coverage** | FR-01, FR-02, FR-03 (verify correct filtering, field extraction, and error resilience) |
| **Status** | Not Started |

---

### T-08: Build GetDashboardData function

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Implement `GetDashboardDataFunction` per PLAN.md §2. HTTP GET trigger on route `dashboard`. Reads cached `DashboardData` from blob via `IBlobCacheService.ReadDashboardDataAsync()`. If cache exists, return 200 with JSON. If cache is empty/missing (cold start), return 503 with `{ error: "Data not yet available. First refresh has not completed." }`. Uses `AuthorizationLevel.Anonymous` (SWA gates auth). |
| **Done Criteria** | Function compiles and is discoverable by `func start`. Route is `GET /api/dashboard`. Returns 200 with `DashboardData` JSON when cache exists. Returns 503 when cache is empty. Response Content-Type is `application/json`. |
| **Dependencies** | T-04 |
| **SPEC Coverage** | FR-09 (Sev 1 incidents section data), FR-10 (problem section data), FR-07 (includes lastRefresh timestamp), NFR-01 (serves pre-cached data for fast load) |
| **Status** | Not Started |

---

### T-09: Build RefreshNow function

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Implement `RefreshNowFunction` per PLAN.md §2. HTTP POST trigger on route `refresh`. Calls `IIvantiApiClient.GetSev1IncidentsAsync()` and `GetProblemsAsync()`, builds `DashboardData`, writes to blob via `IBlobCacheService`, writes `RefreshStatus { Status = "success" }`, returns 200 with updated data. On Ivanti API failure, return 502 with `{ error: "Ivanti API unavailable" }` and retain previous cache. |
| **Done Criteria** | Function compiles and is discoverable. Route is `POST /api/refresh`. Calls both Ivanti endpoints. Writes updated cache to blob. Returns 200 with fresh `DashboardData` on success. Returns 502 on Ivanti failure. Previous cache preserved on error. |
| **Dependencies** | T-04, T-06 |
| **SPEC Coverage** | FR-08 (manual refresh triggering), FR-05 (data refresh) |
| **Status** | Not Started |

---

### T-10: Build RefreshTimer function

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Implement `RefreshTimerFunction` per PLAN.md §2. Timer trigger with CRON `0 0 11 * * 1-5` (11:00 UTC = 6:00 AM CDT, weekdays only). Calls `IIvantiApiClient.GetSev1IncidentsAsync()` and `GetProblemsAsync()`, builds `DashboardData`, writes to blob, writes `RefreshStatus { LastRefresh, Status = "success" }`. On exception: log error, write `RefreshStatus { Status = "failure" }`, retain previous cached data. |
| **Done Criteria** | Function compiles and is discoverable. CRON expression is `0 0 11 * * 1-5`. Calls both Ivanti endpoints. Writes cache + status on success. Writes failure status and retains previous cache on error. Logging includes timestamp and error detail. |
| **Dependencies** | T-04, T-06 |
| **SPEC Coverage** | FR-05 (daily scheduled refresh), FR-06 (refresh before 6:00 AM CST weekdays) |
| **Status** | Not Started |

---

### T-11: Build GetRefreshStatus function

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Implement `GetRefreshStatusFunction` per PLAN.md §2. HTTP GET trigger on route `refresh-status`. Reads `RefreshStatus` from blob via `IBlobCacheService.ReadRefreshStatusAsync()`. Returns 200 with `{ lastRefresh, status, nextScheduled }`. If no status exists (never refreshed), return sensible defaults. |
| **Done Criteria** | Function compiles and is discoverable. Route is `GET /api/refresh-status`. Returns 200 with `RefreshStatus` JSON. Returns default values when no refresh has occurred. Response Content-Type is `application/json`. |
| **Dependencies** | T-04 |
| **SPEC Coverage** | FR-07 (display timestamp of last successful refresh) |
| **Status** | Not Started |

---

### T-12: Test all 4 Functions

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Write xUnit unit tests for all 4 Azure Functions per PLAN.md §7 Backend Test Scenarios. Mock `IBlobCacheService` and `IIvantiApiClient` via Moq. **GetDashboardData:** returns 200 with cached data; returns 503 when cache empty. **RefreshNow:** calls Ivanti, writes blob, returns 200; returns 502 on Ivanti failure; retains previous cache on error. **RefreshTimer:** calls Ivanti, writes blob, logs success; logs failure on API error; retains cache on failure. **GetRefreshStatus:** returns status; returns defaults when no refresh has occurred. |
| **Done Criteria** | All tests pass. At least 10 test cases across 4 functions covering happy path and primary error paths. `dotnet test` passes 100%. |
| **Dependencies** | T-08, T-09, T-10, T-11 |
| **SPEC Coverage** | FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, NFR-01 (test cache-hit performance path) |
| **Status** | Not Started |

---

### T-13: Configure DI in Program.cs

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Complete `Program.cs` DI registration per PLAN.md §2. Register: typed `HttpClient` for `IIvantiApiClient` (base address from config, Accept header), `IBlobCacheService` singleton with connection string from config, `IvantiCredentialService` singleton, retry policy via `Microsoft.Extensions.Http.Resilience` (3 retries, exponential backoff 2s→4s→8s per PLAN.md §3 Error & Retry Strategy). Configure `ConfigureFunctionsWebApplication()`. Add Application Insights telemetry via `AddApplicationInsightsTelemetryWorkerService()`. |
| **Done Criteria** | `Program.cs` compiles. All services registered. `func start` launches with all 4 functions listed. HttpClient retry policy configured. Application Insights integrated. No secrets hardcoded — all from config/Key Vault. |
| **Dependencies** | T-04, T-06, T-08, T-09, T-10, T-11 |
| **SPEC Coverage** | NFR-03 (credentials via Key Vault, not in code), FR-04 (REST API client configured) |
| **Status** | Not Started |

---

## Milestone 3: Frontend Core

### T-14: Create Seaboard MUI theme

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/theme.ts` with a custom MUI theme implementing all design tokens from PLAN.md §5 and PROTOTYPE.md §6. Map all color tokens: primary (#02519B), secondary/accent (#F0682E), error (#F44336), warning (#FF9800), success (#4CAF50), text.primary (#35353A), background.default (#F6F6F6), divider (#E3E3E3). Add custom palette entries for `cardBg` (#F3F9FF), `heading` (#000000), `headerGradientStart` (#01407A), `headerGradientEnd` (#02519B). Set typography to Lato font family with type scale per design system. Export the theme for use in `main.tsx` `<ThemeProvider>`. |
| **Done Criteria** | `theme.ts` exports a `createTheme()` result. All 13 design tokens from PLAN.md §5 table mapped. Lato font configured. No TypeScript errors. Theme imported and applied in `main.tsx`. |
| **Dependencies** | T-01 |
| **SPEC Coverage** | NFR-05 (accessibility — contrast ratios per design tokens), NFR-08 (consistent styling) |
| **Status** | Not Started |

---

### T-15: Build auth layer

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/auth/swaAuth.ts` with `getSwaUser()` (fetches `/.auth/me`, returns `clientPrincipal`), `toCurrentUser()` mapper, and `logout()` (redirects to `/.auth/logout`). Create `src/auth/UserProvider.tsx` with `UserContext`, `UserProvider` component (fetches user on mount, shows loading/unauthenticated gate), and `useCurrentUser()` hook. Create `staticwebapp.config.json` per PLAN.md §4 with route protection: `/.auth/*` → anonymous, `/api/*` → `it-leadership`, `/*` → `it-leadership`, 401 → redirect to `/.auth/login/aad`, 403 → `/unauthorized.html`. Configure `navigationFallback` for SPA routing. |
| **Done Criteria** | `swaAuth.ts` exports `getSwaUser`, `toCurrentUser`, `logout`. `UserProvider.tsx` exports `UserProvider` and `useCurrentUser`. `staticwebapp.config.json` matches PLAN.md §4 IT Leadership route protection config exactly. `main.tsx` wraps app in `<UserProvider>`. No TypeScript errors. |
| **Dependencies** | T-01 |
| **SPEC Coverage** | FR-16 (Entra ID SSO, IT Leadership restriction), FR-17 (read-only — no write routes), NFR-04 (no anonymous access) |
| **Status** | Not Started |

---

### T-16: Build apiClient and hooks

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/services/apiClient.ts` with an axios instance (`baseURL = ''`). Create 3 custom hooks per PLAN.md §1 State Management: **`useDashboardData`** — `useState` + `useEffect`, fetches `GET /api/dashboard`, returns `{ incidents, problems, loading, error, refetch }`. **`useRefresh`** — `useState` for `isRefreshing`, calls `POST /api/refresh`, triggers `refetch` callback on success. **`useRefreshStatus`** — `useState` + `useEffect`, fetches `GET /api/refresh-status`, returns `{ lastRefresh, status, nextScheduled }`. Error handling per PLAN.md: dashboard failure shows error banner, refresh failure shows toast message. |
| **Done Criteria** | `apiClient.ts` exports configured axios instance. All 3 hooks export from `hooks/`. Each hook manages loading, success, and error states. `useDashboardData` returns `refetch` function. `useRefresh` accepts `onSuccess` callback to trigger data reload. No TypeScript errors. |
| **Dependencies** | T-03, T-14 |
| **SPEC Coverage** | FR-09 (data pipeline for incidents), FR-10 (data pipeline for problems), FR-08 (refresh trigger hook), FR-07 (refresh status hook) |
| **Status** | Not Started |

---

### T-17: Test hooks

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Write Vitest + React Testing Library unit tests for all 3 hooks per PLAN.md §7 Frontend Test Scenarios. Mock `fetch` or axios. **`useDashboardData`:** returns loading state while fetching; returns incidents and problems arrays on success; returns error state on API failure; data shape matches contract. **`useRefresh`:** triggers POST to `/api/refresh`; sets `isRefreshing` during call; calls `onSuccess` callback on success; handles error gracefully. **`useRefreshStatus`:** fetches last refresh timestamp and status; surfaces failure status. Use test fixtures from `__tests__/fixtures/`. |
| **Done Criteria** | All tests pass. At least 8 test cases across 3 hooks (loading, success, error for each). `npm run test` passes 100%. |
| **Dependencies** | T-16 |
| **SPEC Coverage** | FR-07, FR-08, FR-09, FR-10 (verify data flow correctness) |
| **Status** | Not Started |

---

### T-18: Build StatusBadge component

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/components/StatusBadge.tsx` — a pill-shaped MUI `<Chip>` component per PLAN.md §5 and PROTOTYPE.md §6. Props: `status: string`. Maps status values to background tint + text color: Open/Active → `#FDE8E8`/`#D32F2F`, In Progress/Under Investigation → `#FFF3E0`/`#E65100`, Resolved/Root Cause Identified → `#E8F5E9`/`#2E7D32`, Closed → `#F0F0F0`/`#757575`. Always renders text label (never color alone for accessibility). Unknown statuses fall back to neutral gray. |
| **Done Criteria** | Component renders for all 7 status values with correct colors per PROTOTYPE.md §6 table. Text label always visible. Unknown status renders with gray fallback. No TypeScript errors. |
| **Dependencies** | T-14 |
| **SPEC Coverage** | FR-14 (visually distinguish ticket status using color coding/badges), NFR-05 (accessible — text label always present) |
| **Status** | Not Started |

---

### T-19: Build DescriptionCell component

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/components/DescriptionCell.tsx` per PLAN.md §1 and PROTOTYPE.md §5. Props: `description: string`, `maxLength?: number` (default 200). Truncates text beyond `maxLength` characters with "…". Shows "Show more" link to expand to full text, "Show less" to collapse. Smooth height transition via CSS. Short descriptions (≤ maxLength) render without toggle. Local `useState` for expand state. |
| **Done Criteria** | Component truncates at ~200 chars with ellipsis. "Show more" / "Show less" toggles visibility. Short text renders without toggle. Smooth transition on expand/collapse. No TypeScript errors. |
| **Dependencies** | T-14 |
| **SPEC Coverage** | FR-11 (description truncated to ~200 characters with expand/detail option) |
| **Status** | Not Started |

---

### T-20: Build SummaryCard component

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/components/SummaryCard.tsx` per PLAN.md §1 and PROTOTYPE.md §4. Props: `icon: string`, `count: number`, `label: string`. MUI `<Card>` with background `#F3F9FF` (cardBg token). Displays icon, numeric count (large bold), and descriptive label. Hover elevation lift (shadow increase). Proper heading hierarchy for screen readers. |
| **Done Criteria** | Component renders icon, count, and label. Background matches `cardBg` token. Hover elevates card (shadow/elevation change). Accessible heading for screen readers. No TypeScript errors. |
| **Dependencies** | T-14 |
| **SPEC Coverage** | FR-15 (summary count at top of each section) |
| **Status** | Not Started |

---

### T-21: Build DataTable component

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/components/DataTable.tsx` per PLAN.md §§1,5 and PROTOTYPE.md §§3,5. Generic sortable table component. Props: `data: T[]`, `columns: ColumnDef[]` (accessor, header, render). Columns: Ticket #, Title, Description (via `DescriptionCell`), Status (via `StatusBadge`), Owner, Created, Updated. Default sort by Last Updated descending. Click column header toggles ascending/descending. `aria-sort` attribute on sortable `<th>` elements. `<th scope="col">` on all headers. Row hover background tint. Responsive: ≥ 900px renders MUI `<Table>`, < 900px renders card list layout (one card per ticket per PLAN.md §1 mobile card layout). Use `useMediaQuery('(max-width:899px)')`. Empty state message when no data. |
| **Done Criteria** | Table renders all 7 columns. Default sort is Last Updated descending. Column click toggles sort direction with arrow indicator. `aria-sort` updates correctly. Row hover effect applied. Below 900px, renders card layout matching PLAN.md §1 mobile card spec. Empty state renders message. No TypeScript errors. |
| **Dependencies** | T-14, T-18, T-19 |
| **SPEC Coverage** | FR-11 (display all required fields), FR-12 (default sort by Last Updated), FR-13 (sort by any column), FR-14 (status badges in table), NFR-05 (aria-sort, th scope, keyboard accessible) |
| **Status** | Not Started |

---

### T-22: Test StatusBadge + DescriptionCell + SummaryCard + DataTable

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Write Vitest + RTL unit tests for all 4 components per PLAN.md §7 Frontend Test Scenarios. **StatusBadge:** correct color for all 7 status values; text label always rendered. **DescriptionCell:** truncates at 200 chars; "Show more" expands; "Show less" collapses; short text has no toggle. **SummaryCard:** renders icon, count, label; hover class applied. **DataTable:** renders all columns; default sort Last Updated desc; column click toggles sort; `aria-sort` updates; empty state renders; (responsive rendering can be skipped per PLAN.md §7). |
| **Done Criteria** | All tests pass. At least 15 test cases across 4 components. Status badge covers all 7 status values explicitly. `npm run test` passes 100%. |
| **Dependencies** | T-18, T-19, T-20, T-21 |
| **SPEC Coverage** | FR-11, FR-12, FR-13, FR-14, FR-15, NFR-05 (verify render correctness and accessibility attributes) |
| **Status** | Not Started |

---

### T-23: Build AppHeader component

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/components/AppHeader.tsx` per PLAN.md §1 and PROTOTYPE.md §3. Gradient background `linear-gradient(135deg, #01407A, #02519B)`. Contains: logo/title text ("Ivanti IT Leadership Dashboard" in `<h1>`), last refresh timestamp (from `useRefreshStatus`), `<RefreshButton />` component, and `<UserAvatar />` component displaying user initials with ring highlight. Uses semantic `<header>` element. Responsive: wraps to two lines below 900px per PROTOTYPE.md. White text on gradient background. |
| **Done Criteria** | Component renders gradient header with title, timestamp, RefreshButton slot, and UserAvatar slot. `<header>` semantic element used. `<h1>` for title. Gradient matches design tokens. Text is white on gradient. Responsive wrap below 900px. No TypeScript errors. |
| **Dependencies** | T-14, T-15 |
| **SPEC Coverage** | FR-07 (display refresh timestamp), FR-08 (Refresh Now button placement), NFR-05 (semantic header landmark, h1) |
| **Status** | Not Started |

---

### T-24: Build RefreshButton component

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/components/RefreshButton.tsx` per PLAN.md §1,5 and PROTOTYPE.md §§4,5. Props: `onRefresh: () => Promise<void>`, `isRefreshing: boolean`. Compact button: primary blue background (#02519B), white text, hover accent orange (#F0682E). Click triggers `onRefresh` callback. While refreshing: shows spinning icon + "Refreshing…" text, button is disabled. After completion: button resets to default state. Accessible: keyboard focusable, `aria-label`. |
| **Done Criteria** | Button renders "Refresh Now" text. Click calls `onRefresh`. Shows spinner + "Refreshing…" when `isRefreshing=true`. Disabled during refresh. Resets after refresh completes. Hover shows accent color. Keyboard accessible. No TypeScript errors. |
| **Dependencies** | T-14 |
| **SPEC Coverage** | FR-08 (Refresh Now button triggers on-demand refresh and updates timestamp) |
| **Status** | Not Started |

---

### T-25: Build AppFooter component

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/components/AppFooter.tsx` per PLAN.md §1 and PROTOTYPE.md §3. Props: `lastRefresh: string`. Semantic `<footer>` element. Displays: "Data refreshed: [timestamp]" and "Snapshot for: [day of week]". Styled per design tokens with divider stroke above. |
| **Done Criteria** | Component renders refresh timestamp and snapshot day. Uses `<footer>` semantic element. Divider stroke above footer. No TypeScript errors. |
| **Dependencies** | T-14 |
| **SPEC Coverage** | FR-07 (display timestamp of last successful refresh) |
| **Status** | Not Started |

---

### T-26: Build DashboardPage

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Create `src/pages/DashboardPage.tsx` per PLAN.md §1 Component Hierarchy. Composes all components: `<AppHeader>` (with RefreshButton + UserAvatar wired to hooks), two `<SummaryCard>` instances (incidents count + problems count), `<SectionHeader>` for "Severity 1 Incidents", `<DataTable>` with incidents data and incident column definitions, `<SectionHeader>` for "Problem Management Tickets", `<DataTable>` with problems data and problem column definitions, `<AppFooter>` with refresh timestamp. Wire `useDashboardData`, `useRefresh`, and `useRefreshStatus` hooks. Show loading skeleton while data is fetching. Show error banner with retry on API failure per PLAN.md §1 Error handling. Create `SectionHeader.tsx` component (section title with left accent bar, `<h2>`, semantic `<section>`). Update `App.tsx` to render `<DashboardPage />` as single route. |
| **Done Criteria** | Page renders complete dashboard matching PROTOTYPE.md §3 wireframe. Both tables populated from hooks. Summary cards show correct counts. Loading skeleton shows during fetch. Error banner shows on failure with retry. RefreshButton triggers data reload. All semantic landmarks present (`<main>`, `<section>`). `App.tsx` renders DashboardPage. No TypeScript errors. |
| **Dependencies** | T-16, T-18, T-19, T-20, T-21, T-23, T-24, T-25 |
| **SPEC Coverage** | FR-09 (Sev 1 incidents section), FR-10 (problem management section), FR-11 (all ticket display fields), FR-12 (default sort), FR-15 (summary counts), FR-07 (refresh timestamp in header+footer), FR-08 (Refresh Now wired), NFR-01 (loading skeleton for perceived performance) |
| **Status** | Not Started |

---

### T-27: Test DashboardPage integration

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Write Vitest + RTL integration tests for `DashboardPage` per PLAN.md §7. Mock API endpoints (`/api/dashboard`, `/api/refresh`, `/api/refresh-status`). Test scenarios: renders both SummaryCards with correct counts from fixture data; renders Sev 1 table and Problem table with data from mocked API; shows loading skeleton while fetching; shows error message on API failure; RefreshButton click triggers POST `/api/refresh` and reloads data; correct semantic landmarks present (`header`, `main`, `section`, `footer`). Use shared fixtures (5 incidents, 4 problems). |
| **Done Criteria** | All tests pass. At least 6 integration test cases. Validates end-to-end component composition with mocked data. `npm run test` passes 100%. |
| **Dependencies** | T-26 |
| **SPEC Coverage** | FR-09, FR-10, FR-11, FR-12, FR-15, FR-07, FR-08 (full page integration verification) |
| **Status** | Not Started |

---

## Milestone 4: Integration & Polish

### T-28: Wire frontend to backend (full data flow verification)

| Field | Value |
|-------|-------|
| **Agent** | ⚡ Developer |
| **Description** | Verify the full end-to-end data flow from Azure Functions → Blob Storage → HTTP API → React frontend. Configure `vite.config.ts` proxy for local dev. Create `start-dev.ps1` script that launches Functions host (`func start`) + Vite dev server + SWA CLI (ports per PLAN.md §4: Functions 7071, Vite 5173, SWA 4280). Test manually: trigger `POST /api/refresh` to populate cache, then verify `GET /api/dashboard` returns data, then verify React app renders the data. Fix any serialization mismatches between C# DTOs and TypeScript interfaces. Ensure `staticwebapp.config.json` is copied to build output. Add `swa-cli.config.json` for local dev configuration. |
| **Done Criteria** | `start-dev.ps1` launches full local stack. `POST /api/refresh` populates blob cache (mock Ivanti data or local test fixture if API credentials not yet available). `GET /api/dashboard` returns cached data. React app at port 4280 renders dashboard with data. No CORS errors. No serialization mismatches. |
| **Dependencies** | T-13, T-26 |
| **SPEC Coverage** | SC-04 (dashboard loads quickly), SC-05 (standalone accessible via its own URL), NFR-01 (page load under 3s with cached data) |
| **Status** | Not Started |

---

### T-29: Full regression run

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Execute full test suite across both frontend and backend. Run `dotnet test` for all backend unit tests. Run `npm run test` for all frontend unit and integration tests. Verify 100% pass rate. Report any regressions. This is the milestone gate — no progress to M5 until all tests pass. |
| **Done Criteria** | `dotnet test` passes 100% (all backend tests). `npm run test` passes 100% (all frontend tests). Zero failures, zero skipped tests. Regression report produced. |
| **Dependencies** | T-28 |
| **SPEC Coverage** | All FR and NFR requirements validated via test coverage |
| **Status** | Not Started |

---

## Milestone 5: Infrastructure

### T-30: Create Bicep templates

| Field | Value |
|-------|-------|
| **Agent** | 🏗️ Platform Engineer |
| **Description** | Create Bicep IaC templates at `source/ivanti-dashboard/infra/` per PLAN.md §6. Create `main.bicep` orchestrator that deploys 5 modules: `modules/staticWebApp.bicep` (SWA Free tier), `modules/functionApp.bicep` (Functions Consumption Y1 + App Service Plan), `modules/storageAccount.bicep` (Standard LRS + `ivanti-dashboard-cache` container), `modules/keyVault.bicep` (Standard tier + access policy for Functions managed identity + 3 secret placeholders), `modules/appInsights.bicep` (App Insights + Log Analytics workspace). Configure managed identity on Function App with Key Vault Get and Storage Blob Data Contributor per PLAN.md §6. Configure SWA linked backend to Function App. Follow naming convention from PLAN.md §6 Naming Convention table. |
| **Done Criteria** | All 6 Bicep files compile (`az bicep build`). Naming matches PLAN.md convention. Managed identity configured on Function App. Key Vault access policy grants Functions MI `Get` secret. Storage role assignment grants Functions MI `Storage Blob Data Contributor`. SWA linked backend configured. Blob container `ivanti-dashboard-cache` created. |
| **Dependencies** | T-13 (backend structure finalized) |
| **SPEC Coverage** | NFR-02 (availability via Azure managed services), NFR-03 (Key Vault for credentials), NFR-06 (hosting platform) |
| **Status** | Not Started |

---

### T-31: Create parameter file

| Field | Value |
|-------|-------|
| **Agent** | 🏗️ Platform Engineer |
| **Description** | Create `source/ivanti-dashboard/infra/main.bicepparam` parameter file for production deployment per PLAN.md §6. Set parameters: resource name prefix, location (e.g., `centralus`), SWA SKU (`Free`), Functions SKU (`Y1`), storage SKU (`Standard_LRS`). Include comments for post-deploy manual steps (Key Vault secret population, Entra ID app registration, security group setup). |
| **Done Criteria** | Parameter file compiles with `main.bicep`. All required parameters provided. Comments document post-deploy steps. Cost aligns with PLAN.md §6 estimate (< $1/month). |
| **Dependencies** | T-30 |
| **SPEC Coverage** | NFR-06 (hosting configuration), NFR-03 (security — Key Vault parameters) |
| **Status** | Not Started |

---

## Milestone 6: Documentation & Release

### T-32: Documentation pass

| Field | Value |
|-------|-------|
| **Agent** | 📋 Documentor |
| **Description** | Create project documentation: **README.md** at `source/ivanti-dashboard/` (project overview, architecture diagram, local dev setup, deployment instructions, environment configuration). **Deployment Guide** covering: Bicep deployment steps, Key Vault secret population, Entra ID app registration, SWA custom role mapping to security group, post-deploy smoke test checklist. Reference PLAN.md §6 for infrastructure details and §4 for auth configuration. |
| **Done Criteria** | README.md exists with local dev setup instructions (ports, scripts, prerequisites). Deployment guide covers all 5 deployment steps from PLAN.md §6 Deployment Sequence. Documentation references correct file paths and naming conventions. |
| **Dependencies** | T-28 |
| **SPEC Coverage** | SC-05 (standalone project documentation) |
| **Status** | Not Started |

---

### T-33: Pre-release full test suite

| Field | Value |
|-------|-------|
| **Agent** | 🧪 Tester |
| **Description** | Final pre-release regression run of the complete test suite. Run all backend tests (`dotnet test`). Run all frontend tests (`npm run test`). This is the release gate — 100% pass rate required. Any failure blocks release. Document test results summary. |
| **Done Criteria** | `dotnet test` — 100% pass. `npm run test` — 100% pass. Zero failures, zero skipped. Test results documented. |
| **Dependencies** | T-29, T-30, T-31, T-32 |
| **SPEC Coverage** | All FR and NFR via full test coverage |
| **Status** | Not Started |

---

### T-34: Security audit

| Field | Value |
|-------|-------|
| **Agent** | 🛡️ Auditor |
| **Description** | Perform OWASP Top 10 security validation per `security-audit` skill. Review: no secrets in source code (Key Vault only), Entra ID auth enforced on all routes, no anonymous API access, TLS for Ivanti API calls, input validation on API responses, no XSS vectors in React rendering, `staticwebapp.config.json` route protection. Produce `AUDIT.md` at `deliverables/ivanti-dashboard/AUDIT.md`. |
| **Done Criteria** | `AUDIT.md` produced with OWASP Top 10 checklist completed. All critical and high findings resolved. No secrets in source code. Auth configured correctly. |
| **Dependencies** | T-28, T-33 |
| **SPEC Coverage** | NFR-03 (encrypted connections, no secrets in code), NFR-04 (auth enforced), SC-06 (dashboard is secure) |
| **Status** | Not Started |

---

### T-35: Release

| Field | Value |
|-------|-------|
| **Agent** | 🚀 Release Manager |
| **Description** | Final review and release. Verify: all tests pass (T-33), security audit passed (T-34), documentation complete (T-32), no TODO/FIXME in production code. Commit all source code and deliverables. Push to `dev` branch. Create PR with summary of all implemented features and SPEC coverage. |
| **Done Criteria** | All code committed to `dev` branch. PR created with description referencing SPEC requirements. No failing tests. No unresolved audit findings. Branch is ready for production deployment. |
| **Dependencies** | T-33, T-34 |
| **SPEC Coverage** | SC-01 through SC-06 (all success criteria met) |
| **Status** | Not Started |

---

## Dependency Graph

```
T-01 (Scaffold FE) ──┬── T-03 (Types) ──┬── T-04 (BlobCache) ──── T-05 (Test BlobCache)
                      │                  │      │
T-02 (Scaffold BE) ──┘                  │      ├── T-08 (GetDashboard) ──┐
                                         │      ├── T-11 (GetStatus) ────┤
                                         │      │                        ├── T-12 (Test Functions)
                                         │      │   T-06 (IvantiClient) ─┤
                                         │      │     │                  │
                                         │      │     ├── T-07 (Test IvantiClient)
                                         │      │     │
                                         │      │     ├── T-09 (RefreshNow) ─┤
                                         │      │     └── T-10 (RefreshTimer)┘
                                         │      │
                                         │      └── T-13 (DI Program.cs) ──── T-28 (Wire E2E)
                                         │
T-01 ── T-14 (Theme) ──┬── T-15 (Auth)
                        ├── T-16 (Hooks) ── T-17 (Test Hooks)
                        ├── T-18 (StatusBadge) ──┐
                        ├── T-19 (DescriptionCell)│
                        ├── T-20 (SummaryCard) ──┤── T-22 (Test Components)
                        ├── T-21 (DataTable) ────┘
                        ├── T-23 (AppHeader)
                        ├── T-24 (RefreshButton)
                        └── T-25 (AppFooter)
                              │
                              └─── T-26 (DashboardPage) ── T-27 (Test DashboardPage)
                                         │
                                         └── T-28 (Wire E2E) ── T-29 (Regression)
                                                                    │
                              T-30 (Bicep) ── T-31 (Params) ───────┤
                                                                    │
                              T-32 (Docs) ─────────────────────────┤
                                                                    │
                                                         T-33 (Pre-release Tests)
                                                                    │
                                                         T-34 (Security Audit)
                                                                    │
                                                         T-35 (Release)
```

---

## SPEC Traceability Matrix

| SPEC Req | Tasks | Verified By |
|----------|-------|-------------|
| FR-01 (Sev 1 incidents) | T-06, T-09, T-10 | T-07, T-12 |
| FR-02 (Problem tickets) | T-06, T-09, T-10 | T-07, T-12 |
| FR-03 (Required fields) | T-03, T-06 | T-07, T-22 |
| FR-04 (REST API access) | T-06, T-13 | T-07 |
| FR-05 (Daily refresh) | T-10 | T-12 |
| FR-06 (Before 6 AM CST) | T-10 | T-12 |
| FR-07 (Refresh timestamp) | T-11, T-16, T-23, T-25 | T-12, T-17, T-27 |
| FR-08 (Refresh Now button) | T-09, T-16, T-24 | T-12, T-17, T-22, T-27 |
| FR-09 (Sev 1 section) | T-08, T-26 | T-12, T-27 |
| FR-10 (Problem section) | T-08, T-26 | T-12, T-27 |
| FR-11 (Ticket display fields) | T-19, T-21, T-26 | T-22, T-27 |
| FR-12 (Default sort) | T-21 | T-22 |
| FR-13 (Sort by any column) | T-21 | T-22 |
| FR-14 (Status color coding) | T-18 | T-22 |
| FR-15 (Summary counts) | T-20, T-26 | T-22, T-27 |
| FR-16 (Entra ID SSO) | T-15 | T-34 |
| FR-17 (Read-only) | T-15 | T-34 |
| NFR-01 (3s load) | T-08, T-28 | T-29 |
| NFR-03 (TLS, no secrets) | T-06, T-13 | T-34 |
| NFR-04 (Auth required) | T-15 | T-34 |
| NFR-05 (WCAG 2.1 AA) | T-14, T-18, T-21, T-23 | T-22, T-34 |
| NFR-07 (Current snapshot only) | T-04, T-10 | T-05, T-12 |
| NFR-08 (Browser support) | T-01 | T-29 |

---

*End of TASKS.md*
