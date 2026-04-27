# Executive Work Cockpit

A premium executive dashboard for tracking delegated work items, monitoring delegation health, and managing status transitions with a full timing engine.

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| [.NET SDK](https://dotnet.microsoft.com/download) | 8.0 LTS | Backend API |
| [Node.js](https://nodejs.org/) | 20+ | Frontend build |
| [SQL Server LocalDB](https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/sql-server-express-localdb) | Any | Dev database (included with VS 2022) |
| [Azure Static Web Apps CLI](https://github.com/Azure/static-web-apps-cli) | Latest | Auth proxy for local dev |

Install the SWA CLI globally:
```bash
npm install -g @azure/static-web-apps-cli
```

---

## Local Development Setup

The local stack requires **three processes** running simultaneously.

### Process 1 — .NET Backend API
```powershell
cd source/mission-control/backend/WorkCockpit.Api
dotnet run
# API starts at http://localhost:5282
# Swagger UI: http://localhost:5282/swagger
```

The API automatically seeds 15 work items on first startup in Development mode.

### Process 2 — React Frontend (Vite)
```powershell
cd source/mission-control/frontend
npm install
npm run dev
# Frontend starts at http://localhost:5173
```

### Process 3 — SWA CLI Auth Proxy
```powershell
cd source/mission-control/frontend
swa start http://localhost:5173 --api-devserver-url http://localhost:5282
# Authenticated app available at http://localhost:4280
```

> **Use PowerShell** for all three processes — the SWA CLI is not available in Command Prompt by default.

> Always access the app via `http://localhost:4280` (the SWA proxy), not directly on port 5173. The SWA proxy injects the `X-MS-CLIENT-PRINCIPAL` auth header required by the API.

---

## Configuration

### `appsettings.Development.json` (backend)
```json
{
  "ConnectionStrings": {
    "Default": "Server=(localdb)\\mssqllocaldb;Database=WorkCockpit;Trusted_Connection=True;"
  },
  "SwaOrigin": "http://localhost:4280",
  "Logging": {
    "LogLevel": {
      "Default": "Information"
    }
  }
}
```

### `staticwebapp.config.json` (frontend root)
Configures the SWA CLI to:
- Enforce AAD authentication on all routes
- Proxy `/api/*` to the .NET backend at `http://localhost:5282`

> **Note:** The `auth.identityProviders` block has been removed from this file. The SWA emulator uses its built-in mock login for local development — no AAD app registration or env vars are needed.
>
> When the mock login form appears, set **Username** to any value and add `executive` to the **Roles** field. Role casing is normalised automatically by the backend (`executive` → `Executive`).

---

## Database Seeding

The database seeds automatically on startup in Development when the `WorkItems` table is empty. The seed data includes 15 representative work items covering all statuses, risk scenarios, and aging bands per the SPEC.

To re-seed: delete the LocalDB database and restart the API.
```powershell
# Drop and recreate the database
dotnet ef database drop --project WorkCockpit.Api
dotnet ef database update --project WorkCockpit.Api
# Restart the API — seeder runs automatically
```

---

## API Endpoints

**Base URL:** `/api`  
**Auth:** All endpoints (except `/health`) require `X-MS-CLIENT-PRINCIPAL` header (injected by SWA).

| Method | Endpoint | Required Role | Description |
|--------|----------|---------------|-------------|
| `GET` | `/health` | None | Liveness probe — returns `{ "status": "ok" }` |
| `GET` | `/me` | Any | Returns current user (`userId`, `displayName`, `roles`) |
| `GET` | `/work-items` | Any | List items. Query params: `status`, `priority`, `flag`, `assigneeId`, `search`, `sort` |
| `POST` | `/work-items` | Executive, Delegate | Create a new work item. Returns 201 + created item |
| `GET` | `/work-items/{id:guid}` | Any | Get single item with full update log and computed aging fields |
| `PUT` | `/work-items/{id:guid}` | Executive, Delegate | Update editable fields. Generates `FieldEdit` log entry |
| `DELETE` | `/work-items/{id:guid}` | Executive | Soft delete (retained for data integrity; use Cancel transition from UI) |
| `POST` | `/work-items/{id:guid}/transitions` | Executive, Delegate | Transition status via state machine |
| `POST` | `/work-items/{id:guid}/updates` | Executive, Delegate | Append an update log entry |
| `POST` | `/work-items/{id:guid}/nudge` | Executive | Send a delegation nudge notification |
| `GET` | `/settings` | Any | Get global settings (hold threshold, default cadence) |
| `PUT` | `/settings` | Executive | Update global settings |

### Example — Create Work Item
```json
POST /api/work-items
{
  "title": "Q3 Budget Review",
  "priority": "High",
  "source": "CFO",
  "description": "Review and approve Q3 department budgets",
  "assigneeId": "user-guid",
  "assigneeName": "Jane Smith",
  "expectedCadenceDays": 7
}
```

### Example — Transition Status
```json
POST /api/work-items/{id}/transitions
{
  "toStatus": "On Hold",
  "holdReason": "Waiting for CFO sign-off on budget allocation"
}
```

### Example — Log Update
```json
POST /api/work-items/{id}/updates
{
  "entryText": "Met with CFO — approval expected by end of week"
}
```

---

## Role Permissions Matrix

| Action | Executive | Delegate | Viewer |
|--------|-----------|----------|--------|
| View all work items | ✅ | ✅ | ✅ |
| View item detail | ✅ | ✅ | ✅ |
| Create work item | ✅ | ✅ | — |
| Edit work item fields | ✅ | ✅ (own) | — |
| Transition status | ✅ | ✅ (own) | — |
| Log update | ✅ | ✅ (own) | — |
| Cancel work item | ✅ | — | — |
| Nudge delegate | ✅ | — | — |
| Edit settings | ✅ | — | — |

Roles are assigned in Azure Entra ID and surfaced via the SWA `X-MS-CLIENT-PRINCIPAL` header.

---

## State Machine

Valid status transitions:

| From | Allowed Next States |
|------|---------------------|
| New | Active, Cancelled |
| Active | Waiting, Delegated, Blocked, On Hold, Completed, Cancelled |
| Waiting | Active, Blocked, On Hold, Cancelled |
| Delegated | Active, Blocked, On Hold, Completed, Cancelled |
| Blocked | Active, Waiting, On Hold, Cancelled |
| On Hold | Active, Waiting, Delegated, Blocked, Cancelled |
| Completed | — (terminal) |
| Cancelled | — (terminal) |

Transitioning to `On Hold` requires a `holdReason` of 10–500 characters.

---

## Database Schema

### WorkItem
Core entity. Soft-deleted via `IsDeleted` flag. Global query filter excludes deleted items from all queries.

| Column | Type | Notes |
|--------|------|-------|
| Id | Guid | PK |
| Title | nvarchar(200) | Required |
| Status | nvarchar(50) | Enum string |
| Priority | nvarchar(50) | Low / Medium / High / Critical |
| Source | nvarchar(200) | Origin of the request |
| Description | nvarchar(4000) | |
| AssigneeId | nvarchar(200) | Optional — userId of delegate |
| AssigneeName | nvarchar(200) | |
| ExpectedCadenceDays | int | For delegation decay calculation |
| HoldCycleCount | int | Incremented on each On Hold transition |
| CreatedAt | datetime2 | UTC |
| LastUpdateLoggedAt | datetime2 | UTC — reset on each log entry |
| IsDeleted | bit | Soft delete flag |

### TimeInStatusRecord
Source of truth for the timing engine. Each status segment = one row.

| Column | Type | Notes |
|--------|------|-------|
| Id | Guid | PK |
| WorkItemId | Guid | FK |
| Status | nvarchar(50) | Status during this segment |
| StartedAt | datetime2 | UTC |
| EndedAt | datetime2? | Null = current active segment |
| DurationMinutes | int? | Computed on EndedAt |

### StatusHistory
One row per transition, for the resume-from-hold flow and audit trail.

### UpdateLogEntry
Append-only. Types: `UserUpdate`, `StatusChange`, `FieldEdit`, `HoldResumed`, `SystemNote`, `NudgeSent`.

### Settings
Singleton row (Id = 1). `HoldThresholdDays` (default 14), `DefaultCadenceDays` (default 7).

---

## Running Tests

### Backend (.NET)
```powershell
cd source/mission-control/backend
dotnet test
# 136 tests — all pass
```

### Frontend (Vitest)
```powershell
cd source/mission-control/frontend
npm test
# 34 tests — all pass
```

### E2E (Playwright)
```powershell
cd source/mission-control/frontend
# Requires all 3 processes running (see Local Development Setup above)
npx playwright test
```

### Performance
```powershell
cd source/mission-control/frontend
npx playwright test e2e/performance.spec.ts
# NFR-04: GET /api/work-items p95 < 2000ms
# NFR-05: POST /transitions p95 < 500ms
```

---

## Security

See [AUDIT.md](AUDIT.md) for the full OWASP Top 10 review and Snyk dependency scan results.

**Summary:** 0 critical, 0 high findings. Release approved.

---

## Project Artifacts

| File | Description |
|------|-------------|
| [SPEC.md](SPEC.md) | Business requirements and user stories |
| [PROTOTYPE.md](PROTOTYPE.md) | UX wireframes and design decisions |
| [PLATFORM.md](PLATFORM.md) | Technology platform classification |
| [PLAN.md](PLAN.md) | Technical architecture and implementation plan |
| [TASKS.md](TASKS.md) | Full task breakdown (52 tasks, all complete) |
| [AUDIT.md](AUDIT.md) | OWASP + Snyk security audit results |
