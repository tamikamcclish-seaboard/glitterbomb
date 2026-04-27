# Freight Rate Analysis — Technical Plan

> **Status:** Reviewed
> **Spec:** [SPEC.md](SPEC.md)
> **Contributors:** ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🔌 Integrator, 🧪 Tester
> **Date:** 2026-04-15

---

## Architecture Overview

The system is composed of four major components organized in a layered architecture. The React SWA frontend is the sole client; it communicates exclusively with the .NET backend API — never directly with the database or Fabric. The backend API handles all business logic (rate calculation, model settings, admin operations) and proxies external calls (EIA API, Microsoft Graph). SQL Database in Fabric stores all app-managed state. Fabric Pipeline + Notebook handles bulk model-run computation and is the sole writer to `ModelRunResults`.

Authentication flows through SWA built-in auth (Entra ID) on the frontend and is validated by App Service EasyAuth on every API request. The API key for EIA is stored in backend configuration and is never exposed to the browser.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Browser (React SWA)                                                    │
│  - Reads user identity from /.auth/me (SWA)                             │
│  - All API calls → /api/* (proxied by SWA → App Service)               │
└──────────────────────┬──────────────────────────────────────────────────┘
                       │ HTTPS / SWA proxy
                       ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  .NET Backend API (App Service)                                          │
│  - EasyAuth validates Entra ID JWT on every request                      │
│  - Rate calculation, customer lookup, admin CRUD                         │
│  - EIA proxy: GET /api/diesel-prices → EIA API (key in app config)      │
│  - Graph proxy: /api/admin/users → Microsoft Graph API                  │
│  - Triggers Fabric Pipeline REST API for model runs                     │
└──────┬────────────────────────────────────────────┬───────────────────--┘
       │ Managed identity (Phase 2) / SQL connection│ REST trigger
       ▼                                            ▼
┌─────────────────────────────┐       ┌─────────────────────────────────┐
│  SQL Database in Fabric     │       │  Fabric Pipeline + Notebook     │
│  - All app-managed state    │◄──────│  - Bulk model run computation   │
│  - Schema + seed data       │       │  - Writes ModelRunResults       │
└─────────────────────────────┘       └─────────────────────────────────┘

Auth flow:
┌─────────────┐   login redirect    ┌──────────────┐   EasyAuth header
│  Browser    │ ◄─────────────────► │  Entra ID    │ ──────────────────►
│  (SWA)      │   token via SWA     │  (Azure AD)  │   .NET API validates
└─────────────┘                     └──────────────┘

EIA Proxy:
  Browser → GET /api/diesel-prices → .NET API → EIA API (EIA_API_KEY never in browser)

Microsoft Graph Proxy (admin user management):
  Browser → /api/admin/users → .NET API → Microsoft Graph API
```

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend | React + TypeScript | 18.x | Interactive SPA, strong typing, component reuse across 6 screens |
| Frontend build | Vite | 5.x | Fast HMR, native ESM, tree-shaking, standard for React SPA |
| Charts | D3.js | 7.x | Required by prototype (F-H2, F-H9, F8b); fine-grained SVG control for interactive rate charts |
| Frontend hosting | Azure Static Web Apps | — | Default for all frontend applications; built-in Entra ID auth, SWA proxy for API routing |
| Backend | ASP.NET Core Minimal API | .NET 8 | Server-side rate computation, EasyAuth integration, Fabric SQL access, Graph API proxy |
| Backend hosting | Azure App Service | — | Standard backend runtime; EasyAuth integration; managed identity for Fabric/Key Vault |
| Persistence | SQL Database in Fabric | — | Enterprise tier; source data already in Fabric; Translytical capability avoids cross-platform joins |
| Authentication | Entra ID via SWA built-in auth + EasyAuth | — | F1, NF1: zero client-side auth libraries; SWA handles login/logout; EasyAuth validates JWT |
| Authorization | Role-based (Stub config → Entra ID group) | — | Standard + Admin mapped to Entra ID security groups (F2, NF2) |
| API documentation | Swashbuckle (OpenAPI) | 6.9.x | Mandatory per dotnet-standards; dev-only UI |
| Backend testing | xUnit + NSubstitute | — | Standard .NET unit + integration testing |
| Frontend testing | Vitest + React Testing Library | — | Unit/component testing for React |
| E2E testing | Playwright | — | Critical user journey coverage |
| CI/CD | Azure DevOps Pipelines | — | Standard deployment platform |

---

## Component Design

### Component 1 — React Frontend (SWA)

**Owner:** ⚡ Developer
**Purpose:** Browser-based SPA providing rate lookup, home dashboard, and admin screens. Communicates with the backend API only; all data flows through the service layer.
**Skills:** `react-standards/SKILL.md`, `design-system/SKILL.md`, `identity-auth/SKILL.md`

| Aspect | Detail |
|--------|--------|
| Inputs | User interactions (customer number, weight overrides, admin form submissions); identity via `/.auth/me` |
| Outputs | Rendered UI — rate cards, charts, admin forms, toasts, confirmation dialogs |
| Dependencies | Component 2 (.NET API) for all data; SWA built-in auth for identity; D3.js for charts |
| Key decisions | Zero client-side auth libraries; mock service layer in Phase 1 at same TypeScript interface as Phase 2 real services; D3.js for all chart components |

#### Screens

| # | Screen Name | Route | Persona | Journey |
|---|-------------|-------|---------|---------|
| 1 | Home Dashboard | `/` | All authenticated | Journey 0 |
| 2 | Ad-Hoc Rate Lookup | `/rate-lookup` | Standard + Admin | Journey 1 |
| 3 | Admin — Model Settings | `/admin/settings` | Admin only | Journey 2 |
| 4 | Admin — Model Run | `/admin/run` | Admin only | Journey 3 |
| 5 | Admin — User Management | `/admin/users` | Admin only | Journey 4 |
| 6 | Admin — Lumper Customer Management | `/admin/lumper-customers` | Admin only | Journey 5 |

#### Folder Structure

```
source/freight-rate-analysis/frontend/
├── public/
│   └── staticwebapp.config.json         ← SWA routing + auth + fallback config
├── src/
│   ├── assets/                          ← Design tokens, icons, brand images
│   ├── auth/
│   │   ├── swaAuth.ts                   ← SWA /.auth/me helper (getSwaUser, toCurrentUser)
│   │   └── UserProvider.tsx             ← React context for current user + role
│   ├── components/                      ← Shared UI components (AppShell, Header, Sidebar, etc.)
│   │   ├── AppShell/
│   │   ├── RateCardTable/
│   │   ├── CustomerSummaryCard/
│   │   ├── WeightHistoryChart/          ← D3.js bar chart (F8a/F8b)
│   │   ├── TlRateHistoryChart/          ← D3.js line chart (F-H2/F-H3)
│   │   ├── DieselPriceTrendChart/       ← D3.js line chart (F-H7/F-H9)
│   │   └── ConfirmDialog/
│   ├── hooks/                           ← Custom React hooks (useCustomer, useRateCard, useDieselPrices, etc.)
│   ├── pages/                           ← One folder per screen
│   │   ├── Home/
│   │   ├── RateLookup/
│   │   ├── admin/
│   │   │   ├── ModelSettings/
│   │   │   ├── ModelRun/
│   │   │   ├── UserManagement/
│   │   │   └── LumperCustomers/
│   ├── services/                        ← All API client calls; Phase 1 = mock/, Phase 2 = api/
│   │   ├── mock/                        ← Mock service implementations (Phase 1)
│   │   │   ├── customerService.mock.ts
│   │   │   ├── rateCardService.mock.ts
│   │   │   ├── homeService.mock.ts
│   │   │   ├── dieselPriceService.mock.ts
│   │   │   ├── adminService.mock.ts
│   │   │   └── lumperService.mock.ts
│   │   ├── api/                         ← Real API service implementations (Phase 2 swap-in)
│   │   └── index.ts                     ← Re-exports active service layer (mock or api — env-switched)
│   ├── types/                           ← TypeScript interfaces for all domain entities
│   │   ├── customer.ts
│   │   ├── rateCard.ts
│   │   ├── modelSettings.ts
│   │   ├── modelRun.ts
│   │   └── common.ts
│   ├── App.tsx                          ← Root component, React Router config
│   ├── main.tsx                         ← Vite entry point
│   └── vite-env.d.ts
├── index.html
├── package.json
├── staticwebapp.config.json             ← Source copy (copied to public/ by build)
├── tsconfig.json
└── vite.config.ts
```

#### Key Patterns

- **React Router v6** for client-side routing; route guards check admin role from `UserProvider`
- **D3.js React components** for all four chart types: TL Rate History, Diesel Price Trend, Weight History Bar Chart, Weight Distribution Histogram. Each chart is a standalone `src/components/<Name>/` folder.
- **Context + hooks** for auth state: `UserProvider` wraps the app; `useCurrentUser()` hook exposes the current user + role everywhere
- **SWA built-in auth**: `getSwaUser()` calls `/.auth/me`; `logout()` redirects to `/.auth/logout`. No MSAL. No `@azure/msal-browser`.
- **Responsive layout**: desktop sidebar + content; mobile hamburger overlay nav — matching prototype
- **Accessible by default**: semantic HTML, ARIA labels, keyboard navigation; WCAG 2.1 AA (NF6)
- **Seaboard Foods design system**: primary `#02519B`, accent `#F0682E`, page bg `#F6F6F6`, card bg `#F3F9FF`, font Lato (NF7)

#### CRITICAL — Data Layer Phasing

All data in Phase 1 comes from mock service functions in `services/mock/`. The mock services implement **the same TypeScript interfaces** as the real services to be built in Phase 2. This allows Phase 2 to swap mock implementations for real API clients with zero component changes.

**Rules:**
- No inline hardcoded data in components — all data must flow through the service layer
- `services/index.ts` controls which implementation is active (mock or api) via an environment flag (`VITE_USE_MOCK_SERVICES=true` in `.env.local`)
- Each mock service file has a `// Phase 2: replace with api/<name>.ts` comment at the top
- All TypeScript interfaces are defined in `src/types/` and shared by both mock and real implementations

#### Auth Pattern (SWA Built-in)

```
staticwebapp.config.json rules:
  - /.auth/*         → allowedRoles: ["anonymous"]   (auth endpoints stay open)
  - /api/*           → allowedRoles: ["anonymous"]   (API proxied; backend enforces auth)
  - /*               → allowedRoles: ["authenticated"] (all other routes require login)
  - responseOverrides.401 → redirect to /.auth/login/aad

Role claim: "admin" role mapped to Entra ID admin security group via SWA role assignment
UserProvider reads /.auth/me → extracts userRoles → exposes isAdmin flag
Admin-only routes: AdminGuard component checks isAdmin; redirects to home if false
```

#### Local Development (Three-Process Stack)

| Process | Port | Command | Purpose |
|---------|------|---------|---------|
| .NET Backend | 5296 | `dotnet run --launch-profile http` | API server |
| Vite Dev Server | 5173 | `npm run dev` | Frontend with HMR |
| SWA CLI | 4280 | `npm run swa` | Auth emulation + proxy |

Browser opens **port 4280**. SWA CLI proxies frontend (5173) and API (`/api/*` → 5296).

---

### Component 2 — .NET Backend API (App Service)

**Owner:** ⚡ Developer
**Purpose:** Server-side rate calculation engine, data access layer, EIA diesel price proxy, Microsoft Graph proxy for admin user management. All business logic lives here — the frontend never computes rates.
**Skills:** `dotnet-standards/SKILL.md`, `identity-auth/SKILL.md`, `persistence-standards/SKILL.md`

| Aspect | Detail |
|--------|--------|
| Inputs | HTTP requests from SWA proxy; Entra ID JWT via EasyAuth (X-MS-CLIENT-PRINCIPAL header) |
| Outputs | JSON responses containing rate cards, customer summaries, admin data, CSV downloads; HTTP 403 for unauthorized requests |
| Dependencies | Component 3 (Fabric SQL) for data; EIA API for diesel prices; Microsoft Graph for user management; Fabric REST API for model run triggers |
| Key decisions | Minimal API (no MVC controllers); clean separation into Api/Services/DataAccess/Models projects; Phase 1 uses mock repositories behind interfaces |

#### Folder Structure

```
source/freight-rate-analysis/backend/
├── FreightRateAnalysis.sln
├── src/
│   ├── FreightRateAnalysis.Api/                   ← Entry point, route registration, middleware
│   │   ├── Program.cs                             ← DI registration, route mapping, EasyAuth middleware
│   │   ├── Endpoints/                             ← Minimal API endpoint groupings (RouteGroupBuilder)
│   │   │   ├── CustomerEndpoints.cs
│   │   │   ├── HomeEndpoints.cs
│   │   │   ├── AdminSettingsEndpoints.cs
│   │   │   ├── AdminRunEndpoints.cs
│   │   │   ├── AdminUsersEndpoints.cs
│   │   │   └── AdminLumperEndpoints.cs
│   │   ├── Middleware/
│   │   │   └── RoleEnforcementMiddleware.cs       ← Extracts role claim from X-MS-CLIENT-PRINCIPAL
│   │   ├── appsettings.json                       ← Non-secret config
│   │   └── appsettings.Development.json           ← Dev overrides (EIA_API_KEY for PoC — not committed)
│   ├── FreightRateAnalysis.Services/              ← Business logic — no direct DB access
│   │   ├── FreightRateCalculationService.cs       ← Core rate formula: LH, FSC, ACC, SOC, M, Total
│   │   ├── CustomerService.cs                     ← Customer lookup + history summary
│   │   ├── LaneRpmService.cs                      ← Lane RPM calculation + fallback hierarchy
│   │   ├── AccService.cs                          ← ACC + LUM allocation logic
│   │   ├── ModelSettingsService.cs                ← Read/write model settings
│   │   ├── ModelRunService.cs                     ← Trigger Fabric pipeline, run history
│   │   ├── AdminService.cs                        ← Graph API proxy for user management
│   │   ├── LumperService.cs                       ← LUM customer list CRUD
│   │   └── DieselPriceService.cs                  ← EIA API fetch + 1-hour in-memory cache
│   ├── FreightRateAnalysis.DataAccess/            ← Repository pattern implementations
│   │   ├── Interfaces/                            ← ICustomerRepository, ILaneRepository, etc.
│   │   │   ├── ICustomerRepository.cs
│   │   │   ├── ILaneRepository.cs
│   │   │   ├── IAccessorialRepository.cs
│   │   │   ├── IModelSettingsRepository.cs
│   │   │   ├── IModelRunRepository.cs
│   │   │   └── ILumperRepository.cs
│   │   ├── Mock/                                  ← Phase 1 in-memory implementations
│   │   │   ├── MockCustomerRepository.cs
│   │   │   ├── MockLaneRepository.cs
│   │   │   ├── MockAccessorialRepository.cs
│   │   │   ├── MockModelSettingsRepository.cs
│   │   │   ├── MockModelRunRepository.cs
│   │   │   └── MockLumperRepository.cs
│   │   └── FabricSql/                             ← Phase 2 Fabric SQL implementations (stub files in Phase 1)
│   │       ├── FabricSqlCustomerRepository.cs
│   │       ├── FabricSqlLaneRepository.cs
│   │       └── ...
│   └── FreightRateAnalysis.Models/                ← DTOs, domain types, request/response shapes
│       ├── Customer.cs
│       ├── RateCard.cs
│       ├── RateCardRow.cs
│       ├── RateCardRequest.cs
│       ├── LaneHistory.cs
│       ├── ModelSettings.cs
│       ├── ModelRunHistory.cs
│       ├── LumperCustomer.cs
│       └── DieselPricePoint.cs
└── tests/
    ├── FreightRateAnalysis.UnitTests/
    └── FreightRateAnalysis.IntegrationTests/
```

#### API Endpoints

**Standard endpoints (authenticated, any role):**

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/customers/{customerNumber}` | Customer lookup — profile + history summary |
| `GET` | `/api/customers/{customerNumber}/rate-card` | Full 3-origin rate card |
| `PATCH` | `/api/rate-card/recalculate` | What-if recalculation (weight override only) |
| `GET` | `/api/home/tl-rate-history` | TL rate history for home dashboard chart |
| `GET` | `/api/diesel-prices` | EIA diesel price proxy (trailing 12 months weekly) |
| `GET` | `/api/customers/{customerNumber}/shipment-history` | CSV download of shipment history (F8c) |

**Admin endpoints (require admin role — return 403 otherwise):**

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/admin/model-settings` | Get all model settings |
| `PUT` | `/api/admin/model-settings` | Save model settings |
| `POST` | `/api/admin/model-runs` | Trigger on-demand model run |
| `GET` | `/api/admin/model-runs` | Run history |
| `GET` | `/api/admin/schedule` | Get schedule config |
| `PUT` | `/api/admin/schedule` | Save schedule config (CRON + auto-run toggle) |
| `GET` | `/api/admin/model-runs/{id}/results/download` | CSV download of model run results |
| `GET` | `/api/admin/users` | List Entra ID admin group members (Graph API) |
| `GET` | `/api/admin/users/search` | Search Entra ID users (Graph API) |
| `POST` | `/api/admin/users` | Add user to admin group (Graph API) |
| `DELETE` | `/api/admin/users/{userId}` | Remove user from admin group (Graph API) |
| `GET` | `/api/admin/lumper-customers` | List LUM customers |
| `POST` | `/api/admin/lumper-customers` | Add LUM customer |
| `DELETE` | `/api/admin/lumper-customers/{customerNumber}` | Remove LUM customer |

#### Auth Middleware

- App Service EasyAuth validates Entra ID JWT on every inbound request before it reaches the application
- `RoleEnforcementMiddleware` extracts `X-MS-CLIENT-PRINCIPAL` header, decodes the Base64 payload, and sets the `ClaimsPrincipal` with roles
- A `RequireAdminRole` helper (local attribute or filter) is applied to all `/api/admin/*` routes — returns 403 on missing role
- Self-removal guard: `DELETE /api/admin/users/{userId}` checks if `userId` matches authenticated caller — returns 400 if so
- Last-member guard: same endpoint checks group member count before removal — returns 400 if count would reach 0

#### EIA API Proxy

- `GET /api/diesel-prices` fetches from `https://api.eia.gov/v2/petroleum/pri/gnd/data/` using `EIA_API_KEY` from `appsettings.json` (PoC) or Key Vault (Phase 2)
- Response is cached in-memory with a 1-hour TTL (`IMemoryCache`) — mitigates EIA rate limits (R2)
- API key is never returned to the frontend; only the time-series data is passed through
- If EIA fetch fails, backend returns a structured error response — frontend shows a graceful "data unavailable" state

#### CRITICAL — Data Layer Phasing

Phase 1 repositories (`Mock/`) return in-memory seed data seeded at startup. The repository **interfaces** (`Interfaces/`) are defined from day one. DI in `Program.cs` binds the interface to the mock implementation in Phase 1:

```csharp
// Phase 1
builder.Services.AddScoped<ICustomerRepository, MockCustomerRepository>();

// Phase 2 (single line change per repository)
// builder.Services.AddScoped<ICustomerRepository, FabricSqlCustomerRepository>();
```

No service layer changes are required for Phase 2 — only the DI binding and the new `FabricSql/` implementations.

#### Configuration

| Key | Phase 1 Storage | Phase 2 Storage |
|-----|----------------|----------------|
| `EIA_API_KEY` | `appsettings.Development.json` (not committed) | Azure Key Vault |
| `FabricSql:ConnectionString` | Not used | Azure Key Vault |
| `Graph:AdminGroupObjectId` | `appsettings.json` (dev group ID) | Azure Key Vault |
| `Graph:TenantId` | `appsettings.json` | Azure Key Vault |
| `Graph:ClientId` | `appsettings.json` | Azure Key Vault |
| `Graph:ClientSecret` | `appsettings.Development.json` (not committed) | Azure Key Vault |

CORS is restricted to the SWA origin URL only (NF10). No wildcard origins.

---

### Component 3 — SQL Database in Fabric (Persistence)

**Owner:** ⚡ Developer (schema design + seed), 🔌 Integrator (model run writes)
**Purpose:** Central state store for all application-managed data. Lane history and customer data from Silver layer are read via Fabric SQL views. Model settings, run history, and run results are written by the app and pipeline respectively.
**Skills:** `persistence-standards/SKILL.md`, `fabric-standards/SKILL.md`

| Aspect | Detail |
|--------|--------|
| Inputs | App writes: model settings, lumper list, schedule config, run history; Pipeline writes: model run results |
| Outputs | Read by .NET API (Phase 2); directly queried by Fabric Notebook for model run computation |
| Dependencies | Fabric workspace (Platform Engineer provisions); Fabric Pipeline (Component 4 writes results) |
| Key decisions | Schema-first; migrations checked in to `persistence/migrations/`; seed data runs in dev environment only |

#### Tables

| Table | Purpose | Key Fields |
|-------|---------|------------|
| `Customers` | Customer profile records (sourced from Fabric Silver layer) | `CustomerNumber` PK, `Name`, `City`, `State`, `AccountType`, `ParentCustomerNumber` |
| `LaneHistory` | Historical load records for lane RPM computation | `LoadId` PK, `Origin`, `DestZ3`, `DestZ2`, `DestState`, `DestRegion`, `Miles`, `LinehaulCost`, `Weight`, `ShipDate` |
| `CustomerAccessorialCharges` | Per-shipment accessorial charges (Detention, Unloading, LUM) | `ChargeId` PK, `CustomerNumber`, `ChargeType`, `Amount`, `Weight`, `ChargeDate` |
| `ModelSettings` | Key-value store for all configurable model parameters | `SettingKey` PK, `SettingValue`, `LastUpdatedBy`, `LastUpdatedAt` |
| `ModelRunHistory` | Record of each model run trigger | `RunId` PK, `TriggeredBy`, `StartedAt`, `CompletedAt`, `Status`, `DurationSeconds` |
| `ModelRunResults` | Per-customer per-origin rate results from completed runs | `ResultId` PK, `RunId` FK, `CustomerNumber`, `OriginLocationId`, `Rate` |
| `LumperCustomers` | Admin-managed list of customers receiving LUM charges | `CustomerNumber` PK, `Level` (ShipTo/Parent), `AddedBy`, `AddedAt` |
| `ScheduleConfig` | Auto-run schedule and enabled toggle | `Id` PK, `CronExpression`, `AutoRunEnabled`, `TimeZone`, `LastUpdatedBy`, `LastUpdatedAt` |

#### Location

```
source/freight-rate-analysis/persistence/
├── migrations/
│   ├── 001_initial_schema.sql           ← CREATE TABLE statements for all 8 tables
│   └── 002_seed_data.sql                ← INSERT statements for all 9 seed scenarios + defaults
├── seed/
│   ├── SeedData.cs                      ← C# static seed class (used by MockRepositories in Phase 1)
│   └── SeedScenarios.md                 ← Human-readable description of each seed scenario
└── schema/
    └── erd.md                           ← Entity relationship diagram
```

---

### Component 4 — Fabric Pipeline + Notebook (Model Run)

**Owner:** 🔌 Integrator

**Purpose:** Executes the bulk rate recalculation for all customers and origins, writing results to Fabric SQL. Triggered on-demand by the .NET backend via Fabric REST API (F29), and on a configurable CRON schedule (F32a/b).

#### Trigger Flow

```
Admin clicks "Run Model Now"
  → .NET API POST /api/admin/model-runs
  → .NET calls Fabric REST API: POST /v1/workspaces/{workspaceId}/items/{pipelineId}/jobs/instances?jobType=Pipeline
  → .NET sets RunId, Status = "Queued" in ModelRunHistory
  → .NET polls Fabric REST API for job status (GET .../jobs/instances/{jobInstanceId})
  → Status updates: Queued → Running → Complete/Failed
  → On Complete: .NET marks run as Complete with duration in ModelRunHistory
```

#### Fabric Artifacts

| Artifact | Type | Name | Purpose |
|---|---|---|---|
| Pipeline | Fabric Pipeline | `pl-freight-rate-model-run` | Orchestrates the notebook execution; provides job lifecycle (queued/running/complete/failed) |
| Notebook | Fabric Notebook | `nb-freight-rate-calculation` | PySpark/Python notebook performing all bulk computation |

#### Notebook Computation Steps (`nb-freight-rate-calculation`)

The notebook performs these steps in order:

1. **Load configuration** — Read model settings from `ModelSettings` table in Fabric SQL (FSC Rate, Market Adjustment Factor, Full TL Weight Minimum, Minimum Weight for TL Aggregation, Std Dev Limits, Lane Data Window, Customer History Intervals, Minimum Load Count)

2. **Load source data** — Read `LaneHistory` and `CustomerAccessorialCharges` from Fabric SQL (Phase 2: from Silver Lakehouse tables)

3. **Compute Lane RPMs** — For each origin, apply the lane fallback hierarchy (Z3→Z3, Z3→Z2, Z3→State, Z3→Region):
   - Filter loads: ship date within Lane Data Window, weight ≥ Minimum Weight for TL Aggregation
   - Calculate mean linehaul cost per lane
   - Apply σ-filtering (Std Dev Limit – Default) to remove outliers
   - Require ≥ Minimum Load Count loads at each level before accepting; fall back if not met
   - Lane RPM = (Σ Linehaul Cost / Σ Miles) × (1 + Market Adjustment Factor)

4. **Compute per-customer rates** — For each customer × origin combination:
   - LH = (Lane RPM × Origin Miles) / Full TL Weight Minimum
   - FSC = (FSC Rate × Origin Miles) / Full TL Weight Minimum
   - ACC: select best Customer History Interval (13, 26, 39, 52 weeks, All) with qualifying data; apply σ-filtering (Std Dev Limit – Customer History); aggregate Detention + Unloading + LUM (per F-LUM1–F-LUM5 rules)
   - M: lookup by customer avg weight using the M table
   - SOC: lookup flat fee by customer avg weight, divide by avg weight
   - Total Rate = (LH × (M + 1)) + FSC + ACC + SOC

5. **Write results** — Truncate `ModelRunResults` for this RunId and insert one row per customer-origin with: RunId, CustomerNumber, OriginLocationId, Rate

6. **Update run status** — Update `ModelRunHistory` status to Complete, set CompletedAt and Duration

#### Fabric Folder Structure

```
source/freight-rate-analysis/
  fabric/
    pipelines/
      pl-freight-rate-model-run.json     ← Fabric Pipeline definition
    notebooks/
      nb-freight-rate-calculation.ipynb  ← PySpark Notebook
```

#### Phase 1 vs Phase 2 Note

- **Phase 1 (PoC):** Notebook reads from `ModelSettings`, `LaneHistory`, `CustomerAccessorialCharges` tables in Fabric SQL (seeded with mock data). No Silver Lakehouse dependency.
- **Phase 2:** Notebook reads from Silver Lakehouse tables (real IBM i / source data). Data source references in notebook are parameterized to support this swap.

#### Pipeline Parameters

The pipeline accepts these parameters passed from the .NET backend trigger call:

| Parameter | Type | Description |
|---|---|---|
| `runId` | string | The RunId from ModelRunHistory to write results under |
| `triggeredBy` | string | Display name of the user who triggered the run (or "Scheduled") |

#### Scheduling

- Fabric Pipeline built-in scheduling is used for the CRON schedule (F32a)
- .NET backend provides the schedule management UI and calls Fabric REST API to enable/disable the schedule trigger and set the CRON expression
- Schedule always executes in US Central Time (America/Chicago) per F32a

---

## Design

**Governing skill:** `design-principles/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| DC1 | Policy over Preference | React Standards, .NET Standards, Identity & Auth, Design System, Persistence Standards, Security Architecture skills govern all decisions. No library or pattern is introduced without standards backing. |
| DC2 | Build for Change | Repository interface pattern enables Phase 2 data swap with zero service layer changes. `services/index.ts` switches between mock and real on an env flag. Model settings are config-driven (stored in DB, not hardcoded). API versioning: Minimal API routes use explicit versioned paths (`/api/v1/`) if versioning is needed in Phase 2. |
| DC3 | DRY | Shared TypeScript interfaces in `src/types/` used by both mock and real services. Reusable chart components (D3.js) — one component per chart type, not duplicated per screen. Shared `RequireAdminRole` middleware applied once to all `/api/admin/*` routes. |
| DC4 | KISS | Minimal API (not full MVC) keeps the backend project structure flat and readable. No event bus, no CQRS, no saga patterns — the spec does not warrant them. Phase 1 mock approach is deliberately simple: static in-memory seed data, no mock framework overhead. |
| DC5 | YAGNI | All 6 screens, 9 repository interfaces, and 15 API endpoints trace directly to SPEC.md functional requirements (F1–F45). The Batch Rating tool is excluded from Phase 1 as specified. Phase 2 FabricSql repository stubs are created as empty files only — no Phase 2 logic is pre-built. |
| DC6 | Separation of Concerns | Frontend: presentation only. API layer (Endpoints): routing and request validation only. Services layer: business logic only (rate formulas, fallback hierarchy, ACC/LUM allocation). DataAccess layer: persistence only. No layer reaches into another layer's concern. |
| DC7 | Encapsulation | Repository interfaces hide all database details from the service layer. `DieselPriceService` hides EIA API details (key, URL, caching) from callers. `UserProvider` / `useCurrentUser()` hides SWA auth mechanics from all components. |
| DC8 | Loose Coupling | Frontend consumes the backend exclusively via typed API service functions — never raw `fetch`. Backend depends on repository interfaces, not implementations. Component 4 (Fabric Pipeline) is invoked via REST trigger — the .NET API has no compile-time dependency on Fabric. |
| DC9 | Single Source of Truth | Model settings: `ModelSettings` table is authoritative — never hardcoded in the API or frontend. User roles: Entra ID security group is authoritative — SWA role assignments sync from it. Seed data: `SeedData.cs` is the single source for all Phase 1 test scenarios — mock repositories consume it; SQL seed script is generated from the same data. |

---

## Data Model

| Entity | Storage | Key Fields | Notes |
|--------|---------|------------|-------|
| `Customer` | SQL Database in Fabric | `CustomerNumber` (PK), `Name`, `City`, `State`, `AccountType`, `ParentCustomerNumber` | Phase 1: seeded in MockCustomerRepository |
| `LaneHistory` | SQL Database in Fabric | `LoadId` (PK), `Origin`, `DestZ3`, `DestZ2`, `DestState`, `DestRegion`, `Miles`, `LinehaulCost`, `Weight`, `ShipDate` | Phase 1: seeded with 3 origins × multiple lane + weight scenarios |
| `CustomerAccessorialCharges` | SQL Database in Fabric | `ChargeId` (PK), `CustomerNumber`, `ChargeType`, `Amount`, `Weight`, `ChargeDate` | ChargeType ∈ {Detention, Unloading, LUM} |
| `ModelSettings` | SQL Database in Fabric | `SettingKey` (PK), `SettingValue`, `LastUpdatedBy`, `LastUpdatedAt` | 11 settings from F26; default values in seed |
| `ModelRunHistory` | SQL Database in Fabric | `RunId` (PK), `TriggeredBy`, `StartedAt`, `CompletedAt`, `Status`, `DurationSeconds` | Status ∈ {Queued, Running, Complete, Failed} |
| `ModelRunResults` | SQL Database in Fabric | `ResultId` (PK), `RunId` (FK → ModelRunHistory), `CustomerNumber`, `OriginLocationId`, `Rate` | Written by Fabric Notebook (Component 4) |
| `LumperCustomers` | SQL Database in Fabric | `CustomerNumber` (PK), `Level` (ShipTo/Parent), `AddedBy`, `AddedAt` | Admin-managed via Journey 5 |
| `ScheduleConfig` | SQL Database in Fabric | `Id` (PK), `CronExpression`, `AutoRunEnabled`, `TimeZone`, `LastUpdatedBy`, `LastUpdatedAt` | TimeZone always "America/Chicago" (F32a); defaults: auto-run enabled, CRON `5 4 * * sun` |

### Key Relationships

```
Customer (1) ──────── (M) LaneHistory              (CustomerNumber)
Customer (1) ──────── (M) CustomerAccessorialCharges (CustomerNumber)
Customer (1) ──────── (0..1) LumperCustomers        (CustomerNumber)
ModelRunHistory (1) ── (M) ModelRunResults          (RunId FK)
```

### M Multiplier Lookup (in-code, no table)

The LTL multiplier table (F18) and SOC flat fee table (F23) are implemented as static lookup functions in `FreightRateCalculationService` — they do not require database rows. They are deterministic functions of weight.

---

## Seed Data Strategy

**Owner:** ⚡ Developer
**Source:** `SPEC.md` Seed Data section

### Approach

| Aspect | Detail |
|--------|--------|
| Format | C# static seed class (`SeedData.cs`) + SQL migration script (`002_seed_data.sql`) |
| Location | `source/freight-rate-analysis/persistence/seed/` |
| Trigger | `SeedData.cs` consumed by `Mock*Repository` constructors at API startup (Phase 1 dev). SQL script run via migration in dev Fabric workspace. |
| Idempotent | Yes — INSERT with `IF NOT EXISTS` guards; safe to run multiple times |
| Environment guard | Seed runs in **dev environment only** — guarded by `IHostEnvironment.IsDevelopment()` in `Program.cs` |

### Seed Scenarios

All seed records reference the three fixed origins: **360 – Guymon, OK** · **960 – Saint Joseph, MO** · **440 – Sioux City, IA**.

| Scenario | Customer ID | Description | Expected Outcome |
|----------|------------|-------------|-----------------|
| FTL Customer | C-FTL-001 | Average weight ≥ 38,500 lbs; history across all 3 origins with qualifying Z3→Z3 lane | M = 0.00, SOC = $0.00, rate card populated for all 3 origins |
| LTL Customer — Low Weight | C-LTL-LOW | Average weight < 5,000 lbs | M = 1.00, SOC reflects lowest weight band |
| LTL Customer — Mid Weight | C-LTL-MID | Average weight in 10,000–14,999 lbs band | M = 0.40 |
| LTL Customer — Upper Band | C-LTL-UPR | Average weight in 25,000–29,999 lbs band | M = 0.15 |
| Accessorial Customer | C-ACC-001 | Customer with Detention and Unloading charges in history | ACC > 0, LUM = $0.00 |
| No History Customer | C-NOHIST | Customer record exists; zero shipment history rows | App displays no-data message; no rate card rendered |
| Lane Fallback Customer | C-FALL-001 | Z3→Z3 lane has < Minimum Load Count loads; Z3→Z2 qualifies | Lane Level Used = Z3→Z2 for all 3 origins |
| LUM Ship-To Customer | C-LUM-SHP | On LUM list at Ship-To level; has recorded LUM charges | ACC > 0; includes non-zero LUM contribution; Lane Level column shows |
| LUM Parent Customer | C-LUM-PAR (parent) + C-LUM-C1, C-LUM-C2 (ship-tos) | Parent on LUM list; 2+ ship-to customers; LUM charges under parent | LUM rate spread across all ship-tos by total weight; each ship-to ACC reflects shared LUM rate |

### Seed Defaults

| Entity | Count |
|--------|-------|
| Customers | 12 (9 scenario customers + 3 supporting ship-tos for LUM parent scenario) |
| LaneHistory rows | ~180 (3 origins × ~20 loads per qualifying scenario × 3 weight/lane bands) |
| CustomerAccessorialCharges | ~30 (Detention, Unloading, LUM distribution across qualifying scenarios) |
| ModelSettings | 11 (all settings from F26 at default values) |
| LumperCustomers | 2 (C-LUM-SHP at Ship-To level; C-LUM-PAR at Parent level) |
| ScheduleConfig | 1 (CronExpression: `5 4 * * sun`, AutoRunEnabled: true, TimeZone: America/Chicago) |

### Quality Rules

- All foreign keys resolve to seeded parent records (referential integrity throughout)
- LaneHistory `ShipDate` values distributed across the trailing 13 months — not clustered at a single date
- Lane RPM values produce realistic $/CWT rates (range: ~$0.015–$0.060/lb) consistent with prototype
- No real PII — all customer names are fictional (e.g., "Acme Pork Company", "Blue Ridge Distribution")
- Deterministic — same data on every run (static values, no random generation)
- Seed includes at least 3 loads per qualifying lane to satisfy Minimum Load Count = 3 for non-fallback scenarios, and fewer than 3 for the fallback scenario's Z3→Z3 lane

---

## Infrastructure

**Owner:** 🏗️ Platform Engineer

### Azure Resources

| Resource Name | Type | SKU / Tier | Purpose |
|---------------|------|------------|---------|
| `swa-freightrateanalysis-dev` | Static Web App | Free | Frontend hosting, SWA built-in auth, API proxy routing |
| `app-freightrateanalysis-api-dev` | App Service | B2 | .NET 8 backend API runtime with EasyAuth |
| `plan-freightrateanalysis-dev` | App Service Plan | B2 (Linux) | Hosts the backend App Service |
| `kv-freightrateanalysis-dev` | Key Vault | Standard | Secrets: `EIA_API_KEY`, Fabric service principal credentials, Entra admin group Object ID (NF8, NF11). **PoC note:** Key Vault wiring deferred to post-PoC; for PoC, secrets live in `appsettings.Development.json` (excluded from git via `.gitignore`). |
| `appi-freightrateanalysis-dev` | Application Insights | Standard | Request telemetry, error tracking, structured log ingestion (SC2) |
| `log-freightrateanalysis-dev` | Log Analytics Workspace | PerGB2018 | Backing store for Application Insights |
| *(pre-existing)* Fabric SQL Database | SQL Database in Fabric | — | All app-managed state + source data. Lives in the existing Seaboard Foods Fabric workspace — **not provisioned by Bicep** |

> **Note:** SQL Database in Fabric is not an Azure resource and is not managed by Bicep. It resides in the existing Seaboard Foods Fabric workspace. No Bicep modules are created for Fabric resources.

---

### Bicep Structure

```
source/freight-rate-analysis/infra/
├── main.bicep                        ← Orchestrates all modules; accepts shared params
├── modules/
│   ├── swa.bicep                     ← Static Web App (Free SKU; Standard for prod — see note below)
│   ├── appservice.bicep              ← App Service Plan (B2 Linux) + App Service + system-assigned MI
│   ├── keyvault.bicep                ← Key Vault (Standard) + access policies / RBAC assignments
│   ├── monitoring.bicep              ← Log Analytics Workspace + Application Insights
├── parameters/
│   ├── dev.bicepparam                ← Dev environment parameter values
│   └── prod.bicepparam               ← Prod environment parameter values
```

All resource names, SKUs, regions, and tag values are **parameterized** — nothing is hardcoded in module files. Every resource is tagged with `environment`, `project`, and `owner`.

---

### Managed Identities & RBAC

| Identity | Type | Grant | Purpose |
|----------|------|-------|---------|
| `app-freightrateanalysis-api-dev` | System-assigned MI | **Key Vault Secrets User** on `kv-freightrateanalysis-dev` | Read secrets (EIA key, Fabric credentials, group Object ID) at runtime — Phase 2 |
| `app-freightrateanalysis-api-dev` | System-assigned MI | Fabric SQL Database contributor | Fabric SQL access via managed identity (Phase 2 wiring; PoC uses direct connection string in `appsettings.Development.json`) |
| Backend App Registration (Entra ID) | App Registration | `GroupMember.ReadWrite.All` application permission (Microsoft Graph) | Enables admin user management endpoints (F22–F26, NF11). **Requires IT admin consent** — must be granted before admin user management features are live. |

> **PoC caveat (NF8):** Managed identity → Fabric SQL wiring is a Phase 2 task. For the PoC, the Fabric SQL connection string is stored in `appsettings.Development.json` (not committed to source control). The repository interface pattern ensures zero service-layer changes when Phase 2 swaps in the managed identity path.

---

### Networking

| Control | Detail |
|---------|--------|
| **NF10 — Internal only** | No public internet exposure. SWA Free SKU does not support private endpoints or VNet integration; for PoC this is acceptable on the internal corporate network. **Pre-production action item:** upgrade SWA to Standard SKU to enable enterprise-grade auth config and IP restriction to the corporate IP range. |
| App Service | VNet integration or IP restriction rules configured to allow traffic from SWA and corporate network only. No direct public internet access. |
| Fabric SQL | Accessible only within the Fabric workspace network — not exposed externally. |
| CORS | `.NET API` configured to allow requests from the SWA origin only (`Access-Control-Allow-Origin` restricted; no wildcard). |

---

### App Service — Application Settings

| Setting Key | Value Source | Phase |
|-------------|-------------|-------|
| `EIA_API_KEY` | PoC: set directly in App Service app settings (manually, not committed). Phase 2: Key Vault secret reference via managed identity. | PoC → Phase 2 |
| `FABRIC_SQL_CONNECTION_STRING` | PoC: direct connection string in `appsettings.Development.json`. Phase 2: managed identity (no connection string required). | PoC → Phase 2 |
| `ENTRA_ADMIN_GROUP_OBJECT_ID` | PoC: `appsettings.Development.json`. Phase 2: Key Vault secret reference. | PoC → Phase 2 |
| `APPLICATIONINSIGHTS_CONNECTION_STRING` | App Insights connection string (from `appi-freightrateanalysis-dev`). Set via Bicep parameter. | Phase 1 |
| `ASPNETCORE_ENVIRONMENT` | `Development` / `Production` per environment. | Phase 1 |

---

### Pre-Production Action Items

| # | Action | Reason |
|---|--------|--------|
| P1 | Upgrade `swa-freightrateanalysis-dev` → **Standard SKU** before production go-live | Free SKU does not support private endpoints, VNet integration, or IP restriction. Standard SKU enables NF10 internal-only enforcement for production. |
| P2 | Wire App Service managed identity → Key Vault secrets | NF8: no hardcoded credentials. Replaces PoC `appsettings.Development.json` secrets. |
| P3 | Register Fabric SQL managed identity access | NF8: `FabricSql*` repositories in Phase 2 use managed identity; connection string dropped. |
| P4 | Obtain IT admin consent for `GroupMember.ReadWrite.All` Graph permission | NF11: Required before admin user management features (F22–F26) can function in any deployed environment. |
| P5 | Configure App Service IP restrictions / VNet integration | NF10: Restrict inbound traffic to SWA origin and corporate IP range only.

---

## Security

**Governing skill:** `security-architecture/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| SC1 | Security First | Platform choice (SWA + App Service + Fabric) evaluated for security posture first. EasyAuth was selected over custom JWT handling to minimize the security surface area in application code. EIA API key proxy pattern was designed upfront to prevent browser exposure of secrets — not retrofitted. CORS restriction to SWA origin was a day-one architectural constraint, not an afterthought. |
| SC2 | Observability | Structured logging in .NET API using `ILogger<T>` with correlation IDs (from `X-Request-ID` header or generated). Auth events (login, role check failure, 403) are logged at Warning level. Data mutations (model settings save, LUM list change, user add/remove) are logged with actor UPN and timestamp. Application Insights integration in App Service for request telemetry and error tracking. Frontend uses `console.error` for user-visible failures; production errors emitted to App Insights via JS SDK. |
| SC3 | Separation of Duties | Frontend handles presentation only — no business logic, no database access. Backend API handles all computation and data access — frontend cannot call Fabric SQL directly. Fabric Pipeline + Notebook (Component 4) has a distinct service principal — it does not share identity with the .NET API. Model run writes (`ModelRunResults`) are owned entirely by Component 4, not the API. |
| SC4 | Least Privilege | .NET API managed identity scoped to Fabric SQL read/write on app-managed tables only — not Silver/Bronze layer. Component 4 Fabric service principal scoped to Workspace contributor only. Graph API application permission limited to `GroupMember.ReadWrite.All` (not `Global Administrator`). Group Object ID stored in Key Vault — not hardcoded. Admin role enforced at route level (`RequireAdminRole`); standard users never see or receive admin data. |
| SC5 | Zero Trust | Every API request validated through App Service EasyAuth before reaching application code. `X-MS-CLIENT-PRINCIPAL` header is the sole source of user identity — no client-supplied role claims are trusted. `RequireAdminRole` middleware checks decoded principal on every admin route — no route skips the check. Service-to-service calls (Graph API, EIA API, Fabric REST) use managed identity or App Registration credentials stored in Key Vault — never hardcoded. |
| SC6 | Ownership | Component ownership table is defined in Component Design section above. Each component's owner is responsible for security within their boundary. |
| SC7 | Defense in Depth | **Network:** SWA restricts frontend to authenticated users before any request reaches the API. CORS restricted to SWA origin on the .NET API. NF10: no public internet endpoints. **Identity:** Entra ID authentication via EasyAuth; role-based authorization at route level. **Application:** Input validation at all API boundaries (see SC15); parameterized queries (Phase 2); generic error messages returned to clients. **Data:** Encryption at rest (Fabric default); TLS in transit; API key and connection strings in Key Vault (Phase 2). **Operations:** Application Insights telemetry; structured logging with log retention per Azure policy. |
| SC8 | Secure by Design | Security tasks (EasyAuth config, RequireAdminRole middleware, CORS config, input validation, Graph API permission setup) are in the first implementation milestone — not deferred to a "polish" phase. Mock repositories return the same structural data as real ones, so security behavior is testable in Phase 1. |
| SC9 | Least Exposure | Only `/api/*` is exposed by the .NET API; no public endpoints outside this prefix. SWA routes enforce authenticated access on all `/*` routes. Admin endpoints are behind `/api/admin/*` with `RequireAdminRole` applied at the route group level. Fabric SQL is never exposed outside the Fabric workspace network. EIA API key is never included in frontend code, logs, or responses. |
| SC10 | Identity | **Identity Provider:** Entra ID (Azure Active Directory). **Frontend auth:** SWA built-in auth — `/.auth/login/aad` for login, `/.auth/logout` for logout, `/.auth/me` for user identity + roles. Zero MSAL. **Backend auth:** App Service EasyAuth validates Entra ID JWT on every inbound request. **Service-to-service:** Managed identity for Fabric SQL (Phase 2); App Registration with client credentials for Microsoft Graph (admin user management). **Group Object ID** stored in Key Vault — never hardcoded (NF11). |
| SC11 | Auditability | All admin mutations (model settings save, LUM list add/remove, user add/remove, model run trigger) are logged with: actor UPN (from decoded principal), timestamp, action, and affected entity ID. Model run history (`ModelRunHistory` table) is the audit log for model execution. App Insights stores all API request logs with HTTP status codes, durations, and correlation IDs. Log retention follows Azure landing zone policy. |
| SC12 | Fail Securely | Catch blocks in all service methods return a structured `ProblemDetails` response (RFC 7807) — never stack traces or internal error details. `RequireAdminRole` defaults to 403 deny on any parsing failure of `X-MS-CLIENT-PRINCIPAL`. EIA API failures return `503 Service Unavailable` with a user-friendly message; rate calculation continues (diesel chart shows graceful empty state). Fabric SQL connection failures (Phase 2) bubble up as 503 — no partial data is returned to the frontend. |
| SC13 | Data Protection | All data in transit: HTTPS enforced by SWA and App Service (NF10). All data at rest: Fabric SQL encrypted at rest by default (TDE). No PII (names, UPNs) included in URL paths or query strings — Graph user data travels in request/response bodies only. EIA API key, Fabric connection strings, and Graph client secrets stored in Azure Key Vault (Phase 2); `appsettings.Development.json` for PoC (not committed to git). Sensitive config files excluded via `.gitignore`. |
| SC14 | Automation | Infrastructure-as-code: Bicep templates for SWA + App Service (Platform Engineer). Automated security checks: API endpoint tests verify 401/403 responses for unauthenticated/unauthorized callers (Tester). Lint rules enforce no `any` types, no hardcoded secrets. CI/CD pipeline (Azure DevOps) is the only deployment path — no manual deployments. `.gitignore` excludes `appsettings.Development.json` and any file matching `*secrets*`. |
| SC15 | App Security | All API endpoint inputs validated at the route/endpoint handler boundary before being passed to services (NF9). Validation rules: `customerNumber` — non-empty alphanumeric, max 20 chars; weight — positive integer ≤ 999,999; settings values — numeric range checks per setting. Parameterized queries used for all Fabric SQL access (Phase 2) — no string concatenation. CRON expression validated as exactly 5 space-separated fields before saving. Graph API requests include only required scopes. Admin endpoint role check applied at route group registration — cannot be bypassed by adding a new route to the group without inheriting the check. |

---

## Deployment

| Environment | Trigger | Target | Notes |
|-------------|---------|--------|-------|
| Dev | Push to `dev` branch | Azure SWA preview channel + App Service dev slot | Auto-deploy; mock data active; SWA CLI for local dev |
| Test | PR to `main` | Azure SWA staging channel + App Service staging slot | Requires PR approval; Phase 1 mock data; smoke tests run |
| Prod | Release tag (`v*`) | Azure SWA production + App Service production slot | Requires release approval; Phase 1: still mock data until Phase 2 datasource swap |

**Phase 2 note:** Swapping to Fabric SQL requires DI binding changes in `Program.cs` (mock → FabricSql repositories) and Key Vault secret provisioning for the connection string. No frontend changes are required.

---

## Risks & Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| R1 | Fabric SQL connection complexity during Phase 2 integration — managed identity configuration, connection string format, Fabric SQL endpoint availability | High | Medium | Repository interface pattern implemented in Phase 1 ensures zero service layer changes in Phase 2. `FabricSql/` stub files are created in Phase 1 as empty implementations, so Phase 2 only fills in the implementation — it doesn't re-architect. |
| R2 | EIA API rate limits or temporary unavailability disrupts Diesel Price Trend Chart | Medium | Low | Backend caches diesel price data in-memory (`IMemoryCache`) with a 1-hour TTL. If EIA is unreachable and cache is empty, backend returns a 503 with a structured error; frontend shows graceful "data unavailable" state on the chart rather than an error page. |
| R3 | Entra ID admin group provisioning — `GroupMember.ReadWrite.All` application permission requires IT admin consent before the Graph API proxy can function | High | Medium | Early IT engagement in Phase 1 to register the App Registration and obtain admin consent for the permission. Group Object ID stored in configuration so it can be updated without a code change if the group is recreated. Admin user management screen degrades gracefully (shows an "admin consent required" message) if the permission is not yet granted. |
| R4 | Phase 1 mock data doesn't exercise the full rate calculation engine — real data in Phase 2 may expose edge cases not covered by seed scenarios | Medium | Medium | Seed scenarios are designed to cover all 9 SPEC.md-specified scenarios including LUM parent aggregation, lane fallback, and all M weight bands. Unit tests for `FreightRateCalculationService` cover all lookup table boundary conditions without requiring live data. |

---

## Decision Log

### D1 — SWA Built-in Auth over Client-side MSAL

**Context:** The app requires Entra ID authentication. Two options: SWA built-in auth (server-side, zero client libraries) vs. MSAL in the React app.
**Decision:** SWA built-in auth.
**Rationale:** Zero client-side auth libraries reduces bundle size and attack surface. Token management is handled by the SWA platform, not application code. EasyAuth on App Service validates the token server-side — no JWT parsing in the React app. Per identity-auth/SKILL.md: this is the only approved pattern for SWA-hosted applications.
**Alternatives considered:** `@azure/msal-react` — rejected; adds complexity and is not the approved pattern for SWA apps.

### D2 — Phase 1 Mock Repository Pattern

**Context:** Fabric SQL Database will not be available during initial Phase 1 development. The team needs to build and test the full application against realistic data without a live Fabric connection.
**Decision:** Define repository interfaces on day one; implement `Mock*Repository` variants that serve static seed data; bind them in DI in Phase 1. Phase 2 replaces only the DI bindings and fills in `FabricSql*Repository` implementations.
**Rationale:** The repository pattern provides the abstraction seam that makes swapping trivial. This approach prevents the service layer from knowing or caring whether data comes from a mock or Fabric SQL. It also allows Phase 1 to be fully testable and demoed without any infrastructure dependency.
**Alternatives considered:** Feature flags toggling SQL vs. mock at runtime — rejected as more complex than a clean DI swap; hardens the mock path into production code.

### D3 — D3.js for All Charts

**Context:** The spec requires 4 interactive charts: TL Rate History (line), Diesel Price Trend (line), Weight History (bar chart), and Weight Distribution Histogram. Options: D3.js, Recharts, Chart.js, Nivo.
**Decision:** D3.js v7 for all charts.
**Rationale:** The prototype already uses D3.js (CDN dependency). D3 provides the fine-grained SVG control needed for the hover tooltips, rolling average computation, and dynamic recalculation behavior in the rate lookup screen. The team does not introduce a second charting library for consistency (DRY).
**Alternatives considered:** Recharts — simpler API but lower flexibility; cannot easily replicate the prototype's chart behavior. Chart.js — canvas-based, less flexible for custom SVG interactions.

### D4 — Minimal API over MVC Controllers

**Context:** Backend API has approximately 15 endpoints, primarily RESTful data operations. Options: ASP.NET Core Minimal API vs. full MVC controllers.
**Decision:** Minimal API.
**Rationale:** KISS principle — the endpoint count does not justify the ceremony of full MVC controllers. Route group abstractions in Minimal API provide equivalent organization. Each `*Endpoints.cs` file registers a route group, keeping related endpoints grouped while remaining lightweight.
**Alternatives considered:** Full MVC controllers — rejected; adds IActionResult overhead, [ApiController] ceremony, and folder overhead not warranted for this API size.

---

## Applicable Standards & Skills

| Skill | Path | Applies to |
|-------|------|------------|
| React Standards | `react-standards/SKILL.md` | Frontend component structure, conventions, SWA deployment |
| .NET Standards | `dotnet-standards/SKILL.md` | Backend API structure, Minimal API patterns, OpenAPI/Swagger |
| Identity & Auth | `identity-auth/SKILL.md` | SWA built-in auth, EasyAuth, `swaAuth.ts`, `UserProvider` templates |
| Design System | `design-system/SKILL.md` | Seaboard Foods brand tokens, MUI theme, typography |
| Design Principles | `design-principles/SKILL.md` | DC1–DC9 applied across all components |
| Security Architecture | `security-architecture/SKILL.md` | SC1–SC15 applied across all components |
| Persistence Standards | `persistence-standards/SKILL.md` | SQL Database in Fabric data access patterns |
| Fabric Standards | `fabric-standards/SKILL.md` | Fabric artifact naming conventions (shared with Integrator) |
| Testing Standards | `testing-standards/SKILL.md` | Test levels, frameworks, coverage targets (Tester-owned) |
| Azure Standards | `azure-standards/SKILL.md` | Bicep templates, App Service, SWA deployment (Platform Engineer-owned) |

---

## Testing Strategy

**Governing skill:** `testing-standards/SKILL.md`
**Owner:** 🧪 Tester

---

### Test Levels

| Level | Framework | Scope | Run When |
|-------|-----------|-------|----------|
| Unit (Frontend) | Vitest + React Testing Library | React components, hooks, mock service functions, rate formula helpers | Every task completion |
| Unit (Backend) | xUnit + NSubstitute | `FreightRateCalculationService`, `LaneRpmService`, `CustomerService`, M lookup, SOC lookup, ACC calculation | Every task completion |
| Integration (Backend) | xUnit + WebApplicationFactory | All API endpoints — happy path + auth enforcement (401/403) + input validation | Every task completion |
| E2E | Playwright | All 6 user journeys from SPEC.md (Journey 0–5) | Milestone completion + pre-release |

---

### Coverage Targets

| What | Target |
|------|--------|
| Backend services (rate calculation logic) | 100% branch coverage — all formula branches, lookup table boundaries, lane fallback levels |
| API endpoints | Every endpoint: happy path + 401 (unauthenticated) + 403 (wrong role) + 400 (invalid input) |
| Frontend components | Key interactive components: chart window toggle, customer lookup, weight recalc, admin forms |
| User journeys (E2E) | One E2E test per SPEC.md journey (Journey 0–5) |

---

### Spec Requirement Traceability

| Requirement(s) | Test Type | What Is Tested |
|----------------|-----------|----------------|
| F1–F4 (Auth) | Integration | Unauthenticated requests → 401; standard role on admin endpoints → 403; authenticated standard user can access standard routes |
| F5–F8c (Customer lookup, weight history, download) | Unit + Integration + E2E (Journey 1) | Customer summary rendered on tab-out; missing customer shows error and no rate card; weight history chart updates on new customer load; CSV download produces correct columns |
| F-H1–F-H9 (Home page charts) | Unit (chart data transforms) + E2E (Journey 0) | TL Rate History Chart renders with correct data; rolling window toggle updates chart without reload; Diesel Price Trend Chart renders EIA data; Tools Panel navigation works; EIA proxy never exposes API key to browser |
| F10–F17 (Rate formulas: Total Rate, LH, FSC) | Unit: `FreightRateCalculationService` | Total Rate formula: `(LH × (M + 1)) + FSC + ACC + SOC`; LH: Lane RPM × miles / Full TL Weight Minimum; FSC: `(FSC Rate × miles) / Full TL Weight Minimum`; all per-lb values render as $/CWT (×100) |
| F18 (M lookup table) | Unit | All 10 weight bands; boundary values: exactly 5,000 (→ 0.80), 4,999 (→ 1.00), exactly 38,500 (→ 0.00), 38,499 (→ 0.05), 38,501 (→ 0.00) |
| F23 (SOC lookup table) | Unit | All 10 weight bands; boundary values: exactly 5,000, 38,500, and values just below/above each band boundary; SOC = Flat Fee / Latest Average Weight |
| F24–F25 (What-if recalculation) | Unit + E2E (Journey 1) | M, SOC, and Total Rate recalculate across all three origin rows when Latest Average Weight is modified; recalculation completes within 2 seconds; LH and FSC remain unchanged |
| F26–F28 (Model settings) | Integration (admin only) + E2E (Journey 2) | Admin can view, edit, and save all 11 configurable settings; non-admin → 403; updated settings take effect on next calculation |
| F29–F34 (Model run trigger, history, schedule, CSV download) | Integration + E2E (Journey 3) | Admin can trigger on-demand run; run history reflects queued/running/complete status; non-admin → 403 on trigger endpoint |
| F35–F40 (User management) | Integration (admin only) | Admin can add/remove users via Graph proxy; self-removal returns 400; last-admin removal returns 400; non-admin → 403 |
| F41–F45 (Lumper management) | Integration + Unit (parent coverage check) | Admin can add/remove LUM customers; unknown customer number → validation error; non-admin → 403; parent-level LUM rate applies equally to all child ship-to customers |
| F14 (Lane fallback hierarchy) | Unit | All 4 fallback levels (Z3→Z3, Z3→Z2, Z3→State, Z3→Region); fallback is triggered when qualifying load count < Minimum Load Count; result identifies the level used |
| F22 (Customer history interval selection) | Unit | Interval selection logic: selects most recent qualifying interval from [13, 26, 39, 52, All]; falls through to next interval when data is insufficient |
| F-LUM1–F-LUM5 (Lumper allocation rules) | Unit | Ship-To level: LUM rate uses ship-to totals only; Parent level: LUM rate uses parent totals spread across all child ship-tos; non-LUM customer: LUM contribution = $0.00 |

---

### Test Pass Gate

| Gate | Requirement |
|------|-------------|
| Task level | 100% pass before marking ✅ |
| Milestone level | Full suite run with zero regressions |
| Pre-release | Final full suite — 100% required before 🚀 Release Manager pushes |
| Phase 1 E2E note | E2E tests run against mock data — Playwright navigates the full app but the backend serves seeded mock data. This is sufficient for Phase 1. Phase 2 will add integration tests against Fabric SQL. |

---

### Special Testing Notes

- **Rate formula unit tests** are the most critical — each formula (LH, FSC, ACC, SOC, M, Total Rate) must have independent unit tests covering all lookup boundary values and formula edge cases. These are the tests that validate SPEC.md success criteria SC1–SC3.
- **Auth tests** must verify that every admin endpoint returns HTTP 403 when called with a standard-role token and HTTP 401 when called with no token.
- **Mock service interface tests** — verify that all mock service implementations correctly implement their interfaces (ensures Phase 2 swap is safe).

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-15 | ⚡ Developer | Initial plan — Developer-owned sections complete (Architecture, Tech Stack, Component Design ×3, Design Principles, Data Model, Seed Data, Security, Deployment, Risks, Decision Log). Infrastructure and Testing Strategy sections are placeholders for Platform Engineer and Tester respectively. |
| 2026-04-15 | 🏗️ Platform Engineer | Infrastructure section complete — Azure resource table, Bicep structure, Managed Identities & RBAC, Networking, App Service settings, Pre-Production Action Items. |
| 2026-04-15 | 🧪 Tester | Testing Strategy section complete — test levels, coverage targets, spec traceability matrix, pass gate rules, special testing notes. |
| 2026-04-15 | 🏛️ Architect | Platform compliance review complete — all 16 checklist items PASS. Status updated to Reviewed. |
