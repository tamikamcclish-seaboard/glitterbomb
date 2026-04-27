# PLATFORM.md — Executive Work Cockpit
**Version:** 1.0  
**Date:** 2026-04-07  
**Author:** 🏛️ Architect  
**Status:** Awaiting Approval  
**Based on:** SPEC.md v1.0, PROTOTYPE.md v1.0

---

## 1. Work Category

| Field | Value |
|-------|-------|
| **Primary Category** | Application |
| **Sub-Category** | Internal Web Application |
| **Classification Rationale** | SPEC.md defines three human personas (Executive, Delegate, Viewer) interacting with a UI through 8 user journeys — all of which involve clicking, typing, viewing, and navigating screens. No data movement between systems is required. No exploratory/statistical analysis is required. The embedded dashboard (KPI strip + aging table) is a coded component, not a standalone Power BI or Tableau report, so it stays within the Application category. |
| **Multi-Category?** | No — single category. The dashboard and delegation decay views are React components inside the application, not separate visualization artifacts. |

---

## 2. Platform Selection

### 2.1 Frontend

| Decision | Value |
|----------|-------|
| **Technology** | React + TypeScript |
| **Build Tool** | Vite |
| **Hosting** | Azure Static Web Apps (SWA) |
| **Rationale** | The team has developer capacity for pro-code. The UX is custom, complex, and interactive (state machine dropdowns, slide-over panels, modal flows, aging color bands, responsive mobile layout). React + TypeScript on SWA is the approved default for all pro-code web frontends per `technology-landscape/SKILL.md`. Power Apps is not appropriate here — the domain requires complex interaction patterns beyond low-code capabilities. |
| **SWA Tier** | Free tier acceptable for dev/prototype environment. Standard tier required for production (custom domain, increased SLA). |

### 2.2 Backend

| Decision | Value |
|----------|-------|
| **Technology** | .NET 8 Web API (C#) |
| **API Style** | REST |
| **Hosting** | Azure App Service (Linux) |
| **Rationale** | The backend requires server-side business logic (state machine enforcement, timing/aging engine, delegation decay computation, RBAC authorization), database access, and JWT/identity validation. Azure App Service (.NET) is the approved primary backend per `technology-landscape/SKILL.md`. Node.js was not requested by the user or spec. GraphQL is not warranted — the data model is straightforward and all consumers are the single SWA frontend. REST is the correct API style. |
| **App Service Tier** | B1 Linux (dev/prototype environment) |

### 2.3 Persistence

| Decision | Value |
|----------|-------|
| **Tier** | Enterprise |
| **Technology** | Azure SQL Database |
| **Rationale** | See detailed signal analysis below. |

**Persistence Signal Analysis:**

| Signal | Assessment | Tier Implication |
|--------|-----------|-----------------|
| P1 — User count | Small (~5–20 users for a single-executive deployment), but concurrent multi-user shared data required | MySQL or Enterprise |
| P2 — Data complexity | High. Work items join to update logs, status history, time-in-status records, hold cycles, and delegation records. Complex aggregation queries for aging calculations and decay detection. | Enterprise |
| P3 — Multi-device | Yes — NFR-11 requires mobile responsiveness; data must be accessible across devices | Enterprise or MySQL |
| P4 — Shared data | Yes — Executive, Delegates, and Viewers all read/write the same work items | Enterprise or MySQL |
| P5 — Data volume | Low (~500 open work items at scale, per NFR-04). Well within MySQL capability. | Any tier |
| P6 — Compliance / Audit | **Yes** — NFR-10 mandates an immutable, non-repudiable audit trail on all writes. FR-22 makes the Update Log immutable. This is a compliance-grade requirement. | **Enterprise** |
| P7 — Enterprise integration | No — no external system connections required in v1. | No constraint |

**Verdict: Enterprise tier is required by P6 (compliance/audit).** P2 (complex relational queries) confirms this. The state machine with time-tracking requires full ACID transaction support. Complex aging aggregations (total active time, time-per-status, hold cycle counts) benefit from Azure SQL's full T-SQL feature set.

**Enterprise sub-decision:** Data is NOT already in Fabric. No global distribution requirement. No flexible/document schema need — the domain is strongly relational (work items → status history → update logs → time tracking). Azure SQL Database is the correct choice. CosmosDB's eventual consistency model would complicate the state machine's ACID requirements and is not warranted.

| Field | Value |
|-------|-------|
| **Azure SQL Tier** | Basic / S0 (dev/prototype environment) |
| **ORM** | Entity Framework Core (EF Core) with code-first migrations |
| **Query approach** | EF Core for standard CRUD; raw parameterized T-SQL for complex aging aggregations (where LINQ would be inefficient) |

### 2.4 Authentication & Authorization

> **Important note for downstream agents:** SPEC.md Section 6 (NFR-01) references MSAL. The approved authentication pattern per `identity-auth/SKILL.md` is **SWA Built-in Authentication** — which eliminates client-side MSAL entirely. SWA handles the Entra ID OAuth/OIDC flow via `/.auth/login/aad`. There is no `@azure/msal-react` or `@azure/msal-browser` dependency. Agents must follow the `identity-auth/SKILL.md` pattern, not the SPEC.md reference to MSAL.

| Decision | Value |
|----------|-------|
| **Identity Provider** | Microsoft Entra ID (Azure AD) |
| **Auth Pattern** | SWA Built-in Authentication — `/.auth/login/aad`, `/.auth/logout`, `/.auth/me` |
| **Frontend auth** | `getSwaUser()` calling `GET /.auth/me` per `identity-auth/SKILL.md` template |
| **Backend auth** | `X-MS-CLIENT-PRINCIPAL` header injected by SWA; API validates this header on every request |
| **No MSAL** | Do not add `@azure/msal-browser` or `@azure/msal-react` — SWA handles the full OAuth/OIDC flow |
| **Authorization mode** | Roles-based — `Stub (Roles Config)` initially; Entra ID groups mapped to application roles |
| **Roles** | `Executive` (full access), `Delegate` (read all; write assigned items), `Viewer` (read-only) |
| **Role source** | Entra ID group membership → SWA role assignments via `roles` in `staticwebapp.config.json` |
| **Session** | SWA manages token lifecycle. Access tokens ≤ 1 hour (Entra ID default). 8-hour inactivity per NFR-03 enforced at application layer. |
| **Local development** | SWA CLI (`npx @azure/static-web-apps-cli`) — emulates full auth flow on port 4280 |

### 2.5 Supporting Services

| Service | Purpose | Tier |
|---------|---------|------|
| **Azure Key Vault** | Database connection strings, any future API keys — never stored in code or app config files | Standard (shared) |
| **Azure App Service Configuration** | Reference Key Vault secrets as environment variables | Built into App Service |

### 2.6 Region

| Decision | Value |
|----------|-------|
| **Primary region** | `eastus` |
| **Rationale** | NFR-09 requires US data residency. `eastus` is the primary US East region; lowest latency for East Coast enterprise headquarters. Consistent with existing organizational Azure footprint. |

---

## 3. DDD Decision

| Decision | Value |
|----------|-------|
| **DDD Prescribed** | **No** |

**Signal Assessment:**

| DDD Signal | Assessment |
|-----------|-----------|
| Business logic complexity | The state machine and timing engine are meaningful domain rules, but they are well-bounded and manageable in a standard service layer. A configuration-driven state machine in a service class is sufficient — no Aggregate roots or Domain Events needed. |
| Bounded contexts | Single domain: Work Item management. All features (delegation, hold, update log, aging) are facets of one core entity. There is no case for splitting into bounded contexts. |
| Team/org complexity | Single development team for a single executive's tool. |
| Persistence tier | Enterprise (Azure SQL) — this is the one signal that leans toward DDD. However, this project is using Enterprise tier for compliance/audit and relational complexity, not because it has enterprise-scale domain complexity. |
| Expected lifespan | Medium — utility tool for an executive team. Valuable and maintainable, but not a high-churn enterprise platform. |

**Rationale:** Despite the Enterprise persistence tier, DDD would add ceremony without benefit. The domain is a single bounded context (Work Item). The "complex" logic (state machine, timing engine) is a handful of service classes with clear inputs and outputs — not a distributed domain requiring aggregates, domain events, or bounded context libraries. Standard layered architecture (Controller → Service → Repository → EF Core) is the right choice. KISS wins.

**Agents must NOT introduce:** Domain aggregates, value objects as classes, domain event patterns, MediatR, CQRS, event sourcing, or bounded context patterns.

---

## 4. Agent Roster

### Plan Phase (Phase 4 — PLAN.md)

| Agent | Responsibility in Plan |
|-------|----------------------|
| ⚡ **Developer** | Overall architecture, component design, API design (routes + DTOs), data model (EF Core schema), state machine design, timing engine design, seeding strategy, testing strategy (unit + integration) |
| 🎨 **Designer** | Component specifications (aging band colors, status chip variants, slide-over panel behavior), accessibility review (WCAG 2.1 AA compliance plan, keyboard navigation, ARIA), responsive breakpoints, dark mode / color contrast ratios, Seaboard design system token mapping |
| 🧪 **Tester** | Test strategy section of PLAN.md — test levels (unit, integration, E2E), framework selection, coverage targets per user journey, state machine test matrix (all valid/invalid transitions), performance test approach for NFR-04/NFR-05 |

**Not included in Plan phase:** 🏗️ Platform Engineer (no Bicep IaC for prototype-phase dev environment; manual Azure portal provisioning is acceptable), 🔌 Integrator (no integrations), 📊 Analyst (no data analysis), 📈 Visualizer (dashboard is coded React, not Power BI/Tableau)

### Implement Phase (Phase 5 — Code)

| Agent | Responsibility in Implement |
|-------|-----------------------------|
| ⚡ **Developer** | All application code: React frontend, .NET API, EF Core schema + migrations, seed data, unit tests, integration tests |
| 🎨 **Designer** | Component-level UX review, accessibility validation during implementation, design system token application |
| 🧪 **Tester** | Test execution, E2E test authoring (Playwright), test coverage validation, regression suite |
| 🛡️ **Auditor** | OWASP Top 10 validation before release (produces AUDIT.md) |
| 📋 **Documentor** | API documentation, user guide, deployment runbook |

---

## 5. Infrastructure (Dev Environment)

| Resource | Configuration | Notes |
|----------|--------------|-------|
| **Azure Static Web Apps** | Free tier | Frontend hosting; SWA Built-in Auth provider = `aad` (Entra ID) |
| **Azure App Service** | B1 Linux, .NET 8 stack | Backend API hosting |
| **Azure SQL Database** | Basic / S0, `eastus` | Work Cockpit database; TDE enabled by default |
| **Azure Key Vault** | Standard tier, `eastus` | Connection string for Azure SQL; App Service references via Key Vault reference syntax |
| **Local dev stack** | SWA CLI (4280) + Vite (5173) + .NET API (5296) | Three-process local stack per `identity-auth/SKILL.md` |

**Provisioning approach (dev/prototype):** Manual Azure portal provisioning is acceptable for the dev environment. No Bicep IaC is required at this phase. If the project proceeds to a production deployment, Platform Engineer should be added to the agent roster and Bicep templates created.

---

## 6. Security Constraints

The following PLAN.md Security Compliance items (SC1–SC15) apply to this project. PLAN.md must address each one.

| # | Principle | Required in PLAN.md |
|---|-----------|-------------------|
| **SC1** | Security First | Authoring confirmation that security was considered during architecture — auth first, not deferred |
| **SC2** | Observability | Structured logging strategy (Serilog or Microsoft.Extensions.Logging), Application Insights integration, health check endpoint |
| **SC3** | Separation of Duties | Frontend never touches the database directly; API handles all business logic; SWA injects identity, backend validates it |
| **SC4** | Least Privilege | Entra ID roles scoped to the minimum required (Executive / Delegate / Viewer); Azure SQL connection with least-privilege SQL principal; App Service managed identity where possible |
| **SC5** | Zero Trust | Every API request must validate `X-MS-CLIENT-PRINCIPAL` header; no unauthenticated routes on the API except `/api/health`; role is never trusted from client-supplied fields |
| **SC6** | Ownership | Component ownership table in PLAN.md (Developer owns API + frontend; Tester owns test suite; Auditor owns AUDIT.md) |
| **SC7** | Defense in Depth | Layers: SWA auth gate (identity layer), .NET authorization policies (app layer), EF Core parameterized queries (data layer), HTTPS enforced by SWA + App Service (transport layer) |
| **SC8** | Secure by Design | Auth scaffolded in Sprint 1 tasks — not deferred to a polish phase |
| **SC9** | Least Exposure | API only accessible via SWA proxy (`/api/*` routes); no direct App Service URL exposed to users; CORS locked to SWA origin only |
| **SC10** | Identity | SWA Built-in Auth with Entra ID (`aad` provider); `staticwebapp.config.json` routes `/*` to `authenticated` role; backend validates `X-MS-CLIENT-PRINCIPAL`; no MSAL on frontend |
| **SC11** | Auditability | NFR-10 mandates all writes logged with Entra ID user ID + timestamp; Update Log is immutable (FR-22); structured logging with correlation IDs on all API requests |
| **SC12** | Fail Securely | API returns generic error responses (no stack traces to clients); authorization failures return 403 (not 401 to distinguish from auth failures); default deny on authorization check misses |
| **SC13** | Data Protection | Azure SQL TDE enabled (platform default); HTTPS enforced on SWA and App Service; connection strings in Key Vault — never in `appsettings.json` committed to source control; no PII in log payloads |
| **SC14** | Automation | No Bicep IaC required for dev/prototype; manual provisioning acceptable; EF Core migrations are the automated schema management mechanism; GitHub CI/CD gate recommended before production |
| **SC15** | App Security | All API inputs validated with data annotations + FluentValidation (title length, description length, hold reason 10–500 chars per FR-09); EF Core parameterized queries (no string-concatenated SQL); CSRF protection via SWA auth cookie — not a concern for API-only calls with header auth |

---

## 7. Design Constraints

The following design principles from `design-principles/SKILL.md` govern all downstream agents. PLAN.md must document compliance with DC1–DC9.

| Principle | Constraint for this project |
|-----------|---------------------------|
| **DRY** | Create shared React components for: `StatusChip`, `AgingBand`, `RiskFlag`, `WorkItemRow`. Create shared .NET helpers for: aging calculation, state machine transitions. No per-screen copies of these patterns. |
| **KISS** | Standard layered architecture: Controller → Service → Repository → EF Core. No microservices, no event sourcing, no CQRS, no MediatR. If a junior developer can't follow it in 5 minutes, simplify it. |
| **YAGNI** | Implement only what is in SPEC.md v1.0. No admin panels, no export functionality, no reporting APIs, no email/Teams notification integration, no multi-executive tenant model — all explicitly excluded in SPEC.md Section 8. |
| **SoC** | React components handle presentation only. API controllers handle routing and request validation only. Service classes handle business logic (state machine, timing, decay detection). Repository classes handle data access. No skipping layers. |
| **Open/Closed** | Status state machine implemented as a configuration object (a dictionary or constant lookup) — NOT a chain of if/else or switch statements. Adding a new state requires adding to the configuration, not editing business logic. |
| **Encapsulation** | API controllers do not reference EF Core `DbContext` directly — only service interfaces. Frontend components do not call the API directly — only via a typed API service layer (`workItemService.ts`, etc.). |
| **Loose Coupling** | Frontend and backend communicate only through the defined REST API contract (OpenAPI spec). No shared code or shared types between frontend and backend except via the API contract. |
| **SSOT** | State machine transition table defined once (in backend service). Aging band thresholds defined once (config or constants). SPEC.md is the single source of requirements — no divergence with PLAN.md. |

---

## 8. NFR Compliance Map

| NFR | Requirement | Platform Fulfillment |
|-----|-------------|---------------------|
| **NFR-01** | Authentication via Entra ID, no unauthenticated routes | SWA Built-in Auth (`aad`) — `staticwebapp.config.json` routes `/*` to `authenticated`; backend validates `X-MS-CLIENT-PRINCIPAL` on every request |
| **NFR-02** | RBAC — Executive / Delegate / Viewer | Entra ID group membership → SWA role assignments → .NET `[Authorize(Roles = "...")]` authorization policies per controller/action |
| **NFR-03** | Session — ≤ 1 hour tokens, 8-hour inactivity | Entra ID access token lifetime ≤ 1 hour (platform default); 8-hour inactivity enforced at React application layer (activity monitor → force `/.auth/logout`) |
| **NFR-04** | Dashboard load < 2s for 500 open items | Azure SQL indexed queries (indexes on: `Status`, `Priority`, `AssigneeId`, `ActiveTimeMinutes`, `LastUpdatedAt`); React Query caching with `staleTime` configuration; pagination on Work Item Table |
| **NFR-05** | Mutations < 500ms | Lightweight .NET 8 API (minimal latency overhead); EF Core with connection pooling; Azure SQL S0 sufficient for single-executive data volumes; targeted index strategy on mutation paths |
| **NFR-06** | WCAG 2.1 Level AA | MUI (Material UI) base components with accessible ARIA roles; color contrast ≥ 4.5:1 enforced in Seaboard design system tokens; no information conveyed by color alone (aging bands use text labels + color); keyboard navigation throughout; 🎨 Designer validates during implement |
| **NFR-07** | Latest 2 versions of Edge, Chrome, Safari | React + Vite produces modern ES module output compatible with all three; Browserslist config set to `last 2 versions` |
| **NFR-08** | Hosting on Azure SWA + App Service | Azure Static Web Apps (frontend), Azure App Service B1 Linux (backend) — exactly as specified |
| **NFR-09** | Data residency in US Azure region | All resources provisioned in `eastus` |
| **NFR-10** | Immutable audit trail on all writes | Update Log entity (FR-19–FR-22) stores all system and user-generated events; `FR-22` immutability enforced at API layer (no DELETE/UPDATE on log entries); soft delete on work items (FR-04) — never hard delete; acting user's Entra ID recorded on every write |
| **NFR-11** | Mobile responsive (≥ 375px) | React responsive layout per PROTOTYPE.md mobile wireframes; MUI responsive breakpoints; mobile-first design approach (375px → 768px → 1366px+) |

---

## 9. Open Questions — Resolved

These open questions from SPEC.md Section 10 are resolved by the Architect for the Plan phase. Downstream agents must treat these as decided.

| # | Question | Resolution | Rationale |
|---|----------|-----------|-----------|
| **OQ-01** | Notification channel (Nudges + delegation assignments) | **In-app only for v1. Email and Teams deferred to v2.** No external notification service (SendGrid, Teams webhook) required in v1. | Keeps the backend surface area minimal. SPEC.md Section 8 exclusion 9 already excludes automated notifications. The Nudge action is logged in the Update Log (FR-18) — the assignee sees it when they open the app. This is sufficient for v1. |
| **OQ-02** | Expected Update Cadence — per-item or per-assignee? | **Per-item cadence.** Each work item carries its own `ExpectedUpdateCadenceDays` (integer 1–30) set at delegation time. | Per-item model matches SPEC.md FR-15 exactly and is simpler to implement. Per-assignee defaults would require an additional settings entity and complicate the schema without meaningful benefit in a single-executive context. |
| **OQ-03** | Hold threshold for "Overdue On Hold" flag | **Global system setting stored in the database Settings table, default 14 days.** Configurable by Executive persona via settings UI. | Per-item threshold is overly granular for v1; per-status-transition is unnecessarily complex. A single global threshold with a settings screen is the KISS-compliant choice. The Settings entity is a single row (key/value) — trivial to implement. |
| **OQ-04** | Soft delete recovery UI | **No explicit Trash view in v1.** Recovery is an administrative/API operation only. | SPEC.md Section 8 does not require a Trash view. Adding one is YAGNI. Soft delete is stored in the database (FR-04: `IsDeleted` flag, `DeletedAt` timestamp). Recovery can be performed via direct DB query or a future admin endpoint if the need arises. |
| **OQ-05** | Assignee scope | **Open to any user in the tenant directory.** Entra ID Graph API people picker, no group restriction in v1. | Restricting to a specific group (e.g., direct reports only) requires an Entra ID group configuration that is organization-specific and not available without IT collaboration. Open tenant directory is simpler to implement and gives the Executive maximum flexibility. This can be narrowed in v2 if needed. |
| **OQ-06** | Database technology | **Azure SQL Database.** See Section 2.3 above for the full signal analysis. | Relational model, ACID transactions for state machine, complex T-SQL aggregations for aging engine, audit compliance requirement (NFR-10), EF Core ORM support — all point to Azure SQL. CosmosDB's document model and eventual consistency are not appropriate for this domain. |

---

## 10. Platform Constraints for Downstream Agents

These are binding constraints that PLAN.md and all implementation agents must respect.

1. **No MSAL on the frontend.** SWA Built-in Auth handles all Entra ID flows. See `identity-auth/SKILL.md` for the approved pattern.  
2. **No DDD patterns.** No aggregates, domain events, MediatR, CQRS, or bounded context patterns. Standard layered architecture only.  
3. **No Bicep IaC in v1.** Manual Azure portal provisioning is acceptable for the dev/prototype environment.  
4. **No external integrations.** No email, Teams, ServiceNow, or any other external system connection. In-app notifications only.  
5. **No file attachments.** Architecture must not include blob storage, Azure Storage, or file upload endpoints.  
6. **EF Core only for data access.** No direct ADO.NET (except for raw parameterized queries in performance-critical read paths). No Dapper.  
7. **All SQL in `eastus`.** No replica, no secondary region, no geo-redundancy required for dev/prototype.  
8. **Connection strings in Key Vault.** Never hardcoded in `appsettings.json` committed to source control; use `appsettings.Development.json` (git-ignored) locally and Key Vault references in App Service.  
9. **State machine is server-side.** All transition validation must occur in the .NET API service layer. Frontend enforces UX affordance (only showing valid options) but the API is the authoritative guard.  
10. **Update Log is append-only.** No endpoint to edit or delete Update Log entries. This is an NFR-10 compliance requirement.

---

*PLATFORM.md produced by 🏛️ Architect. All downstream agents must comply with the decisions documented here. Changes to platform selections require Architect review and user approval before proceeding.*
