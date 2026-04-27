# PLATFORM ΓÇö USDA Report Management

> **Status:** Approved
> **Created:** April 14, 2026
> **Author:** ≡ƒÅ¢∩╕Å Architect
> **Spec:** SPEC.md (Approved)
> **Prototype:** PROTOTYPE.md (Approved)

---

## 1. Work Category Classification

| Field | Value |
|-------|-------|
| Primary Category | Application |
| Secondary Category | ΓÇö |
| Domain | Data & Analytics |
| Capability | Data Governance |
| Sub-Capability | External Source Registration & Lifecycle Management |

**Classification rationale:** All four user personas interact via a UI ΓÇö tables, forms, modals, CRUD operations, and structured workflows. The Fabric notebook trigger (`F2.9ΓÇôF2.12`) is a feature of the application (a fire-and-forget REST call from the backend), not a standalone Fabric integration artifact. The downstream sync from Azure SQL to Fabric warehouse is explicitly out of scope. No secondary Integration category is assigned.

---

## 2. Platform Selection

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Frontend | React + TypeScript (Azure SWA) | Specified in SPEC ┬º6.5. Complex interactive UI with sortable tables, multi-step modals, notifications, and MUI design system ΓÇö pro-code React is the right fit. |
| Backend | Azure App Service (.NET 8) | Spec leaves the runtime open ("Node.js or .NET ΓÇö you decide"). Per the approved backend routing decision tree, **.NET is the organizational default**. Node.js is only selected when the user explicitly requests it. .NET provides strong typing, superior EF Core / ADO.NET integration with Azure SQL, and enterprise-grade middleware for JWT validation via `X-MS-CLIENT-PRINCIPAL`. |
| API Style | REST | Simple resource-based CRUD (reports, inactivations). No complex data graphs requiring GraphQL. |
| Persistence ΓÇö Primary | Azure SQL Database | System of record for all application reads and writes. Enterprise tier confirmed by: multi-user (3 personas), shared data ownership, audit/compliance requirement (inactivation log), and enterprise integration (Fabric downstream sync). Per Enterprise sub-decision: data does NOT live in Fabric for app reads ΓåÆ **Azure SQL** is the correct choice over Fabric SQL Database. |
| Persistence ΓÇö Downstream | Fabric warehouse `wh_analytics_operational.warehouse` | Read-only downstream sync consumer. The application never reads from this source at runtime. Sync mechanism (Fabric pipeline or notebook) is TBD and out of scope for this application. |
| Auth | SWA Built-in Authentication (Entra ID / `aad` provider) | Internal enterprise users ΓÇö all have Microsoft accounts. SWA built-in auth is the **only approved authentication pattern** for SWA-hosted apps. See ┬º3.4 and Architect Notes ┬º9.1. |
| Authorization | Stub (Allow All within authenticated scope) | All authenticated personas share the same access level at MVP. No RBAC differentiation. Future enhancement per SPEC ┬º4. |
| Secrets | Azure Key Vault (Managed Identity) | Specified in SPEC ┬º6.5. Connection strings, Fabric workspace GUID, and any client credentials retrieved at runtime via Managed Identity ΓÇö never committed to source control. |
| Hosting ΓÇö Frontend | Azure Static Web Apps (Standard SKU) | SWA Standard required for linked backend (App Service) and custom auth configuration. Free SKU does not support App Service linking. |
| Hosting ΓÇö Backend | Azure App Service (.NET 8, Linux) | Standard App Service plan. Hosts the REST API. Managed Identity assigned for Key Vault access. |
| External Integration | Fabric REST API (Notebook Trigger) | Fire-and-forget POST to trigger `nb_usda_mpr_bronze_ingest` in workspace `3432c18a-242c-4924-9a8d-4082c8a79b56`. Authenticated via Managed Identity ΓåÆ Fabric REST API bearer token. Fabric job run ID surfaced in the response notification (SPEC F2.10). |

---

## 3. Technology Decisions

### 3.1 Frontend Stack

| Concern | Technology | Notes |
|---------|-----------|-------|
| Framework | React 18 + TypeScript | Functional components, hooks. No class components. |
| Build tool | Vite | Standard for SWA React deployments. |
| Component library | Material UI (MUI) v6 | Per Seaboard Foods design system v1.0. MUI Icons included. |
| State management | React Context API | Application state is localised ΓÇö a lightweight context for user identity and active report count. No Zustand/Redux required at this scope. |
| HTTP client | Native `fetch` (wrapped in typed service modules) | `src/services/apiClient.ts` wraps all `fetch` calls with auth header forwarding and typed responses. No Axios dependency. |
| Auth utilities | SWA auth pattern (`/.auth/me`) | `src/auth/swaAuth.ts` per `identity-auth/SKILL.md` template. See ┬º3.4. |
| Styling | MUI `sx` prop + CSS variables for Seaboard tokens | Lato font via Google Fonts. Design tokens: Primary Blue `#02519B`, Orange `#F0682E`, background `#F6F6F6`. |
| Testing | Vitest + React Testing Library | Colocated test files. |
| Accessibility | WCAG 2.1 AA | 4.5:1 contrast, ARIA labels on all interactive elements, keyboard nav. |
| Linting | ESLint + TypeScript-eslint | Enforced in CI. |

**Key frontend files:**
- `staticwebapp.config.json` ΓÇö routes, auth redirect to `/.auth/login/aad`, navigation fallback
- `src/auth/swaAuth.ts` ΓÇö `getSwaUser()`, `toCurrentUser()`, `logout()`
- `src/auth/UserProvider.tsx` ΓÇö `UserContext`, `useUser()` hook
- `src/services/apiClient.ts` ΓÇö typed fetch wrapper for all `/api/*` calls

### 3.2 Backend Stack

| Concern | Technology | Notes |
|---------|-----------|-------|
| Runtime | .NET 8 (C#) | LTS release. Linux App Service. |
| API pattern | Minimal API | Lean routing with route groups. No controller classes unless complexity warrants. |
| ORM / Data access | EF Core 8 (Code First) + parameterized raw SQL for audit atomicity | EF Core for entity mapping; raw parameterized SQL for the atomic inactivation transaction (update + insert in one scope). |
| Auth middleware | SWA `X-MS-CLIENT-PRINCIPAL` header parsing | Backend reads and decodes the Base64-encoded principal from the SWA-injected header on every request. No MSAL, no `Microsoft.Identity.Web` token acquisition from client. |
| Identity extraction | `ClaimsPrincipal` built from `X-MS-CLIENT-PRINCIPAL` | `added_by_upn`, `added_by_display_name`, `inactivated_by_upn`, `inactivated_by_display_name` sourced server-side ΓÇö never accepted from client request body. |
| Secrets | `Azure.Security.KeyVault.Secrets` + Managed Identity | `DefaultAzureCredential` at startup. |
| Fabric integration | `System.Net.Http.HttpClient` (typed client) | `IFabricService` / `FabricService` ΓÇö POST to Fabric REST API Job Scheduler endpoint with managed-identity Bearer token. Workspace GUID from Key Vault config. |
| Logging | `Microsoft.Extensions.Logging` + Application Insights | Structured logging. Auth events, data mutations, Fabric trigger outcomes. |
| API docs | Swashbuckle (OpenAPI / Swagger) | Mandatory per `dotnet-standards/SKILL.md`. Dev-only UI; JSON endpoint in all envs. |
| Testing | xUnit + NSubstitute | Unit tests for service layer. Integration tests with SQL test database. |
| Input validation | Data annotations + `FluentValidation` | URL format validation, min-length checks, duplicate name check at DB layer. |
| CORS | Explicit origin whitelist | Allowed origins: SWA URL only. Configured via `appsettings.{env}.json`, read from Key Vault in production. |

### 3.3 Persistence

**System of record: Azure SQL Database**

| Schema Object | Purpose |
|--------------|---------|
| `usda_reports` | Active/Inactive report catalog ΓÇö the authoritative table for all app reads and writes |
| `usda_report_inactivations` | Inactivation audit log ΓÇö FK to `usda_reports.report_id`, write-once records |

**Critical constraints:**
- All SQL access via **parameterized queries only** ΓÇö no string-concatenated SQL anywhere in the codebase.
- Duplicate report name check: case-insensitive `UPPER(report_name)` unique index on `usda_reports`.
- Inactivation is **atomic**: `UPDATE usda_reports SET status = 'Inactive'` and `INSERT INTO usda_report_inactivations` occur in a single database transaction.
- Managed Identity is the authentication mechanism for the App Service ΓåÆ Azure SQL connection. No SQL Server login credentials.

**Downstream consumer: Fabric warehouse**
- `wh_analytics_operational.warehouse.usda_reports` (renamed from `usda_mpr_reports`, `report_program` column added)
- This is a **one-way downstream sync** ΓÇö populated by a separate Fabric pipeline/notebook (TBD, out of scope).
- The application never reads from or writes to this table at runtime.

### 3.4 Authentication

| Aspect | Decision |
|--------|----------|
| Identity Provider | Microsoft Entra ID (`aad` provider) |
| Auth mechanism | **SWA Built-in Authentication** ΓÇö `/.auth/login/aad`, `/.auth/logout`, `/.auth/me` |
| Frontend auth | Zero client-side auth libraries. No MSAL. No `@azure/msal-react`. Frontend reads `GET /.auth/me` to obtain user identity. |
| Backend auth | `X-MS-CLIENT-PRINCIPAL` header (Base64-encoded, injected by SWA on every proxied request). Backend decodes and validates on every request. |
| Authorization | Stub (Allow All within authenticated scope). All authenticated users have equal access at MVP. |
| Local development | SWA CLI on port 4280 emulates the full auth flow with a mock login form. |
| Redirect on unauthenticated | `staticwebapp.config.json` returns HTTP 302 ΓåÆ `/.auth/login/aad` for all `/*` routes. |

**Three-process local dev stack:**

| Process | Port | Command |
|---------|------|---------|
| .NET API | 5296 | `dotnet run --launch-profile http` |
| Vite Dev Server | 5173 | `npm run dev` |
| SWA CLI | 4280 | `npm run swa` |

Users open **port 4280** only. SWA CLI proxies frontend (5173) and backend (5296 at `/api/*`).

### 3.5 External Integrations

| Integration | Direction | Auth | Notes |
|-------------|-----------|------|-------|
| **Fabric REST API ΓÇö Notebook Trigger** | Backend ΓåÆ Fabric | Managed Identity ΓåÆ OAuth 2.0 Bearer token | POST to Fabric Job Scheduler API. Payload: `{ "configuration": { "parameters": { "report_id": "<guid>" } } }`. Workspace GUID `3432c18a-242c-4924-9a8d-4082c8a79b56` from Key Vault config. Returns Fabric job run ID. Fire-and-forget ΓÇö no polling. |
| **Azure Key Vault** | Backend ΓåÆ Key Vault | Managed Identity | Connection strings, CORS allowed origins, Fabric workspace config. `DefaultAzureCredential` at startup. |
| **Entra ID** | SWA ΓåÆ Entra ID | SWA built-in (`aad`) | Login flow, token issuance. Backend identity extraction via `X-MS-CLIENT-PRINCIPAL`. No direct Entra API calls from application code. |
| **Azure SQL Database** | Backend ΓåÆ SQL | Managed Identity | `Authentication=Active Directory Managed Identity` in connection string. |

> **Fabric Notebook Prerequisite:** `nb_usda_mpr_bronze_ingest` must be parameterized to accept a `report_id` (GUID string) parameter before the "Run Now" feature can be activated (SPEC OQ8 resolution). This is a pre-implementation prerequisite for the Integrator ΓÇö not part of this application's implementation scope.

---

## 4. Source Folder Structure

Target folder: `source/usda-report-managment/` *(typo preserved per spec ΓÇö "managment" not "management")*

```
source/usda-report-managment/
Γöé
Γö£ΓöÇΓöÇ web/                                ΓåÉ React + TypeScript SPA (SWA app location)
Γöé   Γö£ΓöÇΓöÇ public/
Γöé   Γöé   ΓööΓöÇΓöÇ staticwebapp.config.json   ΓåÉ Routing, auth redirect, nav fallback (also at root)
Γöé   Γö£ΓöÇΓöÇ src/
Γöé   Γöé   Γö£ΓöÇΓöÇ auth/
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ swaAuth.ts             ΓåÉ getSwaUser(), toCurrentUser(), logout()
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ UserProvider.tsx       ΓåÉ UserContext, useUser() hook
Γöé   Γöé   Γö£ΓöÇΓöÇ components/                ΓåÉ Shared MUI components
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ AppShell.tsx           ΓåÉ Header + left-nav layout
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ Notification.tsx       ΓåÉ Slide-down toast (success/error)
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ ConfirmModal.tsx       ΓåÉ Reusable confirmation wrapper
Γöé   Γöé   Γö£ΓöÇΓöÇ features/
Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ active-reports/
Γöé   Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ ActiveReportsPage.tsx
Γöé   Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ ReportsTable.tsx
Γöé   Γöé   Γöé   Γöé   Γö£ΓöÇΓöÇ AddReportModal.tsx  ΓåÉ Step 1: form + Step 2: run selection
Γöé   Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ InactivateModal.tsx
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ inactive-reports/
Γöé   Γöé   Γöé       ΓööΓöÇΓöÇ InactiveReportsPage.tsx
Γöé   Γöé   Γö£ΓöÇΓöÇ hooks/
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ useReports.ts          ΓåÉ Data fetching + mutation hooks
Γöé   Γöé   Γö£ΓöÇΓöÇ services/
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ apiClient.ts           ΓåÉ Typed fetch wrapper for /api/* calls
Γöé   Γöé   Γö£ΓöÇΓöÇ types/
Γöé   Γöé   Γöé   ΓööΓöÇΓöÇ reports.ts             ΓåÉ UsdaReport, ReportInactivation, AddReportPayload
Γöé   Γöé   Γö£ΓöÇΓöÇ App.tsx
Γöé   Γöé   ΓööΓöÇΓöÇ main.tsx
Γöé   Γö£ΓöÇΓöÇ staticwebapp.config.json       ΓåÉ Duplicate at root for build output
Γöé   Γö£ΓöÇΓöÇ index.html
Γöé   Γö£ΓöÇΓöÇ package.json
Γöé   Γö£ΓöÇΓöÇ tsconfig.json
Γöé   ΓööΓöÇΓöÇ vite.config.ts
Γöé
Γö£ΓöÇΓöÇ api/                                ΓåÉ .NET 8 Web API (App Service backend)
Γöé   Γö£ΓöÇΓöÇ Controllers/                    ΓåÉ (if controller pattern chosen over minimal API)
Γöé   Γö£ΓöÇΓöÇ Endpoints/                      ΓåÉ Minimal API route groups
Γöé   Γöé   Γö£ΓöÇΓöÇ ReportsEndpoints.cs         ΓåÉ GET /api/reports, POST /api/reports
Γöé   Γöé   ΓööΓöÇΓöÇ InactivationsEndpoints.cs   ΓåÉ POST /api/reports/{id}/inactivate
Γöé   Γö£ΓöÇΓöÇ Models/
Γöé   Γöé   Γö£ΓöÇΓöÇ UsdaReport.cs
Γöé   Γöé   Γö£ΓöÇΓöÇ ReportInactivation.cs
Γöé   Γöé   Γö£ΓöÇΓöÇ AddReportRequest.cs
Γöé   Γöé   ΓööΓöÇΓöÇ InactivateReportRequest.cs
Γöé   Γö£ΓöÇΓöÇ Services/
Γöé   Γöé   Γö£ΓöÇΓöÇ IReportService.cs
Γöé   Γöé   Γö£ΓöÇΓöÇ ReportService.cs
Γöé   Γöé   Γö£ΓöÇΓöÇ IFabricService.cs
Γöé   Γöé   ΓööΓöÇΓöÇ FabricService.cs           ΓåÉ Fabric REST API notebook trigger
Γöé   Γö£ΓöÇΓöÇ Data/
Γöé   Γöé   Γö£ΓöÇΓöÇ AppDbContext.cs             ΓåÉ EF Core DbContext
Γöé   Γöé   ΓööΓöÇΓöÇ Migrations/
Γöé   Γö£ΓöÇΓöÇ Auth/
Γöé   Γöé   ΓööΓöÇΓöÇ SwaIdentityExtensions.cs   ΓåÉ X-MS-CLIENT-PRINCIPAL decoder, ClaimsPrincipal builder
Γöé   Γö£ΓöÇΓöÇ Program.cs
Γöé   Γö£ΓöÇΓöÇ appsettings.json
Γöé   Γö£ΓöÇΓöÇ appsettings.Development.json
Γöé   ΓööΓöÇΓöÇ UsdaReportManagement.Api.csproj
Γöé
ΓööΓöÇΓöÇ infra/                              ΓåÉ Bicep IaC (≡ƒÅù∩╕Å Platform Engineer)
    Γö£ΓöÇΓöÇ main.bicep
    Γö£ΓöÇΓöÇ parameters/
    Γöé   ΓööΓöÇΓöÇ dev.bicepparam
    ΓööΓöÇΓöÇ modules/
        Γö£ΓöÇΓöÇ swa.bicep
        Γö£ΓöÇΓöÇ appservice.bicep
        Γö£ΓöÇΓöÇ sql.bicep
        ΓööΓöÇΓöÇ keyvault.bicep
```

---

## 5. Agent Roster

| Phase | Agent | Responsibility |
|-------|-------|----------------|
| **Plan** | ΓÜí Developer | Frontend component architecture, API endpoint design, data access patterns, Fabric integration design |
| **Plan** | ≡ƒÄ¿ Designer | Design system compliance review, component layout spec, WCAG 2.1 AA validation |
| **Plan** | ≡ƒÅù∩╕Å Platform Engineer | Bicep templates (SWA, App Service, Azure SQL, Key Vault), Managed Identity RBAC, diagnostic settings |
| **Plan** | ≡ƒº¬ Tester | Testing strategy ΓÇö unit/integration/E2E coverage plan, test framework selection, 100% pass gate definition |
| **Implement** | ΓÜí Developer | React SPA, .NET API, EF Core migrations, Fabric REST client, auth utilities |
| **Implement** | ≡ƒÄ¿ Designer | MUI theme tokens, component visual QA, accessibility audit |
| **Implement** | ≡ƒÅù∩╕Å Platform Engineer | Azure resource provisioning, Managed Identity setup, Key Vault secrets, CI/CD Bicep execution |
| **Implement** | ≡ƒº¬ Tester | Vitest + RTL unit tests, xUnit backend tests, Playwright E2E tests, test execution gate |

---

## 6. DDD Flag

| Flag | Value |
|------|-------|
| DDD | **No** |
| Enterprise Persistence | **Yes** (Azure SQL Database) |

**Rationale ΓÇö DDD: No:**
Despite the Enterprise persistence tier, the business logic does not warrant DDD:
- **Single bounded context** ΓÇö the entire application concerns one domain object: the USDA report catalog entry. There are no competing models or context boundaries.
- **Simple CRUD + audit trail** ΓÇö operations are add, inactivate, and view. No complex domain rules, state machines, or multi-step workflows that require aggregate roots or domain events.
- **Small, stable team** ΓÇö no organizational boundary enforcement is needed.
- **YAGNI** ΓÇö introducing aggregates, domain events, and bounded-context architecture for what is essentially a governed list-management tool would add ceremony without value.

**What this means for implementation agents:** Do NOT introduce DDD patterns. No aggregates, domain events, bounded-context modules, or repository-per-aggregate patterns. A clean layered architecture (presentation ΓåÆ service ΓåÆ data) is the correct approach.

---

## 7. Security Requirements

The following OWASP Top 10 controls **must be explicitly addressed in PLAN.md** (Security section). SC references align with `security-architecture/SKILL.md`.

| OWASP | Control | SC | Requirement |
|-------|---------|-----|-------------|
| A01 Broken Access Control | All routes authenticated | SC5 | SWA `staticwebapp.config.json` restricts all `/*` to `authenticated` role. Backend validates `X-MS-CLIENT-PRINCIPAL` on every request. No endpoint is publicly accessible. |
| A02 Cryptographic Failures | HTTPS / TLS / secrets | SC13 | HTTPS-only enforced on SWA and App Service. TLS 1.2 minimum. Connection strings and API secrets in Key Vault ΓÇö never in source or deployed config files. |
| A03 Injection | Parameterized SQL | SC15 | **Zero tolerance for string-concatenated SQL.** All database access via EF Core or ADO.NET parameterized commands. URL input validated by format (RFC 3986) before persistence. |
| A04 Insecure Design | Audit integrity | SC3/SC11 | User identity for audit fields (`added_by_upn`, `inactivated_by_upn`) is extracted from the server-side `X-MS-CLIENT-PRINCIPAL` header ΓÇö never trusted from the client request body. |
| A05 Security Misconfiguration | CORS, error exposure | SC9/SC12 | CORS: explicit origin allowlist (SWA URL only). No wildcard. Backend catch blocks return generic messages ΓÇö no stack traces, no internal detail in HTTP responses. |
| A06 Vulnerable Components | Dependency scanning | SC14 | `npm audit` and `dotnet list package --vulnerable` in CI pipeline. |
| A07 Auth Failures | Token validation | SC5/SC10 | SWA Built-in Auth enforces Entra ID token validity. Backend middleware confirms `X-MS-CLIENT-PRINCIPAL` is present and parses cleanly on every API request. Requests without a valid principal are rejected with HTTP 401. |
| A08 Data Integrity | Atomic inactivation | SC11 | Update + audit insert in a single SQL transaction. Partial writes are rolled back. |
| A09 Logging & Monitoring | Structured logging | SC2/SC11 | Auth events, data mutations (add, inactivate), and Fabric trigger outcomes (success/fail + run ID) logged with structured fields using `ILogger`. Application Insights enabled on App Service. Log retention per enterprise policy. |
| A10 SSRF (Server-Side Request Forgery) | Fabric API URL locked | SC9 | The Fabric REST API endpoint URL and workspace GUID are sourced from Key Vault configuration ΓÇö not from any user-supplied input. Backend does not accept or proxy arbitrary URLs. |

---

## 8. Testing Strategy

| Test Level | Framework | Scope | Coverage Target |
|-----------|-----------|-------|----------------|
| **Unit ΓÇö Frontend** | Vitest + React Testing Library | Component rendering, hook logic, form validation, modal open/close, notification display, `swaAuth.ts` utilities | Core user interactions on all 4 screens |
| **Unit ΓÇö Backend** | xUnit + NSubstitute | `ReportService`, `FabricService`, `SwaIdentityExtensions` decoder, request validation, duplicate-name check logic | All service methods; all validation paths |
| **Integration ΓÇö Backend** | xUnit + `WebApplicationFactory` + SQL test DB | API endpoints (`GET /api/reports`, `POST /api/reports`, `POST /api/reports/{id}/inactivate`), EF Core migrations, auth header parsing, CORS policy | All endpoints, all HTTP methods, 401 on missing principal |
| **E2E** | Playwright | Journey 1 (View catalog), Journey 2 (Add report ΓÇö both Run Now and Schedule paths), Journey 3 (Inactivate with reason), Journey 4 (Inactive audit log view) | 4 SPEC user journeys |

**100% Pass Gate:** No deployment proceeds with failing tests at any level. All 4 user journeys must have green E2E coverage before the Implement phase is considered complete.

**Prerequisite:** Fabric notebook parameterization (OQ8) must be satisfied before Journey 2 "Run Now" E2E tests can execute end-to-end. Until satisfied, "Run Now" integration tests mock the `IFabricService`.

---

## 9. Architect Notes

### 9.1 ΓÜá∩╕Å MSAL Override

**SPEC.md ┬º6.1 states "Authentication SHALL use Microsoft Entra ID via MSAL (Microsoft Authentication Library)."** This is **overridden** by this PLATFORM.md.

Per `identity-auth/SKILL.md`: *"This is the only approved authentication pattern for SWA-hosted applications"* ΓÇö meaning **SWA Built-in Authentication**. MSAL (`@azure/msal-browser`, `@azure/msal-react`) is explicitly prohibited for SWA-hosted apps. The correct pattern is:
- Frontend: `GET /.auth/me` ΓåÆ identity. `/.auth/login/aad` ΓåÆ login. `/.auth/logout` ΓåÆ logout.
- Backend: `X-MS-CLIENT-PRINCIPAL` header ΓåÆ identity extraction.
- Zero client-side token management.

Developer must NOT install or import `@azure/msal-browser` or `@azure/msal-react`. Any plan proposing MSAL on the frontend is a platform violation.

### 9.2 Fabric Notebook Parameterization Prerequisite

The "Run Now" trigger feature (SPEC F2.9ΓÇôF2.12) depends on `nb_usda_mpr_bronze_ingest` being parameterized to accept `report_id` as a GUID string parameter. This is a **blocking prerequisite** ΓÇö the Integrator must complete this before the Developer can wire the trigger. PLAN.md must sequence this dependency explicitly.

### 9.3 Azure SQL Managed Identity Auth

The App Service must use **Entra ID authentication (Managed Identity)** for its Azure SQL connection ΓÇö not SQL login credentials. The connection string format is:
```
Server={server};Database={db};Authentication=Active Directory Managed Identity;Encrypt=True;
```
No `User ID` / `Password` in the connection string. No SQL logins. Platform Engineer must grant `db_datareader` + `db_datawriter` to the App Service Managed Identity in Azure SQL.

### 9.4 SWA Standard SKU Required

SWA Free SKU does not support a linked backend App Service. The Platform Engineer must provision SWA at **Standard SKU** to enable the managed backend link. This also enables custom domains and staging environments.

### 9.5 Atomic Inactivation Transaction

SPEC F3.8 requires inactivation to be atomic. Developer must implement this as a single `IDbContextTransaction` or raw `BEGIN TRANSACTION` / `COMMIT` block ΓÇö not as two sequential EF Core `SaveChanges()` calls. This is a correctness requirement, not an optimization.

### 9.6 Fabric Warehouse Table Rename ΓÇö Out of Scope, But a Prerequisite

SPEC ┬º8.1 recommends renaming `usda_mpr_reports` ΓåÆ `usda_reports` in `wh_analytics_operational.warehouse` and adding a `report_program` column. This migration **must be completed before downstream sync is activated**, but it is **NOT implemented by this application**. The Integrator or Data Engineer must handle this as a prerequisite Fabric artifact. Developer should document this dependency in PLAN.md.

### 9.7 CORS Watch Point

The backend CORS policy must allowlist the deployed SWA URL and the local SWA CLI port (4280) for the Development environment. Plans that specify `AllowAnyOrigin()` will be flagged as a platform violation.

### 9.8 Source Folder Typo ΓÇö Preserved by Design

The target folder `source/usda-report-managment/` contains a deliberate typo ("managment" not "management") that matches the existing workspace folder convention (`source\usda-report-managment\` already exists per workspace structure). All agents must use this exact spelling ΓÇö no silent corrections.
