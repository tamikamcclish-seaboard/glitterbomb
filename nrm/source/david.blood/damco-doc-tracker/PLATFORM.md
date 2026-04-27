# Damco Document Tracker — Platform Classification

> **Status:** ✅ Approved (Apr 7, 2026)
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-07
> **Approved by:** User

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | React SWA |
| **Backend** | App Service (.NET) |
| **API Style** | REST |
| **Persistence Tier** | Departmental |
| **Persistence Technology** | MySQL |
| **Data Characteristic** | Transactional |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | Entra ID |
| **Authorization Mode** | Stub (Roles Config) |
| **AI/GenAI Application** | No |

---

## Category 1 — Application

### Classification Rationale

All six user journeys in SPEC.md describe humans interacting with a screen: creating documents (UJ-1), updating statuses (UJ-2), adding comments (UJ-3), viewing a dashboard (UJ-4), receiving in-app notifications (UJ-5), and viewing reports (UJ-6). The personas (Document Manager, Team Viewer) are end users operating a web UI. There are no integration signals (no data moving between systems), no analysis signals (no notebooks, ML, or exploratory work), and the Reports view (S4) is a coded dashboard embedded in the application — not a standalone Power BI or Tableau report — so this remains a single-category Application per the multi-category detection rules.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Frontend | Azure Static Web Apps (React + TypeScript) | NFR-2 specifies SWA. Pro-code web app with custom UX (4 screens, 12 reusable components per prototype). React is the default for all pro-code frontends. |
| Backend | Azure App Service (.NET) | The app requires 7–8 API endpoints (documents CRUD, status updates, comments, reports metrics, notifications) plus database persistence. This exceeds the SWA Built-in APIs threshold (<5 endpoints, no DB). Node.js was not explicitly requested, so .NET is the default backend per the routing decision tree. |
| Persistence | MySQL (Departmental tier) | Multi-user shared data with 2–5 concurrent users, relational structure (documents, statuses, comments, history). MySQL is built into App Service and fits the departmental profile. See persistence signals below. |
| Authentication | SWA Built-in Auth (Entra ID) | NFR-1 mandates Entra ID SSO. SWA built-in authentication handles login/logout via `/.auth/login/aad`. Backend reads `X-MS-CLIENT-PRINCIPAL` header — no MSAL required. |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| P1 — User count | 2–5 concurrent | → Departmental tier (2–50 range) |
| P2 — Data complexity | Relational: documents, status history, comments with foreign keys | → Relational DB required (MySQL+) |
| P3 — Multi-device | Yes — web app accessible from any browser | → Server-side persistence required |
| P4 — Shared data | Yes — Document Manager writes, Team Viewers read + comment | → MySQL or Enterprise (eliminates Browser/Embedded) |
| P5 — Data volume | 10–50 documents, ~500 rows total across all tables | → Any tier handles comfortably |
| P6 — Compliance | No regulatory or audit requirements | → No Enterprise requirement from compliance |
| P7 — Integration | No connection to enterprise data systems | → No Enterprise requirement from integration |

**Conclusion:** Shared data (P4) eliminates Browser and Embedded tiers. Low volume (P5) and no compliance/integration signals (P6, P7) make Enterprise unnecessary. MySQL at the Departmental tier is the right fit — sufficient for the workload without over-engineering.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |

---

## Platform Constraints

- All frontend code must target Azure Static Web Apps — no custom server hosting for the frontend.
- Persistence is MySQL (Departmental tier) — do not propose CosmosDB, SQL Server, Fabric SQL, or any Enterprise-tier technology.
- SQL should be portable where possible. Use standard SQL syntax; avoid MySQL-specific features unless required.
- Authentication via Entra ID using SWA built-in auth (frontend) + `X-MS-CLIENT-PRINCIPAL` header parsing (backend). No MSAL libraries. No client-side token management.
- Backend is .NET on Azure App Service. Do not propose Node.js or Azure Functions for the API.
- API style is REST. Do not propose GraphQL — the data model is flat and the consumer is a single React frontend.
- Reports view (S4) is a coded React dashboard — do not propose Power BI, Tableau, or any external visualization tool.
- The app is internal-only. No public-facing endpoints beyond the SWA + Entra ID login gate.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** This is a small, single-concern document tracking tool. DDD would add unnecessary ceremony without proportional benefit.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple CRUD with a linear 5-step status progression | → DDD not warranted. No rich domain rules, workflows, or state machines beyond sequential status advancement. |
| Bounded contexts | Single concern — document lifecycle tracking | → No context boundaries needed. All features (CRUD, comments, status, reports) operate on the same data. |
| Persistence tier | Departmental (MySQL) | → Below Enterprise threshold. DDD is typically paired with Enterprise-tier persistence. |
| Expected lifespan | Medium — utility tool for a vendor engagement | → Does not warrant the investment in DDD patterns. |

Agents must use standard layered architecture. Do not introduce DDD patterns (aggregates, domain events, bounded contexts).

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| | None — all technologies within approved set | | |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-07 | 🏛️ Architect | Initial classification |
