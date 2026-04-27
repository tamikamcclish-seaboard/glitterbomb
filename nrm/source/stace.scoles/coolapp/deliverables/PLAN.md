# Task Tracker — Architecture Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Contributors:** ⚡ Developer, 🏗️ Platform Engineer, 🧪 Tester
> **Date:** 2026-03-26
> **Approved by:** Pending

---

## Architecture Overview

```
Browser → Azure SWA (React) → App Service (Express API) → MySQL
                ↓                        ↓
        SWA built-in auth      EasyAuth (Entra ID JWT)
```

The system is a three-tier web application. The React frontend is hosted on Azure Static Web Apps, which handles authentication via SWA built-in auth (`/.auth/login/aad`). All API requests are proxied through SWA to an Express backend running on Azure App Service (Linux). The backend validates identity via EasyAuth's `X-MS-CLIENT-PRINCIPAL` header and persists data to a MySQL Flexible Server. All communication is over HTTPS. The frontend never communicates directly with the database.

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend | React + TypeScript | React 18.x, Vite 5.x | Default pro-code frontend per platform matrix (C1) |
| UI Library | MUI (Material UI) v5 | 5.x | Design system specifies MUI components, Material Icons (C9) |
| Backend | Node.js + Express + TypeScript | Node 20 LTS, Express 4.x | User-specified in approved SPEC (C2) |
| Database | MySQL | 8.x (Flexible Server) | Departmental tier per Architect override (C3) |
| MySQL Driver | mysql2 | latest | Lightweight MySQL driver with promise support, parameterized queries |
| Hosting (FE) | Azure Static Web Apps | Free tier | Default for React apps |
| Hosting (BE) | Azure App Service (Linux) | B1 | Backend API hosting |
| Auth | Entra ID | — | SWA built-in auth + EasyAuth (C4) |
| CI/CD | Azure DevOps Pipelines | — | Standard enterprise CI/CD |

---

## Component Design

### Component 1 — Frontend (React SWA)

**Owner:** ⚡ Developer

#### Structure

```
source/task-tracker/frontend/
├── public/
│   └── staticwebapp.config.json
├── src/
│   ├── auth/
│   │   ├── swaAuth.ts              # SWA /.auth/me client
│   │   └── UserProvider.tsx         # React context for current user
│   ├── components/
│   │   ├── Dashboard.tsx            # Main landing page (F2, F15, F16)
│   │   ├── TaskCard.tsx             # Task card in list (F2, F9)
│   │   ├── TaskDetailModal.tsx      # Edit task modal (F3, F5, F6, F7)
│   │   ├── CreateTaskModal.tsx      # New task modal (F1, F8, F10)
│   │   ├── DeleteConfirmDialog.tsx  # Delete confirmation (F4)
│   │   ├── FilterBar.tsx            # Search + filters + sort (F12, F13, F14)
│   │   ├── SummaryCards.tsx         # Summary count cards (F15)
│   │   ├── StatusBadge.tsx          # Status pill chip (F5)
│   │   ├── PriorityBadge.tsx        # Priority pill chip (F8)
│   │   ├── Toast.tsx                # Toast notification
│   │   └── Layout.tsx               # App shell with header
│   ├── hooks/
│   │   ├── useTasks.ts              # Task CRUD operations
│   │   └── useAuth.ts              # Auth state from SWA (wraps UserProvider)
│   ├── services/
│   │   └── api.ts                   # HTTP client for backend API
│   ├── types/
│   │   └── task.ts                  # TypeScript interfaces
│   ├── theme/
│   │   └── theme.ts                 # MUI theme with Seaboard design tokens
│   ├── App.tsx
│   └── main.tsx
├── staticwebapp.config.json
├── package.json
├── tsconfig.json
└── vite.config.ts
```

#### Key Patterns

- **Functional components with hooks** — no class components. State managed via React hooks (`useState`, `useEffect`) and context (`UserProvider`).
- **MUI themed with Seaboard design tokens** — Lato font, Primary Blue `#02519B`, Accent Orange `#F0682E`, Material Icons. Theme applied via `ThemeProvider` in `App.tsx`.
- **SWA built-in auth** — `/.auth/me` endpoint provides user identity. `UserProvider` wraps the app; unauthenticated users redirect to `/.auth/login/aad`. No MSAL libraries (C4).
- **`api.ts` service** — centralized HTTP client using `fetch`. All calls target `/api/tasks` endpoints. No auth interceptors — SWA cookie-based auth flows automatically.
- **Error boundaries** — wrap major sections to catch rendering errors gracefully.
- **Accessibility** — semantic HTML, ARIA labels, keyboard navigation, color + icon/text for status indicators (NF3, WCAG 2.1 AA).
- **`staticwebapp.config.json`** — routes enforce authenticated access (`/*` requires `authenticated` role), API routes excluded from navigation fallback, 401 redirects to Entra ID login.

#### SPEC Traceability

| Component | Requirements Covered |
|-----------|---------------------|
| Dashboard.tsx | F2, F15, F16 |
| TaskCard.tsx | F2, F9 (overdue highlighting) |
| CreateTaskModal.tsx | F1, F8, F10 |
| TaskDetailModal.tsx | F3, F5, F6, F7, F11 |
| DeleteConfirmDialog.tsx | F4 |
| FilterBar.tsx | F12, F13, F14 |
| SummaryCards.tsx | F15 |
| StatusBadge.tsx | F5 |
| PriorityBadge.tsx | F8 |
| UserProvider.tsx | NF2 |

---

### Component 2 — Backend API (Express)

**Owner:** ⚡ Developer

#### Structure

```
source/task-tracker/backend/
├── src/
│   ├── routes/
│   │   ├── tasks.ts                 # Task CRUD routes
│   │   └── users.ts                 # User list route
│   ├── services/
│   │   └── taskService.ts           # Business logic (status transitions, validation)
│   ├── repositories/
│   │   └── taskRepository.ts        # MySQL queries (parameterized)
│   ├── middleware/
│   │   ├── auth.ts                  # EasyAuth header parsing + validation
│   │   └── errorHandler.ts          # Centralized error handling
│   ├── types/
│   │   └── task.ts                  # TypeScript interfaces
│   ├── db/
│   │   ├── connection.ts            # MySQL connection pool
│   │   └── migrate.ts               # Schema migration runner
│   ├── app.ts                       # Express app setup
│   └── server.ts                    # HTTP server entry point
├── migrations/
│   └── 001_create_tasks.sql         # Initial schema
├── package.json
├── tsconfig.json
└── .env.example
```

#### REST API Endpoints

| Method | Path | Description | SPEC Ref |
|--------|------|-------------|----------|
| GET | `/api/tasks` | List all tasks (query params for filter/search/sort) | F2, F12, F13, F14 |
| GET | `/api/tasks/summary` | Dashboard counts (total, by-status, overdue) | F15 |
| GET | `/api/tasks/:id` | Get single task | UJ2 |
| POST | `/api/tasks` | Create a task | F1, F5, F8, F17, F18 |
| PUT | `/api/tasks/:id` | Update a task (all fields) | F3, F6, F7, F11 |
| PATCH | `/api/tasks/:id/status` | Change status (enforced transitions) | F5, F6, F7 |
| DELETE | `/api/tasks/:id` | Delete a task | F4 |
| GET | `/api/users` | List assignable users (hardcoded 3-user list) | F10 |
| GET | `/api/health` | Health check (returns 200 OK) | Observability |

#### Key Patterns

- **Controller → Service → Repository** layered architecture (C6). Routes handle HTTP concerns, services handle business logic, repositories handle data access.
- **Parameterized queries only** — NO string concatenation in SQL. All queries use `mysql2` prepared statements (SC15).
- **Input validation at route level** — title required (max 200), description max 2000, priority must be High/Medium/Low, due_date must be valid date or null.
- **Status transition validation in service layer** — enforces To Do → In Progress, In Progress → Done, In Progress → To Do, Done → In Progress. All others rejected with 400.
- **EasyAuth middleware** — extracts user identity from `X-MS-CLIENT-PRINCIPAL` header (Base64-encoded JSON). Rejects requests without valid identity with 401 (SC5).
- **Centralized error handler** — catches all errors, returns structured JSON `{ error: string, code: number }`. Never leaks stack traces or internal details to the client (SC12).
- **Structured JSON logging** — request method, path, status code, duration. Sensitive data never logged.
- **MySQL connection pool** — pool size of 5 connections (sufficient for 3 users). Connection string from environment variables.
- **Health endpoint** — `GET /api/health` returns `{ status: "ok" }` for App Service health probes.

#### SPEC Traceability

| Endpoint | Requirements Covered |
|----------|---------------------|
| POST /api/tasks | F1, F5, F8, F17, F18 |
| GET /api/tasks | F2, F12, F13, F14 |
| PUT /api/tasks/:id | F3, F6, F7, F9, F10, F11 |
| DELETE /api/tasks/:id | F4 |
| PATCH /api/tasks/:id/status | F5, F6, F7 |
| GET /api/tasks/summary | F15 |
| GET /api/users | F10 |

---

### Component 3 — Infrastructure (Bicep)

**Owner:** 🏗️ Platform Engineer

#### Structure

```
source/task-tracker/infra/
├── main.bicep                # Orchestrator
├── modules/
│   ├── swa.bicep             # Static Web App
│   ├── appservice.bicep      # App Service + Plan
│   └── mysql.bicep           # MySQL Flexible Server
└── parameters/
    └── dev.bicepparam        # Dev environment params
```

#### Resources

| Resource | Type | SKU | Purpose |
|----------|------|-----|---------|
| `swa-tasktracker-dev` | Static Web App | Free | React frontend hosting |
| `plan-tasktracker-dev` | App Service Plan | B1 Linux | Backend compute |
| `app-tasktracker-api-dev` | App Service | B1 | Express API hosting |
| `mysql-tasktracker-dev` | MySQL Flexible Server | Burstable B1ms | Task data persistence |

#### Configuration

| Setting | Location | Value |
|---------|----------|-------|
| `MYSQL_HOST` | App Service App Settings | MySQL server hostname |
| `MYSQL_DATABASE` | App Service App Settings | `tasktracker` |
| `MYSQL_USER` | App Service App Settings | MySQL admin username |
| `MYSQL_PASSWORD` | App Service App Settings | MySQL admin password (Key Vault reference preferred) |
| `MYSQL_SSL` | App Service App Settings | `true` |
| `NODE_ENV` | App Service App Settings | `production` |

#### Bicep Patterns

- **Modular composition** — `main.bicep` orchestrates, individual modules define resources. Each module exposes outputs consumed by dependents.
- **Environment parameterization** — `.bicepparam` files per environment. No hardcoded values in modules.
- **HTTPS enforced** — `httpsOnly: true` on App Service. SWA enforces TLS by default.
- **EasyAuth configured** — App Service auth settings point to Entra ID app registration.
- **Diagnostic settings** — App Service logs and MySQL slow query logs enabled.
- **SWA linked backend** — SWA configured to proxy `/api/*` to the App Service backend.

---

## Design Principles

| # | Principle | How This Plan Addresses It |
|---|-----------|---------------------------|
| DC1 | Policy over Preference | All components governed by PLATFORM.md constraints (C1–C9). Frontend follows react-standards and design-system skills. Backend follows node-standards skill. Infrastructure follows azure-standards skill. No deviations from prescribed patterns. |
| DC2 | Build for Change | Environment-specific configuration via App Service App Settings and `.env` files — no hardcoded connection strings or URLs. API endpoints use versioned-compatible paths (`/api/tasks`). Theme tokens centralized in `theme.ts` — design changes propagate from one file. MySQL connection string injected via environment variable. |
| DC3 | DRY | Shared TypeScript interfaces in `types/task.ts` define the `Task` type used by both frontend and backend (same structure, separate files to avoid cross-project imports). Seaboard design tokens centralized in `theme.ts`. MUI components reused across all modals and forms. `api.ts` is the single HTTP client — no duplicate fetch logic in components. |
| DC4 | KISS | Simple layered architecture: Controller → Service → Repository. No DDD, no aggregates, no event sourcing, no microservices. Single database table. Three-user app built for three users — no speculative scaling infrastructure. MUI provides ready-made components — no custom design system implementation. |
| DC5 | YAGNI | Every component traces to a SPEC.md functional requirement (see traceability tables above). No admin panel (Out of Scope). No notification system (Out of Scope). No role-based access control (Out of Scope — 3 trusted users with equal permissions). No audit trail (Out of Scope). No comments/threads (Out of Scope). |
| DC6 | Separation of Concerns | **Presentation:** React components handle rendering and user interaction only. **Logic:** Express services handle validation, status transitions, and business rules. **Data:** Repository layer handles all MySQL queries. Frontend never touches the database. Backend never renders HTML. Each layer has a single responsibility. |
| DC7 | Encapsulation | Repository abstracts all database access — services call `taskRepository.findAll()`, not raw SQL. Service layer abstracts business rules — routes call `taskService.updateStatus()`, not inline validation. `api.ts` abstracts HTTP concerns — components call `api.getTasks()`, not `fetch()`. EasyAuth middleware abstracts identity extraction — routes receive a typed `user` object. |
| DC8 | Loose Coupling | Frontend knows only API URLs (`/api/tasks`) — no knowledge of Express or MySQL. Backend knows only the MySQL connection string — no knowledge of React or SWA. Each tier deployable independently: frontend via SWA deploy, backend via App Service deploy, database via migration script. Interface contracts defined by REST API schema and TypeScript types. |
| DC9 | Single Source of Truth | **Task state:** MySQL `tasks` table is the sole authority. No client-side caching of mutable state beyond the current render cycle. **User identity:** Entra ID is the sole authority — user list derived from authenticated principals. **Configuration:** Environment variables via App Service App Settings (production) or `.env` (local). **Design tokens:** `theme.ts` is the single source for all color, typography, and spacing values. |

---

## Data Model

### `tasks` Table

```sql
CREATE TABLE tasks (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200)    NOT NULL,
  description TEXT,
  priority    ENUM('High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  status      ENUM('To Do', 'In Progress', 'Done') NOT NULL DEFAULT 'To Do',
  assignee    VARCHAR(100),
  due_date    DATE,
  created_by  VARCHAR(100)    NOT NULL,
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status   (status),
  INDEX idx_assignee (assignee),
  INDEX idx_priority (priority),
  INDEX idx_due_date (due_date)
);
```

### Design Rationale

| Column | Type | Rationale |
|--------|------|-----------|
| `id` | INT AUTO_INCREMENT | Simple, sequential primary key. Adequate for <500 rows. |
| `title` | VARCHAR(200) NOT NULL | Required field, max 200 characters per F1. |
| `description` | TEXT | Optional, up to 2000 characters enforced at application level per F1. |
| `priority` | ENUM | Constrained to exactly 3 values per F8. Default 'Medium'. |
| `status` | ENUM | Constrained to exactly 3 values per F5. Default 'To Do'. Transitions enforced at application level. |
| `assignee` | VARCHAR(100) | Nullable (unassigned). Stores user display name or email from Entra ID (F10). |
| `due_date` | DATE | Nullable. Used for overdue calculation (F9): `due_date < CURDATE() AND status != 'Done'`. |
| `created_by` | VARCHAR(100) NOT NULL | Extracted from EasyAuth identity on creation (F17). |
| `created_at` | TIMESTAMP | Auto-set on insert (F17). |
| `updated_at` | TIMESTAMP | Auto-updated on any change (F17). |

### Indexes

| Index | Purpose |
|-------|---------|
| `idx_status` | Filter by status (F13), summary counts by status (F15) |
| `idx_assignee` | Filter by assignee (F13) |
| `idx_priority` | Filter by priority (F13), sort by priority (F14) |
| `idx_due_date` | Sort by due date (F14), overdue query (F9, F15) |

### Query Patterns

| Operation | Query Pattern | SPEC Ref |
|-----------|--------------|----------|
| List with filters | `SELECT * FROM tasks WHERE status IN (?) AND assignee IN (?) AND priority IN (?) AND (title LIKE ? OR description LIKE ?) ORDER BY ? LIMIT ?` | F2, F12, F13, F14 |
| Summary counts | `SELECT status, COUNT(*) as count FROM tasks GROUP BY status` + `SELECT COUNT(*) FROM tasks WHERE due_date < CURDATE() AND status != 'Done'` | F15 |
| Create | `INSERT INTO tasks (title, description, priority, status, assignee, due_date, created_by) VALUES (?, ?, ?, 'To Do', ?, ?, ?)` | F1, F17 |
| Update | `UPDATE tasks SET title=?, description=?, priority=?, assignee=?, due_date=? WHERE id=?` | F3 |
| Status change | `UPDATE tasks SET status=? WHERE id=?` (after transition validation) | F6, F7 |
| Delete | `DELETE FROM tasks WHERE id=?` | F4 |

---

## Security

| # | Principle | Implementation |
|---|-----------|---------------|
| SC1 | Security First | Authentication is built in the first implementation task — not deferred. SWA built-in auth gates all frontend access. EasyAuth gates all API access. No anonymous endpoints except `/api/health`. Security was a primary architecture driver: SWA + EasyAuth chosen specifically because they enforce auth at the platform level, before application code runs. |
| SC2 | Observability | Express middleware logs every request: method, path, status code, duration (structured JSON). Health check at `GET /api/health` for App Service probes. MySQL connection errors logged with context. Auth failures logged (without sensitive headers). App Service diagnostic settings capture stdout/stderr. |
| SC3 | Separation of Duties | Frontend (React) handles presentation only — never accesses the database. Backend (Express) handles business logic and data access. MySQL handles persistence. Each component has a distinct runtime identity: SWA has no identity (static), App Service has a managed identity, MySQL has a dedicated admin account. |
| SC4 | Least Privilege | MySQL connection uses a dedicated `tasktracker_app` user with `SELECT, INSERT, UPDATE, DELETE` on the `tasktracker` database only — no `CREATE`, `DROP`, or `GRANT`. App Service managed identity scoped to the resource group. SWA has no backend access except the linked API proxy. |
| SC5 | Zero Trust | Every API request validated via EasyAuth `X-MS-CLIENT-PRINCIPAL` header. Middleware decodes and validates the Base64-encoded principal on every request — no caching of identity across requests. Requests without valid identity rejected with 401. Frontend reads identity from `/.auth/me` — never trusts client-supplied user fields. Auth pattern follows `identity-auth/SKILL.md` templates: `swaAuth.ts` + `UserProvider.tsx` for frontend, EasyAuth header parsing for backend. |
| SC6 | Ownership | Frontend: ⚡ Developer. Backend: ⚡ Developer. Infrastructure: 🏗️ Platform Engineer. Tests: 🧪 Tester. (Documented in Component Design above.) |
| SC7 | Defense in Depth | **Edge layer:** SWA enforces HTTPS + auth before requests reach the origin. **Identity layer:** EasyAuth validates Entra ID JWT tokens on every API request. **Application layer:** Input validation (title length, priority enum, status transitions) rejects malformed data. **Data layer:** Parameterized queries prevent SQL injection. MySQL TLS connection encrypts data in transit. MySQL encryption at rest (Azure default). |
| SC8 | Secure by Design | Auth middleware and input validation are scaffolded in the first backend task — not added as a polish step. The `staticwebapp.config.json` is part of the initial frontend scaffold, enforcing auth from the first deployment. Error handling middleware is part of the initial `app.ts` setup. |
| SC9 | Least Exposure | Only two public endpoints: SWA (frontend) and the SWA-linked API proxy. App Service is not directly accessible from the internet — SWA proxies API requests. No wildcard routes. No unused endpoints. `/api/health` is the only unauthenticated API endpoint. MySQL is not publicly accessible — only reachable from the App Service VNet. |
| SC10 | Identity | **Identity provider:** Entra ID (all 3 users are internal enterprise users). **Frontend auth flow:** SWA built-in auth → `/.auth/login/aad` → Entra ID login → cookie-based session. **Backend auth flow:** SWA proxies request with `X-MS-CLIENT-PRINCIPAL` header → EasyAuth validates → Express middleware extracts user. **No MSAL libraries** (C4). Templates from `identity-auth/SKILL.md`: `swaAuth.ts`, `UserProvider.tsx`, EasyAuth header decoder. |
| SC11 | Auditability | Every API request logged with: timestamp, method, path, user identity (email), status code, duration. Task mutations (create, update, delete, status change) logged with actor and affected task ID. `created_by`, `created_at`, `updated_at` stored on every task record (F17). Logs retained per App Service default (30 days). |
| SC12 | Fail Securely | Express error handler catches all unhandled errors and returns `{ error: "Internal server error" }` with status 500 — never stack traces, SQL errors, or internal details. Auth failures return 401 with `{ error: "Unauthorized" }`. Validation failures return 400 with specific field-level messages (safe — no internal details). If MySQL connection fails, API returns 503 — app does not serve stale or incorrect data. |
| SC13 | Data Protection | **In transit:** HTTPS enforced on SWA (TLS by default) and App Service (`httpsOnly: true`). MySQL connection uses TLS (`MYSQL_SSL=true`). **At rest:** MySQL Flexible Server encryption at rest (Azure default, platform-managed keys). No PII beyond user email/display name (from Entra ID, not user-supplied). No sensitive data in URL query strings — search terms are acceptable, credentials never. |
| SC14 | Automation | Infrastructure provisioned via Bicep (no portal click-ops). CI/CD pipeline runs tests before deployment. `staticwebapp.config.json` enforces auth automatically — no manual SWA portal configuration. Schema migrations run automatically on app startup. |
| SC15 | App Security | **Input validation:** Title required and max 200 chars, description max 2000 chars, priority must be `High`/`Medium`/`Low`, status transitions enforced against allowlist, due_date validated as ISO date or null. Validated at route level before service layer. **SQL injection prevention:** All queries use `mysql2` parameterized statements — zero string concatenation. **CORS:** Restricted to the SWA domain origin in production. **XSS:** React's JSX escaping prevents XSS by default. No `dangerouslySetInnerHTML`. **CSRF:** SWA cookie-based auth with `SameSite` attribute. |

---

## Testing Strategy

**Owner:** 🧪 Tester

### Test Levels

| Level | Framework | Scope | Location |
|-------|-----------|-------|----------|
| Unit (FE) | Vitest + React Testing Library | Components, hooks, utilities | `frontend/src/**/*.test.tsx` |
| Unit (BE) | Vitest | Services, middleware, validators | `backend/src/**/*.test.ts` |
| Integration (BE) | Vitest + supertest | API endpoints against test DB | `backend/src/__tests__/integration/` |
| E2E | Playwright | 5 user journeys from SPEC | `e2e/*.spec.ts` |

### Framework Rationale

| Framework | Why |
|-----------|-----|
| Vitest | Ships with Vite, fast execution, same API as Jest, TypeScript native |
| React Testing Library | Tests user behavior, not implementation details. Enforces accessible queries. |
| supertest | HTTP-level testing of Express routes without starting a real server |
| Playwright | Cross-browser E2E testing (Chrome, Edge, Firefox per NF6) |

### Coverage Targets

- Every functional requirement (F1–F18) has at least one test
- Every API endpoint tested: happy path + primary error cases (400, 401, 404)
- Status transitions fully tested: all 4 valid transitions + all invalid transitions rejected
- Input validation tested: missing title, title > 200 chars, invalid priority, invalid status
- Overdue calculation tested: past due date + not Done = overdue, past due date + Done = not overdue
- Dashboard summary counts verified against known test data

### Requirement Traceability

| SPEC Ref | Test Scope | Level |
|----------|-----------|-------|
| F1 | Create task with valid/invalid fields | Unit (BE), Integration |
| F2 | Task list renders all tasks | Unit (FE), Integration |
| F3 | Edit task updates all fields | Unit (BE), Integration |
| F4 | Delete task with confirmation | Unit (FE), Integration |
| F5 | Default status = To Do | Unit (BE), Integration |
| F6 | Valid/invalid status transitions | Unit (BE), Integration |
| F7 | Updated_at changes on status transition | Integration |
| F8 | Default priority = Medium | Unit (BE), Integration |
| F9 | Overdue visual highlighting | Unit (FE) |
| F10 | Assignee dropdown populated from users | Unit (FE), Integration |
| F11 | Reassign task | Integration |
| F12 | Text search (case-insensitive, title + desc) | Unit (BE), Integration |
| F13 | Multi-select filters with AND logic | Unit (BE), Integration |
| F14 | Sort by priority/due date/status/created date | Integration |
| F15 | Summary counts (total, by-status, overdue) | Unit (FE), Integration |
| F16 | Dashboard is default landing page | E2E |
| F17 | created_by, created_at, updated_at auto-set | Integration |
| F18 | Server-side title validation | Unit (BE), Integration |
| NF1 | Dashboard loads < 2s, API < 500ms | E2E (performance assertion) |
| NF2 | Unauthenticated access rejected | Integration, E2E |
| NF3 | Keyboard navigation, ARIA labels | Unit (FE), E2E |

### E2E User Journey Tests

| Test File | SPEC Journey | Validates |
|-----------|-------------|-----------|
| `create-task.spec.ts` | UJ1 | Create task form → save → appears in list |
| `update-reassign.spec.ts` | UJ2 | Open task → edit fields → save → changes reflected |
| `status-workflow.spec.ts` | UJ3 | Status transitions through full lifecycle + revert |
| `filter-search.spec.ts` | UJ4 | Search, multi-filter, clear filters |
| `dashboard-overview.spec.ts` | UJ5 | Summary counts, sort, drill into detail |

### Test Data Strategy

- **Unit tests:** Mock data objects in test files. No database dependency.
- **Integration tests:** Dedicated `tasktracker_test` MySQL database. Each test suite runs in a transaction that rolls back after completion. Seed data loaded per test.
- **E2E tests:** Test environment with SWA CLI auth emulation. Fresh database seeded before each test run.

---

## Deployment

| Env | Trigger | Frontend Target | Backend Target | Database |
|-----|---------|----------------|----------------|----------|
| Dev | Push to `dev` branch | SWA preview environment | App Service dev slot | MySQL dev database |

### Deployment Pipeline Steps

1. **Build frontend** — `npm run build` in `frontend/` → produces `dist/`
2. **Build backend** — `npm run build` in `backend/` → compiles TypeScript to `dist/`
3. **Run tests** — `npm run test` in both projects. All tests must pass (T2).
4. **Deploy infrastructure** — Bicep what-if → deploy (first run only or on infra changes)
5. **Deploy backend** — Zip deploy to App Service
6. **Run migrations** — `node dist/db/migrate.js` on App Service
7. **Deploy frontend** — SWA CLI deploy of `frontend/dist/`
8. **Smoke test** — Hit `/api/health` and verify 200 OK

---

## Risks

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|------------|
| R1 | MySQL cold start on App Service Basic tier | Medium | Low — adds 2–3s to first request after idle | Health check endpoint configured in App Service. Always-on enabled if available on B1 tier. |
| R2 | EasyAuth header spoofing in local development | Low | Low — local dev only | SWA CLI handles auth emulation in local dev. Production EasyAuth is platform-enforced — headers cannot be spoofed. |
| R3 | MySQL connection limits on Burstable B1ms | Low | Low — 3 users generate minimal connections | Connection pool size set to 5. Pool reuses connections. B1ms supports up to 256 connections. |
| R4 | SWA Free tier limitations | Low | Medium — no staging slots, limited bandwidth | Sufficient for 3-user proof-of-concept. Upgrade to Standard if needed. |
| R5 | Data loss on non-critical proof-of-concept | Low | Low — NF7 accepts up to 24h data loss | MySQL Flexible Server automated backups (7-day retention, default). |

---

## Decision Log

| # | Decision | Alternatives Considered | Rationale |
|---|----------|------------------------|-----------|
| D1 | MySQL over SQLite | SQLite (SPEC NF5 original) | Architect override — SQLite file-level locking causes `SQLITE_BUSY` under concurrent writes. MySQL handles multi-user, multi-instance safely. See PLATFORM.md override rationale. |
| D2 | Node.js + Express over .NET | .NET (org default) | User explicitly specified Node.js in approved SPEC. Platform matrix allows Node.js when user-specified. Full JavaScript stack simplifies development. |
| D3 | MUI over custom components | Tailwind, CSS Modules, custom | Design system (C9) mandates MUI components and Material Icons. MUI provides accessible, themed components out of the box — reduces custom CSS and accessibility work. |
| D4 | Vitest over Jest | Jest | Vitest ships with Vite, faster execution, native TypeScript support, identical API. No configuration overhead. |
| D5 | mysql2 over Sequelize/Prisma/TypeORM | Sequelize, Prisma, TypeORM | Single table, simple queries. ORM adds complexity without value for this scope. `mysql2` provides parameterized queries with promise support — sufficient for the data model. KISS principle (DC4). |
| D6 | SWA built-in auth over MSAL | MSAL.js + `@azure/msal-react` | PLATFORM.md C4 mandates SWA built-in auth. Zero client-side auth libraries — SWA handles login/logout/token management at the platform level. Simpler, fewer dependencies, no token refresh bugs. |
| D7 | Connection pool size = 5 | Higher pool size | 3 users, simple queries, fast execution. Pool of 5 provides headroom without wasting MySQL connections on B1ms. |

---

## Applicable Standards

| Skill | Path | Applies To |
|-------|------|------------|
| React Standards | `react-standards/SKILL.md` | Frontend — project structure, component patterns, SWA deployment |
| Node.js Standards | `node-standards/SKILL.md` | Backend — project structure, API patterns, Express conventions |
| Azure Standards | `azure-standards/SKILL.md` | Infrastructure — Bicep conventions, App Service, SWA, MySQL provisioning |
| Design System | `design-system/SKILL.md` | UI/UX — Seaboard Foods tokens, MUI theme, typography, accessibility |
| Testing Standards | `testing-standards/SKILL.md` | All tests — framework selection, coverage targets, naming conventions |
| Security Architecture | `security-architecture/SKILL.md` | All components — SC1–SC15 compliance |
| Design Principles | `design-principles/SKILL.md` | All components — DC1–DC9 compliance |
| Identity & Auth | `identity-auth/SKILL.md` | Auth flow — SWA built-in auth, EasyAuth, UserProvider templates |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-26 | ⚡ Developer | Initial draft — full plan with all sections |
