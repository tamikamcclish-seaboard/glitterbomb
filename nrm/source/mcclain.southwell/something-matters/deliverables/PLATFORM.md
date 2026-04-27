# Guymon Visitor Sign-In Kiosk — PLATFORM.md

> **Status:** Draft — Pending User Approval
> **Phase:** 3 — Classify
> **Author:** 🏛️ Architect
> **Date:** 2026-04-09
> **Spec:** [SPEC.md](SPEC.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)

---

## Work Category

**Category: Application**

| Signal | Evidence | Category |
|--------|----------|----------|
| Users interact via UI | iPad kiosk form (public), receptionist dashboard, admin views | Application |
| User journeys describe screen interactions | Visitor taps/types, receptionist monitors, admin manages contacts | Application |
| Personas are humans using screens | Visitor, Receptionist, Admin/Security, Host Contact | Application |
| No data movement between systems | Email notification is an application feature, not a separate integration | Not Integration |
| No notebooks, statistical analysis, or ML | None described | Not Analysis |
| No BI reports, Power BI, or Tableau | None described | Not Visualization |

**Single-category project.** No multi-category segmentation required.

---

## Platform Selection

### Hosting

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Default pro-code frontend. Kiosk runs in Safari on iPad. Admin views run in desktop browser. SWA provides built-in auth and global CDN. |
| **Backend** | Azure App Service (.NET 8+) | Default backend runtime. Handles REST API, Entra ID authentication via SWA header forwarding, email notification dispatch, MySQL data access. |

### API Style

| Style | Decision | Rationale |
|-------|----------|-----------|
| **REST** | ✅ Selected | Standard resource-based API. Endpoints: visitors (POST, GET), contacts (CRUD), purposes (GET). No complex nested data graph warranting GraphQL. |

### Persistence Tier

**Tier: Departmental → MySQL**

| # | Signal | Value | Implication |
|---|--------|-------|-------------|
| P1 | User count | ~5 concurrent admin/receptionist users + public kiosk terminal | Departmental (not Enterprise) |
| P2 | Data complexity | Structured relational — visitors, contacts, purposes with foreign keys | Relational DB required |
| P3 | Multi-device | Yes — iPad kiosk writes, desktop admin reads | Server-side persistence required |
| P4 | Shared data | Yes — kiosk writes visitor records, receptionist/admin views read them | Server-side persistence required |
| P5 | Data volume | ~200 sign-ins/day × 365 days × 3 years ≈ 220K rows. ~500 contacts. | MySQL handles easily |
| P6 | Compliance | 3-year data retention for food processing plant governance | Departmental sufficient — no regulatory mandate for Enterprise |
| P7 | Integration | No enterprise data connections required | No Enterprise requirement |

**Technology:** MySQL (built into Azure App Service). Standard SQL. Entity Framework Core as the ORM. Code-first migrations.

**Why not other tiers:**
- Browser/Embedded — ruled out by P3 (multi-device) and P4 (shared data)
- Enterprise (SQL Server / Fabric SQL / CosmosDB) — over-engineered for ~5 admin users and 220K rows with no cross-system data needs

---

## Design Approach

**DDD: No** — Standard layered architecture.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple CRUD + notification dispatch. No workflows, state machines, or complex domain rules. | DDD not warranted |
| Bounded contexts | Single concern — visitor sign-in management | No context boundaries to model |
| Persistence tier | Departmental (MySQL) | Below Enterprise threshold for DDD |
| Expected lifespan | Medium — plant-level operational tool | Simple architecture sufficient for maintenance |
| Domain language | Generic fields (name, company, purpose, date) | No specialized ubiquitous language needed |

**Implication:** Downstream agents must NOT introduce DDD patterns (aggregates, domain events, bounded contexts, repository-per-aggregate). Use straightforward layered architecture: Controllers → Services → Data Access (EF Core).

---

## Identity & Authorization

### Authentication

| Setting | Value |
|---------|-------|
| **Identity Provider** | Entra ID (Azure AD) |
| **Auth Mechanism** | SWA Built-in Authentication |
| **Frontend Auth** | `/.auth/login/aad` — zero client-side auth libraries (no MSAL) |
| **Backend Auth** | `X-MS-CLIENT-PRINCIPAL` header decoded by `SwaAuthHandler` (production) / `DevAuthHandler` (development) |
| **Local Dev** | SWA CLI on port 4280 proxying to Vite (5173) + .NET API (5296) |

### Authorization

| Setting | Value |
|---------|-------|
| **Mode** | Stub (Roles Config) |
| **Roles** | `Receptionist` — read-only dashboard access. `Admin` — full access (contacts CRUD, historical log, export). |
| **Kiosk** | No authentication required. Public POST endpoint for visitor sign-in. Rate-limited. |
| **Route Protection** | `staticwebapp.config.json` gates all routes except `/.auth/*` and kiosk-specific routes as `authenticated`. Kiosk route(s) allowed for `anonymous`. |

### Auth Topology

```
┌─────────────────────────────────────────────────────────────┐
│                     KIOSK (iPad Safari)                     │
│                                                             │
│  Public route (anonymous) ──▶ POST /api/visitors            │
│  No login required            Rate-limited, validated       │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                  ADMIN / RECEPTIONIST (Desktop)              │
│                                                             │
│  SWA authenticates ──▶ /.auth/login/aad ──▶ Entra ID       │
│  SWA injects X-MS-CLIENT-PRINCIPAL header                   │
│  Backend decodes header ──▶ ClaimsPrincipal with roles      │
│  Controller [Authorize(Roles = "Admin")] enforces access    │
└─────────────────────────────────────────────────────────────┘
```

---

## Technology Stack Summary

| Layer | Technology | Version / Notes |
|-------|-----------|-----------------|
| Frontend Framework | React + TypeScript | Latest stable. Vite build tooling. |
| Frontend Hosting | Azure Static Web Apps | Built-in CDN, auth, custom domains |
| Backend Runtime | .NET 8+ (C#) | Azure App Service (Linux) |
| API Style | REST | JSON payloads, standard HTTP verbs |
| ORM | Entity Framework Core | Code-first migrations, MySQL provider |
| Database | MySQL | Azure App Service built-in MySQL |
| Authentication | Entra ID via SWA Built-in Auth | No MSAL — cookie-based |
| Email Notification | SMTP or Microsoft Graph API | Send arrival notifications to host contacts |
| CSS / Design | Seaboard Foods Design System | Brand tokens, Lato font, WCAG 2.1 AA |
| Testing | Vitest (frontend), xUnit (backend) | Per testing standards |
| Infrastructure | Bicep (IaC) | App Service + SWA + MySQL provisioning |

---

## Platform Constraints for Downstream Agents

These constraints are binding on all agents participating in Plan and Implement phases.

| # | Constraint | Applies To |
|---|-----------|------------|
| C1 | Frontend must be React + TypeScript hosted on Azure SWA. No other frontend framework. | ⚡ Developer |
| C2 | Backend must be .NET 8+ (C#) on Azure App Service. No Node.js backend. | ⚡ Developer |
| C3 | Persistence must be MySQL (Departmental tier). No SQLite, no SQL Server, no CosmosDB. | ⚡ Developer |
| C4 | REST API only. No GraphQL. | ⚡ Developer |
| C5 | Authentication via SWA Built-in Auth (Entra ID). No MSAL. No custom JWT issuance. Follow `identity-auth/SKILL.md` templates. | ⚡ Developer |
| C6 | Kiosk sign-in endpoint is public (anonymous). Must be rate-limited and input-sanitized. | ⚡ Developer |
| C7 | DDD: No. Standard layered architecture only. No aggregates, domain events, or bounded contexts. | ⚡ Developer |
| C8 | Infrastructure provisioned via Bicep. No portal click-ops. Follow `azure-standards/SKILL.md`. | 🏗️ Platform Engineer |
| C9 | Seaboard Foods design system tokens must be applied. Follow `design-system/SKILL.md`. | ⚡ Developer |
| C10 | WCAG 2.1 AA compliance. Touch targets ≥ 44×44px on kiosk. Keyboard navigation on admin views. | ⚡ Developer |
| C11 | 3-year data retention policy. Implement as DB-level or application-level retention. | ⚡ Developer |
| C12 | HTTPS enforced. TLS 1.2 minimum. No HTTP endpoints. | 🏗️ Platform Engineer |
| C13 | Three-process local dev stack: .NET API (5296) + Vite (5173) + SWA CLI (4280). | ⚡ Developer |
| C14 | Mobile-first design — kiosk screens must work on iPad portrait and landscape. | ⚡ Developer |

---

## Agent Roster

### Plan Phase (Phase 4)

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | Application architecture, component design, API design, data model, frontend structure |
| 🏗️ Platform Engineer | Infrastructure design — Bicep modules, App Service config, SWA config, MySQL provisioning |

**No 🎨 Designer in Plan** — PROTOTYPE.md is already approved and provides complete design direction (6 screens, wireframes, component library, interaction notes, accessibility approach).

### Implement Phase (Phase 6)

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | All application code — React frontend, .NET API, EF Core data layer, email notifications |
| 🏗️ Platform Engineer | Bicep templates, deployment configuration, Azure resource provisioning |
| 🧪 Tester | Unit tests (Vitest + xUnit), integration tests, E2E tests for user journeys |
| 📋 Documentor | README, deployment guide, operational runbook |
| 🛡️ Auditor | OWASP Top 10 validation, security review, AUDIT.md |
| 🚀 Release Manager | Git operations, deployment pipeline, release gates |

---

## Domain Classification

| Level | Value |
|-------|-------|
| **Domain (L1)** | Security & Risk |
| **Capability (L2)** | Governance & Compliance |
| **Sub-Capability (L3)** | Visitor Management |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-09 | 🏛️ Architect | Initial classification — Application, SWA + App Service (.NET), MySQL, DDD: No |
