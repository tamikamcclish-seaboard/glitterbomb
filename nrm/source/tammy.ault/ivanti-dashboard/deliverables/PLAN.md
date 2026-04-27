# Ivanti IT Leadership Dashboard — PLAN.md

> **Status:** Draft — Pending Review
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Author:** 📌 Project Manager (assembled from agent contributions)
> **Date:** 2026-04-16

---

## 1. ⚡ Frontend Architecture

### Project Structure

```
source/ivanti-dashboard/frontend/
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── vitest.config.ts
├── staticwebapp.config.json
├── public/
│   └── staticwebapp.config.json          # duplicated for build output
├── src/
│   ├── main.tsx                          # entry — wraps App in UserProvider + ThemeProvider
│   ├── App.tsx                           # single route — renders DashboardPage
│   ├── theme.ts                          # MUI theme with Seaboard design tokens
│   ├── auth/
│   │   ├── swaAuth.ts                    # getSwaUser(), toCurrentUser(), logout()
│   │   └── UserProvider.tsx              # UserContext + auth gate
│   ├── components/
│   │   ├── AppHeader.tsx                 # gradient header, logo, title, refresh timestamp, RefreshButton, UserAvatar
│   │   ├── SummaryCard.tsx               # reusable count card (icon, count, label) — used 2×
│   │   ├── SectionHeader.tsx             # section title with left accent bar
│   │   ├── DataTable.tsx                 # sortable table (desktop) / card list (mobile) — used 2×
│   │   ├── StatusBadge.tsx               # pill-shaped chip with semantic color per status
│   │   ├── DescriptionCell.tsx           # truncated text with expand/collapse
│   │   ├── RefreshButton.tsx             # "Refresh Now" with spinner state
│   │   ├── UserAvatar.tsx                # initials avatar with ring highlight
│   │   └── AppFooter.tsx                 # refresh timestamp + snapshot date
│   ├── pages/
│   │   └── DashboardPage.tsx             # composes Header, SummaryCards, 2× DataTable, Footer
│   ├── services/
│   │   └── apiClient.ts                  # axios instance (baseURL = '', no auth interceptors)
│   ├── hooks/
│   │   ├── useDashboardData.ts           # fetches /api/dashboard, returns { incidents, problems, loading, error }
│   │   ├── useRefresh.ts                 # POST /api/refresh, manages spinner state
│   │   └── useRefreshStatus.ts           # GET /api/refresh-status, returns { lastRefresh, status }
│   ├── types/
│   │   └── dashboard.ts                  # Incident, Problem, DashboardData, RefreshStatus interfaces
│   └── __tests__/
│       ├── components/                   # unit tests per component
│       └── hooks/                        # unit tests per hook
```

### Component Hierarchy

```
<ThemeProvider theme={seaboardTheme}>
  <UserProvider>
    <App>
      <DashboardPage>
        ├── <AppHeader>
        │     ├── Logo + Title text
        │     ├── Refresh timestamp (from useRefreshStatus)
        │     ├── <RefreshButton />
        │     └── <UserAvatar />
        ├── <SummaryCard icon="⚠" count={incidents.length} label="Active Sev 1 Incidents" />
        ├── <SummaryCard icon="🔧" count={problems.length} label="Open Problem Tickets" />
        ├── <SectionHeader title="Severity 1 Incidents" />
        ├── <DataTable data={incidents} columns={incidentColumns} />
        ├── <SectionHeader title="Problem Management Tickets" />
        ├── <DataTable data={problems} columns={problemColumns} />
        └── <AppFooter lastRefresh={refreshStatus.lastRefresh} />
      </DashboardPage>
    </App>
  </UserProvider>
</ThemeProvider>
```

### State Management

No Redux, no Zustand, no React Query. This is a single-page app with two API calls and trivial state. Approach:

| Concern | Strategy |
|---------|----------|
| **Dashboard data** | Custom hook `useDashboardData` — `useState` + `useEffect` with `fetch` on mount. Returns `{ incidents, problems, loading, error }`. |
| **Refresh action** | Custom hook `useRefresh` — `useState` for `isRefreshing` flag. Calls `POST /api/refresh`, on success re-fetches dashboard data via callback. |
| **Refresh status** | Custom hook `useRefreshStatus` — `useState` + `useEffect` with `fetch` on mount. Returns `{ lastRefresh, status }`. Polled on page load only (not continuous). |
| **Sort state** | Local `useState` inside `DataTable` — `{ column, direction }`. No need to lift. |
| **Description expand** | Local `useState` inside `DescriptionCell` — boolean toggle per row. |
| **User identity** | `UserProvider` context via `useCurrentUser()` hook. Loaded once on app mount from `/.auth/me`. |

**Rationale:** React Query or SWR would add unnecessary dependency weight for an app that makes 2–3 API calls on page load with no mutations, no pagination, no infinite scroll, and no cache invalidation logic. Simple hooks are sufficient and keep the bundle minimal.

### API Integration Layer

| Hook | Endpoint | Method | Returns |
|------|----------|--------|---------|
| `useDashboardData` | `/api/dashboard` | GET | `{ incidents: Incident[], problems: Problem[], lastRefresh: string }` |
| `useRefresh` | `/api/refresh` | POST | `{ success: boolean, lastRefresh: string }` — triggers data re-fetch on success |
| `useRefreshStatus` | `/api/refresh-status` | GET | `{ lastRefresh: string, status: 'success' \| 'failure', nextScheduled: string }` |

All calls go through `apiClient.ts` (axios with `baseURL = ''`), which means:
- In production: SWA routes `/api/*` to the linked Azure Functions backend
- In local dev: Vite proxy forwards `/api/*` to `http://localhost:7071` (Functions host), or SWA CLI on port 4280 proxies both

**Error handling in hooks:**
- If `GET /api/dashboard` fails → show error banner with "Unable to load dashboard data. Displaying last cached snapshot." and retry button
- If `POST /api/refresh` fails → show toast "Refresh failed — data may be stale" and reset button state
- Loading skeleton shown while `useDashboardData` is in-flight

### Responsive Design

| Breakpoint | Layout |
|------------|--------|
| ≥ 900px (desktop) | Full tables with all columns. Summary cards side-by-side in a row. |
| < 900px (tablet/mobile) | Tables collapse to card layout (one card per ticket). Summary cards stack vertically. Header wraps to two lines if needed. |

**CSS strategy:** MUI's `sx` prop and `useMediaQuery` for responsive breakpoints. No separate CSS files. MUI `<Table>` for desktop; conditionally render `<Card>` list for mobile using `useMediaQuery('(max-width:899px)')`.

**Mobile card layout per ticket:**

```
┌─────────────────────────────┐
│ INC-12345        [Active]   │  ← StatusBadge
│ Prod ERP system down        │  ← Title
│ Owner: John Smith           │
│ Apr 14 → Apr 15             │  ← Created → Updated
│ ▼ Show description          │  ← DescriptionCell
└─────────────────────────────┘
```

### Design System Token Integration

All components use the Seaboard Foods design system via a custom MUI theme (`theme.ts`):

| Token | Application |
|-------|-------------|
| `--color-primary` (#02519B) | AppHeader gradient, primary buttons, links, active states |
| `--color-accent` (#F0682E) | Hover states on RefreshButton, SummaryCard hover lift accent |
| `--color-header-bg` (#F7FAFF) | AppHeader background gradient start |
| `--color-page-bg` (#F6F6F6) | Main content area background |
| `--color-card-bg` (#F3F9FF) | SummaryCard background |
| `--color-body` (#35353A) | All body text, table cell text |
| `--color-heading` (#000000) | Page title, section headers |
| `--color-stroke` (#E3E3E3) | Table dividers, card borders |
| `--color-error` (#F44336) | StatusBadge: Open/Active |
| `--color-warning` (#FF9800) | StatusBadge: In Progress/Under Investigation |
| `--color-success` (#4CAF50) | StatusBadge: Resolved/Root Cause Identified |
| Font: Lato | All typography per type scale |

**Header gradient:** `linear-gradient(135deg, #01407A, #02519B)` per Premium Visual Quality Standard.

**Status badge color mapping** (from PROTOTYPE.md §6):

| Status | Background Tint | Text Color |
|--------|-----------------|------------|
| Open / Active | `#FDE8E8` | `#D32F2F` |
| In Progress / Under Investigation | `#FFF3E0` | `#E65100` |
| Resolved / Root Cause Identified | `#E8F5E9` | `#2E7D32` |
| Closed | `#F0F0F0` | `#757575` |

### Accessibility

| Area | Implementation |
|------|---------------|
| Semantic HTML | `<header>`, `<main>`, `<section>`, `<footer>` landmarks. `<h1>` for page title, `<h2>` for section headers. |
| Tables | `<th scope="col">` on all column headers. `aria-sort` attribute updated on sort. |
| Status badges | Text label always present — never color alone. |
| Keyboard | Tab through sortable column headers (Enter to activate), expand/collapse links, RefreshButton. |
| Focus | `focus-visible` outlines on all interactive elements. |
| Contrast | All text ≥ 4.5:1 contrast ratio (WCAG 2.1 AA). Status badge text colors verified against background tints. |
| Touch targets | ≥ 44px on mobile card layout elements. |

### Key Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `react` | ^19 | UI library |
| `react-dom` | ^19 | DOM rendering |
| `@mui/material` | ^6 | Component library + theming |
| `@mui/icons-material` | ^6 | Material icons |
| `@emotion/react` | ^11 | MUI peer dependency |
| `@emotion/styled` | ^11 | MUI peer dependency |
| `axios` | ^1 | HTTP client |
| **devDependencies** | | |
| `typescript` | ^5.5 | Type checking |
| `vite` | ^6 | Build tool |
| `vitest` | ^3 | Test runner |
| `@testing-library/react` | ^16 | Component testing |
| `@testing-library/jest-dom` | ^6 | DOM matchers |
| `@azure/static-web-apps-cli` | ^2 | Local auth emulation |

---

## 2. ⚡ Backend Architecture

### Azure Functions Project Structure

```
source/ivanti-dashboard/backend/
├── IvantiDashboard.Functions.sln
├── IvantiDashboard.Functions/
│   ├── IvantiDashboard.Functions.csproj
│   ├── Program.cs                        # host builder, DI registration, auth config
│   ├── host.json                         # Functions runtime config
│   ├── local.settings.json               # local dev settings (Key Vault URI, blob conn string)
│   ├── Functions/
│   │   ├── RefreshTimerFunction.cs       # Timer trigger — daily Ivanti refresh
│   │   ├── GetDashboardDataFunction.cs   # HTTP GET — return cached dashboard JSON
│   │   ├── RefreshNowFunction.cs         # HTTP POST — on-demand refresh
│   │   └── GetRefreshStatusFunction.cs   # HTTP GET — last refresh timestamp + status
│   ├── Services/
│   │   ├── IIvantiApiClient.cs           # interface: fetch incidents, fetch problems
│   │   ├── IvantiApiClient.cs            # implementation: HttpClient → Ivanti REST/OData
│   │   ├── IBlobCacheService.cs          # interface: read/write JSON blobs
│   │   ├── BlobCacheService.cs           # implementation: Azure.Storage.Blobs
│   │   └── IvantiCredentialService.cs    # reads Ivanti API key/token from Key Vault
│   ├── Models/
│   │   ├── Incident.cs                   # Incident DTO
│   │   ├── Problem.cs                    # Problem DTO
│   │   ├── DashboardData.cs              # { Incidents, Problems, LastRefresh }
│   │   ├── RefreshStatus.cs              # { LastRefresh, Status, NextScheduled }
│   │   └── IvantiApiResponse.cs          # Ivanti OData response wrapper (value[] array)
│   └── Auth/
│       ├── SwaAuthHandler.cs             # production: reads X-MS-CLIENT-PRINCIPAL
│       └── DevAuthHandler.cs             # dev only: auto-authenticates for Swagger
├── IvantiDashboard.Functions.Tests/
│   ├── IvantiDashboard.Functions.Tests.csproj
│   ├── Functions/                        # unit tests per function
│   └── Services/                         # unit tests per service
```

**Runtime:** .NET 8 Isolated Worker Model (Azure Functions v4).

### Function Signatures

#### RefreshTimerFunction

```csharp
public class RefreshTimerFunction
{
    private readonly IIvantiApiClient _ivantiClient;
    private readonly IBlobCacheService _cacheService;
    private readonly ILogger<RefreshTimerFunction> _logger;

    [Function("RefreshTimer")]
    public async Task RunAsync(
        [TimerTrigger("0 0 11 * * 1-5")] TimerInfo timer)  // 11:00 UTC = ~6:00 AM CDT (Mon–Fri)
    {
        // 1. Call _ivantiClient.GetSev1IncidentsAsync()
        // 2. Call _ivantiClient.GetProblemsAsync()
        // 3. Build DashboardData { Incidents, Problems, LastRefresh = DateTime.UtcNow }
        // 4. Write to blob via _cacheService.WriteDashboardDataAsync(data)
        // 5. Write RefreshStatus { LastRefresh, Status = "success" }
        // On exception: log error, write RefreshStatus { Status = "failure" }, retain previous cache
    }
}
```

**CRON: `0 0 11 * * 1-5`** — 11:00 UTC = 6:00 AM CDT (5:00 AM CST). Runs weekdays only. Satisfies FR-06.

#### GetDashboardDataFunction

```csharp
public class GetDashboardDataFunction
{
    private readonly IBlobCacheService _cacheService;

    [Function("GetDashboardData")]
    public async Task<HttpResponseData> RunAsync(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "dashboard")] HttpRequestData req)
    {
        // 1. Read cached DashboardData from blob
        // 2. If cache is empty/missing → return 503 with message "Data not yet available"
        // 3. Return 200 with DashboardData JSON
    }
}
```

**Auth note:** `AuthorizationLevel.Anonymous` because SWA built-in auth gates all `/api/*` routes. The Function itself does not validate tokens — SWA does that before the request reaches the Function.

#### RefreshNowFunction

```csharp
public class RefreshNowFunction
{
    private readonly IIvantiApiClient _ivantiClient;
    private readonly IBlobCacheService _cacheService;

    [Function("RefreshNow")]
    public async Task<HttpResponseData> RunAsync(
        [HttpTrigger(AuthorizationLevel.Anonymous, "post", Route = "refresh")] HttpRequestData req)
    {
        // 1. Call _ivantiClient.GetSev1IncidentsAsync()
        // 2. Call _ivantiClient.GetProblemsAsync()
        // 3. Build DashboardData, write to blob
        // 4. Write RefreshStatus { Status = "success" }
        // 5. Return 200 with updated DashboardData
        // On exception: return 502 with error message, retain previous cache
    }
}
```

#### GetRefreshStatusFunction

```csharp
public class GetRefreshStatusFunction
{
    private readonly IBlobCacheService _cacheService;

    [Function("GetRefreshStatus")]
    public async Task<HttpResponseData> RunAsync(
        [HttpTrigger(AuthorizationLevel.Anonymous, "get", Route = "refresh-status")] HttpRequestData req)
    {
        // 1. Read RefreshStatus from blob
        // 2. Return 200 with { lastRefresh, status, nextScheduled }
    }
}
```

### Dependency Injection (Program.cs)

```csharp
var host = new HostBuilder()
    .ConfigureFunctionsWebApplication()
    .ConfigureServices((context, services) =>
    {
        // Ivanti API client — HttpClient with base address from config
        services.AddHttpClient<IIvantiApiClient, IvantiApiClient>(client =>
        {
            client.BaseAddress = new Uri(context.Configuration["Ivanti:BaseUrl"]!);
            client.DefaultRequestHeaders.Add("Accept", "application/json");
        });

        // Blob cache service
        services.AddSingleton<IBlobCacheService>(sp =>
            new BlobCacheService(context.Configuration["AzureWebJobsStorage"]!));

        // Key Vault credential service (retrieves Ivanti API key)
        services.AddSingleton<IvantiCredentialService>();

        // Auth (development vs production)
        // ... per identity-auth SKILL.md templates ...
    })
    .Build();
```

### Ivanti API Client Service

```csharp
public interface IIvantiApiClient
{
    Task<IReadOnlyList<Incident>> GetSev1IncidentsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<Problem>> GetProblemsAsync(CancellationToken ct = default);
}
```

Implementation:
- Injects `HttpClient` (configured with Ivanti base URL) and `IvantiCredentialService` (retrieves API key from Key Vault)
- Sets auth header per request (API key, OAuth token, or basic auth — TBD per OQ-04)
- Handles OData `$filter` query parameters
- Handles pagination if Ivanti returns paged results (`@odata.nextLink`)
- Maps Ivanti response schema fields to `Incident`/`Problem` DTOs

### Blob Cache Service

```csharp
public interface IBlobCacheService
{
    Task<DashboardData?> ReadDashboardDataAsync(CancellationToken ct = default);
    Task WriteDashboardDataAsync(DashboardData data, CancellationToken ct = default);
    Task<RefreshStatus?> ReadRefreshStatusAsync(CancellationToken ct = default);
    Task WriteRefreshStatusAsync(RefreshStatus status, CancellationToken ct = default);
}
```

Implementation:
- Container: `ivanti-dashboard-cache`
- Blobs: `dashboard-data.json`, `refresh-status.json`
- Uses `Azure.Storage.Blobs` SDK
- JSON serialization via `System.Text.Json`
- Read returns `null` if blob doesn't exist (cold start graceful handling)

### Key Vault Integration

- Ivanti API credentials stored in Azure Key Vault as a secret (e.g., `ivanti-api-key`)
- `IvantiCredentialService` uses `Azure.Identity.DefaultAzureCredential` to access Key Vault
- In production: Functions app has a managed identity with Get Secret permission on the vault
- In local dev: Developer's Azure CLI credential is used via `DefaultAzureCredential` chain
- Credential is cached in memory for the Function app lifetime (not fetched on every request)

### Error Handling Strategy

| Scenario | Behavior |
|----------|----------|
| Ivanti API returns error on scheduled refresh | Log error, write `RefreshStatus { Status = "failure" }`, **retain previous cached data** — stale data is better than no data |
| Ivanti API returns error on manual refresh | Return HTTP 502 to frontend with `{ error: "Ivanti API unavailable" }`, retain previous cache |
| Ivanti API timeout | `HttpClient.Timeout = 30s`. Same fallback as API error above. |
| Blob read fails (cold start, no cache) | `GetDashboardData` returns HTTP 503 `{ error: "Data not yet available. First refresh has not completed." }` |
| Key Vault unreachable | Log critical error. Refresh fails (cannot authenticate to Ivanti). Previous cache retained. |

### CORS Configuration

No custom CORS configuration needed. SWA acts as the reverse proxy — both the static frontend and the `/api/*` routes are served from the same SWA origin (same domain, same port). The Functions backend is linked to SWA as a managed backend, so there are no cross-origin requests in production. In local dev, SWA CLI proxies API requests.

### Key NuGet Dependencies

| Package | Purpose |
|---------|---------|
| `Microsoft.Azure.Functions.Worker` | Isolated worker model |
| `Microsoft.Azure.Functions.Worker.Extensions.Http` | HTTP trigger |
| `Microsoft.Azure.Functions.Worker.Extensions.Timer` | Timer trigger |
| `Azure.Storage.Blobs` | Blob cache read/write |
| `Azure.Identity` | DefaultAzureCredential for Key Vault |
| `Azure.Security.KeyVault.Secrets` | Key Vault secret retrieval |
| `Swashbuckle.AspNetCore` | OpenAPI / Swagger (dev only) |
| `Microsoft.Extensions.Http` | Typed HttpClient factory |

---

## 3. ⚡ Ivanti Integration

### API Call Patterns

Two GET requests to the Ivanti Neurons REST/OData API:

#### Request 1 — Severity 1 Incidents

```
GET {IvantiBaseUrl}/api/odata/businessobject/incidents?$filter=Priority eq '1'&$orderby=LastModDateTime desc&$select=RecId,Subject,Symptom,Status,Owner,CreatedDateTime,LastModDateTime
```

| Parameter | Value | Purpose |
|-----------|-------|---------|
| `$filter` | `Priority eq '1'` | Only Sev 1 incidents (FR-01) |
| `$orderby` | `LastModDateTime desc` | Server-side sort by last updated |
| `$select` | `RecId,Subject,Symptom,Status,Owner,CreatedDateTime,LastModDateTime` | Only retrieve needed fields — reduces payload |

#### Request 2 — Problem Management Tickets

```
GET {IvantiBaseUrl}/api/odata/businessobject/problems?$orderby=LastModDateTime desc&$select=RecId,Subject,Symptom,Status,Owner,CreatedDateTime,LastModDateTime
```

| Parameter | Value | Purpose |
|-----------|-------|---------|
| `$orderby` | `LastModDateTime desc` | Server-side sort by last updated |
| `$select` | Needed fields only | Reduce response size |

> **Note:** Exact field names (`RecId`, `Subject`, `Symptom`, `Owner`, `LastModDateTime`, etc.) are preliminary based on standard Ivanti Neurons schema. Actual field names will be confirmed during implementation once API credentials are provisioned (OQ-04/OQ-10). The `IvantiApiClient` will have a mapping layer to normalize field names to our DTOs.

### Response Mapping

Ivanti OData responses return a `value[]` array. Each element maps to our DTOs:

**Ivanti → Incident DTO:**

| Ivanti Field | DTO Field | Transform |
|-------------|-----------|-----------|
| `RecId` | `TicketId` | Prefix with `INC-` if not already prefixed |
| `Subject` | `Title` | Direct map |
| `Symptom` | `Description` | Direct map (full text; frontend truncates) |
| `Status` | `Status` | Direct map (used for StatusBadge color) |
| `Owner` | `Owner` | Direct map (display name) |
| `Priority` | `Priority` | Direct map (always "1" for this query) |
| `CreatedDateTime` | `CreatedDate` | Parse ISO 8601 → `DateTimeOffset` |
| `LastModDateTime` | `LastUpdated` | Parse ISO 8601 → `DateTimeOffset` |

**Ivanti → Problem DTO:** Same mapping with `PRB-` prefix for `TicketId`.

### Error & Retry Strategy

| Concern | Strategy |
|---------|----------|
| **Transient failures (5xx, timeout)** | Retry with exponential backoff: 3 attempts, delays of 2s → 4s → 8s. Implemented via `Microsoft.Extensions.Http.Resilience` (Polly) on the `HttpClient`. |
| **Auth failure (401/403)** | Do NOT retry — log as critical, write `RefreshStatus { failure }`. Likely means API key expired or was revoked. |
| **4xx client errors** | Do NOT retry — log as error with full response body for diagnosis. |
| **Partial failure** | If incidents succeed but problems fail (or vice versa), cache the successful result and log the failure. Dashboard shows partial data with a "Some data may be incomplete" warning. |
| **API returns empty results** | Valid state — cache empty arrays. Dashboard shows "0 Active Sev 1 Incidents" / "0 Open Problems". This is data, not an error. |

### Rate Limit Considerations

| Factor | Assessment |
|--------|------------|
| **Call volume** | 2 API calls per refresh × 1 scheduled refresh per day + occasional manual refreshes = ~2–10 calls/day |
| **Risk** | Extremely low. Ivanti Neurons cloud APIs typically allow hundreds or thousands of calls per minute. |
| **Mitigation** | If rate-limited (HTTP 429), respect `Retry-After` header. The retry policy will handle this. |
| **Pagination** | If either endpoint returns >100 records (unlikely for Sev 1), follow `@odata.nextLink` to fetch all pages. Maximum 10 pages as a safety limit. |

---

## 4. ⚡ Authentication Architecture

### SWA Built-in Auth Configuration

Authentication uses **Azure Static Web Apps built-in authentication** with **Entra ID** as the identity provider. No client-side auth libraries (MSAL) are used.

| Aspect | Configuration |
|--------|---------------|
| **Identity Provider** | Entra ID (`aad`) — configured in SWA app registration |
| **Login flow** | Redirect to `/.auth/login/aad` — SWA handles the full OAuth2/OIDC flow |
| **Logout** | Redirect to `/.auth/logout` |
| **User identity** | Frontend reads from `GET /.auth/me` (returns `clientPrincipal` with claims) |
| **Backend identity** | SWA injects `X-MS-CLIENT-PRINCIPAL` header on every `/api/*` request |
| **Session management** | SWA manages session cookies — no token storage in the frontend |

### Route Protection — `staticwebapp.config.json`

```json
{
  "routes": [
    { "route": "/.auth/*", "allowedRoles": ["anonymous"] },
    { "route": "/api/*", "allowedRoles": ["authenticated"] },
    { "route": "/*", "allowedRoles": ["authenticated"] }
  ],
  "responseOverrides": {
    "401": { "redirect": "/.auth/login/aad", "statusCode": 302 }
  },
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api/*", "/assets/*", "/*.ico", "/*.svg", "/*.png"]
  }
}
```

**Key rules:**
- `/.auth/*` is anonymous — SWA's built-in auth endpoints must not be gated
- `/api/*` requires `authenticated` — all API endpoints are protected (FR-16)
- `/*` requires `authenticated` — no anonymous access to any page (NFR-04)
- 401 responses redirect to Entra ID login — seamless SSO experience
- `navigationFallback` rewrites to `index.html` for SPA routing, excluding `/api/*` and static assets

### API Route Protection

All four Azure Functions use `AuthorizationLevel.Anonymous` at the Functions level because **SWA enforces authentication before requests reach the Functions backend**. The SWA `staticwebapp.config.json` route rules (above) require the `authenticated` role for all `/api/*` routes.

In the Functions backend, `SwaAuthHandler.cs` parses the `X-MS-CLIENT-PRINCIPAL` header to populate `HttpContext.User` for logging and any future role-based checks. This is defense-in-depth — SWA is the primary auth gate.

### IT Leadership Access Restriction

Access is restricted to IT Leadership via an **Entra ID Security Group** mapped to a SWA custom role:

1. **Entra ID Security Group:** Create a group (e.g., `SG-IvantiDashboard-Users`) containing IT Leadership, IT Service Delivery Managers, and System Administrators
2. **SWA Role Assignment:** In the SWA Entra ID app registration, map the security group to a custom role (e.g., `it-leadership`)
3. **Route enforcement:** Update `staticwebapp.config.json` to require the custom role:

```json
{
  "routes": [
    { "route": "/.auth/*", "allowedRoles": ["anonymous"] },
    { "route": "/api/*", "allowedRoles": ["it-leadership"] },
    { "route": "/*", "allowedRoles": ["it-leadership"] }
  ],
  "responseOverrides": {
    "401": { "redirect": "/.auth/login/aad", "statusCode": 302 },
    "403": { "rewrite": "/unauthorized.html" }
  }
}
```

This means: even if a user authenticates with Entra ID, they must be in the `SG-IvantiDashboard-Users` group to access the dashboard or its APIs. Non-members receive a 403 with a friendly "You don't have access" page.

### Local Development Auth Flow

| Process | Port | Purpose |
|---------|------|---------|
| Azure Functions (`func start`) | 7071 | Backend API server |
| Vite Dev Server | 5173 | Frontend with HMR |
| SWA CLI | 4280 | Auth emulation + reverse proxy |

SWA CLI emulates the full auth flow locally with a mock login form. Developers access **port 4280 only**. The `package.json` includes:

```json
{
  "scripts": {
    "dev": "vite",
    "swa": "swa start http://localhost:5173 --api-devserver-url http://localhost:7071"
  }
}
```

**Note:** Port 7071 (Azure Functions default) instead of 5296 (.NET Kestrel) because the backend is Azure Functions, not a standalone ASP.NET app. Functions runtime hosts on 7071 via `func start`.

### Security Summary

| Control | Implementation |
|---------|---------------|
| No anonymous access | SWA route rules require `authenticated` or `it-leadership` on all routes |
| Credential storage | Ivanti API credentials in Azure Key Vault — never in code, config, or env vars |
| Transport encryption | All traffic over TLS (SWA enforces HTTPS, Ivanti API uses HTTPS) |
| No client-side secrets | No MSAL client IDs, no API keys in frontend — SWA cookie-based auth only |
| Defense in depth | SWA auth gate + `SwaAuthHandler` in backend + Key Vault managed identity |
| Read-only | No write endpoints to Ivanti. POST `/api/refresh` triggers a read-only data pull. |

---

## 5. 🎨 UX Implementation Strategy

### Design System Token → MUI Theme Mapping

| Design Token | MUI Theme Path | Value |
|-------------|----------------|-------|
| `--color-primary` | `palette.primary.main` | `#02519B` |
| `--color-accent` | `palette.secondary.main` | `#F0682E` |
| `--color-error` | `palette.error.main` | `#F44336` |
| `--color-warning` | `palette.warning.main` | `#FF9800` |
| `--color-success` | `palette.success.main` | `#4CAF50` |
| `--color-body` | `palette.text.primary` | `#35353A` |
| `--color-heading` | Custom `palette.heading` | `#000000` |
| `--color-page-bg` | `palette.background.default` | `#F6F6F6` |
| `--color-card-bg` | Custom `palette.cardBg` | `#F3F9FF` |
| `--color-stroke` | `palette.divider` | `#E3E3E3` |
| Font: Lato | `typography.fontFamily` | `'Lato', sans-serif` |
| Header gradient start | Custom `palette.headerGradientStart` | `#01407A` |
| Header gradient end | Custom `palette.headerGradientEnd` | `#02519B` |

### Component Design Decisions

| Component | Decision | Rationale |
|-----------|----------|-----------|
| **StatusBadge** | Pill-shaped MUI `<Chip>` with background tint + text color per status. Always includes text label — never color alone. | Accessible (color is not sole indicator). 7 distinct status values mapped to 4 color groups. |
| **SummaryCard** | MUI `<Card>` with icon, count, and label. Hover elevation lift. Background `#F3F9FF`. | "How many?" is the first question leadership asks. Counts answer it before scrolling. |
| **DataTable** | MUI `<Table>` on desktop (≥900px), `<Card>` list on mobile (<900px). Sortable column headers with `aria-sort`. | Data-dense view for quick scanning on desktop. Cards maintain readability on narrow screens. |
| **Description truncation** | Truncate at ~200 characters. "Show more" / "Show less" toggle with smooth height transition. | Keeps table rows compact. Full context on demand without leaving the page. |
| **Column sort** | Click column header → ascending. Click again → descending. Arrow indicator shows direction. Default: Last Updated descending. | Most recent activity is most relevant for Monday morning review. |
| **Refresh button** | Compact button next to timestamp in header. Primary Blue bg, white text, hover accent orange. Click → spinner + "Refreshing…" (disabled) → timestamp updates. | Satisfies FR-08. Placed in header for always-visible access. |
| **No pagination** | All records displayed with scroll. | Typical volume < 20 tickets per section. Scroll is faster than pagination at this volume. |
| **Gradient header** | `linear-gradient(135deg, #01407A, #02519B)` | Per design system Premium Visual Quality standard — not flat. Brand presence. |

### WCAG 2.1 AA Accessibility Checklist

| # | Requirement | Implementation |
|---|------------|----------------|
| 1 | Color contrast ≥ 4.5:1 for body text | All text colors verified against backgrounds. Status badge text colors checked against tint backgrounds. |
| 2 | Color is not sole indicator | StatusBadge always includes text label alongside color. |
| 3 | Keyboard navigable | Tab through sortable headers (Enter to activate), expand/collapse links, RefreshButton. |
| 4 | Focus indicators visible | `focus-visible` outlines on all interactive elements. |
| 5 | Semantic HTML landmarks | `<header>`, `<main>`, `<section>`, `<footer>`. `<h1>` for page title, `<h2>` for section headers. |
| 6 | Table headers scoped | `<th scope="col">` on all column headers. |
| 7 | Sort state announced | `aria-sort="ascending"` / `"descending"` / `"none"` on sortable `<th>` elements. |
| 8 | Touch targets ≥ 44px | Mobile card layout elements and interactive controls meet minimum size. |
| 9 | Logical reading order | Mobile card layout maintains source order. No CSS reordering that breaks screen reader flow. |
| 10 | Screen reader summary | Summary cards use heading hierarchy. Tables use `<caption>` for section context. |

---

## 6. 🏗️ Infrastructure Architecture

### Resource Inventory

| Resource | SKU / Tier | Purpose |
|----------|-----------|---------|
| Azure Static Web Apps | Free | Hosts React frontend, Entra ID auth, reverse proxy to Functions |
| Azure Functions | Consumption (Y1) | Timer-triggered refresh + HTTP API (4 functions) |
| Azure Storage Account | Standard LRS | Blob cache (`ivanti-dashboard-cache` container) + Functions runtime storage |
| Azure Key Vault | Standard | Stores Ivanti API credentials (secret: `ivanti-api-key`) |
| Application Insights | Pay-as-you-go | Monitoring, logging, and alerting for Functions |

### Environment Strategy

**Production only.** This is a small internal dashboard with ~5–10 users.

- **Production:** Full deployment (SWA + Functions + Storage + Key Vault + App Insights)
- **Development:** SWA preview environments (created automatically per PR). Local dev uses SWA CLI (port 4280) + Vite (port 5173) + Functions (`func start`, port 7071)

No dedicated staging or test environment warranted for this workload.

### Bicep Template Structure

```
source/ivanti-dashboard/infra/
├── main.bicep                            # orchestrator — deploys all modules
├── main.bicepparam                       # parameter file
├── modules/
│   ├── staticWebApp.bicep                # SWA Free tier
│   ├── functionApp.bicep                 # Functions Consumption + App Service Plan
│   ├── storageAccount.bicep              # Storage with blob container
│   ├── keyVault.bicep                    # Key Vault + access policies
│   └── appInsights.bicep                 # Application Insights + Log Analytics workspace
```

### Naming Convention

| Resource | Name |
|----------|------|
| Resource Group | `rg-ivanti-dashboard-prod` |
| Static Web App | `swa-ivanti-dashboard-prod` |
| Function App | `func-ivanti-dashboard-prod` |
| App Service Plan | `asp-ivanti-dashboard-prod` |
| Storage Account | `stivantidashprod` |
| Key Vault | `kv-ivanti-dash-prod` |
| Application Insights | `ai-ivanti-dashboard-prod` |

### Managed Identity Setup

| Identity | Resource | Target | Permission |
|----------|----------|--------|------------|
| System-assigned MI | Function App | Key Vault | `Get` secret permission |
| System-assigned MI | Function App | Storage Account | `Storage Blob Data Contributor` role |

The Function App authenticates to Key Vault and Storage using its managed identity via `DefaultAzureCredential`. No connection strings or secrets stored in Function App settings for Azure resources.

### Key Vault Secret Configuration

| Secret Name | Value | Populated |
|-------------|-------|-----------|
| `ivanti-base-url` | Ivanti Neurons API base URL | Manually post-deploy |
| `ivanti-api-key` | Ivanti API key or token (TBD per OQ-04) | Manually post-deploy |
| `ivanti-auth-type` | Authentication type: `apikey`, `oauth`, or `basic` | Manually post-deploy |

> **Note:** These secrets are populated manually by the System Administrator after deployment. The Bicep template creates the Key Vault and access policies but does NOT populate secret values.

### SWA ↔ Functions Linked Backend

The SWA is linked to the Functions app as a managed backend. This is configured in the Bicep template:

```bicep
resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: swaName
  location: location
  sku: { name: 'Free', tier: 'Free' }
  properties: {}
}

resource swaBackend 'Microsoft.Web/staticSites/linkedBackends@2023-12-01' = {
  parent: swa
  name: 'backend'
  properties: {
    backendResourceId: functionApp.id
    region: location
  }
}
```

This eliminates CORS concerns — SWA proxies all `/api/*` requests to the linked Functions backend on the same origin.

### Cost Estimate

| Resource | Monthly Cost |
|----------|-------------|
| SWA (Free tier) | $0.00 |
| Functions (Consumption — ~30 executions/day, <1s each) | ~$0.00 (within free grant) |
| Storage (LRS — <1 MB blob data, minimal transactions) | ~$0.01 |
| Key Vault (3 secrets, ~30 reads/day) | ~$0.01 |
| Application Insights (~minimal telemetry) | ~$0.00 |
| **Total** | **< $1.00/month** |

### Deployment Sequence

| Step | Action | Dependency |
|------|--------|------------|
| 1 | Deploy Bicep (`main.bicep`) — creates all Azure resources | None |
| 2 | Populate Key Vault secrets (Ivanti URL, API key, auth type) | Step 1 + Ivanti admin provides credentials (OQ-04) |
| 3 | Deploy Functions code to Function App | Step 1 |
| 4 | Deploy React frontend to SWA | Step 1 |
| 5 | Configure Entra ID app registration + security group role mapping | Step 1 + Entra ID admin |

---

## 7. 🧪 Testing Strategy

### Test Levels

This project warrants **unit** and **integration** tests for both frontend and backend. **E2E (Playwright) tests are deferred** — the dashboard is a single-page read-only view with no multi-step workflows, form submissions, or state mutations. The test investment is better spent on data accuracy and component correctness than browser automation for a one-page snapshot display.

| Level | Stack | Framework | Scope |
|-------|-------|-----------|-------|
| Unit | React + TypeScript | Vitest + React Testing Library | Components, hooks, utilities |
| Unit | .NET 8 (Azure Functions) | xUnit + Moq | Functions, IvantiApiClient, BlobCacheService |
| Integration | React | Vitest (component integration) | DashboardPage with mocked API |
| Integration | .NET 8 | xUnit | Function HTTP trigger → service → mock blob |

### Frontend Test Scenarios

**Test location:** `src/__tests__/` mirroring component structure.

| Component / Hook | Key Test Scenarios |
|------------------|--------------------|
| **SummaryCard** | Renders correct count and label; displays warning icon for incidents, wrench icon for problems; hover elevation (class applied) |
| **DataTable** | Renders all columns (Ticket #, Title, Description, Status, Owner, Created, Updated); default sort by Last Updated descending; click column header toggles sort direction; `aria-sort` attribute updates; renders empty state when no data |
| **StatusBadge** | Correct color mapping for each status: Open/Active → red, In Progress/Under Investigation → orange, Resolved/Root Cause Identified → green, Closed → gray; always renders text label (accessibility) |
| **DescriptionCell** | Truncates text beyond ~200 characters; "Show more" expands to full text; "Show less" collapses back; short descriptions render without toggle |
| **RefreshButton** | Click triggers refresh callback; shows spinner + "Refreshing…" while loading; disables during refresh; resets after completion |
| **AppHeader** | Renders title, logo, last refresh timestamp, user avatar initials, RefreshButton |
| **AppFooter** | Renders refresh timestamp and snapshot date |
| **useDashboardData** | Returns incidents and problems arrays on success; returns loading state while fetching; returns error state on API failure; caches data shape matches expected contract |
| **useRefresh** | Triggers POST to `/api/refresh`; sets isRefreshing during call; updates dashboard data on success; handles error gracefully |
| **useRefreshStatus** | Fetches last refresh timestamp and status; surfaces failure status |
| **DashboardPage** (integration) | Renders both SummaryCards with correct counts; renders Sev 1 table and Problem table with data from mocked API; shows loading skeleton while fetching; shows error message on API failure; RefreshButton triggers data reload |

### Backend Test Scenarios

**Test location:** `IvantiDashboard.Functions.Tests/`

| Function / Service | Key Test Scenarios |
|--------------------|--------------------|
| **IvantiApiClient** | Constructs correct OData filter URL for incidents (`Priority eq '1'`); constructs correct URL for problems; maps API response JSON to domain DTOs (TicketId, Title, Description, Status, Owner, CreatedDate, LastUpdated); handles HTTP 401/403 — returns meaningful error; handles HTTP 500 / timeout — returns error without crashing; handles empty result set — returns empty list, not null; handles malformed JSON — returns error |
| **BlobCacheService** | Writes JSON blob successfully; reads existing blob and deserializes correctly; returns null/empty when blob doesn't exist (cold start); overwrites existing blob on refresh; writes and reads refresh metadata (timestamp, status) |
| **GetDashboardDataFunction** | Returns 200 with cached incidents and problems JSON; returns 200 with empty arrays when cache is empty (no crash); response shape matches frontend contract |
| **RefreshNowFunction** | Calls IvantiApiClient, writes result to BlobCacheService, returns 200 with updated data; returns 500 with error detail when Ivanti API fails; returns 500 when blob write fails |
| **RefreshTimerFunction** | Calls IvantiApiClient and writes to BlobCacheService; logs success with timestamp; logs failure with error detail when API call fails; retains previous cache when refresh fails (no data loss) |
| **GetRefreshStatusFunction** | Returns last refresh timestamp and success/failure status; returns sensible default when no refresh has ever occurred |

### Mock Strategy

| Dependency | Mock Approach | Rationale |
|------------|---------------|-----------|
| **Ivanti REST API** | `HttpMessageHandler` mock (backend) / MSW or fetch mock (frontend) | Never call real Ivanti in tests. Mock responses with realistic JSON fixtures representing incidents and problems. |
| **Azure Blob Storage** | Mock `BlobContainerClient` / `BlobClient` via Moq (backend) | No real blob storage in unit tests. Verify serialization/deserialization logic against in-memory data. |
| **SWA Auth** | Not mocked — excluded from test scope | SWA built-in auth is infrastructure. Don't test Microsoft's auth middleware. |
| **Frontend API calls** | Mock `fetch` or use MSW to intercept `/api/*` calls | Frontend tests verify component behavior given API responses, not network transport. |

### Test Fixtures

Maintain a shared set of realistic test data:
- **Incidents fixture:** 5 Sev 1 incidents spanning all status values (Active, In Progress, Resolved, Closed)
- **Problems fixture:** 4 problem tickets spanning all status values (Open, Under Investigation, Root Cause Identified, Closed)
- **Empty fixture:** Zero records for both categories
- **Error fixture:** Simulated API error responses (401, 500, timeout)

Fixtures live in `__tests__/fixtures/` (frontend) and `TestData/` (backend).

### Coverage Targets

| Area | Target | Notes |
|------|--------|-------|
| Business logic (IvantiApiClient, BlobCacheService) | **All branches** | This is where bugs hurt most — wrong data on the dashboard |
| Azure Functions (HTTP/Timer triggers) | **Happy path + primary error paths** | Verify request→service→response wiring |
| React components | **Render + interaction** | Every component renders with data; interactive components (sort, expand, refresh) tested for user events |
| React hooks | **All states** (loading, success, error) | Hooks are the data pipeline — test every state transition |
| Status badge mapping | **Every status value** | Wrong color = wrong signal to leadership. Cover all 7 status values explicitly. |
| Responsive behavior | **Skip** | CSS media queries — not testable via jsdom. Visual verification only. |

### What NOT to Test

| Exclusion | Rationale |
|-----------|-----------|
| SWA built-in authentication | Microsoft infrastructure — not our code |
| Entra ID SSO redirect flow | Identity provider behavior — not our code |
| Azure Blob Storage SDK internals | Trust the SDK; mock at the interface boundary |
| Azure Functions runtime / binding infrastructure | Trust the framework; test our function *logic* |
| CSS / visual styling | jsdom doesn't render visuals; rely on prototype review and manual inspection |
| Responsive breakpoint behavior | CSS media queries; verified visually, not in unit tests |
| Real Ivanti API connectivity | Integration with real Ivanti is an environment concern, not a test concern. Verified during deployment smoke test. |

### Spec Traceability

| SPEC Requirement | Test Coverage |
|-----------------|---------------|
| **FR-01** (Retrieve Sev 1 incidents) | IvantiApiClient filters by `Priority eq '1'`; DashboardPage renders incidents table |
| **FR-02** (Retrieve problem tickets) | IvantiApiClient fetches problems; DashboardPage renders problems table |
| **FR-03** (Extract required fields) | IvantiApiClient maps all 7 fields; DataTable renders all columns |
| **FR-05/FR-06** (Daily refresh) | RefreshTimerFunction triggers and writes cache |
| **FR-07** (Display refresh timestamp) | AppHeader and AppFooter render last refresh time |
| **FR-08** (Refresh Now button) | RefreshButton triggers RefreshNowFunction; timestamp updates |
| **FR-09** (Sev 1 section) | DashboardPage renders Sev 1 incident table with correct data |
| **FR-10** (Problem section) | DashboardPage renders problems table with correct data |
| **FR-11** (Ticket display fields + expand) | DataTable columns; DescriptionCell truncation and expand |
| **FR-12** (Default sort by Last Updated) | DataTable default sort order |
| **FR-13** (Sort by any column) | DataTable column header click toggles sort |
| **FR-14** (Status color coding) | StatusBadge renders correct color for every status value |
| **FR-15** (Summary counts) | SummaryCard shows correct count for each category |

### Test Execution & Gating

- **Per-task gate:** Every implementation task has a corresponding test task. Implementation is not ✅ until tests pass 100%.
- **Milestone gate:** Full suite re-run at each milestone boundary. Regressions block progress.
- **Pre-release gate:** Full suite final run before deployment. Any failure blocks release.
- **Batch execution:** Tests written and run one file at a time per the batching rules (B1–B7). Backend unit tests first, then frontend unit tests, then integration tests.

---

*End of PLAN.md*
