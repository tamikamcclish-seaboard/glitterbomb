# PLATFORM.md — 1471-HR Award System (Blink Recognition Platform)

> **Status:** Draft — Awaiting User Approval
> **Author:** 🏛️ Architect
> **Created:** 2026-04-10
> **Project:** 1471-HR Award System
> **Phase:** 3 — Classify
> **Source:** SPEC.md (Draft)

---

## 1. Classification Summary

| Field | Value |
|-------|-------|
| **Work Category** | Application + Integration |
| **Multi-Category** | Yes |
| **Enterprise Domain** | Human Resources |
| **Capability** | Employee Relations |
| **Sub-Capability** | Employee Engagement |
| **API Style** | REST |
| **DDD** | No |

### Category Rationale

This is a **multi-category project** spanning Application and Integration.

**Application:** User journeys UJ-05 (reward selection portal), UJ-08 (budget dashboard), UJ-09 (HR admin interface), and UJ-10 (reporting) describe humans interacting with screens — configuring rules, selecting rewards, viewing dashboards, generating reports. This requires a custom web application.

**Integration:** User journeys UJ-01–UJ-04 (automated recognition triggers), UJ-06 (payroll data transmission), and UJ-07 (physical card generation) describe scheduled/event-driven data flows between ADP HRIS, the recognition engine, email/Blink delivery, and payroll systems (ADP/UKG). These are integration workloads.

- **Not standalone Visualization:** Reports are coded into the application (sortable grids, CSV/Excel export). No Power BI or Tableau.
- **Not Analysis:** No notebooks, statistical modeling, or exploratory data work.

---

## 2. Platform Decisions

### Application Segment

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Custom web app with multiple screens: reward selection portal, HR admin interface, budget dashboard, reports. React is the default pro-code frontend. Mobile-responsive for production worker reward redemption. |
| **Backend** | Azure App Service (.NET 8+, REST API) | Server-side logic: RBAC enforcement, database access, reward processing, report generation, integration orchestration. .NET is the default backend. REST is appropriate for CRUD on well-defined resources. |
| **Persistence** | Azure SQL Database | Enterprise tier. See §3 for signal evaluation. Relational data: employees, recognition events, rewards, budgets, audit logs. ACID requirements for reward transactions. |
| **Authentication** | SWA Built-in Authentication (Entra ID) | HR staff and managers authenticate via Entra ID. SWA handles login/logout. Backend reads identity from `X-MS-CLIENT-PRINCIPAL`. |
| **Employee Reward Auth** | Token-based link (no Entra ID) | Production workers without email/Entra accounts use time-limited token links (via QR code on physical card or supervisor delivery) to access reward selection. |
| **Authorization** | Stub (Roles Config) | Roles: Employee, Manager, HR Admin, Payroll/Finance. Ships with pluggable authorization abstraction. |

### Integration Segment

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Recognition Engine** | Azure Functions (.NET, timer trigger) | Daily scheduled checks for birthdays, anniversaries, first days, and manager notifications. Event-driven, short-lived tasks — textbook Azure Functions. CRON: `0 0 6 * * *` (daily at midnight CST / 06:00 UTC). |
| **ADP Integration** | Azure Functions (.NET, timer/HTTP trigger) | Daily employee data sync from ADP HRIS API. Scheduled import with HTTP endpoint for on-demand sync. |
| **Payroll Export** | Azure Functions (.NET, timer/HTTP trigger) | Scheduled or on-demand reward transaction export to ADP and UKG. SFTP file delivery or API call depending on OQ-03/OQ-04 resolution. Manual CSV/Excel fallback available. |
| **Email Delivery** | Microsoft Graph API | Recognition emails and manager notifications. Leverages existing Entra ID integration. |
| **Physical Card Generation** | Application backend (PDF generation) | QuestPDF or similar for generating printable recognition cards. Cards queued in the application for HR to print. |

### Shared Infrastructure

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Secrets** | Azure Key Vault | Connection strings, ADP API credentials, Graph API secrets, token signing keys. |
| **Monitoring** | Application Insights | Structured logging, integration health monitoring, recognition event tracking. |
| **Infrastructure** | Bicep | Infrastructure-as-code for all Azure resources. |
| **CI/CD** | Azure DevOps Pipelines | Automated build and deployment. |

---

## 3. Persistence Tier Rationale

Enterprise tier selected based on evaluation of all 7 persistence signals:

| # | Signal | Question | Assessment | Tier Indicated |
|---|--------|----------|------------|---------------|
| P1 | User count | How many concurrent users? | ~5,400 employees (reward redemption), ~50+ HR/managers active | **Enterprise** |
| P2 | Data complexity | Structured relational data with joins? | Yes — employees, recognition events, reward transactions, budgets, audit logs, integration logs. Multiple foreign keys, aggregation queries. | Enterprise |
| P3 | Multi-device | Does the user need data on multiple devices? | Yes — HR on desktop, production workers on mobile for reward redemption. | Enterprise |
| P4 | Shared data | Do multiple users read/write the same data? | Yes — HR manages config, employees claim rewards, managers view reports, payroll reads transactions. | Enterprise |
| P5 | Data volume | Estimated row count? | Significant: ~5,400 employees × 4 event types × 1+ years + reward transactions + audit logs = 50,000+ rows/year. 7-year retention (NFR-07) = 350,000+ rows. | Enterprise |
| P6 | Compliance | Regulatory or audit requirements? | Yes — 7-year retention for tax compliance (NFR-07), immutable reward transactions (NFR-10), payroll integration audit trail (FR-19). | **Enterprise** |
| P7 | Integration | Does the app connect to enterprise data? | Yes — ADP HRIS, ADP Payroll, UKG Payroll, Microsoft Graph. | **Enterprise** |

**Scoring:** P1 (5,400 users) and P6 (7-year tax compliance retention) independently require Enterprise tier. P7 (ADP/UKG integration) reinforces it.

**Decision: Azure SQL Database** — traditional relational, transactional workload with ACID requirements for reward transactions and audit logging.

---

## 4. DDD Decision

**DDD: No**

| Signal | Assessment | DDD Implication |
|--------|-----------|----------------|
| Business logic complexity | Moderate. Recognition triggering is date-based matching (not complex domain logic). Reward selection is a simple state machine (pending → selected → finalized). Budget tracking is additive. | **No DDD** — event-driven CRUD, not rich domain logic. |
| Bounded contexts | Two logical areas (recognition/rewards and integrations) but tightly coupled. No independent vocabularies or conflicting models. | **No DDD** — can be served by a single model with clear service separation. |
| Persistence tier | Enterprise (Azure SQL). Enterprise *can* justify DDD, but this workload doesn't need it. | Neutral. |
| Expected lifespan | Departmental tool replacing a SaaS product. Bounded scope. | **No DDD** — not expected to evolve into a multi-domain platform. |
| Domain language | Generic HR terms (employees, recognition, rewards, budgets). No specialized ubiquitous language. | **No DDD** — no vocabulary complexity. |

**Architecture: Layered architecture** — Controllers → Services → Repositories. Clean separation of concerns without DDD ceremony.

**Constraint:** Agents must NOT introduce DDD patterns in PLAN.md or implementation.

---

## 5. Identity & Authorization

### Identity Provider

| Field | Value |
|-------|-------|
| **Provider** | Microsoft Entra ID (via SWA built-in auth) |
| **Auth flow** | SWA Built-in Authentication (`/.auth/login/aad`) |
| **Frontend identity** | `GET /.auth/me` |
| **Backend identity** | `X-MS-CLIENT-PRINCIPAL` header |

### Employee Reward Redemption (No Entra ID)

| Field | Value |
|-------|-------|
| **Method** | Time-limited token link |
| **Token lifetime** | 30 days from recognition event |
| **Delivery** | QR code on physical card or link via supervisor |
| **Validation** | Token verified server-side, maps to specific employee + recognition event |

### Roles

| Role | Description | Access Level |
|------|-------------|-------------|
| **Employee** | Recognition recipient (email or production) | Personal reward selection, reward history |
| **Manager** | People manager with direct reports | Team recognition calendar, advance notifications |
| **HR Admin** | HR staff managing recognition program | Full admin: rules, rewards, budgets, reports, integrations |
| **Payroll** | Finance/payroll staff | Compliance reports, reward transaction export |

### Authorization Approach

Pluggable authorization abstraction per `identity-auth/SKILL.md`. Stub implementation backed by app-managed role assignments. Roles configured by HR Admins.

---

## 6. Platform Constraints

| ID | Constraint | Source |
|----|-----------|--------|
| **PC-01** | Frontend: React + TypeScript on Azure Static Web Apps | Application matrix |
| **PC-02** | Backend: .NET 8+ REST API on Azure App Service | Application matrix |
| **PC-03** | Recognition engine and integrations: Azure Functions (.NET, timer triggers) | Integration matrix |
| **PC-04** | Persistence: Azure SQL Database with EF Core | Persistence §3 |
| **PC-05** | HR/Manager auth: SWA Built-in Authentication (Entra ID) | Identity §5 |
| **PC-06** | Employee reward auth: Time-limited token links | Identity §5 |
| **PC-07** | Email delivery: Microsoft Graph API | Communication requirement |
| **PC-08** | Physical cards: PDF generation (server-side) | FR-08, FR-10 |
| **PC-09** | Secrets: Azure Key Vault with managed identity | Security requirement |
| **PC-10** | 7-year data retention for reward transactions | NFR-07 |
| **PC-11** | Immutable reward transactions (append-only) | NFR-10 |
| **PC-12** | Local dev: SWA CLI 3-process stack (frontend + backend + proxy) | Development standard |

---

## 7. Agent Assignments

### Plan Phase Agents

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | Application architecture, API design, data model, component design |
| 🏗️ Platform Engineer | Bicep modules, Azure resource provisioning |
| 🧪 Tester | Testing strategy, test plan |

### Implement Phase Agents

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | All application and integration code |
| 🏗️ Platform Engineer | Bicep/IaC files |
| 🧪 Tester | Unit, integration, and E2E tests |
| 🛡️ Auditor | OWASP validation, security audit |
| 📋 Documentor | README, API docs, user guide |
| 🚀 Release Manager | Git push to dev |

---

*End of PLATFORM.md*
