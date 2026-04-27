# Ivanti IT Leadership Dashboard — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-16
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | React SWA |
| **Backend** | Azure Functions (.NET) |
| **API Style** | REST |
| **Persistence Tier** | None (cache only) |
| **Persistence Technology** | Azure Blob Storage (JSON cache) |
| **Data Characteristic** | N/A — ephemeral cached API responses, no persistent data store |
| **Integration Platform** | N/A — Ivanti REST API consumed directly by Azure Functions |
| **Analysis Platform** | N/A |
| **Visualization Platform** | React coded dashboard |
| **Design Approach (DDD)** | No |
| **Identity Provider** | Entra ID |
| **Authorization Mode** | Stub (Roles Config) |
| **AI/GenAI Application** | No |

---

## Category 1 — Application (Coded Dashboard)

### Classification Rationale

This project was evaluated against both **Visualization** (Power BI) and **Application** (coded React dashboard) categories. The **Application** category with a coded dashboard is the correct fit for the following reasons:

**Why not Power BI?**

Power BI was considered as a simpler path for a read-only leadership dashboard. However, the SPEC mandates several interactive behaviors that Power BI does not handle natively:

1. **FR-08 — "Refresh Now" button** in the header that triggers on-demand API refresh and updates the displayed timestamp. Power BI supports scheduled refresh and manual refresh from the Power BI Service toolbar, but not a custom in-page button that triggers a backend API call.
2. **FR-14/FR-11 — Custom status badges and truncate/expand descriptions.** The PROTOTYPE.md specifies pill-shaped colored status badges, smooth expand/collapse for descriptions, and hover interactions on table rows. These are custom UX patterns beyond Power BI's conditional formatting capabilities.
3. **Responsive card layout.** The PROTOTYPE.md specifies that below 900px, tables convert to a card layout. Power BI's mobile layout is a different feature set and would require a separate mobile report design.
4. **Standalone URL.** Leadership wants a simple bookmarkable URL — not a Power BI workspace link that requires Power BI Pro licensing and navigating the Power BI portal.

**Why coded React dashboard?**

- Leadership's primary interaction is a "Monday morning glance" at a bookmarkable URL — simple, fast, no extra tools
- The prototype specifies custom interactive components (sortable columns, status badges, expand/collapse, refresh button, responsive card layout)
- SWA + Azure Functions provides Entra ID SSO with zero extra licensing
- The data volume is tiny (~5–50 active tickets) and the logic is simple (fetch, cache, serve)
- Aligns with the approved pattern: React + TypeScript on Azure SWA

**Trade-off acknowledged:** A coded dashboard requires more developer effort than Power BI. This is justified because the UX requirements (FR-08, FR-14, FR-11, responsive behavior) cannot be met by Power BI without compromises that degrade the "quick Monday glance" experience.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Standard pro-code web frontend per platform standards. Custom dashboard UX requires interactive tables, status badges, responsive card/table layout, and a "Refresh Now" button — all of which need custom React components. |
| **Backend** | Azure Functions (.NET) | Lightweight serverless backend. Timer trigger handles daily scheduled refresh (before 6 AM CST). HTTP triggers serve cached data to the frontend and handle on-demand refresh. .NET is the default runtime per platform standards. No need for a full App Service — the workload is event-driven and short-lived. |
| **Cache** | Azure Blob Storage | Cached Ivanti API responses stored as JSON blobs. No database warranted — the data is ephemeral (overwritten on each refresh), tiny (<100 records), and read-only. Blob Storage survives Function cold starts, costs essentially nothing, and is simple to operate. |
| **Auth** | Entra ID via SWA built-in authentication | SPEC requires Entra ID SSO restricted to IT Leadership. SWA built-in auth handles login redirect, session management, and role enforcement with zero client-side auth libraries. Access restricted via Entra ID security group mapped to SWA custom roles. |

### Persistence Decision — Why No Database

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | ~5–10 IT leadership + service delivery managers | Well below any database threshold |
| Data complexity | Two flat lists (incidents, problems) — no joins, no relationships | No relational model needed |
| Shared data | Yes — all users read the same snapshot | Server-side cache needed, but not a database |
| Data volume | ~5–50 active tickets at any given time | Trivially small |
| Write operations | None from users — data is refreshed from Ivanti only | No transactional requirements |
| Compliance | None specified | No audit/retention requirements |
| Data retention | Current snapshot only (NFR-07) | Previous snapshots overwritten — no history |

**Conclusion:** The data characteristics do not justify any persistence tier. Azure Blob Storage serves as a simple cache: the Timer Function writes a JSON blob on each refresh, and the HTTP Function reads it on each request. If the cache is empty or stale, the Function falls back to a live API call. This is simpler, cheaper, and operationally lighter than provisioning any database.

### Backend Design: Azure Functions

| Function | Trigger | Purpose |
|----------|---------|---------|
| **RefreshTimer** | Timer (CRON: daily before 6 AM CST) | Calls Ivanti REST API, writes JSON response to Blob Storage, logs refresh status |
| **GetDashboardData** | HTTP GET | Reads cached JSON from Blob Storage, returns to frontend |
| **RefreshNow** | HTTP POST | Calls Ivanti REST API on-demand, updates Blob Storage cache, returns updated data |
| **GetRefreshStatus** | HTTP GET | Returns last refresh timestamp and status (success/failure) |

All Functions are behind SWA's authentication — no anonymous access to `/api/*` endpoints.

### Ivanti Integration Approach

The Ivanti Neurons REST/OData API is consumed directly by the Azure Functions backend:

- **Endpoints:** `GET /api/odata/businessobject/incidents?$filter=Priority eq '1'` for Sev 1 incidents; `GET /api/odata/businessobject/problems` for problem tickets. Exact paths to be confirmed with Ivanti admin.
- **Authentication:** TBD — Ivanti admin to provision API credentials (OQ-04). Credentials stored in Azure Key Vault, referenced by Functions via managed identity.
- **Rate limits:** API may have rate limits. Daily refresh + occasional manual refresh is well within expected limits.
- **Error handling:** If API call fails, retain previous cached data and log the failure. Dashboard displays last successful refresh timestamp so users know data currency.

This integration is simple enough (two filtered GET calls to a single external API) that it does **not** warrant a separate Integration category, Fabric pipeline, or Integrator agent involvement. The Developer handles this as part of the Functions code.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🎨 Designer, 🏗️ Platform Engineer, 🧪 Tester |

---

## Platform Constraints

- All frontend code must target **Azure Static Web Apps** — no custom server hosting
- Backend is **Azure Functions (.NET)** — do not propose App Service or SWA Built-in APIs
- **No database.** Data caching uses Azure Blob Storage only. Do not provision MySQL, SQL Server, or any other database
- Authentication via **Entra ID using SWA built-in auth**. No MSAL, no custom auth libraries. Follow `identity-auth/SKILL.md` patterns
- Ivanti API credentials must be stored in **Azure Key Vault** — never in source code, app settings, or environment variables
- The dashboard is **read-only** — no write operations to Ivanti from the application
- The dashboard is **standalone** — no dependencies on StarLog, Awardco, or any other project in this repo

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** This is one of the clearest "No DDD" cases possible. Every signal points away from domain-driven design:

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Zero — read-only data display, no business rules, no workflows | → DDD not warranted |
| Bounded contexts | Single concern (fetch and display ITSM tickets) | → No context boundaries |
| Persistence tier | None (cache only) | → Well below Enterprise threshold |
| Expected lifespan | Medium — useful while Ivanti is the ITSM tool | → Doesn't outweigh simplicity |
| Team complexity | Single developer effort | → No need for bounded context separation |

Agents must use a **simple flat architecture** for the Functions backend (fetch → cache → serve) and standard React component architecture for the frontend. Do not introduce aggregates, domain events, bounded contexts, repository patterns, or service layers. The entire backend is four Azure Functions — keep it simple.

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| 1 | Azure Blob Storage (as cache) | Not listed as an approved persistence technology because it's not a database — it's used here as a simple JSON cache for ephemeral API responses. This is a standard Azure Functions pattern and does not represent a technology exception. No formal exception needed. | N/A |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-16 | 🏛️ Architect | Initial classification |
