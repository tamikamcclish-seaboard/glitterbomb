# PLAN.md — StarLog Time Tracking Application

> **Status:** Draft — Awaiting User Approval
> **Author:** ⚡ Developer (primary), with contributions from 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester
> **Created:** 2026-03-24
> **Project:** StarLog
> **Phase:** 4 — Plan
> **Source:** SPEC.md (Approved), PROTOTYPE.md (Approved), PLATFORM.md (Approved)

---

## 1. Architecture Overview ⚡

### System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Browser (Any Device)"]
        SPA["React SPA<br/>TypeScript + MUI + Vite"]
    end

    subgraph SWA["Azure Static Web Apps"]
        SWAAuth["SWA Built-in Auth<br/>(Entra ID Provider)"]
        StaticHost["Static File Host"]
    end

    subgraph AppSvc["Azure App Service"]
        API[".NET 8 REST API<br/>ASP.NET Core Web API"]
        SvcLayer["Service Layer"]
        RepoLayer["Repository Layer<br/>EF Core 8"]
    end

    subgraph AzFunc["Azure Functions"]
        Timer["Timer Trigger<br/>CRON: 0 0 18 * * 1<br/>(Mon 12:00 CST)"]
    end

    subgraph Data["Azure SQL Database"]
        DB[(StarLog DB<br/>Users, Projects, Tasks<br/>TimeEntries, Settings)]
    end

    subgraph External["External Services"]
        EntraID["Microsoft Entra ID<br/>(Azure AD)"]
        GraphAPI["Microsoft Graph API<br/>(Email + AD Sync)"]
    end

    subgraph Ops["Operations"]
        KV["Azure Key Vault<br/>Connection Strings<br/>Graph API Secrets"]
        AppIns["Application Insights<br/>Logging & Monitoring"]
    end

    SPA -->|"HTTPS"| SWA
    SWA -->|"/.auth/login/aad"| EntraID
    SWA -->|"X-MS-CLIENT-PRINCIPAL"| API
    StaticHost -->|"Serves"| SPA
    API --> SvcLayer --> RepoLayer --> DB
    API -->|"AD User Sync"| GraphAPI
    Timer -->|"Missing Time Check"| DB
    Timer -->|"Send Reminders"| GraphAPI
    API --> KV
    Timer --> KV
    API --> AppIns
    Timer --> AppIns
```

### Data Flow Description

1. **Authentication:** User opens StarLog → SWA redirects to `/.auth/login/aad` → Entra ID SSO → SWA sets auth cookie and injects `X-MS-CLIENT-PRINCIPAL` header on API requests.
2. **Frontend → API:** React SPA calls `/api/*` endpoints. SWA proxies requests to the linked App Service backend, forwarding the `X-MS-CLIENT-PRINCIPAL` header.
3. **API → Database:** .NET API uses EF Core to read/write Azure SQL. All queries are parameterized via EF Core — no raw SQL concatenation.
4. **API → Graph API:** On-demand AD user sync (admin-triggered) calls Microsoft Graph to pull user profiles and manager relationships.
5. **Scheduled Job:** Azure Functions timer trigger fires every Monday at 18:00 UTC (12:00 CST). It queries Azure SQL for resources missing the prior week's submission, then sends reminder emails via Microsoft Graph API to both the resource and their manager.
6. **Secrets:** Connection strings and Graph API credentials stored in Azure Key Vault. App Service and Functions access via managed identity.
7. **Observability:** Structured logging via Serilog → Application Insights. Health checks on API and Functions.

### Constraint Traceability

| Flow | Constraints |
|------|------------|
| SWA + React frontend | PC-01, PC-10, PC-11, PC-12 |
| .NET REST API on App Service | PC-02, PC-08, PC-09 |
| Azure Functions timer | PC-03 |
| Azure SQL + EF Core | PC-04 |
| SWA built-in auth (Entra ID) | PC-05 |
| Pluggable auth stub | PC-06 |
| Graph API email | PC-07 |
| Local dev 3-process stack | PC-13 |

---

## 2. Tech Stack ⚡

### Frontend

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.x | UI framework |
| TypeScript | 5.x | Type safety |
| Vite | 5.x | Build tool + dev server |
| Material UI (MUI) | 5.x | Component library (PC-10) |
| React Router | 6.x | Client-side routing |
| Recharts | 2.x | Charts (bar, trend line) |
| Axios | 1.x | HTTP client for API calls |
| @azure/static-web-apps-cli | 2.x | Local auth emulation (devDep) |

### Backend

| Technology | Version | Purpose |
|-----------|---------|---------|
| .NET | 8.0 | Runtime |
| ASP.NET Core Web API | 8.0 | REST API framework |
| Entity Framework Core | 8.0 | ORM (PC-04) |
| Microsoft.Graph SDK | 5.x | Email delivery + AD sync (PC-07) |
| FluentValidation | 11.x | Input validation |
| Serilog | 3.x | Structured logging |
| Serilog.Sinks.ApplicationInsights | — | Log sink to App Insights |
| Swashbuckle.AspNetCore | 6.9 | OpenAPI/Swagger (mandatory per dotnet-standards) |

### Azure Functions

| Technology | Version | Purpose |
|-----------|---------|---------|
| Azure Functions | v4 | Hosting runtime |
| .NET 8 (isolated worker) | 8.0 | Function code |
| Microsoft.Graph SDK | 5.x | Email delivery |

### Database

| Technology | Tier | Purpose |
|-----------|------|---------|
| Azure SQL Database | S0 (initial) | Relational persistence (PC-04) |

### Infrastructure

| Technology | Purpose |
|-----------|---------|
| Bicep | Infrastructure-as-code |
| Azure DevOps Pipelines | CI/CD |

### Testing

| Technology | Purpose |
|-----------|---------|
| Vitest | Frontend unit tests |
| React Testing Library | Component testing |
| Playwright | E2E tests |
| xUnit | Backend unit + integration tests |
| NSubstitute | .NET mocking |
| FluentAssertions | .NET assertion library |
| WebApplicationFactory | .NET integration test host |
| Istanbul | Frontend coverage |
| Coverlet | Backend coverage |

---

## 3. Data Model ⚡

### Entity Relationship Diagram

```mermaid
erDiagram
    Users {
        int Id PK
        string EntraObjectId UK
        string Email
        string DisplayName
        string ResourceType "FTE | CNTR"
        string Role "Resource | Manager | Admin"
        int ManagerId FK "nullable, self-ref"
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }

    Projects {
        int Id PK
        string Name
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }

    Tasks {
        int Id PK
        string Name
        int ProjectId FK "nullable"
        string Category "Project | PTO | INC | SR | ME | AuditSOX | TrainingConference | AIAutomation | BusinessVerticalResearch | Other"
        bool IsActive
        datetime CreatedAt
        datetime UpdatedAt
    }

    TimeEntries {
        int Id PK
        int UserId FK
        date WeekStartDate
        string Status "Draft | Submitted | Approved"
        int ApprovedById FK "nullable"
        datetime ApprovedAt "nullable"
        datetime SubmittedAt "nullable"
        decimal TotalHours "computed"
        datetime CreatedAt
        datetime UpdatedAt
    }

    TimeEntryLines {
        int Id PK
        int TimeEntryId FK
        int ProjectId FK "nullable"
        int TaskId FK
        decimal Monday
        decimal Tuesday
        decimal Wednesday
        decimal Thursday
        decimal Friday
        decimal EstimatedHours
        string Notes "nullable"
        datetime CreatedAt
        datetime UpdatedAt
    }

    UserTaskPreferences {
        int Id PK
        int UserId FK
        int ProjectId FK "nullable"
        int TaskId FK
        int UsageCount
        datetime LastUsedAt
    }

    EmailLogs {
        int Id PK
        int UserId FK
        date WeekStartDate
        datetime SentAt
        string EmailType "Reminder | ManagerNotification"
        bool Success
    }

    SystemSettings {
        int Id PK
        string Key UK
        string Value
        datetime UpdatedAt
    }

    Users ||--o{ Users : "manages"
    Users ||--o{ TimeEntries : "logs"
    Users ||--o{ TimeEntryLines : ""
    Users ||--o{ UserTaskPreferences : "prefers"
    Users ||--o{ EmailLogs : "receives"
    Users ||--o{ TimeEntries : "approves"
    Projects ||--o{ Tasks : "has"
    Projects ||--o{ TimeEntryLines : ""
    Tasks ||--o{ TimeEntryLines : ""
    TimeEntries ||--|{ TimeEntryLines : "contains"
    Tasks ||--o{ UserTaskPreferences : ""
    Projects ||--o{ UserTaskPreferences : ""
```

### Table Details

#### Users
Stores all IT resources. Populated from Active Directory via Graph API sync. Role and manager overrides managed by Admins within the application.

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| EntraObjectId | nvarchar(128) | unique, not null | Entra ID object ID |
| Email | nvarchar(256) | not null | From AD |
| DisplayName | nvarchar(256) | not null | From AD |
| ResourceType | nvarchar(10) | not null | `FTE` or `CNTR` (FR-01) |
| Role | nvarchar(20) | not null, default `Resource` | `Resource`, `Manager`, `Admin` (FR-05) |
| ManagerId | int | FK → Users.Id, nullable | Self-referencing. From AD or admin override (FR-23) |
| IsActive | bit | not null, default 1 | Soft delete |
| CreatedAt | datetime2 | not null | UTC |
| UpdatedAt | datetime2 | not null | UTC |

**Indexes:** Unique on `EntraObjectId`. Index on `ManagerId`. Index on `Role`.

#### Projects
Master list of projects that resources log time against.

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| Name | nvarchar(200) | not null | FR-17 |
| IsActive | bit | not null, default 1 | Soft delete (FR-17) |
| CreatedAt | datetime2 | not null | UTC |
| UpdatedAt | datetime2 | not null | UTC |

**Indexes:** Index on `IsActive`.

#### Tasks
Task names, either linked to a project (Category = `Project`) or standalone non-project categories (FR-02, FR-03).

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| Name | nvarchar(200) | not null | |
| ProjectId | int | FK → Projects.Id, nullable | Null for non-project tasks |
| Category | nvarchar(50) | not null | Enum: `Project`, `PTO`, `INC`, `SR`, `ME`, `AuditSOX`, `TrainingConference`, `AIAutomation`, `BusinessVerticalResearch`, `Other` |
| IsActive | bit | not null, default 1 | |
| CreatedAt | datetime2 | not null | |
| UpdatedAt | datetime2 | not null | |

**Indexes:** Index on `ProjectId`. Index on `Category`. Index on `IsActive`.

#### TimeEntries
One row per user per week. Represents the weekly time sheet header with status workflow (FR-21).

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| UserId | int | FK → Users.Id, not null | |
| WeekStartDate | date | not null | Monday of the week |
| Status | nvarchar(20) | not null, default `Draft` | `Draft`, `Submitted`, `Approved` (FR-21) |
| ApprovedById | int | FK → Users.Id, nullable | Manager who approved |
| ApprovedAt | datetime2 | nullable | When approved |
| SubmittedAt | datetime2 | nullable | When submitted |
| TotalHours | decimal(5,2) | computed | Sum of all line hours |
| CreatedAt | datetime2 | not null | |
| UpdatedAt | datetime2 | not null | |

**Indexes:** Unique on `(UserId, WeekStartDate)`. Index on `Status`. Index on `ApprovedById`.

**Business rules:**
- Draft → Submitted: User clicks Submit (FR-21)
- Submitted → Approved: Manager approves (FR-26)
- Approved entries are read-only (FR-21)
- TotalHours ≥ 45 triggers red highlight (FR-25)

#### TimeEntryLines
Individual project/task rows within a weekly time entry (FR-15).

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| TimeEntryId | int | FK → TimeEntries.Id, not null | Cascade delete |
| ProjectId | int | FK → Projects.Id, nullable | Null for non-project lines |
| TaskId | int | FK → Tasks.Id, not null | |
| Monday | decimal(4,2) | not null, default 0 | Hours for Monday |
| Tuesday | decimal(4,2) | not null, default 0 | |
| Wednesday | decimal(4,2) | not null, default 0 | |
| Thursday | decimal(4,2) | not null, default 0 | |
| Friday | decimal(4,2) | not null, default 0 | |
| EstimatedHours | decimal(5,2) | not null, default 0 | For comparison display |
| Notes | nvarchar(1000) | nullable | Free-text context (FR-22) |
| CreatedAt | datetime2 | not null | |
| UpdatedAt | datetime2 | not null | |

**Indexes:** Index on `TimeEntryId`. Index on `TaskId`. Index on `ProjectId`.

#### UserTaskPreferences
Tracks which project/task combos each user frequently uses, powering pre-population (FR-12, FR-13).

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| UserId | int | FK → Users.Id, not null | |
| ProjectId | int | FK → Projects.Id, nullable | |
| TaskId | int | FK → Tasks.Id, not null | |
| UsageCount | int | not null, default 0 | Incremented on each submission |
| LastUsedAt | datetime2 | not null | |

**Indexes:** Unique on `(UserId, ProjectId, TaskId)`. Index on `UserId`.

#### EmailLogs
Audit trail for all email notifications (UJ-06, FR-14).

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| UserId | int | FK → Users.Id, not null | Recipient |
| WeekStartDate | date | not null | Which week the reminder was for |
| SentAt | datetime2 | not null | |
| EmailType | nvarchar(30) | not null | `Reminder` or `ManagerNotification` |
| Success | bit | not null | |

**Indexes:** Index on `(UserId, WeekStartDate)`.

#### SystemSettings
Key-value store for configurable system settings (FR-08, FR-16).

| Column | Type | Constraints | Notes |
|--------|------|------------|-------|
| Id | int | PK, identity | |
| Key | nvarchar(100) | unique, not null | Setting identifier |
| Value | nvarchar(500) | not null | Setting value (JSON for complex values) |
| UpdatedAt | datetime2 | not null | |

**Seed data:**
- `StandardWorkWeekHours` = `40` (FR-25)
- `OverTimeThresholdHours` = `45` (FR-25)
- `EmailReminderEnabled` = `true` (FR-16)
- `EmailReminderCron` = `0 0 18 * * 1` (FR-14)
- `EmailReminderTemplatePath` = `templates/reminder` (FR-16)
- `DataRetentionYears` = `3` (NFR-07)

### EF Core Conventions

Per `persistence-standards/SKILL.md` and PC-04:

- **DbContext:** `StarLogDbContext` — single context for all entities
- **Migrations:** Code-first via `dotnet ef migrations add`. Applied on deploy.
- **Naming:** Table names = plural PascalCase. Column names = PascalCase. EF Core conventions handle mapping.
- **Computed columns:** `TotalHours` on `TimeEntries` computed via SQL expression
- **Soft deletes:** `IsActive` flag on Users, Projects, Tasks. Global query filter `Where(e => e.IsActive)` with explicit `IgnoreQueryFilters()` when admins need inactive records.
- **Audit columns:** `CreatedAt` and `UpdatedAt` set via `SaveChanges` override.
- **Cascade behavior:** `TimeEntryLines` cascade-delete with parent `TimeEntries`. Other FKs use `Restrict`.

---

## 4. API Design ⚡

All endpoints are REST (PC-08). Layered architecture: Controllers → Services → Repositories (PC-09).

### Base URL

- Production: `https://swa-starlog-prod.azurestaticapps.net/api`
- Local dev: `http://localhost:4280/api` (via SWA CLI proxy)

### Authentication & Authorization

All endpoints require authentication via SWA built-in auth (PC-05) unless noted. The `X-MS-CLIENT-PRINCIPAL` header is parsed by `SwaAuthHandler` middleware. Role-based authorization uses the pluggable stub provider (PC-06).

**Roles:**
- **Resource:** Own data only
- **Manager:** Own data + direct reports' data
- **Admin:** All data + system configuration

### Endpoint Reference

#### Auth

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/auth/me` | Any authenticated | Returns current user profile (from DB, enriched from `X-MS-CLIENT-PRINCIPAL`) | FR-04 |

**Response:** `{ id, email, displayName, resourceType, role, managerId, managerName }`

#### Users

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/users` | Admin: all; Manager: direct reports | List users with filtering | FR-05 |
| GET | `/api/users/{id}` | Admin, or self | Get user detail | FR-05 |
| PUT | `/api/users/{id}/role` | Admin | Update user role | FR-18 |
| PUT | `/api/users/{id}/manager` | Admin | Override manager assignment | FR-23 |
| POST | `/api/users/sync` | Admin | Trigger AD sync via Graph API | FR-23 |

**Query params for GET /api/users:** `?role={role}&resourceType={type}&managerId={id}&isActive={bool}&search={text}`

#### Projects

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/projects` | Any authenticated | List active projects | FR-17 |
| POST | `/api/projects` | Admin | Create project | FR-17 |
| PUT | `/api/projects/{id}` | Admin | Update project name | FR-17 |
| PATCH | `/api/projects/{id}/deactivate` | Admin | Soft-deactivate project | FR-17 |
| PATCH | `/api/projects/{id}/activate` | Admin | Re-activate project | FR-17 |

**GET response:** `[{ id, name, isActive, createdAt }]`
**GET query params:** `?includeInactive={bool}`

#### Tasks

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/tasks` | Any authenticated | List tasks (filterable) | FR-02, FR-03, FR-17 |
| POST | `/api/tasks` | Admin | Create task | FR-17 |
| PUT | `/api/tasks/{id}` | Admin | Update task | FR-17 |
| PATCH | `/api/tasks/{id}/deactivate` | Admin | Soft-deactivate task | FR-17 |
| PATCH | `/api/tasks/{id}/activate` | Admin | Re-activate task | FR-17 |

**GET query params:** `?category={category}&projectId={id}&includeInactive={bool}`

#### Time Entries

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/time-entries?weekStart={date}` | Resource: own; Manager: team; Admin: all | Get time entry for week | FR-15, FR-24 |
| GET | `/api/time-entries/team?weekStart={date}` | Manager, Admin | Get team entries for week | FR-19, FR-07 |
| POST | `/api/time-entries` | Resource (own) | Create or update time entry (upsert) | FR-01, FR-15 |
| POST | `/api/time-entries/{id}/submit` | Resource (own) | Submit entry: Draft → Submitted | FR-21 |
| POST | `/api/time-entries/{id}/approve` | Manager (direct reports only) | Approve entry: Submitted → Approved | FR-21, FR-26 |
| GET | `/api/time-entries/prepopulate?weekStart={date}` | Resource (own) | Get pre-populated data for a new week | FR-12, FR-13 |

**POST /api/time-entries request body:**
```json
{
  "weekStartDate": "2026-03-23",
  "lines": [
    {
      "projectId": 1,
      "taskId": 5,
      "monday": 8, "tuesday": 8, "wednesday": 4, "thursday": 0, "friday": 0,
      "estimatedHours": 20,
      "notes": "API development sprint 3"
    }
  ]
}
```

**Upsert logic:** If a `TimeEntry` exists for the user+weekStart, update it. Otherwise, create new. Only allowed when status is `Draft` or `Submitted` (not `Approved`).

**Pre-populate logic (FR-12, FR-13):**
1. Check prior week's entry for the user → if exists, return its line items as template
2. If no prior week entry, query `UserTaskPreferences` for top N most-used combos
3. Return template lines with zero hours

#### Reports

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/reports/by-resource` | Resource: own; Manager: team; Admin: all | Time grouped by resource | FR-09, FR-10 |
| GET | `/api/reports/by-project` | Resource: own; Manager: team; Admin: all | Time grouped by project | FR-09, FR-10 |
| GET | `/api/reports/utilization` | Manager, Admin | Utilization summary | FR-09 |
| GET | `/api/reports/export` | Same as report access | Export report data | FR-11 |

**Common query params for all reports:** `?startDate={date}&endDate={date}&resourceId={id}&projectId={id}&taskId={id}&weekNumber={num}&resourceType={type}&role={role}&managerId={id}`

**Export query params:** `?format={csv|xlsx|pdf}` + all report filters

**Export implementation:**
- CSV: `CsvHelper` library
- Excel: `ClosedXML` library
- PDF: `QuestPDF` library

#### Dashboard

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/dashboard/personal` | Any authenticated | Current user's dashboard data | FR-06 |
| GET | `/api/dashboard/team` | Manager, Admin | Team dashboard data | FR-07 |

**Personal response:** `{ currentWeek: { hoursLogged, estimatedHours, status }, weeklyBreakdown: [...], monthlyTrend: [...] }`

**Team response:** `{ members: [{ userId, displayName, hoursLogged, estimatedHours, status, resourceType }], summary: { totalSubmitted, totalPending, totalMissing } }`

#### Admin Settings

| Method | Endpoint | Auth | Description | Spec Ref |
|--------|----------|------|-------------|----------|
| GET | `/api/settings` | Admin | Get all system settings | FR-08 |
| PUT | `/api/settings` | Admin | Update system settings | FR-08 |
| GET | `/api/settings/email` | Admin | Get email configuration | FR-16 |
| PUT | `/api/settings/email` | Admin | Update email settings | FR-16 |

### Error Responses

All errors return a consistent JSON envelope:

```json
{
  "status": 400,
  "title": "Validation Error",
  "detail": "WeekStartDate must be a Monday.",
  "errors": { "weekStartDate": ["Must be a Monday."] }
}
```

| Status | When |
|--------|------|
| 400 | Validation failure |
| 401 | Not authenticated |
| 403 | Not authorized for this action/resource |
| 404 | Entity not found |
| 409 | Conflict (e.g., duplicate entry for same week) |
| 500 | Unhandled server error (generic message, details logged) |

### API Versioning

Initial release uses unversioned `/api/*` paths. If future breaking changes are needed, prefix with `/api/v2/*`. No speculative versioning (DC5/YAGNI).

---

## 5. Frontend Component Design 🎨 ⚡

### Project Structure

Per `react-standards/SKILL.md`:

```
src/
├── auth/
│   ├── swaAuth.ts                 # SWA auth functions (template)
│   ├── UserProvider.tsx            # User context provider (template)
│   ├── useAuthorization.ts         # Authorization hook (template)
│   ├── Authorized.tsx              # Authorization wrapper component
│   └── AuthorizationContext.tsx    # Permissions context
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx            # C1: Gradient header + sidebar + content
│   │   ├── SidebarNav.tsx          # C2: Left accordion nav
│   │   └── GradientHeader.tsx      # C3: Top gradient bar
│   ├── shared/
│   │   ├── StatusChip.tsx          # C4: Draft/Submitted/Approved pills
│   │   ├── MetricCard.tsx          # C5: Dashboard metric card
│   │   ├── FilterPanel.tsx         # C10: Collapsible filter bar
│   │   ├── DataGrid.tsx            # C11: Sortable paginated table
│   │   ├── ExportDropdown.tsx      # C12: CSV/Excel/PDF export
│   │   ├── ConfirmModal.tsx        # C13: Spring-animated confirmation
│   │   ├── ToastNotification.tsx   # C14: Slide-in notification
│   │   ├── TabBar.tsx              # C15: Horizontal tabs
│   │   ├── InlineEdit.tsx          # C16: Click-to-edit cell
│   │   ├── EmptyState.tsx          # C19: No-data placeholder
│   │   └── AddRowButton.tsx        # C20: Add time entry row
│   └── charts/
│       ├── BarChart.tsx            # C6: Hours by project/category
│       └── TrendChart.tsx          # C7: Monthly hours trend line
├── features/
│   ├── login/
│   │   └── LoginCard.tsx           # C18: SSO login card
│   ├── dashboard/
│   │   ├── PersonalDashboard.tsx   # S2: Resource dashboard page
│   │   └── TeamDashboard.tsx       # S4: Manager dashboard page
│   ├── time-entry/
│   │   ├── TimeEntryPage.tsx       # S3: Weekly time entry page
│   │   ├── WeeklyGrid.tsx          # C8: Mon–Fri hour entry grid
│   │   └── WeekNavigator.tsx       # C9: Week prev/next + date picker
│   ├── reports/
│   │   └── ReportsPage.tsx         # S5: Reports page
│   ├── admin/
│   │   ├── AdminPage.tsx           # S6: Admin panel page
│   │   ├── ProjectsTab.tsx         # Admin projects management
│   │   ├── TasksTab.tsx            # Admin tasks management
│   │   ├── UsersTab.tsx            # Admin users management
│   │   ├── ManagersTab.tsx         # Admin manager assignments
│   │   ├── EmailSettingsTab.tsx    # Admin email configuration
│   │   └── SystemSettingsTab.tsx   # Admin system settings
│   └── email-preview/
│       ├── EmailPreviewPage.tsx    # S7: Email preview page
│       └── EmailPreviewCard.tsx    # C17: Email template card
├── hooks/
│   ├── useTimeEntries.ts           # Time entry data fetching/mutation
│   ├── useDashboard.ts             # Dashboard data fetching
│   ├── useReports.ts               # Report data fetching
│   └── useProjects.ts              # Project data fetching
├── services/
│   └── apiClient.ts                # Axios instance (template)
├── types/
│   ├── user.ts                     # User, Role types
│   ├── timeEntry.ts                # TimeEntry, TimeEntryLine types
│   ├── project.ts                  # Project types
│   ├── task.ts                     # Task, Category types
│   ├── report.ts                   # Report response types
│   └── settings.ts                 # SystemSettings types
├── theme/
│   └── seaboardTheme.ts            # MUI theme with design system tokens
├── App.tsx                         # Router + auth wrapper
└── main.tsx                        # Entry point with UserProvider
```

### Component Specifications

#### App Shell Components (All Screens, Post-Login)

**C1 — AppShell** `layout/AppShell.tsx`
- Wraps all authenticated screens
- Renders: `GradientHeader` (top), `SidebarNav` (left), `<Outlet>` (content area)
- Responsive: Sidebar collapses to hamburger at ≤600px (PC-11)
- Spec: NFR-09, PROTOTYPE S2-S7

**C2 — SidebarNav** `layout/SidebarNav.tsx`
- Left accordion navigation per design system nav pattern
- Single-expand behavior: only one module open at a time
- Role-based visibility: Manager Dashboard shown to Manager/Admin; Admin Panel shown to Admin only (FR-05)
- Collapsed state: icon-only view
- Keyboard: Arrow keys for navigation, Enter to expand/collapse (WCAG)
- Design system: `--font-nav` (12-14px Semi-Bold 600)

**C3 — GradientHeader** `layout/GradientHeader.tsx`
- Gradient background: `linear-gradient(135deg, #02519B, #024080)` per premium standard
- Logo (compact), global search bar (pill-shaped, translucent bg), user avatar with ring highlight
- User dropdown: profile info, logout link (`/.auth/logout`)
- Design system: `--color-primary`, `--color-header-bg`

#### Shared Components

**C4 — StatusChip** `shared/StatusChip.tsx`
- Pill-shaped badge with semantic colors
- States: Draft (blue `#2196F3`), Submitted (orange `#FF9800`), Approved (green `#4CAF50`), Inactive (gray)
- Uses background tint + text color + border (not color alone) per WCAG (PC-12)
- `aria-label` for screen readers

**C5 — MetricCard** `shared/MetricCard.tsx`
- Elevated card with accent color bar (top edge)
- Displays: value (large number), label, progress bar or trend indicator
- Hover: lift effect (`translateY(-2px)` + elevated shadow)
- Background: `--color-card-bg` (#F3F9FF)

**C10 — FilterPanel** `shared/FilterPanel.tsx`
- Collapsible filter bar with multiple dropdowns + date range picker + Clear All
- Filters: resource, project, task, date range, week number, resource type, role, manager (FR-10)
- Results update on filter change (no separate "Apply" button for individual filters)
- Mobile: Collapses to expandable accordion

**C11 — DataGrid** `shared/DataGrid.tsx`
- Sortable table: click column header to toggle asc/desc (`aria-sort` attribute)
- Paginated with configurable page size
- Column headers as `<th scope="col">`
- Row hover state, row selection via checkbox where applicable
- Hours ≥ 45 highlighted in red with text label (FR-25, not color alone)
- Responsive: Horizontal scroll on mobile with sticky first column

**C12 — ExportDropdown** `shared/ExportDropdown.tsx`
- Dropdown button with 3 options: CSV, Excel (.xlsx), PDF (FR-11)
- Triggers API export endpoint with current filter state
- Loading indicator during export generation

**C13 — ConfirmModal** `shared/ConfirmModal.tsx`
- Spring-animated entrance (`cubic-bezier(0.34, 1.56, 0.64, 1)`)
- Backdrop blur (`backdrop-filter: blur(4px)`)
- Structured: header, body message, cancel + confirm buttons
- `<dialog>` element with `aria-modal="true"`, Escape to close
- Only one primary action button per modal

**C14 — ToastNotification** `shared/ToastNotification.tsx`
- Slide-in from top, semi-transparent
- Types: Error (red), Warning (orange), Success (green), Info (blue)
- Icon + message + dismiss button + auto-timeout (configurable)
- `aria-live="polite"` for screen reader announcement
- Always dismissible

**C15 — TabBar** `shared/TabBar.tsx`
- Horizontal tab navigation for Admin Panel
- `role="tablist"` with `role="tab"` on each tab
- Arrow keys to navigate between tabs
- Mobile: Transforms to dropdown selector at ≤600px

**C16 — InlineEdit** `shared/InlineEdit.tsx`
- Click-to-edit cell: displays value as text, click transforms to input
- Save on blur or Enter, cancel on Escape
- Validation feedback inline

**C19 — EmptyState** `shared/EmptyState.tsx`
- Muted icon + heading + helper text + optional CTA button
- Used when no data exists for the current view

**C20 — AddRowButton** `shared/AddRowButton.tsx`
- "+" button to insert a new project/task row in the weekly grid
- Below existing rows
- Opens row with empty project + task dropdowns

#### Chart Components

**C6 — BarChart** `charts/BarChart.tsx`
- Recharts horizontal bar chart
- Shows hours by project and non-project category for the current week
- Color-coded bars per project/category
- Responsive width

**C7 — TrendChart** `charts/TrendChart.tsx`
- Recharts line or bar chart for monthly hour trends
- Red threshold line at 45 hours (FR-25)
- Toggle: weekly vs. monthly view
- Click a data point → navigate to that week's time entry

#### Feature Components

**C8 — WeeklyGrid** `features/time-entry/WeeklyGrid.tsx`
- Core time entry grid: rows = project/task, columns = Mon–Fri
- Each cell: decimal input (FR-15)
- Auto-calculated daily totals (bottom) and row totals (right)
- Weekly total displayed prominently; ≥45 in red (FR-25)
- Notes expand: click icon to reveal textarea below row (FR-22)
- Pre-populated from prior week data (FR-12)
- Auto-save as Draft on cell change (debounced 1s)
- Approved status: entire grid read-only with green StatusChip

**C9 — WeekNavigator** `features/time-entry/WeekNavigator.tsx`
- Prev/Next arrows + "Week 13 · Mar 23–27, 2026" display
- Date picker for jumping to any week (FR-24, multi-week support)
- Status chip for current week's entry status

**C17 — EmailPreviewCard** `features/email-preview/EmailPreviewCard.tsx`
- Renders styled email template preview (resource email + manager email)
- Read-only (editing done in Admin Email Settings tab)
- Seaboard branding in email template

**C18 — LoginCard** `features/login/LoginCard.tsx`
- Centered card with full Seaboard logo, "StarLog Time Tracking System" title
- Single "Sign in with Microsoft" button → `/.auth/login/aad`
- No password fields (SSO only)
- Mobile: Full-width, brand imagery hidden

### Page → Component Mapping

| Screen | Page Component | Child Components |
|--------|---------------|-----------------|
| S1 Login | `LoginCard` | — |
| S2 Resource Dashboard | `PersonalDashboard` | MetricCard, BarChart, TrendChart, StatusChip |
| S3 Time Entry | `TimeEntryPage` | WeekNavigator, WeeklyGrid, StatusChip, AddRowButton, ToastNotification |
| S4 Manager Dashboard | `TeamDashboard` | FilterPanel, DataGrid, StatusChip, ExportDropdown, ConfirmModal, EmptyState |
| S5 Reports | `ReportsPage` | TabBar, FilterPanel, DataGrid, ExportDropdown |
| S6 Admin Panel | `AdminPage` | TabBar, DataGrid, InlineEdit, ConfirmModal, ToastNotification |
| S7 Email Preview | `EmailPreviewPage` | EmailPreviewCard |

### Routing

```typescript
// App.tsx routes
<Routes>
  <Route path="/login" element={<LoginCard />} />
  <Route element={<AppShell />}>
    <Route index element={<PersonalDashboard />} />
    <Route path="/time-entry" element={<TimeEntryPage />} />
    <Route path="/team" element={<Authorized roles={['Manager','Admin']}><TeamDashboard /></Authorized>} />
    <Route path="/reports" element={<ReportsPage />} />
    <Route path="/admin" element={<Authorized roles={['Admin']}><AdminPage /></Authorized>} />
    <Route path="/admin/email-preview" element={<Authorized roles={['Admin']}><EmailPreviewPage /></Authorized>} />
  </Route>
</Routes>
```

### Responsive Breakpoints 🎨

Per PC-11 and PROTOTYPE §6:

| Breakpoint | Layout Changes |
|-----------|---------------|
| ≥900px (desktop) | Full sidebar + content. DataGrids display all columns. Cards in grid layout. |
| 600–899px (tablet) | Sidebar collapsed to icons. Cards stack 2-wide. DataGrid columns reduce (secondary columns hidden). |
| <600px (mobile) | Sidebar hidden behind hamburger. Cards stack single-column. DataGrids replaced with card-per-row view. Tabs become dropdown selector. Touch targets ≥44×44px. |

### MUI Theme 🎨

Per `design-system/SKILL.md`, create `src/theme/seaboardTheme.ts`:

```typescript
import { createTheme } from '@mui/material/styles';

export const seaboardTheme = createTheme({
  palette: {
    primary: { main: '#02519B' },
    secondary: { main: '#F0682E' },
    background: {
      default: '#F6F6F6',
      paper: '#F3F9FF',
    },
    text: {
      primary: '#35353A',
      secondary: '#000000',
    },
    error: { main: '#F44336' },
    warning: { main: '#FF9800' },
    success: { main: '#4CAF50' },
    info: { main: '#2196F3' },
  },
  typography: {
    fontFamily: '"Lato", sans-serif',
    h1: { fontSize: '22px', fontWeight: 700 },
    h2: { fontSize: '18px', fontWeight: 700 },
    h3: { fontSize: '14px', fontWeight: 700 },
    body1: { fontSize: '14px', fontWeight: 400 },
    body2: { fontSize: '12px', fontWeight: 400 },
    button: { fontSize: '14px', fontWeight: 700 },
  },
  shape: { borderRadius: 8 },
});
```

---

## 6. Infrastructure 🏗️

### Bicep Module Structure

```
infra/
├── main.bicep                # Orchestrator — composes all modules
├── main.bicepparam           # Parameter file (per environment)
├── modules/
│   ├── swa.bicep             # Azure Static Web App (Standard plan)
│   ├── appservice.bicep      # App Service Plan (B1) + Web App (.NET 8)
│   ├── sql.bicep             # Azure SQL Server + Database (S0)
│   ├── functions.bicep       # Azure Functions App (Consumption plan)
│   ├── keyvault.bicep        # Key Vault for secrets
│   └── appinsights.bicep     # Application Insights + Log Analytics
├── parameters/
│   ├── dev.bicepparam
│   ├── staging.bicepparam
│   └── prod.bicepparam
└── bicepconfig.json          # Linting rules
```

### Resource Naming Convention

Per Azure CAF, environment-suffixed:

| Resource | Name Pattern | Example (prod) |
|----------|-------------|----------------|
| Resource Group | `rg-starlog-{env}` | `rg-starlog-prod` |
| Static Web App | `swa-starlog-{env}` | `swa-starlog-prod` |
| App Service Plan | `plan-starlog-{env}` | `plan-starlog-prod` |
| App Service | `app-starlog-api-{env}` | `app-starlog-api-prod` |
| SQL Server | `sql-starlog-{env}` | `sql-starlog-prod` |
| SQL Database | `sqldb-starlog-{env}` | `sqldb-starlog-prod` |
| Functions App | `func-starlog-{env}` | `func-starlog-prod` |
| Key Vault | `kv-starlog-{env}` | `kv-starlog-prod` |
| Application Insights | `appi-starlog-{env}` | `appi-starlog-prod` |
| Log Analytics Workspace | `log-starlog-{env}` | `log-starlog-prod` |

### Module Details

**swa.bicep** — Azure Static Web App
- SKU: Standard (required for linked backend + custom auth config)
- Linked backend: App Service (`app-starlog-api-{env}`)
- Build: Vite output to `dist/`
- Config: `staticwebapp.config.json` per identity-auth skill template

**appservice.bicep** — App Service + Plan
- Plan SKU: B1 (supports always-on, custom domains, deployment slots)
- Web App: .NET 8, HTTPS only, TLS 1.2 minimum
- Managed identity: System-assigned (for Key Vault, SQL access)
- App settings: Key Vault references for connection strings
- Health check endpoint: `/api/health`
- Diagnostic settings: App Insights integration

**sql.bicep** — Azure SQL Server + Database
- Server: Entra-only authentication (no SQL auth)
- Database SKU: S0 (10 DTU) — scalable to S1/S2 as needed
- Backup: 3-year point-in-time retention (NFR-07)
- Firewall: Allow Azure services; no public IP access in production
- Transparent Data Encryption: Enabled (default)
- Managed identity access: App Service and Functions identities granted `db_datareader` + `db_datawriter`

**functions.bicep** — Azure Functions
- Plan: Consumption (pay-per-execution — weekly timer is minimal cost)
- Runtime: .NET 8 isolated worker
- Managed identity: System-assigned (for Key Vault, SQL, Graph API)
- App settings: Key Vault references
- Timer trigger: CRON `0 0 18 * * 1` (PC-03)

**keyvault.bicep** — Azure Key Vault
- Secrets: SQL connection string, Graph API client secret
- Access: RBAC model (not access policies)
- App Service, Functions App managed identities granted `Key Vault Secrets User` role

**appinsights.bicep** — Application Insights
- Connected to Log Analytics Workspace
- Both App Service and Functions emit telemetry
- Retention: 90 days (operational); long-term via Log Analytics

---

## 7. Security ⚡ 🏗️

Addressing all items from `security-architecture/SKILL.md`:

| # | Principle | How Addressed | Owner |
|---|-----------|---------------|-------|
| **SC1** | Security First | Authentication scaffolded in Milestone 1 (first task). Auth is never deferred. SWA built-in auth (PC-05) eliminates client-side token management risk. All API endpoints require authentication by default. | ⚡ 🏗️ |
| **SC2** | Observability | Serilog structured logging with correlation IDs. Application Insights on API + Functions. Health check endpoint at `/api/health`. Alert rules on Function failures and 5xx error rates. | ⚡ 🏗️ |
| **SC3** | Separation of Duties | Frontend (SWA) serves static assets only — no direct DB access. API handles all business logic and data access. Functions run scheduled jobs independently. Managed identities are per-service (App Service identity ≠ Functions identity). | 🏗️ |
| **SC4** | Least Privilege | API enforces role-based access at controller level. Database connections use managed identity with `db_datareader` + `db_datawriter` (not `db_owner`). Key Vault access scoped to `Secrets User` (not `Administrator`). Resources can only access own data; Managers can only access direct reports. | ⚡ 🏗️ |
| **SC5** | Zero Trust | Every API request validated via `X-MS-CLIENT-PRINCIPAL` header (SWA auth). No implicit trust for internal calls. User context derived from identity token, never from client-supplied fields. Backend verifies user exists in DB and role matches before processing. Reference: `identity-auth/SKILL.md` SWA auth templates. | ⚡ |
| **SC6** | Ownership | See §5 Page → Component Mapping and §6 Module Details for component ownership. Each Bicep module, API controller, and React feature has a designated agent. | All |
| **SC7** | Defense in Depth | **Network:** SWA enforces HTTPS; App Service behind SWA proxy. **Identity:** Entra ID → SWA auth → role-based authorization. **Application:** Input validation (FluentValidation), parameterized queries (EF Core), CSRF not applicable (API-only, no form posts from external origins). **Data:** Azure SQL TDE encryption at rest, TLS 1.2 in transit. | ⚡ 🏗️ |
| **SC8** | Secure by Design | Auth and role middleware are the first tasks implemented. Security settings in Bicep templates by default (HTTPS-only, TLS 1.2, Entra-only SQL auth). No security features deferred to "polish" phase. | ⚡ 🏗️ |
| **SC9** | Least Exposure | Only SWA and its linked backend are publicly accessible. App Service is not directly internet-facing in production (traffic routes through SWA). SQL Server firewall: Azure services only, no public IP. Key Vault: no public access, managed identity only. API routes are explicit — no wildcard catch-alls. | 🏗️ |
| **SC10** | Identity | **IdP:** Microsoft Entra ID. **Frontend:** `/.auth/login/aad` → `/.auth/me`. **Backend:** `X-MS-CLIENT-PRINCIPAL` parsed by `SwaAuthHandler`. **Service-to-service:** Managed identity for SQL and Key Vault. **Graph API:** App registration with client credentials. Reference: `identity-auth/SKILL.md`. | ⚡ 🏗️ |
| **SC11** | Auditability | Structured logs with correlation IDs (Serilog + App Insights). Auth events logged (login success/failure). Time entry state transitions logged (Draft→Submitted→Approved) with actor identity. Email delivery logged to `EmailLogs` table. Log retention: 90 days in App Insights, 3 years in Log Analytics for compliance (NFR-07). | ⚡ 🏗️ |
| **SC12** | Fail Securely | Global exception handler returns generic 500 response — no stack traces or internal details to clients. Authorization failures return 403 with no data leakage. `DevAuthHandler` only active in Development environment — never in production. Failed Function executions retry per Azure Functions built-in retry, then alert. | ⚡ |
| **SC13** | Data Protection | Azure SQL TDE (encryption at rest) — enabled by default. HTTPS enforced for all traffic (TLS 1.2+). No PII beyond AD-sourced name and email — no SSN, no financial data. Sensitive data (connection strings, Graph secrets) in Key Vault, not in code or app settings. No sensitive data in URLs or query strings. | 🏗️ |
| **SC14** | Automation | All infrastructure provisioned via Bicep (no portal click-ops). Azure DevOps pipeline with automated build, test, and deploy gates. Snyk scanning for dependency vulnerabilities. Dependabot for package updates. 100% test pass gate before deploy. | 🏗️ |
| **SC15** | App Security | Every API endpoint has explicit auth requirement (`[Authorize]` or `[AuthorizeAction]`). Input validation via FluentValidation on all POST/PUT/PATCH bodies. All database queries via EF Core (parameterized — no string concatenation). No raw SQL. CORS managed by SWA (not manually configured). Rate limiting middleware on API (ASP.NET Core rate limiter). | ⚡ |

---

## 8. Design Principles ⚡

Addressing all items from `design-principles/SKILL.md`:

| # | Principle | How Addressed |
|---|-----------|---------------|
| **DC1** | Policy over Preference | All components governed by: `react-standards/SKILL.md`, `dotnet-standards/SKILL.md`, `design-system/SKILL.md`, `identity-auth/SKILL.md`, `persistence-standards/SKILL.md`. No ad-hoc library or pattern choices. |
| **DC2** | Build for Change | Backend settings stored in `SystemSettings` table (not hardcoded). Email template configurable by admins. Standard work week hours configurable. API designed for future extension without breaking existing endpoints. Pluggable authorization abstraction allows upgrade from stub to real RBAC provider (PC-06). Frontend Axios `apiClient` centralizes base URL configuration. |
| **DC3** | DRY | **Shared DTOs:** Request/response models shared across controllers. **Reusable React components:** StatusChip, FilterPanel, DataGrid, ExportDropdown used across multiple pages (S4, S5, S6). **Service layer:** Business logic in services, not duplicated in controllers. **Utility hooks:** `useTimeEntries`, `useDashboard`, `useReports` encapsulate data fetching. **Bicep modules:** Resource patterns reused across environments. |
| **DC4** | KISS | Layered architecture (Controllers → Services → Repositories) — no over-abstraction (PC-09). No DDD ceremony (no aggregates, domain events, bounded contexts). Simple status enum (Draft/Submitted/Approved) — not a complex state machine. Pre-population is a query pattern, not a rules engine. |
| **DC5** | YAGNI | All planned components trace directly to SPEC.md requirements (FR-01 through FR-26). No speculative features. Out-of-scope items from SPEC.md §7 are not built (no payroll, no billing, no native mobile, no PM tool integration). API versioning is not pre-built — added only when needed. |
| **DC6** | Separation of Concerns | **Presentation:** React SPA handles all UI rendering, user interactions, and client-side state. **Business Logic:** .NET Service layer handles validation, authorization checks, pre-population logic, status transitions, report aggregation. **Data Access:** EF Core Repository layer handles all database operations. Controllers are thin routers — they delegate to services and return responses. **Scheduled Jobs:** Azure Functions handle email logic independently from the API. |
| **DC7** | Encapsulation | API controllers depend on service interfaces (`ITimeEntryService`, `IUserService`), not repositories directly. Data access is behind repository interfaces. Frontend `apiClient` abstracts HTTP concerns — components don't know about Axios. MUI theme abstracts design tokens — components use theme values, not raw hex colors. |
| **DC8** | Loose Coupling | Frontend communicates with backend only via REST API contracts — no shared library. Backend services depend on interfaces (DI). Azure Functions share database but are independently deployable. React components are composable — no deep inheritance chains (composition over inheritance). SWA auth decouples identity management from application code. |
| **DC9** | Single Source of Truth | **User roles:** Stored in `Users` table, queried on each API call. Frontend permission context loaded from `/api/auth/me`. **System settings:** `SystemSettings` table is authoritative. **Requirements:** SPEC.md. **Architecture:** This PLAN.md. **Design tokens:** `seaboardTheme.ts` (one theme file). |

**DDD (DD1–DD5):** NOT APPLICABLE. PLATFORM.md §4 prescribes `DDD: No`. No aggregates, value objects, domain events, bounded contexts, or repository-per-aggregate patterns.

---

## 9. Testing Strategy 🧪

Per `testing-standards/SKILL.md`:

### Test Levels & Frameworks

| Level | Stack | Framework | Target |
|-------|-------|-----------|--------|
| Unit | Frontend | Vitest + React Testing Library | Components, hooks, utilities |
| Unit | Backend | xUnit + NSubstitute + FluentAssertions | Services, validators, controllers (isolated) |
| Integration | Backend | xUnit + WebApplicationFactory | API endpoints with test DB |
| E2E | Cross-stack | Playwright (Chromium) | Critical user journeys |

### Coverage Targets

| Scope | Target |
|-------|--------|
| Backend services (business logic) | 80%+ line coverage |
| Frontend components | 80%+ line coverage |
| API endpoints | 100% endpoint coverage (happy path + primary errors) |
| User journeys (E2E) | 7 journeys from SPEC.md §4 |

### Test Structure

```
Frontend:
  src/__tests__/              # or co-located *.test.tsx
  e2e/                        # Playwright specs

Backend:
  tests/StarLog.Api.Tests/    # Unit + integration tests
    Services/                  # Service unit tests
    Controllers/               # Controller unit tests
    Integration/               # WebApplicationFactory tests
    Validators/                # FluentValidation tests

  tests/StarLog.Functions.Tests/  # Function unit tests
```

### What Gets Tested

#### Backend Unit Tests (xUnit + NSubstitute)

| Component | Tests |
|-----------|-------|
| `TimeEntryService` | Create/update time entry, submit flow (Draft→Submitted), approve flow (Submitted→Approved), reject approve on non-direct-report, pre-populate logic, total hours calculation, 45+ hour flagging |
| `UserService` | Get current user, list users (role filtering), role update, manager assignment, AD sync mapping |
| `ProjectService` | CRUD, deactivate/activate, validation (duplicate names) |
| `TaskService` | CRUD, category filtering, project linking |
| `ReportService` | By-resource aggregation, by-project aggregation, utilization calculation, date range filtering |
| `DashboardService` | Personal dashboard data assembly, team dashboard aggregation |
| `EmailService` | Missing time detection, email content generation |
| `SettingsService` | Get/update settings, type coercion |
| Validators | All FluentValidation rules (TimeEntry, Project, Task, User, Settings) |

#### Backend Integration Tests (WebApplicationFactory)

| Category | Tests |
|----------|-------|
| Auth | 401 on unauthenticated, 403 on wrong role, correct user context from header |
| Time Entry endpoints | GET/POST/submit/approve full cycle with test DB |
| User endpoints | List with role filtering, role update, manager assign |
| Report endpoints | By-resource, by-project, utilization with filter combinations |
| Export endpoints | CSV/Excel/PDF format validation |
| Admin endpoints | Settings CRUD, projects/tasks CRUD |

#### Frontend Unit Tests (Vitest + React Testing Library)

| Component | Tests |
|-----------|-------|
| `WeeklyGrid` | Renders cells, edits hours, auto-calculates totals, red highlight at 45+, read-only when Approved |
| `WeekNavigator` | Prev/next navigation, week label display, date picker |
| `StatusChip` | Renders correct color/label for each status |
| `FilterPanel` | Filter selection, clear all, responsive collapse |
| `DataGrid` | Column sorting, pagination, row selection |
| `MetricCard` | Renders value, label, progress bar |
| `ConfirmModal` | Open/close, confirm/cancel callbacks, keyboard (Escape) |
| `ToastNotification` | Renders types, auto-dismiss, dismiss on click |
| `SidebarNav` | Role-based item visibility, accordion behavior |
| Auth hooks | `getSwaUser` mock, `useCurrentUser` context, `useAuthorization` |

#### E2E Tests (Playwright)

| Journey | Test File | SPEC Ref |
|---------|-----------|----------|
| UJ-01: Weekly Time Entry | `e2e/time-entry.spec.ts` | FR-01, FR-15, FR-21 |
| UJ-02: Dashboard View | `e2e/dashboard.spec.ts` | FR-06, FR-20 |
| UJ-03: Manager Approval | `e2e/manager-approval.spec.ts` | FR-21, FR-26 |
| UJ-04: Admin Management | `e2e/admin.spec.ts` | FR-08, FR-17, FR-18 |
| UJ-05: Report Generation | `e2e/reports.spec.ts` | FR-09, FR-10, FR-11 |
| UJ-06: Email Reminder | `e2e/email-reminder.spec.ts` | FR-14 (verify logs, not actual email) |
| UJ-07: Pre-Population | `e2e/prepopulation.spec.ts` | FR-12, FR-13 |

### Pass Gate

- **100% test pass required** before any release (T2)
- No partial pass — all tests in all levels must be green
- Full suite runs at milestone boundaries and pre-release (T6)

---

## 10. Deployment 🏗️ ⚡

### Environments

| Environment | Purpose | URL |
|-------------|---------|-----|
| `dev` | Development and testing | `swa-starlog-dev.azurestaticapps.net` |
| `staging` | Pre-production validation | `swa-starlog-staging.azurestaticapps.net` |
| `prod` | Production | `swa-starlog-prod.azurestaticapps.net` |

### CI/CD Pipeline (Azure DevOps)

```mermaid
flowchart LR
    subgraph CI["CI (on PR & merge)"]
        A[Checkout] --> B[Restore & Build]
        B --> C[Run Unit Tests]
        C --> D[Run Integration Tests]
        D --> E[Lint & Type Check]
        E --> F[Build Frontend]
        F --> G[Publish Backend]
    end

    subgraph CD_Dev["CD → Dev"]
        H[Deploy Bicep] --> I[Apply EF Migrations]
        I --> J[Deploy API to App Service]
        J --> K[Deploy Frontend to SWA]
        K --> L[Deploy Functions]
        L --> M[Run E2E Tests]
    end

    subgraph CD_Staging["CD → Staging"]
        N[Manual Approval Gate]
        N --> O[Deploy Bicep]
        O --> P[Apply EF Migrations]
        P --> Q[Deploy API]
        Q --> R[Deploy Frontend]
        R --> S[Deploy Functions]
        S --> T[Smoke Tests]
    end

    subgraph CD_Prod["CD → Prod"]
        U[Manual Approval Gate]
        U --> V[Deploy Bicep]
        V --> W[Apply EF Migrations]
        W --> X[Deploy API]
        X --> Y[Deploy Frontend]
        Y --> Z[Deploy Functions]
        Z --> AA[Health Check Validation]
    end

    CI --> CD_Dev --> CD_Staging --> CD_Prod
```

### Build Steps

| Component | Build Command | Output |
|-----------|--------------|--------|
| Frontend | `npm run build` (Vite) | `dist/` |
| Backend API | `dotnet publish -c Release` | `publish/` |
| Azure Functions | `dotnet publish -c Release` | `publish/` |
| Database | `dotnet ef migrations script` | SQL script |

### Deployment Sequence

1. **Infrastructure:** Bicep modules deploy/update Azure resources
2. **Database:** EF Core migrations applied to Azure SQL (idempotent)
3. **Backend API:** Published .NET app deployed to App Service (deployment slot swap for staging/prod)
4. **Frontend:** Built React SPA deployed to SWA
5. **Functions:** Published .NET isolated worker deployed to Functions App
6. **Validation:** Health check on API, E2E smoke test on dev, functional smoke on staging/prod

### Local Development (PC-13)

Three-process stack:

| Process | Start Command | Port | Purpose |
|---------|--------------|------|---------|
| .NET API | `dotnet run --launch-profile http` | 5296 | Backend API |
| Vite | `npm run dev` | 5173 | Frontend with HMR |
| SWA CLI | `npm run swa` | 4280 | Auth emulation + proxy |

User accesses **port 4280 only**. SWA CLI proxies frontend (5173) and API (5296).

---

## 11. Risks & Mitigations

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|------------|
| R1 | AD sync returns large user sets, causing slow API response | Medium | Medium | Paginated Graph API calls with `$top` and `$skipToken`. Incremental sync (delta queries) after initial full sync. Background sync — user sees cached data while sync runs. |
| R2 | Monday email job fails silently, resources not notified | Medium | High | Application Insights alerting on Function failures. Email delivery logged to `EmailLogs` table. Admin can check email log in Admin Panel. Failed emails retried once, then logged as failure. |
| R3 | Azure SQL cost scales beyond budget | Low | Medium | Start at S0 tier (10 DTU). Monitor DTU usage via App Insights. Scale to S1/S2 if needed. Elastic pool option if multiple databases emerge. |
| R4 | Report exports for large date ranges cause timeouts | Medium | Medium | Server-side pagination (max 10,000 rows per export). Streaming response for large CSV. Background job for very large exports with notification when ready. |
| R5 | SWA auth cookie expiration causes data loss during time entry | Low | Medium | Auto-save as Draft on every cell change (debounced). If auth expires, redirect to login; on return, load last saved Draft. |
| R6 | Pre-population logic returns stale data (deactivated projects/tasks) | Low | Low | Pre-populate query filters by `IsActive = true`. If a prior-week line references a deactivated project/task, omit it from pre-population. |
| R7 | Graph API rate limiting during bulk email send | Low | Medium | Batch email sends using Graph API batching ($batch). Respect `Retry-After` headers. Stagger sends over a window rather than all at once. |
| R8 | EF Core migration conflicts during multi-developer work | Medium | Low | Single migration branch strategy. CI validates migration compatibility before merge. Rollback scripts for each migration. |

---

## 12. Decision Log

| ADR | Decision | Rationale | Alternatives Considered |
|-----|----------|-----------|------------------------|
| **ADR-001** | SWA built-in auth over MSAL | Simpler — zero client-side auth libraries. Organization standard per `identity-auth/SKILL.md`. Eliminates token management complexity. SWA handles login/logout/token refresh. | MSAL.js (rejected: adds client-side complexity, token interceptors, and is banned per identity-auth skill) |
| **ADR-002** | Azure SQL Database over CosmosDB | Relational data model (users, projects, tasks, time entries with foreign keys). EF Core is the prescribed ORM (PC-04). ACID transactions for status workflow. Strong query support for reporting with joins and aggregation. | CosmosDB (rejected: document store doesn't fit relational schema; no EF Core support; partition key design awkward for this workload) |
| **ADR-003** | Azure Functions (timer) over Hangfire or background service | Serverless — no always-on cost for a once-per-week job. Timer trigger is first-class in Azure Functions. Independent deployment from the API. | Hangfire (rejected: requires always-on App Service, adds hosting complexity). ASP.NET BackgroundService (rejected: couples job lifecycle to API, requires always-on). |
| **ADR-004** | Recharts over Chart.js | Better React integration — components are React components, not canvas refs. Full TypeScript support. Responsive by default. Simpler API for bar and line charts needed in dashboard. | Chart.js (rejected: requires wrapper library for React, canvas-based rendering less accessible). D3 (rejected: too low-level for the chart types needed). |
| **ADR-005** | MUI (Material UI) over custom components | Matches Seaboard Foods design system requirement for Material UI icons and components (PC-10, `design-system/SKILL.md`). Comprehensive component library reduces development effort. Customizable via theming. Strong accessibility support. | Custom CSS/components (rejected: reinvents the wheel, slower velocity, harder to maintain consistency). Tailwind (rejected: utility-first approach doesn't align with MUI-based design system). |
| **ADR-006** | FluentValidation over DataAnnotations | More flexible — supports complex validation rules, conditional logic, and custom messages. Fully testable in isolation. Keeps validation logic out of model classes. | DataAnnotations (rejected: limited for complex rules, harder to test independently, couples validation to model definition). |
| **ADR-007** | CsvHelper + ClosedXML + QuestPDF for exports | Mature, focused libraries for each export format (FR-11). CsvHelper handles CSV edge cases (escaping, encoding). ClosedXML creates .xlsx without Excel dependency. QuestPDF generates PDF with layout control. | EPPlus (rejected: licensing changed to commercial). iTextSharp (rejected: AGPL license). Single library for all formats (none exists with comparable quality). |
| **ADR-008** | Serilog over built-in ILogger | Structured logging with rich sinks (App Insights, console, file). Correlation ID enrichment. Consistent format across API and Functions. | Built-in ILogger (rejected: lacks structured logging enrichment and sink flexibility out of box). NLog (rejected: Serilog is the organization default). |

---

## Appendix A: Requirement Traceability

| Spec Requirement | PLAN.md Section(s) | Component(s) |
|-----------------|--------------------|--------------:|
| FR-01 (time entry form fields) | §3 TimeEntryLines, §4 Time Entries API, §5 WeeklyGrid | TimeEntryLines, WeeklyGrid (C8) |
| FR-02 (non-project categories) | §3 Tasks table (Category enum) | Tasks, WeeklyGrid (C8) |
| FR-03 (project task field) | §3 Tasks table (ProjectId FK) | Tasks, WeeklyGrid (C8) |
| FR-04 (Entra ID auth) | §1 Architecture, §7 SC5/SC10 | SWA Auth, SwaAuthHandler |
| FR-05 (RBAC: 3 roles) | §3 Users table (Role), §4 Auth, §7 SC4 | Users, Authorization middleware |
| FR-06 (personal dashboard) | §4 Dashboard API, §5 PersonalDashboard | PersonalDashboard, MetricCard (C5), BarChart (C6), TrendChart (C7) |
| FR-07 (manager dashboard) | §4 Dashboard API, §5 TeamDashboard | TeamDashboard, DataGrid (C11), FilterPanel (C10) |
| FR-08 (admin panel) | §4 Admin Settings API, §5 AdminPage | AdminPage, TabBar (C15), InlineEdit (C16) |
| FR-09 (sortable reports) | §4 Reports API, §5 ReportsPage | ReportsPage, DataGrid (C11) |
| FR-10 (report filters) | §4 Reports API (query params), §5 FilterPanel | FilterPanel (C10), DataGrid (C11) |
| FR-11 (export CSV/Excel/PDF) | §4 Reports export API, ADR-007 | ExportDropdown (C12) |
| FR-12 (pre-populate from prior week) | §3 UserTaskPreferences, §4 Prepopulate API | TimeEntryService, WeeklyGrid (C8) |
| FR-13 (persistent memory) | §3 UserTaskPreferences table | UserTaskPreferences, TimeEntryService |
| FR-14 (Monday email reminder) | §1 Architecture (Functions), §3 EmailLogs, §6 Functions | Azure Functions timer, EmailService, Graph SDK |
| FR-15 (week view Mon–Fri) | §3 TimeEntryLines, §5 WeeklyGrid | WeeklyGrid (C8) |
| FR-16 (email settings) | §3 SystemSettings, §4 Admin Settings API | AdminPage (EmailSettingsTab) |
| FR-17 (manage projects/tasks) | §4 Projects/Tasks API, §5 AdminPage | ProjectsTab, TasksTab |
| FR-18 (role assignment) | §4 Users API, §5 AdminPage (UsersTab) | UsersTab |
| FR-19 (manager view reports) | §4 Time Entries team API | TeamDashboard, DataGrid (C11) |
| FR-20 (dashboard charts) | §5 BarChart, TrendChart | BarChart (C6), TrendChart (C7) |
| FR-21 (status workflow) | §3 TimeEntries (Status), §4 submit/approve API | TimeEntryService, StatusChip (C4) |
| FR-22 (notes field) | §3 TimeEntryLines (Notes), §5 WeeklyGrid | WeeklyGrid (C8) |
| FR-23 (AD manager relationships) | §3 Users (ManagerId), §4 Users sync/manager API | UserService, Graph SDK |
| FR-24 (multi-week entry) | §5 WeekNavigator | WeekNavigator (C9) |
| FR-25 (40hr standard, 45+ red) | §3 SystemSettings (seed), §5 WeeklyGrid/DataGrid | WeeklyGrid (C8), DataGrid (C11), TrendChart (C7) |
| FR-26 (manager approval) | §4 approve API, §5 TeamDashboard | TeamDashboard, ConfirmModal (C13) |
| NFR-01 (2s page loads) | §2 Tech Stack (Vite, code splitting), §8 DC4 | Performance optimization |
| NFR-02 (200 concurrent users) | §6 Infrastructure (S0 DB, B1 App Service) | Azure resource sizing |
| NFR-03 (WCAG 2.1 AA) | §5 Component specs (ARIA, keyboard), §7 SC7 | All components |
| NFR-04 (responsive) | §5 Responsive Breakpoints | All components |
| NFR-05 (Entra ID) | §1 Architecture, §7 SC10 | SWA Auth |
| NFR-06 (HTTPS/TLS 1.2) | §6 Infrastructure (HTTPS-only), §7 SC13 | Bicep config |
| NFR-07 (3-year retention) | §6 SQL backup (3yr), §3 SystemSettings | SQL backup policy |
| NFR-08 (Graph API email) | §2 Tech Stack (Graph SDK), ADR-003 | EmailService |
| NFR-09 (modern UI) | §5 MUI Theme, §5 Component Specs, Design System | seaboardTheme.ts |

---

## Appendix B: Open Design Questions (from PROTOTYPE.md §7)

These questions from PROTOTYPE.md must be resolved before implementation begins. Proposed resolutions:

| # | Question | Proposed Resolution | Rationale |
|---|----------|-------------------|-----------|
| DQ-01 | Dashboard trend chart lookback period | **B) Rolling 6 months** with user-selectable override (weekly/monthly toggle from S2) | 6 months provides meaningful trend data without overwhelming the chart. The toggle in S2 already handles weekly vs. monthly. |
| DQ-02 | Manager batch approval: checkbox vs. select-all | **C) Both** — individual checkboxes per row + "Select all visible" checkbox in header | Maximum flexibility. Large teams need select-all; targeted approval needs checkboxes. Low implementation cost. |
| DQ-03 | Email template editor: rich text vs. plain text | **A) Plain text only** for v1 | YAGNI (DC5). Rich text/HTML editor adds significant complexity for limited v1 benefit. Admin configures text content; email HTML wrapper is fixed. Revisit in v2 if needed. |
| DQ-04 | Logo assets | **Pending**: Need SVG/PNG from brand team | Blocks login screen and header implementation. Use placeholder until asset is received. |
| DQ-05 | Non-project categories expandable? | **A) Fixed list** for v1 | SPEC.md §5 FR-02 defines 9 categories. Admin-configurable categories add schema complexity. Fixed list is sufficient for v1 per YAGNI (DC5). |

---

*End of PLAN.md*
