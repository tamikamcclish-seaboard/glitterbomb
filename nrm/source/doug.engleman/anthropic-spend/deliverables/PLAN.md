# PLAN.md — Claude API Spend Dashboard

**Status:** Draft
**Author:** ⚡ Developer
**Date:** 2026-04-17
**Project:** anthropicSpend
**Spec source:** `deliverables/SPEC.md`
**Platform source:** `deliverables/PLATFORM.md`
**Prototype source:** `deliverables/PROTOTYPE.md`

---

## 1. Architecture Overview

### 1.1 System Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│  Browser (localhost:5173)                                             │
│                                                                       │
│  ┌─────────────────────────────────────────────────────────────────┐ │
│  │  React 18 + TypeScript + Vite                                   │ │
│  │                                                                  │ │
│  │  ┌─────────┐  ┌──────────┐  ┌────────┐  ┌──────────────────┐  │ │
│  │  │ Setup   │  │ Overview │  │ By Key │  │ Groups │ Key Mgmt │  │ │
│  │  │ Screen  │  │  (S2)    │  │  (S3)  │  │  (S4)  │   (S5)   │  │ │
│  │  └────┬────┘  └────┬─────┘  └───┬────┘  └───┬────┴────┬─────┘  │ │
│  │       │             │             │            │         │        │ │
│  │  ┌────▼─────────────▼─────────────▼────────────▼─────────▼────┐ │ │
│  │  │  Zustand Stores: auth | spend | groups | ui                 │ │ │
│  │  └────────────────────────────┬────────────────────────────────┘ │ │
│  │                               │                                   │ │
│  │  ┌────────────────────────────▼────────────────────────────────┐ │ │
│  │  │  API Client (axios instance)  — /api/* proxy                │ │ │
│  │  └────────────────────────────┬────────────────────────────────┘ │ │
│  └───────────────────────────────┼─────────────────────────────────┘ │
└──────────────────────────────────┼───────────────────────────────────┘
                                   │  HTTP (localhost:3001)
┌──────────────────────────────────▼───────────────────────────────────┐
│  Node.js 20 + Express + TypeScript (backend/)                        │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │  Key-Redaction Middleware (sanitizes all log output)           │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                       │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  ┌───────────┐  │
│  │  /api/auth   │  │  /api/spend  │  │/api/groups│  │ /api/keys │  │
│  └──────┬───────┘  └──────┬───────┘  └─────┬─────┘  └─────┬─────┘  │
│         │                 │                 │               │        │
│  ┌──────▼──────────────────▼─────────────────▼───────────────▼────┐  │
│  │  Services: AuthService | SpendService | GroupService            │  │
│  │            CacheService | KeyringService                        │  │
│  └───────────────┬───────────────────────────┬─────────────────────┘  │
│                  │                           │                        │
│     ┌────────────▼──────────┐  ┌────────────▼──────────────────┐     │
│     │  OS Keyring (Windows  │  │  SQLite (better-sqlite3)      │     │
│     │  Credential Manager)  │  │  backend/data/cache.db        │     │
│     │  via keytar v7        │  │                               │     │
│     └───────────────────────┘  │  ┌────────────────────────┐  │     │
│                                │  │  groups.json           │  │     │
│                                │  │  backend/data/         │  │     │
│                                │  └────────────────────────┘  │     │
│                                └───────────────────────────────┘     │
└──────────────────────────────────────┬───────────────────────────────┘
                                       │  HTTPS
                              ┌────────▼────────┐
                              │  Anthropic       │
                              │  Admin API       │
                              │  api.anthropic   │
                              │  .com/v1/        │
                              └─────────────────┘
```

### 1.2 Request Flow Narrative

1. **App launch** — The React app starts at `localhost:5173`. It reads the `auth` Zustand store hydration state (empty on first launch) and checks whether the backend has a valid key in memory via `GET /api/auth/load-from-keyring`. If a keyring-stored key is found, it is validated silently before the dashboard is enabled.

2. **Key setup** — The user submits the Admin API key via `ApiKeySetupCard`. The frontend sends `POST /api/auth/validate` with the key in the request body (never in a URL). The backend makes a lightweight Anthropic Admin API call, stores the key in memory on success, and returns `{ masked, valid }`. The raw key is never returned to the frontend.

3. **Data load** — After a valid key is confirmed, the frontend requests `GET /api/spend?tz=America/Chicago&start=<ISO>&end=<ISO>`. The backend checks the SQLite cache first (by `cacheKey = SHA-256(endpoint + start + end)`). On a cache miss, it calls the Anthropic Admin API, paginates all results, stores the response in SQLite, buckets timestamps into calendar days using Luxon in the selected time zone, and returns the shaped `DailyBucket[]` array.

4. **Tab navigation** — All four views (S2–S5) share the same cached `SpendRecord[]` data. Tab switches are instant; no server round-trip occurs unless the user clicks Refresh.

5. **Time zone switch** — The frontend updates the `ui.timezone` Zustand slice and re-requests `GET /api/spend?tz=<newTz>&...`. The backend rebuckets the raw cached records into the new time zone without a new Anthropic API call (cache hit on the same date range).

6. **Group save** — `PATCH /api/keys/:id/group` and group CRUD endpoints write immediately to `backend/data/groups.json` via `GroupService`. No explicit "Save" is needed.

7. **Demo mode** — When `DEMO_MODE=true`, the backend `SpendService` short-circuits the Anthropic call and returns data from the static fixture at `backend/src/mock/mockData.json`. All other API paths (auth, groups) still operate normally.

---

## 2. Backend Architecture

### 2.1 Express Route Structure

All routes are prefixed with `/api`. 13 routes total.

| Method | Path | Handler | Auth Required | Description |
|--------|------|---------|---------------|-------------|
| `POST` | `/api/auth/validate` | `AuthController.validate` | No | Receive key, validate against Anthropic, store in memory. Return `{ masked, valid }`. |
| `GET` | `/api/auth/load-from-keyring` | `AuthController.loadFromKeyring` | No | Read key from OS keyring, validate, return `{ masked, valid, source: 'keyring' }`. |
| `POST` | `/api/auth/save-to-keyring` | `AuthController.saveToKeyring` | Yes (in-memory key) | Persist in-memory key to OS keyring. |
| `DELETE` | `/api/auth/clear-from-keyring` | `AuthController.clearFromKeyring` | No | Remove key from OS keyring. |
| `GET` | `/api/spend` | `SpendController.getSpend` | Yes | Return `DailyBucket[]` bucketed by tz. Accepts `?tz=`, `?start=`, `?end=`. |
| `GET` | `/api/spend/keys` | `SpendController.getKeys` | Yes | Return per-key spend summary for the given window. Accepts same params. |
| `POST` | `/api/spend/refresh` | `SpendController.refresh` | Yes | Invalidate cache for the given window, fetch fresh data, return updated `DailyBucket[]`. |
| `GET` | `/api/groups` | `GroupController.list` | No | Return all groups from `groups.json`. |
| `POST` | `/api/groups` | `GroupController.create` | No | Create a new group. Body: `{ name: string }`. |
| `PATCH` | `/api/groups/:id` | `GroupController.update` | No | Rename a group. Body: `{ name: string }`. |
| `DELETE` | `/api/groups/:id` | `GroupController.remove` | No | Delete group; reassign keys to null (Ungrouped). |
| `GET` | `/api/keys` | `KeyController.list` | Yes | Return all API keys with masked IDs, display names, group assignments, and spend. |
| `PATCH` | `/api/keys/:id/group` | `KeyController.assignGroup` | Yes | Set or clear group assignment for a key. Body: `{ groupId: string \| null }`. |
| `GET` | `/api/health` | `HealthController.ping` | No | Returns `{ status: 'ok', demoMode: boolean, keyLoaded: boolean }`. |

> **Auth "required" note:** Routes marked "Yes" check that an in-memory key exists in `AuthService`. If none is present, they return `401 { error: 'No API key configured' }`. This is not session-based auth — it is a guard for the local in-memory key state.

### 2.2 Service Layer Design

**`AuthService`** (`backend/src/services/AuthService.ts`)
- Holds the validated Admin API key in a module-level private variable (never exported)
- `validate(rawKey: string): Promise<{ masked: string; valid: boolean }>` — calls Anthropic Admin API; on success, stores key in memory
- `getKey(): string | null` — returns key for Anthropic calls; throws `AuthError` if not loaded
- `getMasked(): string | null` — returns `••••<last4>` string for frontend display
- `hasKey(): boolean` — used by auth middleware
- `clearKey(): void` — wipes in-memory key

**`KeyringService`** (`backend/src/services/KeyringService.ts`)
- Wraps `keytar` v7 (see OQ-5 resolution in Section 8)
- `SERVICE_NAME = 'AnthropicSpendDashboard'` (constant — the Windows Credential Manager service name)
- `ACCOUNT_NAME = 'admin-api-key'` (constant)
- `saveKey(rawKey: string): Promise<void>` — calls `keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, rawKey)`
- `loadKey(): Promise<string | null>` — calls `keytar.getPassword(SERVICE_NAME, ACCOUNT_NAME)`
- `deleteKey(): Promise<void>` — calls `keytar.deletePassword(SERVICE_NAME, ACCOUNT_NAME)`
- On any `keytar` error, wraps in `KeyringError` with a user-safe message (never includes the key)

**`CacheService`** (`backend/src/services/CacheService.ts`)
- Initializes `better-sqlite3` connection to `backend/data/cache.db` on module load
- Schema: `cache_entries(id INTEGER PK, cache_key TEXT UNIQUE, fetched_at TEXT, window_start TEXT, window_end TEXT, response_json TEXT)`
- `get(cacheKey: string, ttlSeconds: number): CacheEntry | null` — returns row if `fetched_at > NOW - ttl`, else null
- `set(cacheKey: string, windowStart: string, windowEnd: string, data: unknown): void` — upsert via prepared statement
- `invalidate(cacheKey: string): void` — delete by cache key
- `buildCacheKey(endpoint: string, start: string, end: string): string` — returns `SHA-256(endpoint + start + end)` via Node `crypto`
- **Fallback:** If `better-sqlite3` native build fails (node-gyp error on Windows), `CacheService` falls back to a JSON file cache at `backend/data/cache.json`. A `CACHE_DRIVER=json` env var enables this explicitly. The SQLite code path is gated behind a try/catch on module load.

**`SpendService`** (`backend/src/services/SpendService.ts`)
- `getSpend(start: string, end: string, tz: string): Promise<DailyBucket[]>` — orchestrates cache lookup, Anthropic fetch, tz bucketing
- `fetchFromAnthropicWithPagination(start: string, end: string): Promise<SpendRecord[]>` — calls Anthropic Admin API endpoints, handles `next_page_token`-based pagination (assumed cursor style — see OQ-1)
- `bucketByDay(records: SpendRecord[], tz: string): DailyBucket[]` — uses Luxon `DateTime.fromISO(r.date, { zone: 'UTC' }).setZone(tz).toISODate()` to assign each record to a calendar day in the target tz
- `buildCacheKey(start: string, end: string): string` — delegates to `CacheService`
- When `DEMO_MODE=true`: reads `backend/src/mock/mockData.json`, applies the same `bucketByDay` logic

**`GroupService`** (`backend/src/services/GroupService.ts`)
- Reads/writes `backend/data/groups.json` synchronously (the file is small; async is unnecessary overhead here)
- Schema: `{ groups: Group[], keyAssignments: Record<string, string | null> }`
- `listGroups(): Group[]`
- `createGroup(name: string): Group` — generates `uuid` for id, validates name is non-empty and unique
- `renameGroup(id: string, name: string): Group` — updates name, validates uniqueness
- `deleteGroup(id: string): void` — removes group; sets all `keyAssignments[keyId] === id` to `null`
- `assignKey(keyId: string, groupId: string | null): void` — updates `keyAssignments`
- `getAssignment(keyId: string): string | null`
- If `groups.json` does not exist on startup, initializes with empty structure and writes the file

### 2.3 TypeScript Interfaces

All interfaces live in `backend/src/types/index.ts`.

```typescript
// Anthropic API raw record (shape TBD pending OQ-1 confirmation)
interface AnthropicUsageRecord {
  api_key_id:    string;       // masked key ID from Anthropic
  api_key_name?: string;       // human-readable name (OQ-3: may be absent)
  timestamp:     string;       // ISO 8601 UTC
  cost_usd:      number;
  model?:        string;       // from usage_report endpoint
}

// Normalized spend record (post-mapping, stored in cache)
interface SpendRecord {
  keyId:       string;
  displayName: string | null;
  timestamp:   string;         // ISO 8601 UTC — never modified
  spendUsd:    number;
}

// tz-bucketed daily aggregate (returned to frontend)
interface DailyBucket {
  date:         string;                   // "YYYY-MM-DD" in selected tz
  totalSpendUsd: number;
  byKey:        Record<string, number>;   // keyId -> spend
}

// Group (stored in groups.json)
interface Group {
  id:        string;    // UUID v4
  name:      string;
  createdAt: string;    // ISO 8601 UTC
}

// API key enriched with group + spend (returned by /api/keys)
interface ApiKey {
  id:          string;          // masked ID from Anthropic
  displayName: string | null;
  groupId:     string | null;
  groupName:   string | null;
  spendUsd:    number;          // for current window
}

// API key setup response (frontend never sees the raw key)
interface AuthStatus {
  masked: string;               // "••••xK7f"
  valid:  boolean;
  source: 'manual' | 'keyring';
}

// SQLite cache row
interface CacheEntry {
  id:           number;
  cacheKey:     string;
  fetchedAt:    string;         // ISO 8601 UTC
  windowStart:  string;
  windowEnd:    string;
  responseJson: string;
}

// groups.json file structure
interface GroupsConfig {
  groups:          Group[];
  keyAssignments:  Record<string, string | null>;  // keyId -> groupId | null
}
```

### 2.4 Error Handling

- All service errors are wrapped in typed error classes: `AuthError`, `KeyringError`, `AnthropicApiError`, `CacheError`, `GroupError`
- Express routes catch errors via a central `errorHandler` middleware (`backend/src/middleware/errorHandler.ts`)
- Error responses use a consistent shape: `{ error: string, code: string }`
- `AuthError` with code `INVALID_KEY` → HTTP 401
- `AnthropicApiError` with code `RATE_LIMITED` → HTTP 429 (forwarded from Anthropic)
- Validation failures (bad query params, missing body fields) → HTTP 400
- All other unhandled errors → HTTP 500 with generic message (internal details not exposed)
- **Key safety in errors:** The `sanitizeForLog` utility (see §2.5) is called on all error message strings before they are written to any log or included in any response body

### 2.5 Logging Approach

- **Library:** Node.js built-in `console` (prototype scope; structured JSON logging via `pino` is the upgrade path but out of scope)
- **Key-redaction middleware** (`backend/src/middleware/sanitize.ts`): A module-level `sanitize(str: string): string` function applies `str.replace(/sk-ant-admin[\w-]*/gi, '[REDACTED]')` before any string is logged or included in a response. This is called by the central error handler and all explicit `console.log` calls
- **Log format:** `[ISO-timestamp] [LEVEL] [module] message` — all logged via the same middleware chain
- `dangerouslySetInnerHTML` is prohibited on the frontend; the backend never echoes raw group names into HTML

### 2.6 Environment Variables

Documented in `backend/.env.example`:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Express server port |
| `DEMO_MODE` | `false` | When `true`, all Anthropic API calls are replaced with mock data |
| `CACHE_TTL` | `3600` | Cache time-to-live in seconds (1 hour default) |
| `CORS_ORIGIN` | `http://localhost:5173` | Frontend origin for CORS header |
| `CACHE_DRIVER` | `sqlite` | `sqlite` or `json` — selects the cache backend |
| `LOG_LEVEL` | `info` | Placeholder for future structured logging |

> The `ANTHROPIC_ADMIN_KEY` variable is **intentionally absent**. The key is never stored in `.env`. Demo/dev usage goes through the key-entry UI even locally.
>
> **Auth bypass in tests:** Integration tests mock the Anthropic API probe via `nock` (or `msw`) rather than using an environment flag bypass. This eliminates the authentication bypass attack surface entirely.

---

## 3. Frontend Architecture

### 3.1 Component Tree

26 components total: 20 UI components (from PROTOTYPE.md), 5 page-level wrappers, and the `App` root.

```
App.tsx
├── AppHeader (C01)
│   ├── TabNav (C02)
│   ├── TimezoneDropdown (C11)
│   ├── RefreshButton          ← inline in AppHeader, not a separate component
│   └── [last-refreshed span]  ← inline in AppHeader
├── DemoModeBanner (C03)       ← conditionally rendered
├── ErrorBanner (C04)          ← conditionally rendered
│
├── SetupPage                  ← rendered when auth.isValid === false
│   └── ApiKeySetupCard (C05)
│       ├── ApiKeyInput (C06)
│       └── ValidationStatusBadge (C07)
│
└── [authenticated views — rendered when auth.isValid === true]
    ├── OverviewPage           ← S2
    │   ├── DateRangePicker (C08)
    │   ├── SummaryCard (C12) × 3  (Total, MTD, Prior Month)
    │   ├── SpendLineChart (C13)
    │   │   └── ChartTooltip (C15)
    │   └── TopKeysTable (C16)
    │
    ├── ByKeyPage              ← S3
    │   ├── DateRangePicker (C08)
    │   ├── KeyMultiSelect (C09)
    │   └── SpendStackedBarChart (C14)
    │       └── ChartTooltip (C15)
    │
    ├── GroupsPage             ← S4
    │   ├── GroupSelector (C10)
    │   ├── DateRangePicker (C08)
    │   ├── SummaryCard (C12) × 1  (Group Total)
    │   └── SpendStackedBarChart (C14)
    │       └── ChartTooltip (C15)
    │
    └── KeyManagementPage      ← S5
        ├── KeyManagementTable (C17)
        │   └── InlineGroupDropdown (C18)
        ├── GroupsPanel (C19)
        │   └── [rename inline input]
        └── ConfirmationModal (C20)
```

#### Component Responsibilities Summary

| ID | Component | File | Purpose |
|----|-----------|------|---------|
| — | `App` | `App.tsx` | Root — reads `auth` store, routes to Setup or dashboard shell |
| — | `SetupPage` | `pages/SetupPage.tsx` | Hosts `ApiKeySetupCard`; no chrome or tabs |
| — | `OverviewPage` | `pages/OverviewPage.tsx` | S2 content area |
| — | `ByKeyPage` | `pages/ByKeyPage.tsx` | S3 content area |
| — | `GroupsPage` | `pages/GroupsPage.tsx` | S4 content area |
| — | `KeyManagementPage` | `pages/KeyManagementPage.tsx` | S5 content area |
| C01 | `AppHeader` | `components/AppHeader.tsx` | Sticky header shell |
| C02 | `TabNav` | `components/TabNav.tsx` | 4-tab navigation strip; `role="tablist"` |
| C03 | `DemoModeBanner` | `components/DemoModeBanner.tsx` | Full-width persistent demo indicator |
| C04 | `ErrorBanner` | `components/ErrorBanner.tsx` | Dismissible error strip; never shows key content |
| C05 | `ApiKeySetupCard` | `components/ApiKeySetupCard.tsx` | Centered setup card with form |
| C06 | `ApiKeyInput` | `components/ApiKeyInput.tsx` | Masked API key input; `autocomplete="off"` |
| C07 | `ValidationStatusBadge` | `components/ValidationStatusBadge.tsx` | Inline success/error feedback |
| C08 | `DateRangePicker` | `components/DateRangePicker.tsx` | Preset + custom date range selector |
| C09 | `KeyMultiSelect` | `components/KeyMultiSelect.tsx` | Multi-select key filter dropdown |
| C10 | `GroupSelector` | `components/GroupSelector.tsx` | Single-select group dropdown |
| C11 | `TimezoneDropdown` | `components/TimezoneDropdown.tsx` | UTC / US Central toggle |
| C12 | `SummaryCard` | `components/SummaryCard.tsx` | Metric tile with title, value, delta |
| C13 | `SpendLineChart` | `components/SpendLineChart.tsx` | Recharts `LineChart` wrapper |
| C14 | `SpendStackedBarChart` | `components/SpendStackedBarChart.tsx` | Recharts `BarChart` stacked wrapper |
| C15 | `ChartTooltip` | `components/ChartTooltip.tsx` | Custom Recharts tooltip content |
| C16 | `TopKeysTable` | `components/TopKeysTable.tsx` | Sortable top-N keys table |
| C17 | `KeyManagementTable` | `components/KeyManagementTable.tsx` | Full key table with inline dropdowns |
| C18 | `InlineGroupDropdown` | `components/InlineGroupDropdown.tsx` | Dropdown embedded in table cell |
| C19 | `GroupsPanel` | `components/GroupsPanel.tsx` | Groups sidebar with CRUD actions |
| C20 | `ConfirmationModal` | `components/ConfirmationModal.tsx` | Focus-trapped destructive confirm modal |

### 3.2 Zustand Store Design

Four store slices in `frontend/src/store/`:

**`useAuthStore`** (`store/authStore.ts`)
```typescript
interface AuthState {
  isValid:         boolean;
  masked:          string | null;   // "••••xK7f"
  isDemo:          boolean;
  isLoading:       boolean;
  error:           string | null;
  source:          'manual' | 'keyring' | null;

  validate:        (rawKey: string, rememberOnDevice: boolean) => Promise<void>;
  loadFromKeyring: () => Promise<void>;
  enterDemoMode:   () => void;
  clearError:      () => void;
}
```

**`useSpendStore`** (`store/spendStore.ts`)
```typescript
interface SpendState {
  dailyBuckets:    DailyBucket[];
  keySummaries:    ApiKey[];
  isLoading:       boolean;
  isRefreshing:    boolean;
  error:           string | null;
  lastRefreshed:   string | null;   // ISO 8601 UTC

  fetchSpend:      (start: string, end: string, tz: string) => Promise<void>;
  refresh:         (start: string, end: string, tz: string) => Promise<void>;
  clearError:      () => void;
}
```

**`useGroupStore`** (`store/groupStore.ts`)
```typescript
interface GroupState {
  groups:          Group[];
  keyAssignments:  Record<string, string | null>;
  isLoading:       boolean;
  error:           string | null;

  fetchGroups:     () => Promise<void>;
  createGroup:     (name: string) => Promise<Group>;
  renameGroup:     (id: string, name: string) => Promise<void>;
  deleteGroup:     (id: string) => Promise<void>;
  assignKey:       (keyId: string, groupId: string | null) => Promise<void>;
  clearError:      () => void;
}
```

**`useUiStore`** (`store/uiStore.ts`)
```typescript
type TabId = 'overview' | 'by-key' | 'groups' | 'key-management';
type TzOption = 'UTC' | 'America/Chicago';

interface UiState {
  activeTab:       TabId;
  timezone:        TzOption;
  dateRange:       { start: string; end: string; preset: '7d' | '30d' | '90d' | 'custom' };
  selectedKeys:    string[];    // keyIds selected in KeyMultiSelect
  selectedGroup:   string | null;
  topNCount:       number;      // default 10

  setActiveTab:    (tab: TabId) => void;
  setTimezone:     (tz: TzOption) => void;
  setDateRange:    (range: UiState['dateRange']) => void;
  setSelectedKeys: (keys: string[]) => void;
  setSelectedGroup:(groupId: string | null) => void;
  setTopNCount:    (n: number) => void;
}
```

> `useUiStore` state is **not persisted** between sessions (no `localStorage` serialization). All date range, key selection, and tz selections reset to defaults on each launch. Group and auth state are managed by the backend.

### 3.3 API Client Layer

**`frontend/src/services/apiClient.ts`**

```typescript
// axios instance configured for the local backend
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3001',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: never add key to URL params
// Response interceptor: normalize error shape → { error: string, code: string }
// On 401: dispatch to authStore.clearKey() and navigate to setup screen
```

Separate typed functions in `frontend/src/services/`:

| File | Exports |
|------|---------|
| `authService.ts` | `validateKey`, `loadFromKeyring`, `saveToKeyring`, `clearFromKeyring` |
| `spendService.ts` | `getSpend`, `getKeys`, `refreshSpend` |
| `groupService.ts` | `getGroups`, `createGroup`, `renameGroup`, `deleteGroup` |
| `keyService.ts` | `getKeys`, `assignKeyToGroup` |

### 3.4 Routing

**Tab-based state navigation** (no React Router). The `activeTab` value in `useUiStore` drives which page component is rendered. This approach was chosen for prototype simplicity: no URL routing, no browser history management, and direct state transitions via `setActiveTab`.

```typescript
// In App.tsx — conditional render based on activeTab
const PAGE_MAP: Record<TabId, React.ComponentType> = {
  'overview':        OverviewPage,
  'by-key':          ByKeyPage,
  'groups':          GroupsPage,
  'key-management':  KeyManagementPage,
};
```

> When the app is locked (not authenticated and not in demo mode), the `SetupPage` renders unconditionally, overriding the tab system.

### 3.5 Chart Components

**`SpendLineChart`** wraps Recharts `LineChart` + `Line` + `XAxis` + `YAxis` + `CartesianGrid` + `Tooltip` + `ResponsiveContainer`. Props: `data: DailyBucket[], tz: string`. The `x` accessor reads `bucket.date` (already tz-bucketed by backend). Color: `#02519B`.

**`SpendStackedBarChart`** wraps Recharts `BarChart` + multiple `Bar` components (one per key or group) + `Legend` + `Tooltip`. Props: `data: DailyBucket[], seriesKeys: string[], colorMap: Record<string, string>, visibleKeys: string[]`. Legend click handler calls `setSelectedKeys` (or toggles the `visibleKeys` prop from the parent page). The `at-least-one` constraint (last visible series is a no-op on deselect) is enforced in the parent page component, not in the chart itself.

**`ChartTooltip`** is a custom `content` prop for Recharts `Tooltip`. It receives the Recharts `TooltipProps` and renders a styled card matching the prototype design tokens. It formats USD values with `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`.

**Color allocation for keys:** A deterministic color palette of 10 colors (derived from the Seaboard primary palette + accessible accent colors) is assigned to `keyId` values alphabetically. The color map is computed once in `ByKeyPage` and `GroupsPage` on first data load and memoized.

---

## 4. Data Flow

### 4.1 Key Validation Sequence

```
Browser                  Frontend              Backend               Anthropic API
   │                        │                     │                       │
   │  paste key + click     │                     │                       │
   │ "Validate & Connect"   │                     │                       │
   │───────────────────────>│                     │                       │
   │                        │  POST /api/auth/    │                       │
   │                        │  validate           │                       │
   │                        │  { key: "sk-ant-…" }│                       │
   │                        │────────────────────>│                       │
   │                        │                     │  GET /v1/orgs/usage   │
   │                        │                     │  (lightweight probe)  │
   │                        │                     │──────────────────────>│
   │                        │                     │                       │
   │                        │                     │  200 OK / 401         │
   │                        │                     │<──────────────────────│
   │                        │                     │                       │
   │                        │  { masked, valid }  │  [key stored in       │
   │                        │<────────────────────│   memory only]        │
   │                        │                     │                       │
   │  [spinner resolves]    │  authStore.update() │                       │
   │<───────────────────────│                     │                       │
   │  [unlock dashboard]    │                     │                       │
```

### 4.2 Data Refresh Sequence

```
Browser                  Frontend              Backend               Anthropic API   SQLite
   │                        │                     │                       │             │
   │  click Refresh         │                     │                       │             │
   │───────────────────────>│                     │                       │             │
   │  [button → disabled]   │  POST /api/spend/   │                       │             │
   │                        │  refresh            │                       │             │
   │                        │  ?tz=…&start=…&end= │                       │             │
   │                        │────────────────────>│                       │             │
   │                        │                     │  invalidate(cacheKey) │             │
   │                        │                     │────────────────────────────────────>│
   │                        │                     │                       │             │
   │                        │                     │  GET usage_report (paginated)       │
   │                        │                     │──────────────────────>│             │
   │                        │                     │  GET cost_report      │             │
   │                        │                     │──────────────────────>│             │
   │                        │                     │  [paginate until      │             │
   │                        │                     │   no next_page_token] │             │
   │                        │                     │<──────────────────────│             │
   │                        │                     │  set(cacheKey, data)  │             │
   │                        │                     │────────────────────────────────────>│
   │                        │                     │  bucketByDay(…, tz)   │             │
   │                        │  DailyBucket[]      │                       │             │
   │                        │<────────────────────│                       │             │
   │  [charts update]       │  spendStore.update()│                       │             │
   │<───────────────────────│  [lastRefreshed=now]│                       │             │
   │  [button → re-enabled] │                     │                       │             │
```

### 4.3 Time Zone Switch Sequence

```
Browser                  Frontend              Backend               SQLite
   │                        │                     │                     │
   │  change TZ dropdown    │                     │                     │
   │  UTC → America/Chicago │                     │                     │
   │───────────────────────>│                     │                     │
   │                        │  uiStore.setTz()    │                     │
   │                        │  spendStore.fetch() │                     │
   │                        │  GET /api/spend     │                     │
   │                        │  ?tz=America/Chicago│                     │
   │                        │  &start=…&end=…     │                     │
   │                        │────────────────────>│                     │
   │                        │                     │  get(cacheKey)      │
   │                        │                     │────────────────────>│
   │                        │                     │  [cache HIT —       │
   │                        │                     │   same date window] │
   │                        │                     │<────────────────────│
   │                        │                     │  bucketByDay(       │
   │                        │                     │    records,         │
   │                        │                     │    'America/Chicago'│
   │                        │                     │  )                  │
   │                        │  DailyBucket[]      │                     │
   │                        │  [days shifted for  │                     │
   │                        │   midnight boundary]│                     │
   │                        │<────────────────────│                     │
   │  [charts re-render     │                     │                     │
   │   with new buckets]    │                     │                     │
```

> **Key correctness note (F31, F32):** Because bucketing is done server-side with Luxon, a UTC timestamp of `2025-03-09T06:00:00Z` (which is `2025-03-09T00:00:00-06:00` in Central Standard Time, but `2025-03-09T01:00:00-05:00` after the DST spring-forward at 02:00) is correctly assigned to `2025-03-09` in Central Time. Fixed-offset arithmetic would misassign this event.

### 4.4 Group Assignment Save Sequence

```
Browser                  Frontend              Backend               groups.json
   │                        │                     │                     │
   │  select group in       │                     │                     │
   │  InlineGroupDropdown   │                     │                     │
   │───────────────────────>│                     │                     │
   │                        │  PATCH /api/keys/   │                     │
   │                        │  :id/group          │                     │
   │                        │  { groupId: "abc" } │                     │
   │                        │────────────────────>│                     │
   │                        │                     │  GroupService       │
   │                        │                     │  .assignKey()       │
   │                        │                     │  write sync to file │
   │                        │                     │────────────────────>│
   │                        │                     │  { ok: true }       │
   │                        │  groupStore.update()│                     │
   │                        │<────────────────────│                     │
   │  [row updates          │                     │                     │
   │   immediately]         │                     │                     │
```

---

## 5. Security Plan

### 5.1 Admin Key Lifecycle

```
1. ENTRY
   └─ User types key into ApiKeyInput (C06)
      └─ Input: autocomplete="off", type="password" (browser never caches)
      └─ After blur: mask all but last 4 chars in display only
         Raw key held in React component state only — never in Zustand

2. VALIDATION CALL
   └─ POST /api/auth/validate body: { key: "sk-ant-admin…" }
      └─ HTTPS to localhost only; key never appears in URL
      └─ Backend: sanitize() strips key from any log path
      └─ Anthropic probe call uses key in Authorization header only

3. MEMORY STORAGE
   └─ AuthService module-level private variable
      └─ Not exported, not serialized, not logged
      └─ Cleared on: process exit, explicit logout, validation failure

4. OPTIONAL KEYRING STORAGE
   └─ POST /api/auth/save-to-keyring (triggered by "remember" checkbox)
      └─ keytar.setPassword(SERVICE_NAME, ACCOUNT_NAME, rawKey)
      └─ OS encrypts via Windows Credential Manager (DPAPI)
      └─ Raw key never touches disk as plaintext

5. KEYRING LOAD (subsequent launches)
   └─ GET /api/auth/load-from-keyring
      └─ keytar.getPassword() → re-validate against Anthropic
      └─ On success: store in memory, return { masked, valid }
      └─ On failure: return { valid: false } → show setup screen

6. FRONTEND DISPLAY
   └─ Raw key never stored in React state after step 2
   └─ Frontend only ever holds { masked: "••••xK7f", valid: true }
   └─ Never written to localStorage, sessionStorage, or any DOM attribute

7. SCRUBBING
   └─ All outgoing log strings pass through sanitize() middleware
   └─ Regex: /sk-ant-admin[\w-]*/gi → '[REDACTED]'
   └─ Error messages constructed without key interpolation
```

### 5.2 Required `.gitignore` Entries

```gitignore
# Environment
.env
.env.local
.env.*.local

# Runtime data (never commit)
backend/data/groups.json
backend/data/cache.db
backend/data/cache.json
*.sqlite
*.sqlite-journal

# Dependencies
node_modules/
frontend/node_modules/
backend/node_modules/

# Build artifacts
frontend/dist/
backend/dist/

# OS / IDE
.DS_Store
Thumbs.db
.vscode/settings.json
```

### 5.3 OWASP Top 10 Controls

| OWASP Category | Control Implemented |
|----------------|---------------------|
| **A01 — Broken Access Control** | No sensitive data (API key, raw spend) in URL query parameters. Key operations POST-body only. CORS restricted to `localhost:5173`. |
| **A02 — Cryptographic Failures** | Admin key stored via OS DPAPI (Windows Credential Manager). No plaintext key in any file on disk. |
| **A03 — Injection** | All SQLite queries use `better-sqlite3` prepared statements. No string concatenation in SQL. Group names and key display names are validated as non-empty strings (max 100 chars) before write. Route params (`:id`) are validated as UUID format before use. |
| **A04 — Insecure Design** | Key never leaves the backend. Frontend receives only masked representation. Layered architecture separates concerns. |
| **A05 — Security Misconfiguration** | CORS origin is locked to `localhost:5173`. Express `x-powered-by` header disabled. No default credentials. |
| **A06 — Vulnerable Components** | `keytar` v7 has no known CVEs. `better-sqlite3` and `axios` versions pinned. `npm audit` run as part of M1 scaffold. |
| **A07 — Identification Failures** | N/A for single-user local prototype. No session management, no RBAC. |
| **A08 — Software Integrity** | `package-lock.json` committed. No CDN script tags in the React app. |
| **A09 — Logging Failures** | All log output passes through `sanitize()` middleware. Logs contain structured messages, never raw key values. |
| **A10 — SSRF** | Backend only makes outbound calls to `api.anthropic.com`. The target URL is hardcoded — no user-controlled URL is ever passed to `axios.get()`. |

### 5.4 Rate Limiting

This is a local single-user prototype — no reverse proxy or production rate limiting is required. However, the following mitigations are documented:

- `SpendService` tracks the timestamp of the last Anthropic API call. If a second refresh is attempted within 10 seconds, it returns the cached data instead of making a duplicate call. This prevents rapid manual clicking from triggering unnecessary API hits.
- The Refresh button is disabled client-side during any in-flight request (`isRefreshing` Zustand state).
- Anthropic Admin API 429 responses are forwarded to the frontend as HTTP 429 with a user-safe message (no key content).

---

## 6. Testing Strategy

### 6.1 Backend Unit Tests (`backend/src/__tests__/unit/`)

**Framework: Vitest** with TypeScript support (`vitest.config.ts` at `backend/` root). `supertest` used for HTTP-level integration tests in §6.2.

| Test File | What It Tests |
|-----------|---------------|
| `AuthService.test.ts` | `validate()` returns `{ valid: false }` for malformed keys; `getMasked()` returns last-4-only; `hasKey()` reflects state; key content never appears in thrown error messages |
| `KeyringService.test.ts` | `saveKey/loadKey/deleteKey` call `keytar` mock with correct service/account names; `KeyringError` is thrown (not the raw keytar error) on failure |
| `CacheService.test.ts` | `get()` returns null when TTL expired; `get()` returns entry when TTL is current; `set()` overwrites existing entry for same key; `invalidate()` removes entry; `buildCacheKey()` produces deterministic SHA-256 |
| `SpendService.bucketByDay.test.ts` | DST-boundary test: records with timestamps straddling `2025-03-09T08:00:00Z` (02:00 CT spring-forward) are assigned to the correct calendar date in `America/Chicago` and NOT split incorrectly; UTC bucketing matches the UTC date; 90-day window produces correct number of buckets |
| `GroupService.test.ts` | `createGroup()` rejects empty/duplicate names; `deleteGroup()` resets all key assignments for that group to null; `assignKey()` updates `keyAssignments` and writes to file; reading a non-existent `groups.json` initializes empty structure |
| `sanitize.test.ts` | `sanitize()` redacts `sk-ant-admin…` patterns in strings; does not corrupt non-key content; handles multiple key patterns in one string |

**Total backend unit test files: 6**

### 6.2 Backend Integration Tests (`backend/src/__tests__/integration/`)

All integration tests use `supertest` against the full Express app. A `beforeEach` hook calls `AuthService.validate()` with a mock key (supertest intercepts the Anthropic probe call via `nock` or `msw`). The `POST /api/auth/validate` integration tests use `nock` to intercept the Anthropic API call and return a mock 200 response, avoiding the need for a real key or bypass flag.

| Test File | Routes Covered | Key Scenarios |
|-----------|----------------|---------------|
| `auth.routes.test.ts` | `POST /api/auth/validate`, `GET /api/auth/load-from-keyring`, `POST /api/auth/save-to-keyring`, `DELETE /api/auth/clear-from-keyring` | 201 on valid key; 401 on invalid key; masked key returned; raw key not in response body or response headers |
| `spend.routes.test.ts` | `GET /api/spend`, `GET /api/spend/keys`, `POST /api/spend/refresh` | Cache hit returns 200 without Anthropic call; cache miss triggers Anthropic call; tz param changes bucket dates; missing tz defaults to UTC; invalid date range → 400 |
| `groups.routes.test.ts` | `GET /api/groups`, `POST /api/groups`, `PATCH /api/groups/:id`, `DELETE /api/groups/:id` | CRUD round-trip persists to temp `groups.json`; delete reassigns keys; duplicate name → 409 |
| `keys.routes.test.ts` | `GET /api/keys`, `PATCH /api/keys/:id/group` | List returns masked IDs; group assignment persists; invalid groupId → 400 |
| `health.routes.test.ts` | `GET /api/health` | Returns `{ status: 'ok' }`; `demoMode` reflects env var |

**Total backend integration test files: 5**

### 6.3 Frontend Unit Tests (`frontend/src/__tests__/`)

Using Vitest + React Testing Library + `@testing-library/user-event`.

| Test File | What It Tests |
|-----------|---------------|
| `SpendLineChart.test.tsx` | Renders without crashing with empty data; renders with 30 data points; tooltip content matches `ChartTooltip` |
| `SpendStackedBarChart.test.tsx` | Renders correct number of `Bar` components for given series keys; legend click toggles series (last visible series is no-op) |
| `authStore.test.ts` | `validate()` transitions `isLoading → false → valid`; demo mode sets `isDemo = true`; `error` is set on API failure |
| `spendStore.test.ts` | `fetchSpend()` populates `dailyBuckets`; `refresh()` sets `isRefreshing` during fetch; error path sets `error` and preserves existing data |
| `groupStore.test.ts` | `createGroup()` optimistically updates store; `deleteGroup()` clears key assignments in store |
| `uiStore.test.ts` | `setTimezone()` triggers `spendStore.fetchSpend()` with new tz; `setDateRange()` updates range |
| `ApiKeyInput.test.tsx` | Input masks all but last 4 chars on blur; `autocomplete="off"` attribute present; raw value not written to DOM after masking |
| `ConfirmationModal.test.tsx` | ESC closes and cancels; focus is trapped inside while open; destructive button has correct label |

**Total frontend unit test files: 8**

### 6.4 E2E Tests (`e2e/` — Playwright)

| Test File | User Journey | Key Assertions |
|-----------|-------------|----------------|
| `uj1-key-setup.spec.ts` | UJ-1 | Invalid key shows error banner without key content; valid key unlocks dashboard; "Remember" checkbox triggers keyring save call; demo mode bypasses key entry |
| `uj2-overview.spec.ts` | UJ-2 | All 3 summary cards present; trend line chart renders; top-N table shows 8 mock keys; date range picker updates chart |
| `uj4-group-assignment.spec.ts` | UJ-4 | Assign key to group in Key Management tab; navigate to Groups tab; group total reflects the change; restart backend; assignment persists from `groups.json` |
| `uj6-tz-switch.spec.ts` | UJ-6 | DST fixture data: switch from UTC to `America/Chicago`; assert that a specific date bucket's value changes (verifying recompute, not relabel); Refresh button disabled during fetch; last-refreshed timestamp updates |
| `uj7-demo-mode.spec.ts` | UJ-7 | Launch with `DEMO_MODE=true`; verify no network calls to `api.anthropic.com`; verify demo banner visible; verify all 4 tabs render |

**Total E2E test files: 5**

#### E2E Coverage Rationale

| User Journey | E2E Covered? | Rationale |
|---|---|---|
| UJ-1 Key Setup | ✅ Yes | Critical path — app unusable without it |
| UJ-2 Company Overview | ✅ Yes | Core dashboard render |
| UJ-3 Daily Spend by Key | ⬜ Unit tested | Chart interaction covered by frontend unit tests; redundant in E2E |
| UJ-4 Custom Groups | ✅ Yes | Group assignment persistence is a key spec success criterion (SC-3) |
| UJ-5 Key Management | ⬜ Unit tested | Inline edits covered by RTL component tests |
| UJ-6 Refresh & TZ Toggle | ✅ Yes | TZ recompute is SC-4 — requires E2E to verify full stack |
| UJ-7 Demo Mode | ✅ Yes — `uj7-demo-mode.spec.ts` | SC-7 requires offline verification; add this to E2E suite |

### 6.5 DST Boundary Unit Test (dedicated)

**File:** `backend/src/__tests__/unit/dst-boundary.test.ts`

This test is isolated from other `SpendService` tests to make DST correctness visible in the CI output.

```
Fixture events straddling 2025-03-09 spring-forward (America/Chicago):
  - 2025-03-09T07:59:00Z  → Central Standard (UTC-6) → 2025-03-09T01:59 CST → date: 2025-03-09
  - 2025-03-09T08:00:00Z  → spring-forward occurred → 2025-03-09T03:00 CDT → date: 2025-03-09
  - 2025-03-09T09:00:00Z  → 2025-03-09T04:00 CDT → date: 2025-03-09

Assertion: All three records bucket to "2025-03-09" in America/Chicago
Assertion: In UTC, the same records also bucket to "2025-03-09" (no off-by-one)

Also tests fall-back: 2025-11-02T06:00:00Z → "2025-11-02" in CT (post fall-back)
                      2025-11-02T07:00:00Z → "2025-11-02" in CT
```

### 6.6 Test Coverage Gates

| Layer | Minimum Coverage |
|-------|-----------------|
| Backend services (unit) | 90% line coverage |
| Backend routes (integration) | All 13 routes must have at least one passing test |
| Frontend components | All 20 UI components rendered in at least one test |
| E2E | UJ-1, UJ-2, UJ-4, UJ-6 pass on each milestone completion |
| DST boundary | DST test must pass before M2 is considered complete |

---

## 7. Implementation Milestones

### M1 — Scaffold & Backend Core

**Goal:** A working backend server with auth endpoints and OS keyring integration. The project skeleton exists, both processes start from root.

**Tasks:**
1. Initialize root `package.json` with `concurrently` dev script (`npm run dev` starts both)
2. Scaffold `backend/` with `tsconfig.json`, `package.json`, `src/` directories
3. Scaffold `frontend/` with Vite + React + TypeScript + Tailwind CSS + Recharts + Zustand + Luxon
4. Implement `AuthService` (in-memory key store, `getMasked`, `validate` stub)
5. Implement `KeyringService` (keytar v7 wrapper)
6. Implement `CacheService` (SQLite via `better-sqlite3`; JSON fallback if build fails)
7. Implement `sanitize` middleware (key-redaction regex)
8. Implement auth routes: `POST /api/auth/validate`, `GET /api/auth/load-from-keyring`, `POST /api/auth/save-to-keyring`, `DELETE /api/auth/clear-from-keyring`
9. Implement `GET /api/health`
10. Write unit tests: `AuthService`, `KeyringService`, `CacheService`, `sanitize`
11. Write integration tests: `auth.routes`, `health.routes`
12. Run `npm audit` on both packages; resolve any high/critical findings

**Done condition:** `npm run dev` starts both processes; `POST /api/auth/validate` with a real Admin API key returns `{ masked, valid: true }`; unit and integration tests pass.

---

### M2 — Data Layer & API

**Goal:** All spend and group endpoints working. Demo mode functional. DST test passing.

**Tasks:**
1. Implement `SpendService` — Anthropic API proxy with pagination, `bucketByDay` with Luxon, demo mode short-circuit
2. Implement spend routes: `GET /api/spend`, `GET /api/spend/keys`, `POST /api/spend/refresh`
3. Implement `GroupService` (groups.json CRUD)
4. Implement group routes: `GET /api/groups`, `POST /api/groups`, `PATCH /api/groups/:id`, `DELETE /api/groups/:id`
5. Implement key routes: `GET /api/keys`, `PATCH /api/keys/:id/group`
6. Create mock data fixture (`backend/src/mock/mockData.json`) — 8 keys, 90 days, DST boundary on `2025-03-09`
7. Write unit tests: `SpendService.bucketByDay`, `GroupService`, `dst-boundary`
8. Write integration tests: `spend.routes`, `groups.routes`, `keys.routes`

**Done condition:** `GET /api/spend?tz=America/Chicago&start=…&end=…` returns correct `DailyBucket[]` from demo data; group CRUD endpoints persist to file; DST boundary test passes.

---

### M3 — Frontend Core

**Goal:** React app with auth flow, tab navigation, and Zustand stores wired to the backend.

**Tasks:**
1. Implement `App.tsx` with auth-gated routing (SetupPage vs. dashboard shell)
2. Implement all 4 Zustand stores with API service calls
3. Implement `apiClient.ts` (axios instance + interceptors)
4. Implement `SetupPage` + `ApiKeySetupCard` (C05), `ApiKeyInput` (C06), `ValidationStatusBadge` (C07)
5. Implement `AppHeader` (C01) with `TabNav` (C02), `TimezoneDropdown` (C11), Refresh button, last-refreshed display
6. Implement `DemoModeBanner` (C03) and `ErrorBanner` (C04)
7. Implement `DateRangePicker` (C08) as a shared filter component
8. Write frontend unit tests: `ApiKeyInput`, `authStore`, `spendStore`, `groupStore`, `uiStore`
9. Implement E2E test: `uj1-key-setup.spec.ts`

**Done condition:** App launches, shows setup screen, accepts a key (or demo mode), navigates to tabs, refreshes data via backend, time zone switch triggers re-fetch.

---

### M4 — Frontend Views & Polish

**Goal:** All four dashboard views rendered with charts, Key Management tab fully functional, responsive layout complete.

**Tasks:**
1. Implement `OverviewPage` with `SummaryCard` (C12) ×3, `SpendLineChart` (C13), `TopKeysTable` (C16)
2. Implement `ByKeyPage` with `KeyMultiSelect` (C09), `SpendStackedBarChart` (C14), legend toggle
3. Implement `GroupsPage` with `GroupSelector` (C10), `SummaryCard` (C12) ×1, `SpendStackedBarChart` (C14)
4. Implement `KeyManagementPage` with `KeyManagementTable` (C17), `InlineGroupDropdown` (C18), `GroupsPanel` (C19), `ConfirmationModal` (C20)
5. Implement `ChartTooltip` (C15) as shared custom Recharts tooltip
6. Apply Tailwind design tokens matching PROTOTYPE.md (`#02519B`, `#F0682E`, `#F3F9FF`, `#F6F6F6`, `#F7FAFF`, `#35353A`, Lato font)
7. Verify accessibility: `role="tablist"`, focus trap on modal, keyboard bar navigation, `aria-label` on icon-only buttons
8. Write frontend unit tests: chart components, `ConfirmationModal`
9. Implement E2E tests: `uj2-overview.spec.ts`, `uj4-group-assignment.spec.ts`, `uj6-tz-switch.spec.ts`
10. Verify all success criteria SC-1 through SC-7 manually
11. Produce `.gitignore`, `.env.example`, verify no key in any committed file

**Done condition:** All 4 dashboard views render with mock data; group assignment persists across restart; SC-4 (tz recompute) passes via E2E; `npm audit` clean; all tests green.

---

## 8. Open Questions Resolved in Plan

### OQ-1 — Anthropic Admin API Endpoints and Schema

**Status: Partially resolved — mapping layer designed to be adjustable.**

The endpoints referenced in SPEC.md (`/v1/organizations/usage_report/messages` and `/v1/organizations/cost_report`) are documented in the Anthropic Console admin documentation as of the spec date. The assumed response shape is:

```json
// /v1/organizations/usage_report/messages (assumed)
{
  "data": [
    {
      "api_key_id": "sk-ant-…xK7f",
      "api_key_name": "Innovation Lab",
      "timestamp": "2025-03-09T06:00:00Z",
      "model": "claude-3-5-sonnet-20241022",
      "input_tokens": 12000,
      "output_tokens": 4500
    }
  ],
  "next_page_token": "abc123" // null when no more pages
}
```

```json
// /v1/organizations/cost_report (assumed)
{
  "data": [
    {
      "api_key_id": "sk-ant-…xK7f",
      "date": "2025-03-09",
      "cost_usd": 0.42
    }
  ],
  "next_page_token": null
}
```

**Implementation guidance:** The `AnthropicUsageRecord` interface and the `SpendService.mapToSpendRecord()` function are the only two places that reference the raw Anthropic field names. If the actual API shape differs, only these two locations need updating. The Developer MUST make a live call during M2 and update the mapping if needed.

---

### OQ-2 — Per-Key Daily Granularity

**Status: Assumed available; design accommodates the fallback.**

The cost report is assumed to return per-key, per-day data (keyed by `api_key_id`). If the API only returns aggregate totals, the `DailyBucket.byKey` map will contain a single synthetic key representing "All Keys." The By Key view (S3) will render as a single-color bar in that case. A `README.md` note will document this limitation.

---

### OQ-3 — Key Display Names from API

**Status: Planned for; user-editable fallback designed in.**

If the Admin API returns `api_key_name` (as assumed above), that value is used as the display name and shown in all tables and chart legends. If the field is absent or null, the Key Management tab will show the masked ID and expose an editable `displayName` field per row. The `GroupsConfig` interface already stores display names in `keyAssignments` as an optional override map.

---

### OQ-4 — API Rate Limits and Pagination

**Status: Handled defensively.**

The `SpendService` implements cursor-based pagination (looping on `next_page_token` until null). Maximum 10 pages per refresh to prevent runaway loops (configurable via `MAX_PAGES=10` env var). If the 90-day window exceeds one page, it will be paginated automatically. Rate limit (429) responses are caught, exposed to the frontend as a user-safe error, and do not clear the in-memory cache (existing data remains displayed).

---

### OQ-5 — OS Keyring Library Selection

**Status: Resolved. Primary: `keytar` v7. Fallback: `@keytarjs/keytar`.**

**Research findings:**

| Library | Status | Node 20 Compatible | Native Build | Recommendation |
|---------|--------|-------------------|--------------|----------------|
| `keytar` v7 | Maintenance-only (deprecated 2022) | ✅ Yes — uses N-API (ABI-stable) | `node-gyp` required | **Primary choice** |
| `@keytarjs/keytar` | Community fork, mirrors `keytar` API exactly | ✅ Yes | `node-gyp` required | Drop-in fallback |
| `@napi-rs/keyring` | Actively maintained, NAPI-RS ecosystem | ✅ Yes | Pre-built binaries available | Modern alternative if build issues arise |
| `windows-credential-manager` | PowerShell subprocess wrapper | ✅ Yes | No native build | Last resort (subprocess overhead, Windows-only) |

**Recommendation: `keytar` v7** — Despite being maintenance-only, `keytar` v7 uses N-API (Node.js ABI-stable interface introduced in Node 8), which means addons compiled against one Node version remain compatible across future versions without recompilation. The library has no known CVEs. Its API surface is minimal (4 methods), well-understood, and matches exactly the pattern documented in PLATFORM.md. For a Windows-only local prototype with one developer, maintenance-only status is acceptable.

**Fallback chain:**
1. `keytar` v7 — try first during M1 scaffold
2. If `node-gyp` build fails: swap `import keytar from 'keytar'` for `import keytar from '@keytarjs/keytar'` (identical API, drop-in replacement)
3. If both fail: `@napi-rs/keyring` (pre-built binaries, no Rust toolchain needed for consumers) with a thin adapter translating `getPassword/setPassword` to its API
4. If all native builds fail: `windows-credential-manager` PowerShell subprocess wrapper

**Rejected: `keytar-rs`** — No established npm package exists under this name; appears to be a concept/Rust crate only, not a published Node.js library.

The `KeyringService` class (§2.2) is the only file that imports `keytar`. If the library needs to be swapped, only `KeyringService.ts` changes.

---

### OQ-6 — Currency Assumption (from SPEC.md)

**Status: Resolved as USD-only for prototype; warning if non-USD data detected.**

All spend values are assumed to be in USD. If the Admin API returns a `currency` field that is not `"USD"`, the backend logs a warning (sanitized) and the frontend displays a `⚠ Non-USD data detected — amounts may not be comparable` note in the `ErrorBanner`. No currency conversion is performed.

---

### OQ-7 — Mock Data DST Boundary Date

**Status: Resolved. Use `2025-03-09` (spring-forward) and `2025-11-02` (fall-back).**

The mock data fixture spans `2025-01-01` to `2025-03-31`, covering both:
- **Spring-forward:** `2025-03-09T02:00 CST → 03:00 CDT` (UTC: `2025-03-09T08:00:00Z`)
- Events in the fixture include records on both sides of this boundary for the DST unit test

The `2025-11-02` fall-back is covered in the dedicated `dst-boundary.test.ts` unit test (§6.5) using programmatically generated fixture data, not the committed mock JSON.

---

*End of PLAN.md*
