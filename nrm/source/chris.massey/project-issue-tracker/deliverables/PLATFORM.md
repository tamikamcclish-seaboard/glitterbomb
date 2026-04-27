# PLATFORM.md — Project Issue Tracker

> **Status:** Approved — Updated for POC scope (2026-04-08)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-06
> **Spec:** [SPEC.md](SPEC.md) Rev 26 (approved)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md) (approved)

---

## Work Category

**Application** — Users interact via a multi-screen web UI performing CRUD operations, milestone tracking, issue management, role-based workflows. All nine user journeys involve direct human interaction with screens and forms.

No secondary categories. All reporting is rendered in-app (not a standalone BI tool).

---

## Platform Summary

| Layer | Technology | Notes |
|-------|-----------|-------|
| **Frontend** | React + TypeScript (SWA CLI local dev) | Port 4280 via SWA emulator |
| **Backend** | .NET 8 Web API | Local `dotnet run`, port 5296 |
| **Database** | SQLite | File: `pit_dev.db` — no server required |
| **File Storage** | Local filesystem | Configurable path via `LocalAttachmentOptions.BasePath` |
| **Identity** | Azure Entra ID via SWA built-in auth | Existing tenant; silent SSO on domain-joined workstations |
| **User Directory** | LDAP (Windows Integrated Auth) | `System.DirectoryServices.Protocols`, `AuthType.Negotiate` |

---

## Hosting Decision: Local Deployment (POC)

**Decision: Local deployment (POC).** The application runs on a developer workstation or internal Windows server.

- .NET backend: `dotnet run` (port 5296). Frontend: SWA CLI emulator (port 4280) proxying Vite dev server (5173).
- Authentication: SWA built-in Entra ID auth — unchanged. Silent SSO on domain-joined workstations.
- No Azure App Service, no Azure SQL, no Azure Blob Storage, no Key Vault, no Application Insights.

**Rationale:** Proof-of-concept for a small number of users. Azure infrastructure is not warranted until value is proven. Can be migrated to Azure hosting later with minimal changes (SQLite → Azure SQL migration, local file storage → Azure Blob).

**NF8 compliance:** The application is accessible from the local machine only during POC. Network access can be opened to a small group via IIS Express or `dotnet run --urls` binding if needed.

---

## Authentication Decision: Azure Entra ID (Resolves Q1 & Q2)

**Decision: Azure Entra ID via SWA built-in authentication.**

**Mechanism:** Azure Static Web Apps built-in auth — no MSAL, no client-side token management, no login form coded in the application.

- Users navigate to the application URL
- SWA intercepts unauthenticated requests and redirects to `/.auth/login/aad`
- On domain-joined / Entra-joined workstations, Azure AD performs silent SSO — the user lands directly on the application with no credential prompt
- SWA injects the authenticated identity into every backend request via `X-MS-CLIENT-PRINCIPAL` header
- The .NET backend validates this header using `SwaAuthHandler.cs` (from `identity-auth/SKILL.md`)

This delivers exactly the Windows Authentication UX described in the SPEC (no separate login screen or password entry — F2) using the modern cloud-native equivalent.

**Resolves Q1:** Local POC hosting → Entra ID SSO via SWA CLI emulator (not classic NTLM/Kerberos IIS).
**Resolves Q2:** Entra ID SSO is the Windows Auth mechanism. SWA CLI emulator provides the same auth flow locally.

**Local development:** SWA CLI (port 4280) emulates the full auth flow with a mock login form. Three-process stack: .NET backend (5296) + Vite dev server (5173) + SWA CLI (4280). Users access port 4280 only.

**Authorization mode:** Custom per-project RBAC (not a stub). The application enforces a full three-tier security role system (Admin / Member / Viewer) scoped per project, with multi-role session support. Roles are stored in SQLite (`ProjectMember.Role`) and enforced server-side on every API endpoint. This is a real authorization implementation — not a pluggable stub — as the spec defines non-trivial RBAC requirements from day 1.

---

## AD User Lookup Decision (Resolves Q10)

**Decision: LDAP via Windows Integrated Authentication.**

Type-ahead search for team member addition, issue assignee selection, and Project Manager field uses `System.DirectoryServices.Protocols` with `AuthType.Negotiate`. The backend queries the corporate Active Directory LDAP endpoint using the application process identity (Windows Integrated Auth — no separate service account credentials required on domain-joined machines).

This provides real-time AD user search without maintaining a local user table. Users are resolved at interaction time; only UPNs are stored in the database (not a shadow user table).

**Note:** If the application is later migrated to Azure App Service (Linux), LDAP / Negotiate auth is not available. At that point, Microsoft Graph API (`GET /v1.0/users?$filter=...`) with App Service managed identity would replace LDAP. This migration path is straightforward — the service interface is the same; only the implementation changes.

---

## Frontend

| Aspect | Decision |
|--------|---------|
| **Framework** | React 18 + TypeScript |
| **Build tool** | Vite |
| **Hosting** | SWA CLI emulator (local, port 4280) |
| **Auth** | SWA built-in auth (`/.auth/login/aad`) |
| **Design system** | Seaboard Foods design tokens (`#02519B` primary, `#F0682E` accent, Lato, Material Icons) |
| **State management** | React Context (auth/session state) + TanStack Query (server state) |
| **Styling** | CSS Modules |
| **Rich text editor** | TBD by Developer — lightweight editor for Issue Description & Comments (e.g., TipTap, Quill) |
| **Standards** | `react-standards/SKILL.md` |

**Screen count:** 12 screens (per PROTOTYPE.md). All screens are navigable client-side (SPA). Issue Detail includes two attachment sections (general + resolution).

**Responsive:** Desktop + mobile layouts (breakpoints at 900px and 600px per prototype).

---

## Backend

| Aspect | Decision |
|--------|---------|
| **Framework** | ASP.NET Core 8 Web API |
| **Runtime** | .NET 8 |
| **Hosting** | Local — `dotnet run` (port 5296) |
| **API style** | REST |
| **ORM** | Entity Framework Core 8 with migrations |
| **OpenAPI** | Swashbuckle (mandatory per `dotnet-standards/SKILL.md`) |
| **Standards** | `dotnet-standards/SKILL.md` |

**Architecture:** 3-layer monolith — Presentation (Controllers), Business Logic (Services), Data Access (EF Core repositories). No DDD patterns. No separate microservices.

**API routing:** All backend routes are prefixed `/api/`. SWA CLI proxies `/api/*` requests to the local .NET backend.

**Concurrency:** Optimistic concurrency on Issue saves using EF Core `RowVersion` concurrency token (F20, Issue.RowVersion).

---

## Persistence

| Aspect | Decision |
|--------|---------|
| **Tier** | Enterprise |
| **Technology** | SQLite (POC) |
| **ORM** | Entity Framework Core 8 |
| **Migrations** | EF Core Code-First migrations |
| **Authentication** | N/A — file-based database (`pit_dev.db`) |
| **Standards** | `persistence-standards/SKILL.md` |

**Persistence tier signals:**

| Signal | Value | Tier indicated |
|--------|-------|---------------|
| P1 — Concurrent users | ~50 | Enterprise boundary |
| P2 — Data complexity | 10 entities, complex FK relationships, joins | Enterprise |
| P3 — Multi-device | Yes | Enterprise |
| P4 — Shared data | Yes — all 50 users read/write same records | Enterprise |
| P5 — Data volume | Modest (thousands to tens of thousands of rows) | Any tier |
| P6 — Compliance | No regulatory requirements stated | N/A |
| P7 — Enterprise data | Complex 10-entity schema; EF Core migrations will support SQL Server on Azure migration | Enterprise |

**POC note:** SQLite is used for the proof-of-concept to eliminate server infrastructure. EF Core migrations are written to be compatible with SQL Server so that migration to Azure SQL requires only a provider swap (`UseSqlite` → `UseSqlServer`).

---

## File Storage (Resolves Q3)

| Aspect | Decision |
|--------|---------|
| **Technology** | Local filesystem |
| **Base path** | Configurable — `LocalAttachmentOptions:BasePath` in appsettings |
| **Path format** | `{BasePath}/{projectId}/{issueId}/{Guid}_{filename}` |
| **Access** | Private — no web-accessible path; download proxied through backend |
| **Metadata** | Stored in SQLite (`Attachment` table) — filename, size, MIME type, uploader, timestamp, storage path, `IsResolutionAttachment` flag |
| **Binary data** | Stored on filesystem only — never in the database row |

**Implementation:** `LocalFileAttachmentService` in Infrastructure uses `System.IO` only. No Azure SDK, no Azurite, no managed identity required.

**Security:** Attachment binaries are served to clients via the .NET backend only (proxied `FileStream`). The backend validates the authenticated user has access to the issue before serving the file. Absolute filesystem paths are never returned to the client (prevents path traversal / URL-guessing attacks).

**Size limits:** F24 — 25 MB per file, 100 MB per issue. Enforced server-side before writing to disk.

**MIME type detection:** Server-side MIME validation on upload. `.eml` and `.msg` files receive `AttachmentType = Email` (F13).

**Migration path:** When migrating to Azure hosting, `LocalFileAttachmentService` is replaced by `BlobAttachmentService` behind the same `IAttachmentService` interface. No controller or service-layer changes required.

---

## Design Approach

**DDD: No**

**Decision:** Standard 3-layer architecture (Presentation → Service → Data Access). No DDD patterns (aggregates, bounded contexts, domain events, value objects).

**Rationale:**

| Signal | Assessment | DDD indicator |
|--------|-----------|--------------|
| Business logic complexity | Moderate: issue lifecycle state machine, milestone blocking computation, per-project RBAC — handled cleanly by service layer without aggregates | No |
| Bounded contexts | Single-domain application — all features serve the same issue-tracking concern; role administration is a supporting feature, not an independent bounded context | No |
| Team/org complexity | Single development team | No |
| Persistence tier | Enterprise (SQLite → Azure SQL on migration) | Yes |
| Domain language richness | The spec has domain vocabulary, but it maps naturally to CRUD operations without deep invariants requiring aggregate roots to protect | No |
| Expected lifespan | Long-lived internal tool | Yes |

**Conclusion:** Two signals favour DDD (Enterprise tier, long-lived), four do not. More importantly, the business logic — while requiring care — does not contain the deep invariants, consistency boundaries, or domain event needs that make DDD worth the ceremony. The complexity is authorisation complexity and status computation, both of which clean service-layer methods handle without aggregate roots.

Introducing DDD would trigger Enterprise Service Architecture (multiple Business/Data Services + APIM registration), which would be architecturally disproportionate for a small-user POC maintained by a single team. **KISS and YAGNI apply.**

---

## Security Architecture Highlights

### Authentication
- Entra ID via SWA built-in auth (`/.auth/login/aad`)
- No client-side auth libraries (no MSAL, no `@azure/msal-react`)
- Backend validates `X-MS-CLIENT-PRINCIPAL` header on every request (`SwaAuthHandler.cs`)

### Authorization (RBAC)
- Every API endpoint requires authentication — no unauthenticated routes except `/.auth/*` and health probe
- Per-project security roles (Admin / Member / Viewer) stored in `ProjectMember.Role` in SQLite
- Role enforcement in the service layer, validated server-side on every request
- Session role context (selected at login or switched mid-session) stored server-side in claims / session state — never trusted from client-supplied headers
- Role Selection flow (F44–F46): backend determines eligible roles from DB, not from client claims

### Data Access
- EF Core → SQLite: file-based database, no connection string password
- LDAP user lookup: `System.DirectoryServices.Protocols`, `AuthType.Negotiate` — Windows Integrated Auth, no stored credentials

### File Security
- Attachment binaries served only through authenticated backend endpoint (proxied `FileStream`)
- Local filesystem path never exposed to client
- MIME type validated server-side on upload; file size enforced before writing to disk

### OWASP Top 10 Baseline
- **Injection:** EF Core parameterized queries — no raw SQL string concatenation
- **Broken Auth:** Entra ID + SWA built-in auth; no custom session management
- **Broken Access Control:** Server-side RBAC on all write and sensitive read operations
- **Security Misconfiguration:** HTTPS enforced in production; TLS 1.2 minimum; security headers applied via middleware
- **Secrets Exposure:** No secrets exist in this POC beyond LDAP server config, which is non-sensitive. No plaintext passwords. LDAP uses Windows Integrated Auth. No secret management required for POC.

---

## Testing Strategy

| Layer | Framework | Scope |
|-------|---------|-------|
| Backend unit tests | xUnit + NSubstitute | Service layer business logic, state machine transitions, RBAC logic, MIME detection |
| Backend integration tests | ASP.NET Core `WebApplicationFactory` + SQLite in-memory | API endpoints (auth, RBAC enforcement, CRUD operations, file upload) |
| Frontend unit tests | Vitest + React Testing Library | Component rendering, form validation, role-selection logic |
| E2E tests | Playwright | All 9 user journeys, role-based access enforcement, attachment upload/download |

**Coverage target:** ≥ 80% (SPEC S7). Enforced as a CI gate.
**Pass gate:** All automated tests must pass before any deployment. 100% pass rate required — no skipped or known-failing tests in main branch.

Tester agent must contribute the detailed Testing Strategy to PLAN.md before Plan phase is considered complete.

---

## Open Questions — Resolved by this PLATFORM.md

| Q# | Resolution |
|----|-----------|
| **Q1** | **Local POC hosting selected.** `dotnet run` + SWA CLI emulator. Azure App Service is not selected for POC. |
| **Q2** | **Azure Entra ID** is the Windows Auth mechanism. SWA CLI built-in auth (`/.auth/login/aad`) provides seamless SSO on domain-joined workstations — no login form. |
| **Q3** | **Local filesystem** for attachment binaries. Private base path, served via authenticated backend proxy. Migrate to Azure Blob Storage on Azure hosting. |
| **Q10** | **LDAP** for AD user lookup (type-ahead search for assignee, team members, Project Manager). `System.DirectoryServices.Protocols`, `AuthType.Negotiate`. |

---

## Constraints for Downstream Agents

These constraints apply to all agents during Plan (Phase 2) and Implement (Phase 4).

| # | Constraint |
|---|-----------|
| C1 | **No MSAL client-side.** Authentication is handled entirely by SWA built-in auth. No `@azure/msal-react`, no `@azure/msal-browser`, no token acquisition in React code. |
| C3 | **No raw SQL.** All database interactions through EF Core. Parameterized queries for any `FromSqlRaw` calls if used. |
| C4 | **No DDD patterns.** No aggregates, no domain events, no bounded context modules. A clean service layer handles all business logic. Don't introduce DDD because it "feels right." |
| C5 | **No microservices / APIM.** Single monolithic backend. No separate Business Services or Data Services registered in API Management. |
| C6 | **Roles enforced server-side.** Frontend may use session role context for UX (show/hide controls) but must never be the authority for access decisions. Server-side RBAC is the only source of truth. |
| C7 | **Attachment binaries never in DB.** Attachment table stores metadata only (`StoragePath` points to local filesystem path). Binary content never serialised into SQL rows. |
| C8 | **No plaintext passwords.** LDAP uses Windows Integrated Auth — no stored credentials. No secret management required for POC. |
| C9 | **LDAP for user lookup.** Do not maintain a shadow `Users` table. Store UPNs; resolve display names via LDAP at query time (or cache briefly in memory). Microsoft Graph is the migration path for Azure hosting — not required for POC. |
| C10 | **WCAG 2.1 AA.** All screens must meet accessibility requirements (NF7). Designer and Developer are jointly responsible. |

---

## Agent Roster

### Plan Phase (Phase 2)

| Agent | Contribution |
|-------|-------------|
| ⚡ Developer | Backend architecture, API design, database schema, EF Core model, local dev setup |
| 🎨 Designer | Component specifications, accessibility annotations, responsive layout specs, Seaboard design token application |
| 🧪 Tester | Testing strategy: test levels, frameworks, coverage targets, E2E journey coverage, CI gate definition |
| 🏛️ Architect | Plan review — validate PLAN.md against this PLATFORM.md; security compliance (SC1–SC15); design compliance (DC1–DC9) |

### Implement Phase (Phase 4)

| Agent | Contribution |
|-------|-------------|
| ⚡ Developer | React frontend, .NET API, EF Core schema + migrations, SWA auth integration, file upload/download |
| 🎨 Designer | Design review, component QA, accessibility validation |
| 🧪 Tester | Unit tests, integration tests, E2E Playwright tests, coverage reporting |

### Release Phase (Phase 5)

| Agent | Contribution |
|-------|-------------|
| 🚀 Release Manager | Git staging, commit, push to dev branch; pre-push validation gates |
| 🛡️ Auditor | OWASP Top 10 audit (AUDIT.md) before code is pushed |
| 📋 Documentor | Technical documentation, API reference, deployment runbook |

---

## Decision Log

| Decision | Options Considered | Rationale |
|----------|------------------|-----------|
| Entra ID vs. NTLM/Kerberos | SWA built-in Entra ID vs. IIS Windows Auth | Azure cloud hosting is NOT selected for POC, but SWA CLI emulator provides Entra ID SSO locally — same no-login-form UX on domain-joined machines without requiring Azure App Service. |
| Azure SQL vs. MySQL | Azure SQL (Enterprise) vs. MySQL (Departmental) | SPEC NF4 explicitly names SQL Server / Azure SQL. EF Core migrations will target SQL Server for Azure migration. SQLite used for POC. |
| Local filesystem vs. Azure Blob Storage | Local filesystem vs. Azure Blob Storage | Local filesystem for POC — no Azure SDK, no storage account required. `IAttachmentService` interface isolates the implementation; migrate to `BlobAttachmentService` when moving to Azure hosting. |
| SQLite vs. Azure SQL | SQLite (POC) vs. Azure SQL (production) | SQLite for POC — no server infrastructure required. EF Core migrations will support SQL Server when migrating to Azure. Provider swap only (`UseSqlite` → `UseSqlServer`). |
| DDD: No vs. DDD: Yes | Clean 3-layer vs. DDD bounded contexts | Business logic is moderate CRUD + state transitions + RBAC. No deep invariants requiring aggregate roots. DDD + Enterprise Service Architecture would be architecturally disproportionate for a small-user POC. KISS and YAGNI apply. |
| REST vs. GraphQL | REST API vs. GraphQL | Resource-based CRUD operations map cleanly to REST. No consumer-specific field querying requirements that would justify GraphQL overhead. |
