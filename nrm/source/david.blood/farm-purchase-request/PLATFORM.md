# PLATFORM ΓÇö Farm Purchase Request System

## Classification

| Dimension | Decision |
|-----------|----------|
| **Category** | Application |
| **Sub-categories** | None (single-category project) |

### Rationale

The spec describes a web application where Farm Managers browse a catalog, add items to a cart, and submit purchase requests. Procurement Staff manage the catalog and review requests. All user journeys involve interacting with a UI. There is no data pipeline, analytics, or visualization component ΓÇö this is a straightforward **Application**.

---

## Hosting

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Pro-code web app with custom shopping UX. Team has developer capacity. Default for pro-code frontends. |
| **Backend** | Azure App Service (.NET 8) | Server-side logic required for catalog CRUD, request submission, authentication, and RBAC. .NET is the default backend runtime. |

---

## API Style

| Style | Rationale |
|-------|-----------|
| **REST** | Default. Simple resource-based API (items, cart, requests). No complex data graph or multi-consumer field selection needs. |

---

## Persistence

| Dimension | Decision | Rationale |
|-----------|----------|-----------|
| **Tier** | Departmental | 15 concurrent users. Shared data (catalog items, requests). Structured relational data. No compliance/audit requirements. No enterprise data integration. |
| **Technology** | SQL Server ΓÇö LocalDB (dev), Azure SQL Serverless (prod) | Standard SQL Server dialect. LocalDB for local development (zero infra). Azure SQL Serverless for production (auto-pause, pay-per-use). Same T-SQL throughout. |

### Persistence Signal Assessment

| # | Signal | Value | Conclusion |
|---|--------|-------|------------|
| P1 | User count | ~15 concurrent | Departmental |
| P2 | Data complexity | Relational (items, categories, requests, line items) | MySQL sufficient |
| P3 | Multi-device | Yes (multiple farm managers) | Server-side DB needed |
| P4 | Shared data | Yes (shared catalog, requests visible to procurement) | Server-side DB needed |
| P5 | Data volume | ~1,000 items + requests over time | Well within SQL Server capacity |
| P6 | Compliance | None stated | No enterprise tier needed |
| P7 | Integration | None for v1 | No enterprise tier needed |

---

## Design Approach

| Dimension | Decision | Rationale |
|-----------|----------|-----------|
| **DDD** | No | Simple CRUD operations. Single bounded context (procurement). Departmental persistence tier. Targeted tool with limited business logic. No state machines or complex workflows. |

**Implication:** Agents must NOT introduce DDD patterns (aggregates, domain events, bounded contexts, repositories). Use simple service + data access patterns.

---

## Authentication & Authorization

| Dimension | Decision |
|-----------|----------|
| **Identity Provider** | Entra ID (Azure AD) |
| **Auth Method** | MSAL + SWA built-in auth (frontend) ΓåÆ Bearer token ΓåÆ App Service validates (backend) |
| **Roles** | Farm Manager, Procurement Staff |
| **Enforcement** | UI-level (route guards) + API-level (role-based authorization attributes) |

---

## Agent Roster

### Phase 4 ΓÇö Plan

| Agent | Responsibility |
|-------|---------------|
| ΓÜí Developer | Frontend React architecture, backend .NET API design, data model, component breakdown |
| ≡ƒÅù∩╕Å Platform Engineer | Bicep modules for SWA + App Service + MySQL |
| ≡ƒÄ¿ Designer | Component design review, accessibility validation |
| ≡ƒº¬ Tester | Testing strategy ΓÇö unit, integration, E2E frameworks and coverage targets |

### Phase 6 ΓÇö Implement

| Agent | Responsibility |
|-------|---------------|
| ΓÜí Developer | All frontend and backend source code |
| ≡ƒÅù∩╕Å Platform Engineer | Bicep infrastructure-as-code |
| ≡ƒÄ¿ Designer | Visual QA against prototype |
| ≡ƒº¬ Tester | Write and execute all tests |
| ≡ƒ¢í∩╕Å Auditor | OWASP + Snyk security audit |
| ≡ƒôï Documentor | Project documentation |

---

## Constraints

| # | Constraint | Impact |
|---|-----------|--------|
| C1 | All frontend code must be TypeScript (no JavaScript) | Developer |
| C2 | .NET 8 is the minimum backend version | Developer |
| C3 | REST API only ΓÇö no GraphQL | Developer |
| C4 | No DDD patterns ΓÇö simple service layer | Developer |
| C5 | SQL Server LocalDB for dev, Azure SQL Serverless for prod | Platform Engineer, Developer |
| C6 | Entra ID authentication is mandatory | Developer, Platform Engineer |
| C7 | All UI must follow `design-system/SKILL.md` | Developer, Designer |
| C8 | WCAG 2.1 AA compliance required | Developer, Designer |

---

## Reference Skills

| Skill | Used by |
|-------|---------|
| `react-standards/SKILL.md` | Developer (frontend) |
| `dotnet-standards/SKILL.md` | Developer (backend) |
| `persistence-standards/SKILL.md` | Developer (data access) |
| `azure-standards/SKILL.md` | Platform Engineer |
| `design-system/SKILL.md` | Developer, Designer |
| `identity-auth/SKILL.md` | Developer |
| `security-architecture/SKILL.md` | All planning agents |
| `design-principles/SKILL.md` | All planning agents |
| `testing-standards/SKILL.md` | Tester |
| `security-audit/SKILL.md` | Auditor |
