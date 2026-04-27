# PLATFORM.md — StarLog Time Tracking Application

> **Status:** Draft — Awaiting User Approval
> **Author:** 🏛️ Architect
> **Created:** 2026-03-24
> **Project:** StarLog
> **Phase:** 3 — Classify
> **Source:** SPEC.md (Approved), PROTOTYPE.md (Approved)

---

## 1. Classification Summary

| Field | Value |
|-------|-------|
| **Work Category** | Application |
| **Multi-Category** | No |
| **Enterprise Domain** | IT Strategy, Governance & PMO |
| **Capability** | Portfolio & Project Mgmt (PMO) |
| **Sub-Capability** | Resource Capacity Planning |
| **API Style** | REST |
| **DDD** | No |

### Category Rationale

StarLog is a **single-category Application**. All 7 user journeys describe humans interacting with screens — logging time, reviewing dashboards, approving entries, generating reports, managing admin settings. The prototype defines 7 screens and 20 UI components.

- **Not Integration:** No data pipelines, ETL, or external system data imports. The AD sync and Graph API email are application-level integrations handled by the backend, not standalone integration workloads.
- **Not standalone Visualization:** Reports are coded into the application (sortable grids, CSV/Excel/PDF export). No Power BI, Tableau, or standalone dashboards.
- **Not Analysis:** No notebooks, statistical modeling, or exploratory data work.

---

## 2. Platform Decisions

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Custom web app with complex UX (7 screens, 20 components, interactive forms, charts). React is the default pro-code frontend per technology landscape. Mobile-first responsive design required (NFR-04). |
| **Backend** | Azure App Service (.NET 8+, REST API) | Server-side logic required: authentication, RBAC enforcement, database access, Graph API email, AD user sync. .NET is the default backend per technology landscape. REST is appropriate for standard CRUD operations on well-defined resources (time entries, projects, tasks, users). |
| **Scheduled Jobs** | Azure Functions (.NET, timer trigger) | Monday noon CST email reminder (FR-14) is an event-driven, short-lived task triggered on a schedule — textbook Azure Functions use case. CRON expression: `0 0 18 * * 1` (Monday 18:00 UTC = 12:00 CST). |
| **Persistence** | Azure SQL Database | Enterprise tier. See §3 for signal evaluation. Traditional relational data (users, projects, tasks, time entries, approvals) with ACID requirements. Azure SQL is the safest general-purpose enterprise choice per platform classification matrix. |
| **Authentication** | SWA Built-in Authentication (Entra ID) | Per `identity-auth/SKILL.md`: all SWA-hosted apps use SWA built-in auth. No MSAL libraries. SWA handles login/logout via `/.auth/login/aad` and `/.auth/logout`. Backend reads identity from `X-MS-CLIENT-PRINCIPAL` header. Frontend reads identity from `GET /.auth/me`. |
| **Authorization** | Stub (Roles Config) | Multi-user app with 3 roles (Resource, Manager, Admin). Ships with pluggable authorization abstraction per `identity-auth/SKILL.md`. Stub implementation backed by app-managed role assignments (FR-05, FR-18). |
| **Email** | Microsoft Graph API | Spec decision OQ-02 selected Graph API as default (leverages existing Entra ID integration). SMTP as fallback. Used for Monday noon reminder emails (FR-14). |

---

## 3. Persistence Tier Rationale

Enterprise tier selected based on evaluation of all 7 persistence signals from `platform-classification/SKILL.md`:

| # | Signal | Question | Assessment | Tier Indicated |
|---|--------|----------|------------|---------------|
| P1 | User count | How many concurrent users? | 200+ concurrent (NFR-02) | **Enterprise** |
| P2 | Data complexity | Structured relational data with joins? | Yes — users, projects, tasks, time entries, approvals, manager relationships. Multiple foreign keys, status workflows, aggregation queries for reports. | Enterprise |
| P3 | Multi-device | Does the user need data on multiple devices? | Yes — responsive web app, desktop and tablet (NFR-04). Users may access from any device. | MySQL or Enterprise |
| P4 | Shared data | Do multiple users read/write the same data? | Yes — managers read their reports' time entries; admins manage all users, projects, and settings. Approval workflow spans users. | MySQL or Enterprise |
| P5 | Data volume | Estimated row count? | Significant: 200+ users × ~5 time entry rows/week × 52 weeks × 3 years retention = ~156,000+ time entry rows, plus projects, tasks, audit logs. | MySQL or Enterprise |
| P6 | Compliance | Regulatory or audit requirements? | Yes — 3-year data retention (NFR-07), email delivery logging for audit (UJ-06), entry status change tracking. | **Enterprise** |
| P7 | Integration | Does the app connect to enterprise data? | Yes — Active Directory (Entra ID) for user provisioning, Microsoft Graph API for email. | **Enterprise** |

**Scoring:** P1 (200+ users) and P6 (3-year retention with audit) independently require Enterprise tier. P7 (AD integration) reinforces it. No lower tier is viable.

### Enterprise Sub-Decision

Per the enterprise sub-decision matrix:

| Sub-signal | Applies? | Notes |
|------------|----------|-------|
| Data already in Fabric | No | New application, no existing Fabric data |
| Traditional relational, existing SQL ecosystem | **Yes** | Relational schema (users, projects, tasks, entries, approvals). Standard transactional CRUD with joins and aggregations. |
| Document store, flexible schema | No | Well-defined relational schema |

**Decision: Azure SQL Database** — traditional relational, transactional workload, well-suited for Entity Framework Core ORM.

---

## 4. DDD Decision

**DDD: No**

| Signal | Assessment | DDD Implication |
|--------|-----------|----------------|
| Business logic complexity | Moderate. Approval workflow (Draft → Submitted → Approved) is a simple state transition, not a rich state machine. Pre-population is a query pattern, not domain logic. No complex business rules, invariants, or cross-entity constraints beyond standard validation. | **No DDD** — CRUD with a straightforward status workflow. |
| Bounded contexts | Single concern: time tracking. Projects, tasks, users, and time entries are all part of one cohesive model. No distinct business areas that need separate models or vocabularies. | **No DDD** — single-context app. |
| Persistence tier | Enterprise (Azure SQL). Enterprise tier *can* justify DDD, but tier alone doesn't mandate it. | Neutral — tier supports DDD but doesn't require it. |
| Expected lifespan | Standard departmental tool. Defined scope in SPEC.md with explicit out-of-scope items (no payroll, no billing, no forecasting). | **No DDD** — bounded scope, not expected to evolve into a complex multi-domain system. |
| Domain language | Generic IT terms (projects, tasks, hours, resources). No specialized ubiquitous language that requires careful modeling. | **No DDD** — no vocabulary complexity. |

**Architecture: Straightforward layered architecture** — Controllers → Services → Repositories. This provides clean separation of concerns (DC6) without the ceremony of aggregates, domain events, or bounded contexts.

**Constraint:** Agents must NOT introduce DDD patterns (aggregates, value objects, domain events, bounded contexts, repository-per-aggregate) in PLAN.md or implementation. If future requirements reveal hidden complexity, a PLATFORM.md revision can be requested.

---

## 5. Identity & Authorization

### Identity Provider

| Field | Value |
|-------|-------|
| **IdP** | Microsoft Entra ID |
| **Auth mechanism** | SWA Built-in Authentication |
| **Frontend auth** | `/.auth/login/aad` (login), `/.auth/me` (identity), `/.auth/logout` (logout). No MSAL libraries. |
| **Backend auth** | `X-MS-CLIENT-PRINCIPAL` header injected by SWA. Parse and validate in middleware. |
| **Local dev** | SWA CLI emulates auth flow. Three-process stack: .NET (5296) + Vite (5173) + SWA CLI (4280). |

**Rationale:** All StarLog users are internal IT resources with Microsoft accounts in the organization's Entra tenant. Entra ID is the default IdP for internal enterprise apps per `identity-auth/SKILL.md`.

### Authorization Mode

| Field | Value |
|-------|-------|
| **Mode** | Stub (Roles Config) |
| **Roles** | Resource (default), Manager, Admin |
| **Role source** | App-managed. Admins assign roles within StarLog (FR-18). Not derived from Entra ID groups. |
| **Pattern** | Pluggable authorization abstraction with stub implementation. Middleware checks role on protected endpoints. Can be upgraded to a real RBAC provider later without touching business logic. |

**Rationale:** Multi-user app with 3 distinct access levels. Role assignments are managed inside the application by Admins, not derived from AD groups. The pluggable abstraction keeps the door open for future upgrades without over-engineering now.

---

## 6. Agent Roster

### Planning Phase (Phase 4)

| Agent | Responsibility |
|-------|---------------|
| ⚡ **Developer** | Component design, API design, data model, service layers, technology decisions |
| 🎨 **Designer** | UI component specs, interaction design, responsive behavior, accessibility |
| 🏗️ **Platform Engineer** | Infrastructure-as-code (Bicep), Azure resource provisioning, CI/CD pipeline design |
| 🧪 **Tester** | Testing strategy, test levels, framework selection, coverage targets |

### Implementation Phase (Phase 6)

| Agent | Responsibility |
|-------|---------------|
| ⚡ **Developer** | Frontend React code, backend .NET API, Azure Functions, database migrations |
| 🎨 **Designer** | Design system application, component styling, responsive CSS |
| 🏗️ **Platform Engineer** | Bicep templates, Azure resource deployment, SWA configuration |
| 🧪 **Tester** | Unit tests, integration tests, E2E tests, accessibility tests |
| 📋 **Documentor** | User documentation, API documentation |
| 🛡️ **Auditor** | Security audit (OWASP Top 10), AUDIT.md |
| 🚀 **Release Manager** | Git-based deployment, pipeline execution, release validation |

---

## 7. Platform Constraints

These constraints are binding on all downstream agents. Violations will be flagged during plan review.

| # | Constraint | Enforced By |
|---|-----------|-------------|
| PC-01 | All frontend code must be **React + TypeScript**, deployed to **Azure Static Web Apps**. | 🏛️ Architect |
| PC-02 | All backend API code must be **C# .NET 8+**, deployed to **Azure App Service**. | 🏛️ Architect |
| PC-03 | Scheduled email reminder must use **Azure Functions** with a timer trigger (CRON: `0 0 18 * * 1` — Monday 18:00 UTC / 12:00 CST). | 🏛️ Architect |
| PC-04 | Persistence must use **Azure SQL Database** with **Entity Framework Core** as the ORM. | 🏛️ Architect |
| PC-05 | Authentication must use **SWA built-in auth** (Entra ID provider). **No MSAL libraries.** Frontend uses `/.auth/me`; backend reads `X-MS-CLIENT-PRINCIPAL`. | 🏛️ Architect |
| PC-06 | Authorization uses **pluggable abstraction with Stub (Roles Config)** implementation. 3 roles: Resource, Manager, Admin. | 🏛️ Architect |
| PC-07 | Email must use **Microsoft Graph SDK** (.NET). | 🏛️ Architect |
| PC-08 | API style is **REST**. No GraphQL. | 🏛️ Architect |
| PC-09 | **No DDD patterns.** Layered architecture: Controllers → Services → Repositories. No aggregates, domain events, or bounded contexts. | 🏛️ Architect |
| PC-10 | UI must follow **Seaboard Foods design system** (`design-system/SKILL.md`). | 🏛️ Architect |
| PC-11 | **Mobile-first** responsive design. Breakpoints at 600px and 900px (per PROTOTYPE.md §6). | 🏛️ Architect |
| PC-12 | **WCAG 2.1 Level AA** accessibility compliance (NFR-03). | 🏛️ Architect |
| PC-13 | Local development uses **three-process stack**: .NET (5296) + Vite (5173) + SWA CLI (4280). | 🏛️ Architect |

---

## 8. Relevant Skills

Agents must read these skills during Plan (Phase 4) and Implement (Phase 6) phases:

| Skill | File | Used By | Purpose |
|-------|------|---------|---------|
| React Standards | `react-standards/SKILL.md` | ⚡ Developer, 🎨 Designer | Frontend project structure, component patterns, SWA deployment |
| .NET Standards | `dotnet-standards/SKILL.md` | ⚡ Developer | Backend API patterns, dependency injection, coding conventions |
| Azure Standards | `azure-standards/SKILL.md` | 🏗️ Platform Engineer | Bicep conventions, App Service / SWA / Functions provisioning |
| Design System | `design-system/SKILL.md` | ⚡ Developer, 🎨 Designer | Seaboard Foods UI tokens, component patterns, typography, navigation |
| Identity & Auth | `identity-auth/SKILL.md` | ⚡ Developer, 🏗️ Platform Engineer | SWA built-in auth, Entra ID, authorization abstraction templates |
| Security Architecture | `security-architecture/SKILL.md` | All planning agents | Security principles, PLAN.md compliance checklist (SC1–SC15) |
| Design Principles | `design-principles/SKILL.md` | All planning agents | Universal design principles, PLAN.md compliance checklist (DC1–DC9) |
| Testing Standards | `testing-standards/SKILL.md` | 🧪 Tester | Test levels, framework selection, coverage targets, 100% pass gate |
| Persistence Standards | `persistence-standards/SKILL.md` | ⚡ Developer | Azure SQL patterns, Entity Framework Core conventions |

---

## 9. Prototype Complexity Signals

Captured from PROTOTYPE.md to inform planning effort estimation:

| Signal | Value |
|--------|-------|
| Screens | 7 (Login, Dashboard, Time Entry, Manager Dashboard, Reports, Admin Panel, Email Preview) |
| UI Components | 20 (AppShell, SidebarNav, GradientHeader, StatusChip, MetricCard, BarChart, TrendChart, WeeklyGrid, WeekNavigator, FilterPanel, DataGrid, ExportDropdown, ConfirmModal, ToastNotification, TabBar, InlineEdit, EmailPreviewCard, LoginCard, EmptyState, AddRowButton) |
| User Roles | 3 (Resource, Manager, Admin) |
| User Journeys | 7 (Weekly Time Entry, Dashboard View, Manager Review & Approval, Admin Management, Report Generation, Missing Time Reminder, Pre-Population) |
| Functional Requirements | 26 (FR-01 through FR-26) |
| Non-Functional Requirements | 9 (NFR-01 through NFR-09) |
| Open Design Questions | 5 (DQ-01 through DQ-05 from PROTOTYPE.md — to be resolved during Plan phase) |

---

*End of PLATFORM.md*
