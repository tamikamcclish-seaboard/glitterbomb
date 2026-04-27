# PLAN.md — Executive Work Cockpit
**Version:** 1.0  
**Date:** 2026-04-07  
**Status:** Ready for Implementation  
**Based on:** SPEC.md v1.0 · PROTOTYPE.md v1.0 · PLATFORM.md v1.0  
**Contributing Agents:** ⚡ Developer · 🎨 Designer · 🧪 Tester

---

## Section Ownership

| Section | Owner |
|---------|-------|
| 1. Architecture Overview | ⚡ Developer |
| 2. Tech Stack | ⚡ Developer |
| 3. Component Design (Frontend, API, DTOs, .NET Structure) | ⚡ Developer + 🎨 Designer |
| 4. Data Model | ⚡ Developer |
| 5. Seed Data Strategy | ⚡ Developer |
| 6. State Machine Design | ⚡ Developer |
| 7. Aging Calculation Design | ⚡ Developer |
| 8. Infrastructure | ⚡ Developer |
| 9. Security | ⚡ Developer |
| 10. Testing Strategy | 🧪 Tester |
| 11. Deployment | ⚡ Developer |
| 12. Risks & Mitigations | ⚡ Developer |
| 13. Decision Log | ⚡ Developer |

---

## 1. Architecture Overview ⚡ Developer

The Executive Work Cockpit is a standard three-tier web application hosted fully on Azure. There are no external integrations, no message queues, and no event sourcing. All communication flows through a single REST API surface.

### System Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                         USER'S BROWSER                               │
│                                                                      │
│   React SPA (TypeScript + Vite)                                      │
│   • All UI rendering (client-side routing via React Router v6)       │
│   • SWA Built-in Auth: reads identity from GET /.auth/me             │
│   • API calls via Axios to /api/* paths                              │
└───────────────────────────┬──────────────────────────────────────────┘
                            │  HTTPS (SWA enforced)
                            ▼
┌──────────────────────────────────────────────────────────────────────┐
│              AZURE STATIC WEB APPS (SWA)                             │
│                                                                      │
│   • Serves React SPA static assets (HTML/JS/CSS)                    │
│   • Auth Gate: staticwebapp.config.json enforces "authenticated"     │
│     role on ALL routes (/* → authenticated)                          │
│   • Handles /.auth/login/aad, /.auth/logout, /.auth/me              │
│   • Proxies /api/* requests to App Service backend                  │
│   • Injects X-MS-CLIENT-PRINCIPAL header on every proxied request   │
└───────────────────────────┬──────────────────────────────────────────┘
                            │  Internal proxy (HTTPS)
                            │  X-MS-CLIENT-PRINCIPAL header attached
                            ▼
┌──────────────────────────────────────────────────────────────────────┐
│              AZURE APP SERVICE — B1 Linux (.NET 8)                   │
│                                                                      │
│   WorkCockpit.Api                                                    │
│   • SwaAuthMiddleware decodes X-MS-CLIENT-PRINCIPAL → ClaimsPrincipal│
│   • [Authorize] attributes enforce Executive / Delegate / Viewer    │
│   • Controllers → Services → Repositories → EF Core                 │
│   • StateMachineService validates all transitions                    │
│   • AgingCalculationService computes timing at query time            │
│   • DelegationDecayService evaluates decay flags                     │
│   • FluentValidation on all incoming DTOs                            │
│   • Structured logging via Serilog + Application Insights            │
│   • GET /api/health — unauthenticated health endpoint               │
└───────────────────────────┬──────────────────────────────────────────┘
                            │  EF Core (SQL over TLS)
                            ▼
┌──────────────────────────────────────────────────────────────────────┐
│              AZURE SQL DATABASE — S0 (dev)                           │
│                                                                      │
│   • WorkItem, UpdateLogEntry, StatusHistory, TimeInStatusRecord,    │
│     Settings tables                                                  │
│   • TDE enabled (platform default)                                   │
│   • Indexes on Status, Priority, AssigneeId, IsDeleted, CreatedAt   │
│   • Connection string sourced from Azure Key Vault (never in code)  │
└──────────────────────────────────────────────────────────────────────┘
```

### Key Architectural Decisions

- **No MSAL.** SWA Built-in Auth handles the full Entra ID OAuth/OIDC flow. The frontend never holds a bearer token.
- **No DDD.** Standard layered architecture: Controller → Service → Repository → EF Core. No aggregates, events, CQRS, or MediatR.
- **State machine is server-authoritative.** The frontend shows only valid transitions in the UI, but the API is the sole guard. Invalid transitions from API callers return 400.
- **Update Log is append-only.** No PUT or DELETE endpoints on log entries.
- **Soft delete only.** No hard DELETE on work items. Recovery is via direct DB query.
- **Timing computed at query time.** `TimeInStatusRecord` rows are the source of truth; computed fields (TotalActiveTimeDays, TimeInCurrentStatusDays) are derived, not stored.

---

## 2. Tech Stack ⚡ Developer

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend framework | React | 18.x | Approved default for pro-code SWA frontends per technology-landscape SKILL |
| Language | TypeScript | 5.x | Strict mode; eliminates class of runtime errors; types serve as documentation |
| Build tool | Vite | 5.x | Fast HMR for DX; official SWA build support |
| UI components | Material UI (MUI) | v6 | PLATFORM.md + design-system SKILL; MUI Icons included |
| Design system | Seaboard Foods theme (Lato, #02519B, #F0682E) | — | All MUI theme tokens from design-system SKILL.md |
| State management | TanStack Query (React Query) | v5 | Server state (caching, refetch, stale-while-revalidate); no Redux |
| Routing | React Router | v6 | Client-side SPA routing |
| API client | Axios | latest | Consistent API call surface; interceptors for error handling |
| Date handling | date-fns | v3 | Immutable date math; lightweight |
| Auth (frontend) | SWA Built-in Auth — `getSwaUser()` / `UserProvider.tsx` | — | Per identity-auth SKILL; no MSAL |
| Backend framework | ASP.NET Core Web API | .NET 8.x | Approved primary backend per technology-landscape SKILL |
| API documentation | Swashbuckle (OpenAPI/Swagger) | 6.9.0 | Mandatory per dotnet-standards SKILL; dev-only UI |
| ORM | EF Core | 8.x | Code-first migrations; parameterized queries |
| Validation | FluentValidation | latest | DTOs validated at controller entry point |
| Logging | Serilog + Microsoft.Extensions.Logging | latest | Structured JSON logs; Application Insights sink in Azure |
| Auth (backend) | `SwaAuthHandler.cs` — X-MS-CLIENT-PRINCIPAL | — | Per identity-auth SKILL |
| Database | Azure SQL Database | S0 (dev) | ACID, full T-SQL, EF Core support; compliance audit requirement |
| Unit test (.NET) | xUnit + NSubstitute | latest | Approved framework per testing-standards SKILL |
| Unit test (React) | Vitest + React Testing Library | latest | Approved framework per testing-standards SKILL |
| E2E test | Playwright | latest | Full user journey coverage per testing-standards SKILL |
| Local dev | SWA CLI (4280) + Vite dev (5173) + .NET API (5296) | — | Three-process stack per identity-auth SKILL |

---

## 3. Component Design ⚡ Developer + 🎨 Designer

### 3a. Frontend Component Tree ⚡ Developer

Every screen from PROTOTYPE.md is mapped to a React component. All components use TypeScript with strict prop interfaces. No `any` types.

```
src/
  auth/
    swaAuth.ts                  — getSwaUser(), toCurrentUser(), logout() (identity-auth SKILL template)
    UserProvider.tsx            — CurrentUser context + auth redirect guard (identity-auth SKILL template)

  components/
    shared/
      StatusChip.tsx            — pill badge for all 8 statuses; color-coded per design tokens
      PriorityChip.tsx          — pill for High / Medium / Low with icon
      AgingBand.tsx             — left-border color strip: green <14d, yellow 14-29d, orange 30-59d, red ≥60d
      RiskFlagChip.tsx          — BLOCKED, DECAY, OVERDUE HOLD flag chips
      WorkItemRow.tsx           — single table row; composes StatusChip, PriorityChip, AgingBand, RiskFlagChip
      WorkItemTable.tsx         — MUI DataGrid with filter bar; uses WorkItemRow
      UpdateLogEntry.tsx        — single log entry (timestamp, author, type badge, text)
      UpdateLog.tsx             — ordered list of UpdateLogEntry (newest first)
      AgingMetricsGrid.tsx      — 2×2 MUI Card grid: Total Age, Active Time, Hold Cycles, Time in Status
      KpiCard.tsx               — single KPI card (label + count + optional sublabel)
      KpiStrip.tsx              — 5-card responsive KPI row
      Toast.tsx                 — single toast notification (success/error/warning/info)
      ToastContainer.tsx        — manages toast queue; renders Toasts
      Modal.tsx                 — base modal wrapper (backdrop blur, spring animation, focus trap)
      StatusDropdown.tsx        — renders only valid next states from StateMachine config; groups by category

    layout/
      AppHeader.tsx             — gradient header (#02519B), global search, user avatar chip, + New button
      Sidebar.tsx               — left-side accordion nav per design-system SKILL (collapsible, icon-only collapsed)
      AppLayout.tsx             — outer shell: AppHeader + Sidebar + <main> outlet

  pages/
    DashboardPage.tsx           — KpiStrip + WorkItemTable with risk-sort default (UJ-07)
    WorkItemsPage.tsx           — WorkItemTable, all open items, no KpiStrip
    DelegationDecayPage.tsx     — decay hero banner + decay-specific table (UJ-08)
    OnHoldReviewPage.tsx        — WorkItemTable filtered to On Hold status + hold-specific columns
    ClosedItemsPage.tsx         — WorkItemTable filtered to Completed + Cancelled
    SettingsPage.tsx            — HoldThresholdDays + DefaultCadenceDays form; Executive-only route

  features/
    work-items/
      WorkItemDetailPanel.tsx   — slide-over panel (560px desktop, full-screen mobile); AgingMetricsGrid +
                                  UpdateLog + StatusDropdown + Nudge button (UJ-02 through UJ-06)
      QuickAddModal.tsx         — new work item modal; title input, priority chips, source, description,
                                  assignee picker, cadence input (UJ-01)
      HoldReasonModal.tsx       — textarea with char counter (10–500), context snapshot preview (UJ-03)
      LogUpdateModal.tsx        — textarea with char counter (10–2000), optional status change (UJ-06)

  services/
    api.ts                      — Axios instance; baseURL = '' (identity-auth SKILL pattern)
    workItemService.ts          — typed wrappers for all work item API calls
    settingsService.ts          — typed wrappers for GET/PUT /api/settings
    swaAuth.ts                  — (see auth/ above — exported here for legacy import compatibility)

  hooks/
    useWorkItems.ts             — React Query hooks: useWorkItems(filters), useWorkItem(id)
    useWorkItemMutations.ts     — React Query mutations: useCreateWorkItem, useUpdateWorkItem,
                                  useTransitionWorkItem, useLogUpdate, useNudge, useSoftDeleteWorkItem
    useSwaUser.ts               — wraps UserProvider context; returns CurrentUser + roles

  types/
    WorkItem.ts                 — TypeScript interface matching WorkItemDto
    UpdateLogEntry.ts           — TypeScript interface matching UpdateLogEntryDto
    Settings.ts                 — TypeScript interface matching SettingsDto
    SwaUser.ts                  — re-exported from auth/swaAuth.ts
    Enums.ts                    — WorkItemStatus, WorkItemPriority, EntryType, AgingBand string enums

  router/
    AppRouter.tsx               — React Router v6 BrowserRouter; route definitions; ProtectedRoute guard
                                  (redirects to /.auth/login/aad if no user)

  App.tsx                       — wraps AppRouter in UserProvider + QueryClientProvider + ThemeProvider
  main.tsx                      — ReactDOM.createRoot; wraps App
  theme.ts                      — MUI createTheme with Seaboard Foods tokens (Lato, #02519B, #F0682E)
  staticwebapp.config.json      — SWA routing, auth gate, API proxy config
```

#### Route Map

| Path | Component | Role Required |
|------|-----------|--------------|
| `/` | `DashboardPage` | authenticated |
| `/work-items` | `WorkItemsPage` | authenticated |
| `/decay` | `DelegationDecayPage` | authenticated |
| `/on-hold` | `OnHoldReviewPage` | authenticated |
| `/closed` | `ClosedItemsPage` | authenticated |
| `/settings` | `SettingsPage` | Executive |

> All routes are gated at the SWA layer (`staticwebapp.config.json`) requiring `authenticated`. `/settings` is additionally gated at the React router level to `Executive` role; a non-Executive sees a 403 page, not the form.

---

### 3b. API Endpoints ⚡ Developer

All endpoints are prefixed `/api/`. All endpoints except `/api/health` require `X-MS-CLIENT-PRINCIPAL` validation. JSON request/response bodies throughout.

#### Work Items

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `GET` | `/api/work-items` | Any authenticated | List all non-deleted items. Query params: `status`, `priority`, `flag` (blocked\|decay\|overdueHold), `assigneeId`, `search` (free text), `sort` (risk\|createdAt\|activeTime), `includeDeleted` (Executive only) |
| `POST` | `/api/work-items` | Executive, Delegate | Create new item. Body: `CreateWorkItemDto`. Returns 201 + `WorkItemDto`. |
| `GET` | `/api/work-items/{id}` | Any authenticated | Get single item with full `UpdateLog[]` and computed aging fields. Returns 200 + `WorkItemDto` or 404. |
| `PUT` | `/api/work-items/{id}` | Executive, Delegate (own) | Update editable fields. Body: `UpdateWorkItemDto`. Generates `FieldEdit` log entry. Returns 200 + `WorkItemDto`. |
| `DELETE` | `/api/work-items/{id}` | Executive | Soft delete. Sets `IsDeleted=true`, `DeletedAt`, `DeletedByUserId`. Returns 204. |
| `POST` | `/api/work-items/{id}/transitions` | Executive, Delegate (own) | Change status via state machine. Body: `TransitionDto`. Returns 200 + `WorkItemDto` or 400 (invalid transition / missing hold reason). |
| `POST` | `/api/work-items/{id}/updates` | Executive, Delegate (own) | Log a user update. Body: `CreateUpdateDto`. Resets `LastUpdateLoggedAt`. Returns 201 + `UpdateLogEntryDto`. |
| `POST` | `/api/work-items/{id}/nudge` | Executive | Send nudge to assignee; creates `NudgeSent` system log entry. Body: `NudgeDto { Message? }`. Returns 200 + `UpdateLogEntryDto`. |

> **Immutability enforcement:** No `PUT /api/work-items/{id}/updates/{entryId}` or `DELETE /api/work-items/{id}/updates/{entryId}` endpoints exist. Any such request returns 405 Method Not Allowed.

#### Settings

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `GET` | `/api/settings` | Any authenticated | Returns global `SettingsDto`. |
| `PUT` | `/api/settings` | Executive | Updates `HoldThresholdDays` and/or `DefaultExpectedCadenceDays`. Returns 200 + `SettingsDto`. |

#### Identity / Auth

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `GET` | `/api/me` | Any authenticated | Returns acting user's claims, role, and display name decoded from `X-MS-CLIENT-PRINCIPAL`. Used for UI role resolution and health verification. |

#### Health

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `GET` | `/api/health` | Unauthenticated | Returns 200 OK + `{ "status": "healthy" }`. Used by App Service health probe. |

---

### 3c. DTOs ⚡ Developer

```csharp
// ─── Request DTOs ────────────────────────────────────────────────────────────

public record CreateWorkItemDto(
    string Title,                          // required; 1–200 chars
    string? SourceOrigin,                  // optional; max 500 chars
    string Priority,                       // "High" | "Medium" | "Low" — default "Medium"
    string? Description,                   // optional; max 4000 chars
    string? AssigneeId,                    // Entra ID object ID
    string? AssigneeName,                  // display name
    int? ExpectedUpdateCadenceDays         // 1–30; required if AssigneeId provided
);

public record UpdateWorkItemDto(
    string? Title,                         // 1–200 chars if provided
    string? SourceOrigin,                  // max 500 chars
    string? Priority,                      // "High" | "Medium" | "Low"
    string? Description,                   // max 4000 chars
    string? AssigneeId,
    string? AssigneeName,
    int? ExpectedUpdateCadenceDays         // 1–30
);

public record TransitionDto(
    string ToStatus,                       // must be a valid state machine target
    string? HoldReason,                    // required (10–500 chars) if ToStatus == "On Hold"
    string? ClosureNote                    // optional (max 2000 chars) if ToStatus == "Completed"|"Cancelled"
);

public record CreateUpdateDto(
    string UpdateText                      // required; 10–2000 chars
);

public record NudgeDto(
    string? Message                        // optional custom message; max 500 chars
);

// ─── Response DTOs ────────────────────────────────────────────────────────────

public record WorkItemDto(
    Guid Id,
    string Title,
    string? SourceOrigin,
    string Status,
    string Priority,
    string? Description,
    string? AssigneeId,
    string? AssigneeName,
    int? ExpectedUpdateCadenceDays,
    DateTimeOffset CreatedAt,
    string CreatedByUserId,
    DateTimeOffset LastModifiedAt,
    // ── Computed aging fields (derived at query time) ──
    int TotalLifecycleDays,
    int TotalActiveTimeDays,
    int TimeInCurrentStatusDays,
    int HoldCycleCount,
    int? DaysSinceLastUpdate,
    // ── Risk flags (derived at query time) ──
    bool IsDecay,
    bool IsOverdueOnHold,
    string[] Flags,                        // ["BLOCKED", "DECAY", "OVERDUE_HOLD"] — populated subset
    string AgingBand,                      // "green" | "yellow" | "orange" | "red"
    // ── Log ──
    UpdateLogEntryDto[] UpdateLog,         // newest first; only populated on GET /api/work-items/{id}
    // ── Soft delete ──
    bool IsDeleted,
    DateTimeOffset? DeletedAt
);

public record UpdateLogEntryDto(
    Guid Id,
    Guid WorkItemId,
    string EntryType,
    string EntryText,
    string AuthorUserId,
    string AuthorDisplayName,
    DateTimeOffset CreatedAt
);

public record SettingsDto(
    int HoldThresholdDays,
    int DefaultExpectedCadenceDays
);

public record MeDto(
    string UserId,
    string UserDetails,
    string DisplayName,
    string[] Roles
);
```

**FluentValidation rules (enforced at controller entry):**

| DTO | Field | Rule |
|-----|-------|------|
| `CreateWorkItemDto` | Title | NotEmpty; MaxLength(200) |
| `CreateWorkItemDto` | SourceOrigin | MaxLength(500) |
| `CreateWorkItemDto` | Priority | Must be "High", "Medium", or "Low" |
| `CreateWorkItemDto` | Description | MaxLength(4000) |
| `CreateWorkItemDto` | ExpectedUpdateCadenceDays | Between(1, 30) when provided; required when AssigneeId present |
| `UpdateWorkItemDto` | (same as Create when fields provided) | |
| `TransitionDto` | HoldReason | NotEmpty; Length(10, 500) when ToStatus == "On Hold" |
| `TransitionDto` | ToStatus | Must be a non-empty string matching a known status value |
| `CreateUpdateDto` | UpdateText | NotEmpty; Length(10, 2000) |

---

### 3d. .NET Project Structure ⚡ Developer

```
WorkCockpit.Api/
  Controllers/
    WorkItemsController.cs          — maps all /api/work-items/* routes; thin routing layer
    SettingsController.cs           — GET + PUT /api/settings
    MeController.cs                 — GET /api/me; reads ClaimsPrincipal set by middleware
    HealthController.cs             — GET /api/health; [AllowAnonymous]

  Services/
    IWorkItemService.cs
    WorkItemService.cs              — orchestrates create, read, update, transition, log, nudge
    ISettingsService.cs
    SettingsService.cs              — settings read/write; seeds default row if missing
    StateMachineService.cs          — holds AllowedTransitions dictionary; IsValidTransition()
    AgingCalculationService.cs      — GetTotalLifecycleDays, GetTotalActiveTimeDays,
                                      GetTimeInCurrentStatusDays, GetAgingBand,
                                      IsDecay, IsOverdueOnHold
    DelegationDecayService.cs       — BuildDecayFlags(item, settings); called from WorkItemService

  Repositories/
    IWorkItemRepository.cs
    WorkItemRepository.cs           — EF Core queries; soft delete filter applied globally
    IUpdateLogRepository.cs
    UpdateLogRepository.cs          — append-only; no Update/Delete methods
    IStatusHistoryRepository.cs
    StatusHistoryRepository.cs
    ITimeInStatusRepository.cs
    TimeInStatusRepository.cs
    ISettingsRepository.cs
    SettingsRepository.cs

  Models/                           — EF Core entity classes (see Section 4)
    WorkItem.cs
    UpdateLogEntry.cs
    StatusHistory.cs
    TimeInStatusRecord.cs
    Settings.cs

  DTOs/                             — (see Section 3c)
    CreateWorkItemDto.cs
    UpdateWorkItemDto.cs
    TransitionDto.cs
    CreateUpdateDto.cs
    NudgeDto.cs
    WorkItemDto.cs
    UpdateLogEntryDto.cs
    SettingsDto.cs
    MeDto.cs

  Validators/                       — FluentValidation AbstractValidator<T> implementations
    CreateWorkItemDtoValidator.cs
    UpdateWorkItemDtoValidator.cs
    TransitionDtoValidator.cs
    CreateUpdateDtoValidator.cs

  Middleware/
    SwaAuthMiddleware.cs            — decodes X-MS-CLIENT-PRINCIPAL; sets ClaimsPrincipal;
                                      returns 401 if header missing on authenticated routes

  Auth/
    Roles.cs                        — public const string Executive = "Executive" etc.
    AuthorizationPolicies.cs        — AddAuthorization() policy definitions; used in Program.cs

  Data/
    WorkCockpitDbContext.cs         — DbContext; global query filter for IsDeleted;
                                      entity configurations (indexes, constraints)
    Migrations/                     — EF Core generated migrations — never hand-edited
    Seeds/
      seed-data.json                — 15 work items from SPEC.md Section 7
      DatabaseSeeder.cs             — reads seed-data.json; idempotent seeding

  Program.cs                        — service registration; middleware pipeline; seeder invocation
  appsettings.json                  — non-sensitive config; Key Vault reference for connection string
  appsettings.Development.json      — local dev overrides; git-ignored; contains LocalDB conn string
  WorkCockpit.Api.csproj
```

**OpenAPI/Swagger** is registered per dotnet-standards SKILL: `AddSwaggerGen` with project metadata; `UseSwaggerUI` gated behind `IsDevelopment()`.

---

## 4. Data Model ⚡ Developer

EF Core code-first entities. Migrations generate the DDL. No manual SQL schema files.

### WorkItem

```csharp
public class WorkItem
{
    public Guid Id { get; set; }                          // PK; default Guid.NewGuid()
    public string Title { get; set; } = string.Empty;    // required; maxLength 200
    public string? SourceOrigin { get; set; }             // maxLength 500
    public string Status { get; set; } = "New";          // enforced via state machine
    public string Priority { get; set; } = "Medium";     // "High" | "Medium" | "Low"
    public string? Description { get; set; }              // maxLength 4000
    public string? AssigneeId { get; set; }               // Entra ID object ID
    public string? AssigneeName { get; set; }             // maxLength 200
    public int? ExpectedUpdateCadenceDays { get; set; }   // 1–30
    public DateTimeOffset CreatedAt { get; set; }
    public string CreatedByUserId { get; set; } = string.Empty;  // Entra ID object ID
    public DateTimeOffset LastModifiedAt { get; set; }
    public string LastModifiedByUserId { get; set; } = string.Empty;
    public bool IsDeleted { get; set; } = false;
    public DateTimeOffset? DeletedAt { get; set; }
    public string? DeletedByUserId { get; set; }
    public DateTimeOffset? DelegatedAt { get; set; }     // last time status set to Delegated
    public DateTimeOffset? LastUpdateLoggedAt { get; set; }  // reset on each UpdateLog entry

    // Navigation properties
    public ICollection<UpdateLogEntry> UpdateLog { get; set; } = [];
    public ICollection<StatusHistory> StatusHistory { get; set; } = [];
    public ICollection<TimeInStatusRecord> TimeInStatusRecords { get; set; } = [];
}
```

### UpdateLogEntry

```csharp
public class UpdateLogEntry
{
    public Guid Id { get; set; }
    public Guid WorkItemId { get; set; }
    public string EntryType { get; set; } = string.Empty;
    // "UserUpdate" | "StatusChange" | "HoldSet" | "HoldResumed"
    // | "DelegationSet" | "NudgeSent" | "FieldEdit" | "ClosureNote"
    public string EntryText { get; set; } = string.Empty;     // required
    public string AuthorUserId { get; set; } = string.Empty;  // Entra ID object ID
    public string AuthorDisplayName { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; }

    // Navigation
    public WorkItem WorkItem { get; set; } = null!;

    // NO update or delete endpoints — append-only enforced at API layer
}
```

### StatusHistory

```csharp
public class StatusHistory
{
    public Guid Id { get; set; }
    public Guid WorkItemId { get; set; }
    public string? FromStatus { get; set; }
    public string ToStatus { get; set; } = string.Empty;       // required
    public DateTimeOffset TransitionedAt { get; set; }
    public string TransitionedByUserId { get; set; } = string.Empty;
    public string? HoldReason { get; set; }                    // populated when ToStatus == "On Hold"
    public string? HoldContextSnapshot { get; set; }           // JSON: { assigneeId, assigneeName, description, priority, timestamp }

    // Navigation
    public WorkItem WorkItem { get; set; } = null!;
}
```

### TimeInStatusRecord

```csharp
public class TimeInStatusRecord
{
    public Guid Id { get; set; }
    public Guid WorkItemId { get; set; }
    public string Status { get; set; } = string.Empty;         // required
    public DateTimeOffset StartedAt { get; set; }
    public DateTimeOffset? EndedAt { get; set; }               // null = currently in this status
    public int? DurationMinutes { get; set; }                  // computed when EndedAt is set

    // Navigation
    public WorkItem WorkItem { get; set; } = null!;
}
```

### Settings

```csharp
public class Settings
{
    public int Id { get; set; } = 1;                         // PK; always 1 — singleton row
    public int HoldThresholdDays { get; set; } = 14;
    public int DefaultExpectedCadenceDays { get; set; } = 7;
}
```

### Indexes (defined in `WorkCockpitDbContext.OnModelCreating`)

| Table | Index | Purpose |
|-------|-------|---------|
| `WorkItem` | `IX_WorkItem_Status` | Filter bar, status-specific pages |
| `WorkItem` | `IX_WorkItem_Priority` | Priority filter |
| `WorkItem` | `IX_WorkItem_AssigneeId` | Delegation views, "My Items" filter |
| `WorkItem` | `IX_WorkItem_IsDeleted` | Global query filter; soft-delete separation |
| `WorkItem` | `IX_WorkItem_CreatedAt` | Aging sort |
| `UpdateLogEntry` | `IX_UpdateLog_WorkItemId_CreatedAt` | Update log queries (composite) |
| `TimeInStatusRecord` | `IX_TimeInStatus_WorkItemId_Status` | Timing aggregations (composite) |
| `StatusHistory` | `IX_StatusHistory_WorkItemId` | Status history queries |

### Global Query Filter

`WorkCockpitDbContext` applies a global query filter on `WorkItem`:

```csharp
modelBuilder.Entity<WorkItem>().HasQueryFilter(w => !w.IsDeleted);
```

Soft-deleted items are excluded from all queries by default. The `?includeDeleted=true` query param (Executive only) calls `.IgnoreQueryFilters()` on the specific query.

---

## 5. Seed Data Strategy ⚡ Developer

| Property | Value |
|----------|-------|
| **Approach** | JSON file read by a seeder class at app startup |
| **Location** | `WorkCockpit.Api/Data/Seeds/seed-data.json` |
| **Seeder class** | `WorkCockpit.Api/Data/Seeds/DatabaseSeeder.cs` |
| **Trigger** | `Program.cs` in `Development` environment — after `app.Run()` setup, before `app.Run()` |
| **Guard** | `if (env.IsDevelopment() && !await context.WorkItems.AnyAsync())` |
| **Idempotent** | Safe to call on every startup — the `AnyAsync()` guard prevents duplicate seeding |

### Seeder Invocation (`Program.cs`)

```csharp
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var seeder = scope.ServiceProvider.GetRequiredService<DatabaseSeeder>();
    await seeder.SeedAsync();
}
```

### Seed Data Coverage

All 15 work items from SPEC.md Section 7 are seeded with accurate statuses, timestamps (relative to seed date), and history records:

| # | Title (abbreviated) | Status | Special Seed Notes |
|---|---------------------|--------|--------------------|
| 1 | ERP Migration Phase 2 | `Blocked` | 62d old, 58d active; 0 hold cycles |
| 2 | Q2 Capital Budget Approval | `Delegated` | 30d old, 12d since update (cadence 7d) → Decay |
| 3 | New Carrier Contract | `Delegated` | 21d old, 15d since update (cadence 5d) → Decay |
| 4 | Annual Benefits Enrollment | `Delegated` | 45d old, 1d since update; healthy |
| 5 | Data Center Lease Renewal | `On Hold` | 38d old, 25d in hold (threshold 14d) → Overdue On Hold; 1 hold cycle |
| 6 | IT Security Incident Response | `On Hold` | 32d old, 22d in hold → Overdue On Hold; 1 hold cycle |
| 7 | Customer Portal Launch | `Active` | 12d old; updated today |
| 8 | AI Pilot — Scope Definition | `New` | 2d old; active time = 0 (clock not running in New) |
| 9 | IBMi AS/400 Decommission | `Delegated` | 90d old, 88d active; 1 hold cycle (reason: "Waiting for hardware inventory audit completion"); 8d since update (cadence 7d) → minor Decay |
| 10 | Sustainability Reporting Dashboard | `Active` | 18d old, 16d active; Yellow aging |
| 11 | New Distribution Center | `Waiting` | 35d old, 20d active; 3 hold cycles with distinct hold reasons |
| 12 | Annual IT Budget Review | `Delegated` | 14d old; healthy delegation |
| 13 | Board Presentation Q2 | `Completed` | Closure note: "Presented 4/2, well received"; excluded from default open-items view |
| 14 | Vendor Security Assessment | `Cancelled` | Cancelled note: "Vendor relationship ended"; excluded from default open-items view |
| 15 | Executive Offsite Logistics | `Active` | 7d old; Green aging |

The seeder creates `WorkItem`, `UpdateLogEntry`, `StatusHistory`, and `TimeInStatusRecord` rows for each item to ensure aging calculations produce the correct results immediately on first load.

---

## 6. State Machine Design ⚡ Developer

The transition table is defined as a **static configuration dictionary** — never as if/else chains. Adding a new status requires only adding an entry to the dictionary (Open/Closed principle per PLATFORM.md Section 7).

### Configuration

```csharp
public static class StateMachine
{
    // Allowed transitions: key = fromStatus, value = reachable toStatus values
    public static readonly Dictionary<string, string[]> AllowedTransitions = new()
    {
        ["New"]       = ["Active", "Delegated", "Completed", "Cancelled"],
        ["Active"]    = ["Waiting", "Blocked", "On Hold", "Delegated", "Completed", "Cancelled"],
        ["Delegated"] = ["Waiting", "Blocked", "Active", "Completed", "Cancelled"],
        ["Waiting"]   = ["Active", "Delegated", "Blocked", "On Hold", "Completed", "Cancelled"],
        ["On Hold"]   = ["Active", "Delegated", "Waiting", "Completed", "Cancelled"],
        ["Blocked"]   = ["Active", "Delegated", "Waiting", "Completed", "Cancelled"]
    };

    // Clock semantics
    public static readonly string[] ClockRunning = ["Active", "Delegated", "Blocked"];
    public static readonly string[] ClockPaused  = ["Waiting", "On Hold"];
    public static readonly string[] ClockStopped = ["New", "Completed", "Cancelled"];

    public static bool IsValidTransition(string fromStatus, string toStatus)
        => AllowedTransitions.TryGetValue(fromStatus, out var allowed)
           && allowed.Contains(toStatus);
}
```

> `Completed` and `Cancelled` have **no outgoing transitions** — they are not keys in `AllowedTransitions`. Any attempt to transition FROM a terminal state returns 400.

### Transition Execution Flow (`WorkItemService.ExecuteTransitionAsync`)

1. **Validate transition** — `StateMachine.IsValidTransition(item.Status, dto.ToStatus)` → 400 if false
2. **Hold reason check** — if `dto.ToStatus == "On Hold"` and `dto.HoldReason` is null/empty or < 10 chars → 400
3. **End current `TimeInStatusRecord`** — set `EndedAt = now`; compute `DurationMinutes = (EndedAt - StartedAt).TotalMinutes`
4. **Create new `TimeInStatusRecord`** — `StartedAt = now`, `EndedAt = null`, `Status = dto.ToStatus`
5. **Hold-specific actions** (if `dto.ToStatus == "On Hold"`):
   - Increment implicit hold cycle count (derived from StatusHistory count of "On Hold" transitions)
   - Create `StatusHistory` row with `HoldReason` + `HoldContextSnapshot` (JSON of current assignee/priority/description)
6. **Non-hold status history** — create `StatusHistory` row with `FromStatus`, `ToStatus`, `TransitionedAt`, `TransitionedByUserId`
7. **Delegation tracking** — if `dto.ToStatus == "Delegated"`, set `WorkItem.DelegatedAt = now`
8. **Closure note** — if `dto.ToStatus` is "Completed" or "Cancelled" and `dto.ClosureNote` is provided, create `UpdateLogEntry` of type `ClosureNote`
9. **System log entry** — create `UpdateLogEntry` of type `StatusChange` with transition text
10. **Update `WorkItem.Status`** and `WorkItem.LastModifiedAt`
11. **Save all changes** in a single transaction

### Status Display Groupings (Frontend `StatusDropdown.tsx`)

For the frontend dropdown, statuses are grouped visually per PROTOTYPE.md S-04:

| Group Label | Statuses |
|-------------|----------|
| ACTIVE STATES | Active, Delegated, Blocked |
| PAUSED | Waiting, On Hold (shows ⚠ warning icon) |
| CLOSED | Completed (shows 📝 note icon), Cancelled (shows 📝 note icon) |

The frontend only renders groups that contain at least one **valid next transition** from the current status. Empty groups are omitted.

---

## 7. Aging Calculation Design ⚡ Developer

All timing metrics are **computed at query time** from `TimeInStatusRecord` rows. This ensures the values are always accurate without any background jobs or cached field updates.

### `AgingCalculationService` Methods

```csharp
public class AgingCalculationService
{
    // Total lifecycle: wall clock from CreatedAt to now (or DeletedAt/completed timestamp)
    public int GetTotalLifecycleDays(WorkItem item, DateTimeOffset now)
    {
        var end = item.IsDeleted && item.DeletedAt.HasValue ? item.DeletedAt.Value : now;
        return (int)(end - item.CreatedAt).TotalDays;
    }

    // Total active time: sum of DurationMinutes for ClockRunning statuses
    // For the still-open record (EndedAt == null), use (now - StartedAt)
    public int GetTotalActiveTimeDays(
        WorkItem item,
        IEnumerable<TimeInStatusRecord> records,
        DateTimeOffset now)
    {
        double totalMinutes = 0;
        foreach (var r in records.Where(r => StateMachine.ClockRunning.Contains(r.Status)))
        {
            var end = r.EndedAt ?? (StateMachine.ClockRunning.Contains(item.Status) ? now : r.StartedAt);
            totalMinutes += (end - r.StartedAt).TotalMinutes;
        }
        return (int)(totalMinutes / 1440);
    }

    // Time in the current status
    public int GetTimeInCurrentStatusDays(
        WorkItem item,
        IEnumerable<TimeInStatusRecord> records,
        DateTimeOffset now)
    {
        var current = records.FirstOrDefault(r => r.EndedAt == null);
        if (current == null) return 0;
        return (int)(now - current.StartedAt).TotalDays;
    }

    // Hold cycle count: how many times has the item entered "On Hold"
    public int GetHoldCycleCount(IEnumerable<StatusHistory> history)
        => history.Count(h => h.ToStatus == "On Hold");

    // Days since last update (null if no update logged)
    public int? GetDaysSinceLastUpdate(WorkItem item, DateTimeOffset now)
        => item.LastUpdateLoggedAt.HasValue
            ? (int)(now - item.LastUpdateLoggedAt.Value).TotalDays
            : null;

    // Aging band based on total active time days
    public string GetAgingBand(int activeTimeDays)
        => activeTimeDays < 14  ? "green"
         : activeTimeDays < 30  ? "yellow"
         : activeTimeDays < 60  ? "orange"
         : "red";

    // Delegation decay: delegated AND last update exceeds cadence
    public bool IsDecay(WorkItem item, DateTimeOffset now)
        => item.Status == "Delegated"
        && item.ExpectedUpdateCadenceDays.HasValue
        && item.LastUpdateLoggedAt.HasValue
        && (now - item.LastUpdateLoggedAt.Value).TotalDays > item.ExpectedUpdateCadenceDays.Value;

    // Overdue on hold: in On Hold AND time since entering hold > configured threshold
    public bool IsOverdueOnHold(
        WorkItem item,
        IEnumerable<TimeInStatusRecord> records,
        DateTimeOffset now,
        int thresholdDays)
    {
        if (item.Status != "On Hold") return false;
        var holdRecord = records.FirstOrDefault(r => r.Status == "On Hold" && r.EndedAt == null);
        return holdRecord != null && (now - holdRecord.StartedAt).TotalDays > thresholdDays;
    }

    // Builds the Flags[] array for WorkItemDto
    public string[] BuildFlags(WorkItem item, IEnumerable<TimeInStatusRecord> records, DateTimeOffset now, int holdThresholdDays)
    {
        var flags = new List<string>();
        if (item.Status == "Blocked") flags.Add("BLOCKED");
        if (IsDecay(item, now)) flags.Add("DECAY");
        if (IsOverdueOnHold(item, records, now, holdThresholdDays)) flags.Add("OVERDUE_HOLD");
        return flags.ToArray();
    }
}
```

### KPI Strip Calculations

The KPI strip queries are computed from the filtered work item list at query time:

| KPI Card | Calculation |
|----------|-------------|
| Total Open | `COUNT(WorkItem WHERE Status NOT IN ('Completed','Cancelled') AND IsDeleted = false)` |
| Blocked | `COUNT(WorkItem WHERE Status = 'Blocked')` |
| Decay | Evaluated in-memory after list fetch: `COUNT(IsDecay == true)` |
| Overdue On Hold | Evaluated in-memory after list fetch: `COUNT(IsOverdueOnHold == true)` |
| High Priority | `COUNT(WorkItem WHERE Priority = 'High' AND Status NOT IN ('Completed','Cancelled'))` |

---

## 8. Infrastructure ⚡ Developer

### Local Development Stack

Three processes must all be running for the full local dev experience:

| Process | Start Command | Port | Purpose |
|---------|--------------|------|---------|
| .NET Backend | `dotnet run --launch-profile http` (in `WorkCockpit.Api/`) | 5296 | API server |
| Vite Dev Server | `npm run dev` (in frontend project root) | 5173 | React SPA with HMR |
| SWA CLI | `npm run swa` (in frontend project root) | 4280 | Auth emulation + proxy |

Developers access **port 4280** only. SWA CLI proxies `/api/*` to port 5296 and everything else to Vite at 5173.

`package.json` scripts:
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "swa": "swa start http://localhost:5173 --api-devserver-url http://localhost:5296",
    "test": "vitest",
    "test:ui": "vitest --ui"
  },
  "devDependencies": {
    "@azure/static-web-apps-cli": "^2.0.1"
  }
}
```

### Local Database

- **Engine:** SQL Server LocalDB (`(localdb)\MSSQLLocalDB`) or SQL Server Express
- **Connection string in:** `appsettings.Development.json` (git-ignored)
- **Sample connection string:**
  ```json
  {
    "ConnectionStrings": {
      "DefaultConnection": "Server=(localdb)\\MSSQLLocalDB;Database=WorkCockpit;Trusted_Connection=true;"
    }
  }
  ```
- Run `dotnet ef database update` after each migration to apply schema changes locally

### Azure Resources (Manual Portal Provisioning — Dev)

| Resource | Tier | Region | Notes |
|----------|------|--------|-------|
| Azure Static Web Apps | Free | eastus | Frontend hosting; auth provider = `aad` |
| Azure App Service | B1 Linux | eastus | .NET 8 stack; ensure "Always On" is enabled |
| Azure SQL Database | S0 (Basic) | eastus | TDE enabled by default; firewall allows App Service |
| Azure Key Vault | Standard | eastus | Stores `DefaultConnection` connection string |

App Service references the Key Vault secret in its configuration:
```
@Microsoft.KeyVault(SecretUri=https://<vault-name>.vault.azure.net/secrets/DefaultConnection/)
```

### `staticwebapp.config.json`

```json
{
  "routes": [
    { "route": "/.auth/*", "allowedRoles": ["anonymous"] },
    { "route": "/api/*", "allowedRoles": ["anonymous"] },
    { "route": "/*", "allowedRoles": ["authenticated"] }
  ],
  "responseOverrides": {
    "401": { "redirect": "/.auth/login/aad", "statusCode": 302 }
  },
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": ["/api/*", "/assets/*", "/*.ico", "/*.svg", "/*.png"]
  },
  "auth": {
    "identityProviders": {
      "azureActiveDirectory": {
        "userDetailsClaim": "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/upn",
        "registration": {
          "openIdIssuer": "https://login.microsoftonline.com/<tenant-id>/v2.0",
          "clientIdSettingName": "AZURE_CLIENT_ID",
          "clientSecretSettingName": "AZURE_CLIENT_SECRET"
        }
      }
    }
  }
}
```

> **Critical:** `/api/*` is listed as `anonymous` in routes so SWA does not intercept API requests. The API itself enforces authentication via `SwaAuthMiddleware`. The backend `/api/health` endpoint uses `[AllowAnonymous]`.

---

## 9. Security ⚡ Developer

This section addresses all SC1–SC15 items from PLATFORM.md Section 6.

| # | Principle | Implementation |
|---|-----------|---------------|
| **SC1** | Security First | Authentication scaffolded in Milestone 1 (not deferred). `SwaAuthHandler.cs` and `staticwebapp.config.json` are the first artifacts built. No code ships without auth. |
| **SC2** | Observability | Serilog with `WriteTo.Console()` (dev) + `WriteTo.ApplicationInsights()` (Azure). Correlation ID middleware adds `X-Correlation-Id` header to all requests. Structured log properties include: `UserId`, `WorkItemId`, `Action`, `StatusFrom`, `StatusTo`. Health endpoint at `GET /api/health`. |
| **SC3** | Separation of Duties | Frontend: React components render only; zero direct DB access. API: all business logic in service layer; controllers are thin routers. SWA injects identity; backend validates it independently. |
| **SC4** | Least Privilege | Roles scoped to minimum: `Executive` (full), `Delegate` (read all + write assigned), `Viewer` (read-only). Azure SQL connection uses a SQL principal with `db_datawriter` + `db_datareader` only (no DDL grants). EF Core migrations run under a separate admin principal. App Service uses Managed Identity to access Key Vault — no credential stored. |
| **SC5** | Zero Trust | Every API request validates `X-MS-CLIENT-PRINCIPAL` in `SwaAuthMiddleware`. Missing or malformed header → 401. Role is extracted from the decoded header claims — never from client-supplied request body fields. Only `/api/health` is `[AllowAnonymous]`. |
| **SC6** | Ownership | ⚡ Developer owns API + frontend code. 🧪 Tester owns test suite. 🛡️ Auditor owns `AUDIT.md`. 📋 Documentor owns API documentation + user guide. |
| **SC7** | Defense in Depth | Layer 1: SWA auth gate (unauthenticated users redirected to `/. auth/login/aad`). Layer 2: `SwaAuthMiddleware` validates identity header. Layer 3: `[Authorize(Roles = ...)]` on controllers. Layer 4: FluentValidation on DTOs. Layer 5: EF Core parameterized queries. Layer 6: HTTPS enforced by SWA and App Service TLS. |
| **SC8** | Secure by Default | Auth is task #1 in Milestone 1. Controllers start with `[Authorize]` and add `[AllowAnonymous]` only for `/api/health`. Default deny: all unrecognized routes return 404/401. |
| **SC9** | Least Exposure | App Service URL never shared with end users — only SWA origin is public. CORS on App Service limited to SWA origin (`https://<swa>.azurestaticapps.net`) plus `http://localhost:4280` for dev. No unnecessary endpoints. |
| **SC10** | Identity | SWA Built-in Auth with `aad` provider. `staticwebapp.config.json` enforces `authenticated` on `/*`. Frontend reads identity via `GET /.auth/me` per identity-auth SKILL template. Backend validates `X-MS-CLIENT-PRINCIPAL` header. No MSAL. |
| **SC11** | Auditability | All writes record `AuthorUserId` + `AuthorDisplayName` from decoded principal. Update Log is append-only (FR-22). Soft delete records `DeletedByUserId` + `DeletedAt`. Structured logs include user ID on all mutating requests. |
| **SC12** | Fail Securely | API returns generic error messages (no stack traces, no exception details in 5xx responses). 403 for authorization failures; 401 for authentication failures — distinct codes. Authorization check miss → 403 (default deny). Unhandled exceptions caught by global exception middleware → 500 with correlation ID only. |
| **SC13** | Data Protection | Azure SQL TDE enabled by default. HTTPS enforced by SWA + App Service. Connection string in Key Vault — never in `appsettings.json` committed to git. `appsettings.Development.json` is git-ignored. No PII in structured log payloads (user display names logged only in Update Log, not in application telemetry). |
| **SC14** | Automation | EF Core migrations are the automated schema management mechanism; run in CI pipeline before deployment. No manual DDL. `appsettings.Development.json` excluded from git via `.gitignore`. GitHub Actions CI/CD gate recommended before production release. |
| **SC15** | App Security | FluentValidation on all DTOs (title 1–200, hold reason 10–500, update text 10–2000). EF Core parameterized queries — no string-concatenated SQL anywhere. CSRF: not applicable for cookie-based SWA auth calling its own API via SWA proxy (same-origin). No file upload surface. No open redirect (all redirects are to fixed `/.auth/login/aad`). |

### Authorization Policy Matrix

| Controller Action | Policy |
|-------------------|--------|
| `GET /api/work-items` | `[Authorize]` (any authenticated role) |
| `POST /api/work-items` | `[Authorize(Roles = "Executive,Delegate")]` |
| `GET /api/work-items/{id}` | `[Authorize]` |
| `PUT /api/work-items/{id}` | `[Authorize(Roles = "Executive,Delegate")]` + service-layer check: Delegate can only edit items where `AssigneeId == currentUserId` |
| `DELETE /api/work-items/{id}` | `[Authorize(Roles = "Executive")]` |
| `POST /api/work-items/{id}/transitions` | `[Authorize(Roles = "Executive,Delegate")]` + same Delegate scope check |
| `POST /api/work-items/{id}/updates` | `[Authorize(Roles = "Executive,Delegate")]` + same Delegate scope check |
| `POST /api/work-items/{id}/nudge` | `[Authorize(Roles = "Executive")]` |
| `GET /api/settings` | `[Authorize]` |
| `PUT /api/settings` | `[Authorize(Roles = "Executive")]` |
| `GET /api/me` | `[Authorize]` |
| `GET /api/health` | `[AllowAnonymous]` |

---

## 10. Testing Strategy 🧪 Tester

> Based on `testing-standards/SKILL.md` — all 100% pass gate and spec-traceability rules apply.

### Test Levels

| Level | Framework | Scope | Coverage Target |
|-------|-----------|-------|----------------|
| Unit (.NET) | xUnit + NSubstitute | `StateMachineService`, `AgingCalculationService`, `DelegationDecayService`, all `FluentValidation` validators | 100% of service method branching logic; every validator rule |
| Unit (React) | Vitest + React Testing Library | `StatusChip`, `PriorityChip`, `AgingBand`, `RiskFlagChip`, `WorkItemRow`, `WorkItemTable`, `QuickAddModal`, `HoldReasonModal`, `LogUpdateModal`, `StatusDropdown` | All component render paths; all user interaction events |
| Integration (.NET) | xUnit + `WebApplicationFactory<Program>` + EF Core InMemory (or TestContainers) | All API controller → service → repository → DB round-trips | All endpoints: happy path + all defined error cases |
| E2E | Playwright | UJ-01 through UJ-08 full user journeys against running stack | All 8 user journeys pass |

**Pass Gate:** 100% of tests must pass before any task is marked complete. No partial passes. PRs must not be merged with failing tests.

### Test Project Structure

```
WorkCockpit.Api.Tests/
  Unit/
    StateMachineServiceTests.cs
    AgingCalculationServiceTests.cs
    DelegationDecayServiceTests.cs
    Validators/
      CreateWorkItemDtoValidatorTests.cs
      TransitionDtoValidatorTests.cs
      CreateUpdateDtoValidatorTests.cs
  Integration/
    WorkItemsControllerTests.cs
    SettingsControllerTests.cs
    MeControllerTests.cs
    TransitionsControllerTests.cs

frontend/src/__tests__/
  components/
    StatusChip.test.tsx
    PriorityChip.test.tsx
    AgingBand.test.tsx
    RiskFlagChip.test.tsx
    WorkItemRow.test.tsx
    WorkItemTable.test.tsx
  features/
    QuickAddModal.test.tsx
    HoldReasonModal.test.tsx
    LogUpdateModal.test.tsx
    StatusDropdown.test.tsx
  hooks/
    useWorkItems.test.ts
    useWorkItemMutations.test.ts

e2e/
  uj-01-create-work-item.spec.ts
  uj-02-status-change.spec.ts
  uj-03-on-hold.spec.ts
  uj-04-resume-from-hold.spec.ts
  uj-05-delegate.spec.ts
  uj-06-log-update.spec.ts
  uj-07-dashboard.spec.ts
  uj-08-decay-view.spec.ts
```

### State Machine Test Matrix (Exhaustive)

Every cell in the table below must have a corresponding test in `StateMachineServiceTests.cs` and `TransitionsControllerTests.cs`.

| From ↓ \ To → | New | Active | Delegated | Waiting | Blocked | On Hold | Completed | Cancelled |
|--------------|-----|--------|-----------|---------|---------|---------|-----------|-----------|
| **New** | — | ✅ 200 | ✅ 200 | ❌ 400 | ❌ 400 | ❌ 400 | ✅ 200 | ✅ 200 |
| **Active** | ❌ 400 | — | ✅ 200 | ✅ 200 | ✅ 200 | ✅ 200* | ✅ 200 | ✅ 200 |
| **Delegated** | ❌ 400 | ✅ 200 | — | ✅ 200 | ✅ 200 | ❌ 400 | ✅ 200 | ✅ 200 |
| **Waiting** | ❌ 400 | ✅ 200 | ✅ 200 | — | ✅ 200 | ✅ 200* | ✅ 200 | ✅ 200 |
| **On Hold** | ❌ 400 | ✅ 200 | ✅ 200 | ✅ 200 | ❌ 400 | — | ✅ 200 | ✅ 200 |
| **Blocked** | ❌ 400 | ✅ 200 | ✅ 200 | ✅ 200 | — | ❌ 400 | ✅ 200 | ✅ 200 |
| **Completed** | ❌ 400 | ❌ 400 | ❌ 400 | ❌ 400 | ❌ 400 | ❌ 400 | — | ❌ 400 |
| **Cancelled** | ❌ 400 | ❌ 400 | ❌ 400 | ❌ 400 | ❌ 400 | ❌ 400 | ❌ 400 | — |

`*` = Requires `HoldReason` (10–500 chars). Test must also cover: missing reason → 400, short reason (9 chars) → 400, exactly 10 chars → 200, > 500 chars → 400.

### Key Test Cases by User Journey

| Journey | Test Case | Expected Result |
|---------|-----------|----------------|
| **UJ-01** | Create work item with valid title + medium priority | 201; item appears in GET list with `status=New`; `TotalActiveTimeDays=0` |
| **UJ-01** | Create work item with empty title | 400 validation error; title error returned |
| **UJ-02** | Transition Active → Blocked | 200; clock continues (ClockRunning); UpdateLog has `StatusChange` entry |
| **UJ-02** | Transition Active → On Hold without hold reason | 400 |
| **UJ-03** | Transition to On Hold with 9-char reason | 400 |
| **UJ-03** | Transition to On Hold with exactly 10-char reason | 200; HoldCycleCount = 1 |
| **UJ-03** | Transition to On Hold with 500-char reason | 200 |
| **UJ-03** | Transition to On Hold with 501-char reason | 400 |
| **UJ-04** | Transition On Hold → Active | 200; new TimeInStatusRecord created; clock running again |
| **UJ-05** | Set item to Delegated + AssigneeId | 200; `DelegatedAt` is set; `DelegationSet` log entry created |
| **UJ-06** | Log update on Delegated item | 201; `LastUpdateLoggedAt` updated; decay flag clears on next GET |
| **UJ-06** | Log update with 9-char text | 400 |
| **UJ-07** | Dashboard GET with all 15 seed items | 200; KPI counts match expected (11 open, 1 blocked, 3 decay, 2 overdue hold, 5 high priority) |
| **UJ-08** | Decay view returns only items where `daysSinceLastUpdate > cadence` | Items 2, 3, 9 present; sorted by overdue descending |
| **FR-04** | Soft delete by Executive → item excluded from default list | GET /api/work-items returns 10 open items (not 11) |
| **FR-04** | Soft delete by Delegate | 403 Forbidden |
| **FR-22** | PUT /api/work-items/{id}/updates/{entryId} | 405 Method Not Allowed |
| **FR-22** | DELETE /api/work-items/{id}/updates/{entryId} | 405 Method Not Allowed |
| **NFR-04** | GET /api/work-items with 500 items | Response time < 2000ms |
| **NFR-05** | POST /api/work-items/{id}/transitions | Response time < 500ms |

### Performance Tests (NFR-04, NFR-05)

Performance tests use Playwright or custom xUnit load tests seeded with 500 work items:

- Seed 500 work items of mixed status before running
- Measure `GET /api/work-items` response time; assert < 2000ms
- Measure `POST /api/work-items/{id}/transitions` p95 latency; assert < 500ms

### Accessibility Tests

Each E2E spec includes accessibility assertions via Playwright `@axe-core/playwright`:

- All pages pass axe-core WCAG 2.1 AA scan with zero violations
- Color contrast assertions for AgingBand (green/yellow/orange/red) with accompanying text labels
- Keyboard navigation: Tab order verified on QuickAddModal, HoldReasonModal, StatusDropdown
- Screen reader: aria-label assertions on StatusChip, RiskFlagChip, AgingBand

---

## 11. Deployment ⚡ Developer

### Local Development

```bash
# Terminal 1 — .NET backend
cd WorkCockpit.Api
dotnet run --launch-profile http

# Terminal 2 — React frontend
cd work-cockpit-app
npm run dev

# Terminal 3 — SWA CLI (auth emulation)
cd work-cockpit-app
npm run swa
```

Access the app at `http://localhost:4280`. Do **not** open port 5173 directly (auth will not work).

### Frontend Deployment

1. `npm run build` → `/dist` output
2. GitHub Actions workflow triggers on push to `main`
3. SWA GitHub Actions action deploys `/dist` to Azure Static Web Apps
4. `staticwebapp.config.json` in `/dist` controls routing + auth

### Backend Deployment

1. `dotnet publish -c Release -o ./publish`
2. Deploy `./publish` to App Service via GitHub Actions (`azure/webapps-deploy@v2`)
3. Before deployment: `dotnet ef database update` (runs migrations against Azure SQL)
4. App Service pulls connection string from Key Vault via managed identity at startup

### EF Core Migrations

- **Create migration:** `dotnet ef migrations add <MigrationName> --project WorkCockpit.Api`
- **Apply to local DB:** `dotnet ef database update --project WorkCockpit.Api`
- **Apply to Azure SQL:** Run in CI pipeline before app deployment; uses a migration-runner principal with DDL grants
- **Never hand-edit** generated migration files

### Seed Data

- Runs automatically on first startup in `Development` environment
- Does **not** run in `Production` — guarded by `env.IsDevelopment()`
- Safe to restart the dev server — idempotency guard prevents double-seeding

---

## 12. Risks & Mitigations ⚡ Developer

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| SWA Built-in Auth group→role mapping complexity | Medium | High | Follow identity-auth SKILL.md exactly; build and test auth in Milestone 1 before any other feature; verify with SWA CLI mock login before Azure deploy |
| Aging calculation performance with 500 items × N TimeInStatusRecord rows | Medium | Medium | Composite indexes on `(WorkItemId, Status)` and `(WorkItemId, CreatedAt)`; React Query `staleTime` reduces refetch frequency; pagination on work item table for >50 items |
| EF Core migration drift (schema out of sync with code) | Low | Medium | Run `dotnet ef database update` in CI pipeline before every deployment; never hand-edit migration files; migration diff check in pre-deploy step |
| State machine test matrix gaps | Low | High | Tester generates exhaustive transition matrix test covering all 64 combinations (8×8); test file blocks merge if any cell is untested |
| Azure SQL cold start for S0 tier | Low | Low | App Service B1 "Always On" prevents cold starts on the API side; SQL S0 connection pool pre-warmed on startup via EF Core `EnsureCreated()` check |
| Delegate scope bypass (editing items not assigned to them) | Low | High | Service-layer scope check (`AssigneeId == currentUserId`) on all Delegate write operations; integration tests explicitly cover 403 scenario for Delegate-on-unowned-item |
| `X-MS-CLIENT-PRINCIPAL` header spoofing in dev | Low | Medium | In dev, SWA CLI generates the header; in production, SWA injects it — end users never set this header directly (App Service is not publicly exposed). CORS lockdown prevents cross-origin calls to App Service. |

---

## 13. Decision Log ⚡ Developer

| ID | Decision | Rationale | Alternatives Considered |
|----|---------|-----------|------------------------|
| **ADR-01** | SWA Built-in Auth — no MSAL | Per identity-auth SKILL.md: SWA handles full OAuth/OIDC flow; no client-side token management; no MSAL libraries | MSAL (`@azure/msal-react`) — explicitly rejected by SKILL.md and PLATFORM.md |
| **ADR-02** | Azure SQL Database | Relational model; full ACID for state machine transitions; T-SQL aggregations for aging; NFR-10 compliance audit requires immutable, non-repudiable trail | CosmosDB — eventual consistency incompatible with state machine ACID requirements; rejected |
| **ADR-03** | Standard layered architecture (no DDD) | KISS: single bounded context; state machine + timing engine fit cleanly in service classes; junior developer comprehensible in 5 minutes | DDD aggregates/domain events — YAGNI for this scope; PLATFORM.md explicitly prohibits |
| **ADR-04** | State machine as static dictionary | Open/Closed principle: new states added by extending the config, not editing logic; testable as pure data; matches PLATFORM.md DC5 | if/else or switch chains — brittle, no extensibility, harder to test exhaustively |
| **ADR-05** | Timing from `TimeInStatusRecord` (not stored fields on WorkItem) | Source of truth is the event log; computed values are always accurate; no risk of background job failure causing stale fields | Cached columns on WorkItem — inconsistency risk if any transition event missed an update |
| **ADR-06** | TanStack Query (React Query) for server state | No Redux needed; built-in caching (`staleTime`), background refetch, optimistic updates, loading/error states; v5 is stable | Redux Toolkit — overkill for this scale; Zustand — doesn't handle async server state as cleanly |
| **ADR-07** | Append-only Update Log | NFR-10 compliance: audit trail must be non-repudiable; immutability is a correctness requirement, not just a preference | Editable log entries — fundamentally incompatible with NFR-10 |
| **ADR-08** | JSON seed file + seeder class | Zero-configuration: ready to demo on first `dotnet run`; idempotent; all 15 spec items with accurate time data | Manual SQL seed script — brittle, not version-controlled alongside domain model; dismissed |
| **ADR-09** | `HoldCycleCount` derived from `StatusHistory` | No redundant counter field; count is always accurate; derived at query time from `COUNT(StatusHistory WHERE ToStatus='On Hold')` | Stored `HoldCycleCount` on WorkItem — could drift from actual history |
| **ADR-10** | No file attachments / blob storage | PLATFORM.md constraint #5; YAGNI — not in SPEC.md v1.0; would add Azure Storage dependency and upload surface area | Azure Blob Storage — deferred to v2 if needed |

---

## 14. Design Specifications 🎨 Designer

### Color Tokens (Seaboard Foods Design System)

| Token | Hex | Usage in Work Cockpit |
|-------|-----|-----------------------|
| `--color-primary` | `#02519B` | App header gradient, primary buttons (Save, Confirm, + New), active nav item, links |
| `--color-accent` | `#F0682E` | Button hover states, interactive highlights — used sparingly |
| `--color-heading` | `#000000` | Page titles, work item titles in table |
| `--color-body` | `#35353A` | Body text, table cell values, form labels |
| `--color-stroke` | `#E3E3E3` | Table row dividers, modal borders, card borders |
| `--color-header-bg` | `#F7FAFF` | App header background |
| `--color-page-bg` | `#F6F6F6` | Main content area background |
| `--color-card-bg` | `#F3F9FF` | KPI cards, AgingMetricsGrid cards |

### Status Chip Color Mapping

| Status | Background | Text | Notes |
|--------|-----------|------|-------|
| New | `#E3F2FD` (light blue) | `#1565C0` | Cool / inactive |
| Active | `#E8F5E9` (light green) | `#2E7D32` | Clock running |
| Delegated | `#E8EAF6` (light indigo) | `#3949AB` | Clock running — owned by delegate |
| Waiting | `#FFF8E1` (light amber) | `#F57F17` | Clock paused |
| On Hold | `#FFF3E0` (light orange) | `#E65100` | Clock paused — blocked externally |
| Blocked | `#FFEBEE` (light red) | `#C62828` | Clock running — risk state |
| Completed | `#F3E5F5` (light purple) | `#6A1B9A` | Terminal — closed |
| Cancelled | `#FAFAFA` (light grey) | `#616161` | Terminal — abandoned |

> Color is **never used alone** to convey status — the status text label is always present in the chip. Satisfies WCAG 2.1 AA SC 1.4.1 (Use of Color).

### Aging Band Color Mapping

| Band | Condition | Left Border Color | Hex | Row Background Tint |
|------|-----------|-------------------|-----|---------------------|
| Green | Active time < 14d | Green | `#4CAF50` | None (default) |
| Yellow | Active time 14–29d | Yellow | `#FF9800` | `rgba(255,152,0,0.04)` |
| Orange | Active time 30–59d | Orange | `#F44336` (warm) | `rgba(244,67,54,0.06)` |
| Red | Active time ≥ 60d | Red | `#B71C1C` (deep red) | `rgba(183,28,28,0.08)` |

> The aging band is displayed as both a colored left border on the table row AND a text label ("Green / Yellow / Orange / Red") in the aging metrics grid. Never color alone.

### Responsive Breakpoints

| Breakpoint | Viewport | Behavior |
|------------|----------|----------|
| Mobile | ≥ 375px | Sidebar hidden (hamburger menu); 2-col KPI grid; work item table shows Title + Status + Flags only; detail panel = full-screen takeover |
| Tablet | ≥ 768px | Sidebar icon-only (collapsed); 3-col KPI grid; table shows 4 columns |
| Desktop | ≥ 1366px | Sidebar expanded with labels; 5-col KPI strip; full table with all columns; detail panel slides in from right (~560px) |

### Typography (Lato, via Google Fonts)

| Element | Size | Weight | Token |
|---------|------|--------|-------|
| Page title ("Executive Work Cockpit") | 20px | 700 | `--font-title` |
| Work item title (table row) | 14px | 600 | `--font-subheading` |
| Status chip text | 12px | 600 | `--font-group-label` |
| Table header labels | 12px | 700 | `--font-group-label` |
| Body text (descriptions, log entries) | 14px | 400 | `--font-body` |
| Date/time values | 12px | 400 | `--font-date` |
| Button text (primary) | 14px | 700 | `--font-button` |

### Accessibility Requirements (WCAG 2.1 AA)

| Area | Implementation |
|------|---------------|
| Color contrast | All text on colored backgrounds verified ≥ 4.5:1 (normal text) or 3:1 (large text/UI components) |
| Status chips | Text label always present — no icon-only status indicators; `aria-label` on chip root |
| Aging bands | Text label alongside color; `aria-label="Aging band: Red, 62 active days"` |
| Risk flags | Text label ("BLOCKED", "DECAY", "OVERDUE HOLD") + icon; `role="img" aria-label="..."` on icon |
| Modals | Focus trapped to modal on open; restored on close; `role="dialog" aria-labelledby="modal-title"` |
| Status dropdown | `role="listbox"` on container; `role="option"` on each item; keyboard navigation (↑↓ Enter Escape) |
| Tables | `<thead>` with `scope="col"`; row actions keyboard-accessible |
| Form inputs | All `<input>` elements have associated `<label>` via `htmlFor` / `id`; required fields marked with `aria-required="true"` |
| Slide-over panel | `role="complementary"` or `role="dialog"` depending on trigger context; close button is first focusable element |

### Animation & Motion

| Interaction | Animation | Duration |
|-------------|-----------|----------|
| Slide-over panel open | Slide in from right (`translateX 100% → 0`) | 250ms ease-out |
| Quick Add Modal open | Scale + fade (`scale 0.95→1, opacity 0→1`) | 200ms ease-out |
| Mobile bottom sheet (Quick Add) | Slide up (`translateY 100% → 0`) | 300ms spring |
| Toast notification | Slide down from top, auto-dismiss after 4s | 200ms ease-out |
| Status chip transition | Color cross-fade on status change | 150ms ease |

> Respects `prefers-reduced-motion`: all animations wrapped in `@media (prefers-reduced-motion: reduce)` override — animations are disabled, state changes are instant.

---

*PLAN.md produced collaboratively by ⚡ Developer, 🎨 Designer, and 🧪 Tester.*  
*SPEC.md v1.0 is the authoritative source for requirements. PLATFORM.md v1.0 is the authoritative source for platform decisions. Any divergence between this plan and those documents must be flagged to the Architect before implementation begins.*
