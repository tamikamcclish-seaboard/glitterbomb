# Application Design Document

> **Project:** My Kewl Todo App
> **Date:** February 22, 2026
> **Designer:** AI-Assisted Design
> **Input Documents:**
> - Requirements: deliverables/requirements-document.md
> - Architecture: deliverables/architecture-document.md
> - Platform Selection: deliverables/platform-selection-document.md
> **Primary Platform:** Azure Simple
> **Status:** Draft — Pending Review

---

## 1. Design Overview

A personal todo list web application built on the Azure Simple stack (React.js + Node.js + Fabric SQL Database). The application consists of four domain modules (Tasks, Projects, Tags, Auth) exposed through a REST API. The design applies Security First, Observability Always (12 security principles) and Policy over Preference, Build for Change (7 design principles) throughout. Operational monitoring is lightweight, matching the single-user, low-volume nature of the app.

### 1.1 Design Principles Applied

**Security & Architecture** — Security First, Observability Always

| Principle | Section(s) Where Applied |
|---|---|
| Zero Trust | 3 (API Auth), 5 (Security Design), 6 (Logging) |
| Least Privilege | 2 (Module Boundaries), 5 (Secret Management, Network) |
| Separation of Duties | 5 (Threat Model), 9 (CI/CD separation) |
| Defense in Depth | 3 (Input Validation), 5 (Network Boundaries), 8 (Remediation) |
| Secure by Design | 3 (Error Handling), 5 (Auth Flow, Threat Model) |
| Least Exposure | 3 (Error Responses), 5 (Network Boundaries) |
| Strong Identity as Primary Control Plane | 3 (Auth), 5 (Auth Flow) |
| Explicit Ownership & Accountability | 5 (Secret Management), 7 (Cost Monitoring) |
| Auditability & Traceability | 5 (Audit Trail), 6 (Correlation Strategy) |
| Fail Securely | 3 (Error Handling), 5 (Auth Flow), 8 (Remediation) |
| Data Protection by Default | 4 (Data Classification), 5 (Encryption) |
| Automation over Manual Control | 4 (Migrations), 5 (Secrets), 8 (Self-Healing) |

**Design Principles** — Policy over Preference, Build for Change

| Principle | Section(s) Where Applied |
|---|---|
| DRY | 2 (Shared Concerns), 6 (Log Format), 9 (Validation) |
| KISS | 2 (Module Design), 3 (API Design), 4 (Transaction Boundaries) |
| YAGNI | 2 (No speculative modules), 4 (No cache, no file store) |
| Separation of Concerns | 2 (Module Boundaries), 3 (API Layer), 4 (Data Access) |
| Encapsulation & Abstraction | 2 (Module Interfaces), 4 (Repository Pattern) |
| Loose Coupling / High Cohesion | 2 (Dependency Map), 9 (DI) |
| Single Source of Truth | 4 (Entity Definitions), 9 (Configuration) |

---

## 2. Module Design

### 2.1 Module Inventory

| Module | Responsibility | Owns (Data) | Public Interface |
|---|---|---|---|
| Task | CRUD operations for tasks; status toggling; filtering, sorting, search | Task entity, Task-Tag join | `createTask`, `getTask`, `listTasks`, `updateTask`, `deleteTask`, `toggleStatus` |
| Project | CRUD operations for projects; listing tasks within a project | Project entity | `createProject`, `getProject`, `listProjects`, `updateProject`, `deleteProject` |
| Tag | CRUD operations for tags; assigning/removing tags from tasks | Tag entity | `createTag`, `listTags`, `deleteTag`, `assignTag`, `removeTag` |
| Auth | Validate Entra ID tokens; enforce single-user restriction | None (stateless) | `authenticateRequest` middleware, `authorizeUser` middleware |

### 2.2 Module Boundaries

- **Task module** owns the `tasks` table and the `task_tags` join table. Other modules access task data only through the Task module's public interface.
- **Project module** owns the `projects` table. The Task module references projects via a foreign key, but project management (create/update/delete) goes through the Project module.
- **Tag module** owns the `tags` table. Tag assignment to tasks goes through the Tag module's interface (which coordinates with the Task module for the join table).
- **Auth module** is stateless — it validates tokens and enforces the single-user gate. All other modules depend on Auth middleware being applied before their routes.

### 2.3 Shared Concerns

| Concern | Location | Used By | Principle |
|---|---|---|---|
| Authentication middleware | `middleware/auth.middleware.ts` | All modules | DRY, Separation of Concerns |
| Validation library (Zod schemas) | `packages/shared/` | All modules (API + UI) | DRY, Single Source of Truth |
| Logging infrastructure (pino) | `middleware/logger.middleware.ts` + `utils/logger.ts` | All modules | DRY, Single Source of Truth |
| Error handling middleware | `middleware/error.middleware.ts` | All modules | DRY, Fail Securely |
| Database client (Prisma) | `repositories/prisma.ts` | Task, Project, Tag modules | DRY, Encapsulation |

### 2.4 Module Dependency Map

```
  Auth (middleware — no module dependencies)
    ↓ (applied before all routes)
  Task → Project (FK reference for filtering)
  Task → Tag (join table management)
  Project (standalone)
  Tag (standalone)
  (No circular dependencies)
```

---

## 3. API Design

### 3.1 API Style

**REST** — Simple resource-oriented CRUD. The domain is small (tasks, projects, tags) with predictable access patterns. REST maps naturally to these resources.

### 3.2 Resource / Operation Inventory

| Resource | Operations | Module | Auth Required |
|---|---|---|---|
| `GET /api/v1/tasks` | List tasks (with filter/sort/search query params) | Task | Yes |
| `POST /api/v1/tasks` | Create a task | Task | Yes |
| `GET /api/v1/tasks/:id` | Get a single task | Task | Yes |
| `PATCH /api/v1/tasks/:id` | Update a task | Task | Yes |
| `DELETE /api/v1/tasks/:id` | Delete a task | Task | Yes |
| `PATCH /api/v1/tasks/:id/toggle` | Toggle task done/not-done | Task | Yes |
| `POST /api/v1/tasks/:id/tags/:tagId` | Assign a tag to a task | Tag | Yes |
| `DELETE /api/v1/tasks/:id/tags/:tagId` | Remove a tag from a task | Tag | Yes |
| `GET /api/v1/projects` | List projects | Project | Yes |
| `POST /api/v1/projects` | Create a project | Project | Yes |
| `GET /api/v1/projects/:id` | Get a single project (with task count) | Project | Yes |
| `PATCH /api/v1/projects/:id` | Update a project | Project | Yes |
| `DELETE /api/v1/projects/:id` | Delete a project | Project | Yes |
| `GET /api/v1/tags` | List tags | Tag | Yes |
| `POST /api/v1/tags` | Create a tag | Tag | Yes |
| `DELETE /api/v1/tags/:id` | Delete a tag | Tag | Yes |
| `GET /api/v1/health` | Health check | N/A | No |

### 3.3 Authentication & Authorization

- Every request (except `/api/v1/health`) passes through Auth middleware
- Auth middleware validates the Entra ID JWT (Bearer token in Authorization header)
- Token validation checks: signature, issuer, audience, expiration
- **Single-user gate:** After token validation, the middleware checks that the token's `oid` (object ID) claim matches the configured allowed user ID. Any other identity receives a `403 Forbidden`.
- *Principles: Zero Trust, Strong Identity as Primary Control Plane*

### 3.4 Input Validation

- All request bodies are validated using Zod schemas at the route handler level before reaching the service layer
- Validation schemas are defined in the shared package (`packages/shared/`) so they can be reused in the front end
- Invalid input returns `400 Bad Request` with field-level error messages (no internal details)
- Query parameters (filters, pagination) are also validated via Zod
- *Principles: Fail Securely, Defense in Depth*

### 3.5 Error Handling

| Error Type | HTTP Status | Response Shape | Information Disclosed |
|---|---|---|---|
| Validation error | 400 | `{ error: { code: "VALIDATION_ERROR", message: "...", details: [...] } }` | Field-level messages, no internals |
| Auth failure (invalid/missing token) | 401 | `{ error: { code: "UNAUTHORIZED", message: "Authentication required" } }` | Generic message only |
| Forbidden (wrong user) | 403 | `{ error: { code: "FORBIDDEN", message: "Access denied" } }` | Generic message only |
| Not found | 404 | `{ error: { code: "NOT_FOUND", message: "Resource not found" } }` | No entity details |
| Server error | 500 | `{ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred", correlationId: "..." } }` | Correlation ID only, no stack trace |

*Principle: Fail Securely, Least Exposure.*

### 3.6 Versioning Strategy

URL path versioning: `/api/v1/`. Additive changes (new fields, new endpoints) don't require a version bump. Breaking changes require `v2`. Given the single-user nature, versioning is minimal but present for good practice.

*Principle: Build for Change.*

---

## 4. Data Design

### 4.1 Entity Model

| Entity | Owner Module | Key Relationships | Data Classification |
|---|---|---|---|
| Task | Task | belongs to one Project (FK), has many Tags (M2M via task_tags) | Internal |
| Project | Project | has many Tasks | Internal |
| Tag | Tag | has many Tasks (M2M via task_tags) | Internal |
| task_tags | Tag (join table) | FK to Task, FK to Tag | Internal |

**Task fields:** id (UUID), title (string, required), notes (text, optional), dueDate (date, optional), priority (enum: HIGH/MEDIUM/LOW, optional), status (enum: TODO/DONE), projectId (FK, optional), createdAt, updatedAt

**Project fields:** id (UUID), name (string, required), createdAt, updatedAt

**Tag fields:** id (UUID), name (string, required, unique), createdAt

**task_tags fields:** taskId (FK), tagId (FK), compound PK

### 4.2 Data Access Pattern

Repository pattern. Each module has a repository that encapsulates all database queries. The service layer calls the repository — never accesses Prisma directly. This keeps database concerns isolated and makes testing easy (mock the repository).

*Principle: Encapsulation, Loose Coupling.*

### 4.3 Data Classification Map

| Classification | Fields / Entities | Handling Rules |
|---|---|---|
| **Internal** | All fields (task titles, project names, tags, notes) | Encrypted at rest (platform default), encrypted in transit (TLS), standard access controls |

No PII, no confidential data. Task titles and notes are personal productivity data — classified as Internal.

*Principle: Data Protection by Default.*

### 4.4 Transaction Boundaries

| Transaction | Scope | Entities | Consistency |
|---|---|---|---|
| Create/update/delete task | Single-entity | Task | Strong |
| Delete project | Multi-entity | Project + Tasks (cascade or reassign) | Strong |
| Assign/remove tag | Multi-entity | task_tags | Strong |
| Delete tag | Multi-entity | Tag + task_tags (cascade) | Strong |

*Principle: KISS — don't over-scope transactions. All transactions are within a single database.*

### 4.5 Schema Migration & Seeding

- **Prisma Migrate** for schema evolution — migrations are version-controlled and applied automatically in CI/CD
- **Seed script** for reference data (default project, sample tags) — run via `prisma db seed`
- Migrations run before application startup in each environment
- *Principle: Automation over Manual Control*

---

## 5. Integration Design

Not applicable. This application has no external integrations. All data originates from and stays within the application.

---

## 6. Security Design

### 6.1 Authentication Flow

1. User navigates to the React SPA (hosted on Azure SWA)
2. MSAL.js checks for an existing session; if none, redirects to Entra ID login
3. User authenticates with Entra ID (MFA per tenant policy)
4. Entra ID issues an ID token + access token (audience = the app's API)
5. React SPA stores tokens in memory (not localStorage)
6. Every API call includes the access token as `Authorization: Bearer <token>`
7. Node.js API middleware validates the token (signature, issuer, audience, expiry)
8. Middleware extracts the `oid` claim and compares to the configured allowed user OID
9. If mismatch → 403. If valid → request proceeds to route handler.
10. Token refresh is handled by MSAL.js silently.

*Principles: Zero Trust, Strong Identity as Primary Control Plane.*

### 6.2 Authorization Matrix

| Role | Tasks | Projects | Tags | Admin Actions |
|---|---|---|---|---|
| Owner (single user) | CRUD + toggle | CRUD | CRUD + assign/remove | N/A (no admin actions) |
| All other identities | None (403) | None (403) | None (403) | None (403) |

*Principles: Least Privilege, Separation of Duties (N/A for single user but the gate is explicit).*

### 6.3 Secret Management

| Secret | Purpose | Storage | Rotation | Owner |
|---|---|---|---|---|
| DB connection string | Fabric SQL Database access | Azure Key Vault | Automated / 90 days | App owner |
| Entra ID client secret | API token validation | Azure Key Vault | Automated / 90 days | App owner |
| Allowed user OID | Single-user gate | App Service config (not a secret, but sensitive) | Manual / as needed | App owner |

*Principles: Automation over Manual Control, Explicit Ownership & Accountability.*

### 6.4 Network Boundaries

| Component | Public / Private | Access Method |
|---|---|---|
| Front Tier (Azure SWA) | Public | HTTPS via CDN |
| Back Tier (App Service) | Public (protected by auth) | HTTPS, all requests require valid Bearer token |
| Database (Fabric SQL) | Private | Accessed only from App Service via connection string |

*Principles: Defense in Depth, Least Exposure.*

> **Note:** For a personal low-cost app, private endpoints for App Service are not cost-justified. The API is protected by auth middleware (Zero Trust). If cost were not a concern, App Service would be behind a private endpoint with SWA proxy.

### 6.5 Threat Model

| # | Threat | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | Unauthorized user accesses API | Med | High | Entra ID auth + single-user OID gate on every request |
| 2 | Token theft (XSS) | Low | High | Tokens in memory only (not localStorage), CSP headers, SWA built-in XSS protections |
| 3 | SQL injection | Low | High | Prisma parameterized queries (no raw SQL), Zod input validation |
| 4 | API abuse / DDoS | Low | Med | Azure SWA/App Service built-in DDoS protection, rate limiting middleware |
| 5 | Secret exposure in source code | Low | High | Secrets in Key Vault, never in code or config files, CI/CD scans for secrets |

*Principle: Secure by Design.*

### 6.6 Audit Trail

| Event Category | Examples | Logged Fields | Retention |
|---|---|---|---|
| State changes | Task created, task completed, project deleted | who (OID), what (entity + action), when (timestamp), correlationId | 90 days |
| Auth events | Login success, auth failure, forbidden access | who (token claims or IP), result, when, correlationId | 90 days |

*Principle: Auditability & Traceability.*

---

## 6. Logging Design

### 6.1 Infrastructure Logging

| Component | Log Source | Log Destination | Retention | Access |
|---|---|---|---|---|
| App Service | Azure Monitor diagnostics | Log Analytics workspace | 90 days | App owner |
| Azure SWA | Azure Monitor diagnostics | Log Analytics workspace | 90 days | App owner |
| Fabric SQL Database | Fabric monitoring hub | Fabric monitoring hub | 30 days | App owner |

### 6.2 Application Logging

| Attribute | Design Decision |
|---|---|
| **Logging tool** | pino (structured JSON logger) + Application Insights SDK for APM |
| **Log format** | Structured JSON |
| **Standard fields** | timestamp, correlationId, serviceName ("todo-api"), module, logLevel, message, userId (OID) |
| **Log levels** | Debug (dev only), Info (request start/end, business events), Warning (degraded paths), Error (failures), Critical (system down) |
| **PII handling** | Never logged — no customer PII exists, but tokens and connection strings are never logged |
| **Correlation strategy** | Correlation ID generated at API entry (middleware), propagated via `X-Correlation-ID` header, included in all log entries |
| **Retention** | Operational: 90 days in Application Insights |

### 6.3 Application Log Coverage

| Component | What Is Logged | Log Level | Notes |
|---|---|---|---|
| API requests | Request start (method, path), response (status, duration) | Info | Correlation ID on every entry |
| Auth middleware | Auth success/failure, forbidden attempts | Info / Warning | User OID on success, IP on failure |
| Business operations | Task created/updated/deleted, project/tag changes | Info | Entity ID + action |
| Errors | Unhandled exceptions, validation failures | Error | Stack trace in dev only, correlation ID always |

---

## 7. Monitoring Design

### 7.1 Status Monitoring

| Component | Health Check Type | Check Method | Frequency | Alert On Failure |
|---|---|---|---|---|
| Back Tier (API) | Readiness (self + DB) | `GET /api/v1/health` checks DB connectivity | Every 60s | Yes — email to app owner |
| Front Tier (SWA) | Availability | Azure Monitor availability test (ping) | Every 5 min | Yes — email to app owner |

#### SLA Tracking

| Target | Measurement | Window | Current Baseline |
|---|---|---|---|
| Best effort (no formal SLA) | Successful health checks / total checks | Rolling 30 days | N/A — new application |

### 7.2 Capacity Monitoring

#### Compute

| Component | Metric | Warning Threshold | Critical Threshold | Action |
|---|---|---|---|---|
| App Service | CPU % | > 70% for 5 min | > 90% for 5 min | Review — single user shouldn't hit this |
| App Service | Memory % | > 70% for 5 min | > 90% for 5 min | Review — likely a memory leak |

#### Storage

| Component | Metric | Warning Threshold | Critical Threshold | Action |
|---|---|---|---|---|
| Fabric SQL DB | Storage used | > 80% of quota | > 95% of quota | Clean up old data or increase quota |

#### Throughput

| Component | Metric | Warning Threshold | Critical Threshold | Action |
|---|---|---|---|---|
| API | Error rate (5xx) | > 5% of requests over 5 min | > 20% of requests | Investigate logs, check DB connectivity |

### 7.3 Cost Monitoring

| Attribute | Design Decision |
|---|---|
| **Cost attribution** | Single resource group with project tags |
| **Monthly budget** | $20/month (target) |
| **Budget alert thresholds** | Alert at 75% ($15), 90% ($18), 100% ($20) |
| **Anomaly detection** | Azure Cost Management anomaly alerts |
| **Review cadence** | Monthly review by app owner |
| **License tracking** | Fabric capacity units — monitor via Fabric admin portal |

#### Cost Breakdown by Component

| Component | Estimated Monthly Cost | Cost Driver | Optimization Opportunity |
|---|---|---|---|
| App Service (Basic B1) | ~$13 | Compute tier | Scale down to Free/F1 if sufficient |
| Azure SWA (Free tier) | $0 | Free tier | N/A |
| Fabric SQL DB | ~$5 | Storage + compute | Minimal usage — already low |
| Key Vault | < $1 | Secret operations | Negligible |
| Application Insights | < $1 | Low ingestion volume | Negligible |

---

## 8. Remediation Design

### 8.1 Manual Remediation — Runbook Inventory

| # | Runbook Name | Trigger (Alert / Symptom) | Executor | Location |
|---|---|---|---|---|
| 1 | API unresponsive | Health check failure > 3 consecutive | App owner | deliverables/runbooks/ |
| 2 | Database connection failure | Health check reports DB unreachable | App owner | deliverables/runbooks/ |
| 3 | Auth failures spike | > 10 forbidden requests in 5 min | App owner | deliverables/runbooks/ |

#### Runbook Template

Each runbook follows this standard format:

```
Runbook: {{NAME}}
Trigger: {{What alert or symptom initiates this runbook}}
Steps:
  1. {{First diagnostic step}}
  2. {{Second step}}
  3. {{...}}
Verification: {{How to confirm the issue is resolved}}
Escalation: {{Who to contact if resolution fails}}
Communication: {{How stakeholders are notified}}
```

### 8.2 Automated Remediation — Self-Healing

| Component | Auto-Healing Action | Trigger | Guardrails |
|---|---|---|---|
| App Service | Auto-restart on crash | Process exit / health check failure | Max 3 restarts in 10 min, then alert |
| App Service | Always-on | Keeps process running | Platform-managed |

No auto-scaling needed (single user). No integration pipelines to retry.

### 8.3 Incident Communication

| Attribute | Design Decision |
|---|---|
| **Incident channel** | Email to app owner (single user — no team channel needed) |
| **Severity levels** | Sev1 (service down), Sev2 (degraded), Sev3 (non-impacting) |
| **Notification rules** | Sev1: immediate email. Sev2: email within 1 hour. Sev3: logged only. |
| **Post-incident review** | Self-review for Sev1 incidents. Update runbooks as needed. |

### 8.4 Monitoring Dashboard Summary

| Dashboard | Audience | Contents | Tool |
|---|---|---|---|
| Operations dashboard | App owner | Health status, error rates, latency, recent alerts | Azure Portal (Application Insights) |
| Cost dashboard | App owner | Monthly spend, budget tracking | Azure Cost Management |

---

## 9. Cross-Cutting Design

### 9.1 Configuration Management

| Attribute | Design Decision |
|---|---|
| Config source | Environment variables (App Service Application Settings) |
| Per-environment | Yes — Dev, Test, Prod each have isolated config |
| Secrets separation | Secrets in Azure Key Vault, referenced from App Service settings |

*Principle: Single Source of Truth, Automation over Manual Control.*

### 9.2 Global Error Handling

Express error-handling middleware catches all unhandled exceptions. Errors are logged (with correlation ID and stack trace in dev) and returned as a safe error envelope (`{ error: { code, message, correlationId } }`). No internal details leak in non-dev environments.

*Principle: Fail Securely, DRY.*

### 9.3 Shared Validation Strategy

Zod schemas defined in `packages/shared/`. Used at API entry (middleware validates request body) and reused in the React front end (form validation). One schema definition, two enforcement points.

*Principle: DRY, Separation of Concerns.*

### 9.4 Dependency Injection

Manual constructor injection. Services receive their repository dependencies via constructor parameters. Express route handlers receive services. No DI container needed for an app of this size — KISS.

*Principle: Loose Coupling, Encapsulation, KISS.*

---

## 10. Design Principle Compliance Checklist

### 10.1 Security Principles

| Principle | Addressed | Section | Notes |
|---|---|---|---|
| Zero Trust | ✅ | 3.3, 6.1 | Every request authenticated + single-user gate |
| Least Privilege | ✅ | 6.2, 6.3 | Single user with minimum needed access; Key Vault scoped |
| Separation of Duties | ✅ | 6.2 | Deployment requires CI/CD pipeline, not manual |
| Defense in Depth | ✅ | 3.4, 6.4 | Auth + validation + parameterized queries + network |
| Secure by Design | ✅ | 6.5 | Threat model created at design time |
| Least Exposure | ✅ | 3.5, 6.4 | Safe error responses, DB not publicly accessible |
| Strong Identity | ✅ | 6.1 | Entra ID is the sole control plane |
| Explicit Ownership | ✅ | 6.3, 7.3 | All secrets and costs have clear owner |
| Auditability & Traceability | ✅ | 6.6, 6.2 | Correlation IDs, structured logs, audit events |
| Fail Securely | ✅ | 3.5, 9.2 | Errors fail closed, no info leakage |
| Data Protection by Default | ✅ | 4.3 | Encryption at rest + in transit, no PII stored |
| Automation over Manual Control | ✅ | 4.5, 6.3 | Automated migrations, Key Vault, CI/CD |

### 10.2 Design Principles

| Principle | Addressed | Section | Notes |
|---|---|---|---|
| DRY | ✅ | 2.3, 9.3 | Shared validation, logging, error handling |
| KISS | ✅ | 2, 3.1, 9.4 | Simple modules, REST, manual DI |
| YAGNI | ✅ | 2.1, 5 | No speculative modules, no integrations built "just in case" |
| Separation of Concerns | ✅ | 2.2, 4.2 | Clear module boundaries, repository pattern |
| Encapsulation & Abstraction | ✅ | 2.2, 4.2 | Modules expose interfaces, DB behind repositories |
| Loose Coupling / High Cohesion | ✅ | 2.4, 9.4 | No circular deps, constructor injection |
| Single Source of Truth | ✅ | 4.1, 9.1, 9.3 | One entity definition, one config source, one validation schema |

---

## 11. Design Trade-Offs & Decisions

| # | Decision | Principles in Tension | Choice Made | Rationale |
|---|---|---|---|---|
| 1 | No private endpoint for App Service | Least Exposure vs. KISS/cost | Public API with auth middleware | Private endpoints add ~$7/month — unjustified for a personal app. Auth middleware enforces Zero Trust. |
| 2 | Manual DI instead of a container | Encapsulation vs. KISS | Manual constructor injection | DI container adds complexity for 4 modules. When the app grows, introduce a container. |
| 3 | Single database (no cache) | Performance vs. YAGNI | No cache | Single user, tiny dataset — caching adds complexity with zero benefit. |

---

## 12. Approval

| Stakeholder | Role | Date | Signature |
|---|---|---|---|
| User | Owner / Sole Stakeholder | Pending | ☐ |

---

*This document was generated using the Design agent skill with the Security & Architecture skill and Design Principles skill applied. It serves as the single reference for code generation in the Development Guidance skill.*
