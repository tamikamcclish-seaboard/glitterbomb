# Linker — Platform Classification

> **Status:** Revised
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-03
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | Azure Static Web Apps (React + TypeScript) |
| **Backend** | Azure App Service (.NET) |
| **API Style** | REST |
| **Persistence Tier** | Embedded |
| **Persistence Technology** | SQLite (on App Service) |
| **Data Characteristic** | Transactional |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | Entra ID |
| **Authorization Mode** | Stub (Allow All) |
| **AI/GenAI Application** | No |

---

## Category 1 — Application

### Classification Rationale

Linker is **Application** category — a single user interacts via a web UI featuring a tree panel, detail panel, drag-and-drop ingest, context menus, and search. All nine user journeys (UJ1–UJ9) describe clicking, typing, dragging, and viewing — classic interactive application signals.

Key spec signals:
- **User journeys:** 9 journeys, all UI-interactive (drag-and-drop, CRUD, search, import/export)
- **Personas:** P1 Knowledge Worker — a human using a screen
- **Platform:** SPEC.md NF4 specifies modern web browsers (Chrome, Edge, Firefox) — desktop-first responsive design
- **Authentication:** SPEC.md NF5 mandates Entra ID SSO to protect the API and associate data with the user
- **Network:** SPEC.md NF6 requires network connectivity to reach the backend API (no offline mode in v1)
- **No integration, analysis, or visualization category signals** — no data movement between systems, no notebooks, no BI dashboards

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Approved default for all pro-code web frontends. The existing prototype validates the UI structure. TypeScript is mandatory per technology landscape. |
| **Backend** | Azure App Service (.NET) | Approved default backend per platform-classification. REST API serves the tree data, handles persistence, and validates the authenticated user identity. .NET is the primary backend runtime per standards. |
| **API Style** | REST | Default API style. Resource-based operations on tree nodes (groups, links) map naturally to REST verbs. No complex nested data graph that would justify GraphQL. |
| **Persistence** | SQLite on App Service | Single user, simple tree structure, <50 MB (NF3). SQLite is the approved Embedded tier technology. Hosted on App Service alongside the .NET backend, it provides full SQL capability for structured queries while remaining the simplest server-side persistence option. No multi-writer concurrency concern (single user). |
| **Authentication** | SWA built-in auth (Entra ID) + App Service backend validation | SWA handles login/logout via `/.auth/login/aad`. Backend reads `X-MS-CLIENT-PRINCIPAL` header to identify the user. Zero client-side auth libraries per identity-auth standards. |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count (P1) | 1 — single user, personal utility | → Embedded tier is sufficient for user count |
| Data complexity (P2) | Hierarchical tree — parent/child relationships, tags, notes. Structured but simple. | → Relational DB useful but not complex; SQLite handles this well |
| Multi-device (P3) | Yes — user wants to access from any browser on any device | → Server-side persistence required (not Browser tier) |
| Shared data (P4) | No — single-user, no collaboration (Out of Scope) | → No multi-writer requirements; SQLite is safe |
| Data volume (P5) | <50 MB, estimated <5,000 nodes (NF2/NF3) | → Any tier handles this; SQLite is sufficient |
| Compliance (P6) | None — personal productivity tool | → No Enterprise requirement |
| Integration (P7) | None — standalone application | → No Enterprise requirement |

**Tier justification:** The standard decision matrix maps single-user to Browser/SQLite tier. However, the user's cross-device requirement (P3) mandates server-side data storage, which rules out Browser tier. SQLite on App Service is the **Embedded** tier technology deployed server-side — it provides the backend API pattern the spec requires while remaining the simplest approved persistence option. MySQL (Departmental tier) would work but is over-provisioned for a single user with simple data.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🏗️ Platform Engineer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🏗️ Platform Engineer, 🧪 Tester, 📋 Documentor |

**Rationale:** 🏗️ Platform Engineer is needed for Azure infrastructure (SWA + App Service + Bicep templates). No 🎨 Designer (prototype already approved with wireframes and component library). 📋 Documentor added to Implement for README and user-facing documentation.

---

## Platform Constraints

- **Frontend targets Azure SWA** — all frontend code deploys to Azure Static Web Apps. No custom server hosting for the frontend.
- **Backend is .NET on App Service** — REST API. Do not propose Node.js, Azure Functions, or SWA built-in APIs for the backend.
- **Persistence is SQLite** — do not propose MySQL, SQL Server, CosmosDB, or any other database. SQLite file lives on the App Service file system.
- **API style is REST** — do not propose GraphQL. Standard HTTP verbs on resource endpoints.
- **Authentication via Entra ID using SWA built-in auth** — no MSAL, no client-side token management. SWA handles login/logout. Backend reads `X-MS-CLIENT-PRINCIPAL` header. Follow `identity-auth/SKILL.md` patterns exactly.
- **Authorization is Stub (Allow All)** — single user, no role differentiation. The auth layer verifies identity but does not enforce roles.
- **React + TypeScript on frontend** — follow approved React standards from `react-standards/SKILL.md`. Use SWA auth patterns (`/.auth/me`, `/.auth/login/aad`).
- **.NET + C# on backend** — follow approved .NET standards from `dotnet-standards/SKILL.md`.
- **Network required** — the app requires connectivity to the backend API (NF6). No offline mode in v1.
- **Desktop-first responsive design** — not mobile-first for this tool. Primary use is desktop browser with side-by-side drag-and-drop from Explorer/browser (UJ1, UJ2). Must still work on tablet-size screens.
- **Three-process local dev stack** — .NET backend (port 5296), Vite dev server (port 5173), SWA CLI (port 4280) per `identity-auth/SKILL.md` local development pattern.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** Linker is a simple personal utility — DDD would add unjustified ceremony.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple CRUD — add/edit/delete/reorder nodes in a tree | → No rich domain rules, no workflows, no state machines |
| Bounded contexts | Single concern — link organization | → One model, one context, no boundaries needed |
| Persistence tier | Embedded (SQLite) | → Well below Enterprise threshold |
| Expected lifespan | Personal tool, moderate lifespan | → Simplicity outweighs longevity argument |
| Domain language | Generic UI terms (link, group, tree, tag) | → No specialized business vocabulary |

**Agents must use standard layered architecture. Do not introduce DDD patterns (aggregates, domain events, bounded contexts).**

Recommended layers:
1. **Frontend (Presentation)** — React components, state management, API client, SWA auth integration
2. **Backend (API + Application)** — .NET REST controllers, service layer, request validation, user identity extraction from SWA headers
3. **Data (Persistence)** — SQLite database, EF Core or Dapper for data access, schema migrations

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| | None — all technologies within approved set | | |

All three exceptions from the previous Electron-based classification have been resolved by the pivot to a standard web architecture:
1. ~~Electron~~ → Azure SWA (approved default frontend) + App Service (approved default backend)
2. ~~JSON file persistence~~ → SQLite on App Service (approved Embedded tier technology)
3. ~~No authentication~~ → Entra ID via SWA built-in auth (approved default identity provider)

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-03 | 🏛️ Architect | Initial classification — Electron desktop app with JSON file persistence, no auth. Three exceptions requested. |
| 2026-04-03 | 🏛️ Architect | **Reclassification — Desktop to Web.** Pivoted from Electron desktop app to web application (Azure SWA + App Service + SQLite). All three prior exceptions resolved: Electron → SWA, JSON file → SQLite, no auth → Entra ID. Backend is .NET (approved default). Persistence upgraded from Browser/JSON to Embedded/SQLite on App Service to support cross-device access. Added 🏗️ Platform Engineer to agent roster for Azure infrastructure. |
