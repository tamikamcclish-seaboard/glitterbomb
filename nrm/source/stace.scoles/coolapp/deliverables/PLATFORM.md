# Task Tracker — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-03-26
> **Approved by:** Pending

---

## Work Category

| Category | Applies | Rationale |
|----------|---------|-----------|
| **Application** | **Yes** | Users interact via a UI — CRUD forms, dashboard, status workflow. |
| Integration | No | No data movement between systems. |
| Analysis | No | No exploratory, statistical, or ML work. |
| Visualization | No | Dashboard is a simple coded summary (counts + list), not BI. |

**Single-category project:** Application only.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Innovation & Digital Transformation |
| **Level 2 Capability** | Digital Prototyping (R&D) |
| **Rationale** | Small-team internal proof-of-concept — not a production PMO system. |

---

## Platform Selection

### Frontend

| Decision | Value | Rationale |
|----------|-------|-----------|
| **Technology** | React + TypeScript | Default for pro-code web applications per platform matrix. |
| **Hosting** | Azure Static Web Apps (SWA) | Default for React frontends. Approved SPEC hosting choice. |

### Backend

| Decision | Value | Rationale |
|----------|-------|-----------|
| **Runtime** | Node.js (Express) | User explicitly specified Node.js in the approved SPEC (NF4). Platform matrix allows Node.js when the user explicitly requests it. |
| **Hosting** | Azure App Service (Linux) | Default backend hosting for App Service runtimes. |

### API Style

| Decision | Value | Rationale |
|----------|-------|-----------|
| **Style** | REST | Default for most APIs. Simple resource-based CRUD — no complex data graphs requiring GraphQL. |

---

## Persistence

### Signal Assessment

| # | Signal | Value | Tier Implication |
|---|--------|-------|-----------------|
| P1 | User count | 3 concurrent | Browser/Embedded could work for 1, but 3 users → Departmental |
| P2 | Data complexity | Single `tasks` table, relational | Simple — any tier works |
| P3 | Multi-device | Yes (3 users, different machines) | Server-side persistence required |
| P4 | Shared data | Yes (team edits same task records) | **Must be server-side → MySQL or higher** |
| P5 | Data volume | <500 rows expected | Any tier |
| P6 | Compliance | None | No enterprise requirement |
| P7 | Integration | None | No enterprise requirement |

### Tier Decision

| Decision | Value | Rationale |
|----------|-------|-----------|
| **Tier** | **Departmental** | P3 + P4: shared multi-user data across different devices requires server-side persistence. |
| **Technology** | **MySQL** | Built into App Service. Standard SQL. Correct Departmental tier choice per the matrix. |

### SPEC Override — SQLite → MySQL

The approved SPEC (NF4, NF5) proposed SQLite stored on the App Service filesystem. **The Architect overrides this choice.** Rationale:

1. **Concurrency.** SQLite uses file-level locking. With 3 users on different devices making concurrent writes (creating tasks, updating status, reassigning), SQLite write contention causes `SQLITE_BUSY` errors under simultaneous writes.
2. **Multi-instance.** If App Service scales to 2+ instances (even accidentally), each instance gets its own SQLite file — data diverges silently. MySQL is a network service shared by all instances.
3. **Backups.** SPEC NF7 mentions App Service backup for the SQLite file — this is fragile and non-standard. MySQL on App Service has built-in automated backups.
4. **Platform matrix alignment.** The persistence decision matrix (P4: shared data = Yes) routes to Departmental tier (MySQL), not Embedded (SQLite).

**Impact on SPEC:** NF4 and NF5 should be updated during Plan phase to reflect MySQL instead of SQLite. No functional requirements change — only the persistence technology.

---

## Authentication & Authorization

### Identity Provider

| Decision | Value | Rationale |
|----------|-------|-----------|
| **IdP** | **Entra ID** | All 3 users are internal enterprise users with Microsoft accounts. SPEC NF2 mandates Entra ID. |
| **Frontend auth** | SWA built-in authentication | SWA handles `/.auth/login/aad` — no MSAL libraries needed. |
| **Backend auth** | App Service EasyAuth | Validates Entra ID tokens via `X-MS-CLIENT-PRINCIPAL` header. |

### Authorization

| Decision | Value | Rationale |
|----------|-------|-----------|
| **Mode** | **Stub (Allow All)** | 3 trusted users with equal permissions (SPEC: "no permission restrictions between members"). All authenticated Entra ID users get full access. |
| **Upgrade path** | Swap stub for role-based provider if permissions are ever needed. | Pluggable abstraction — no code restructuring required. |

---

## Design Approach

### DDD Decision: **No**

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple CRUD + status transitions (4 allowed transitions) | Not rich enough for DDD |
| Bounded contexts | Single concern (tasks) | No boundaries needed |
| Persistence tier | Departmental (MySQL) | Below Enterprise threshold |
| Expected lifespan | Short-lived proof-of-concept | DDD adds ceremony without value |

**Prescribed architecture:** Standard layered architecture (Controller → Service → Repository). No aggregates, domain events, bounded contexts, or service architecture.

---

## AI / GenAI

| Decision | Value |
|----------|-------|
| **AI features** | None |
| **Rationale** | Simple CRUD application. No natural language, generative, or ML requirements in the SPEC. |

---

## Agent Roster

### Plan Phase

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | Application architecture, data model, API design, frontend component plan |
| 🏗️ Platform Engineer | Bicep templates, App Service + SWA + MySQL resource definitions |
| 🧪 Tester | Testing strategy — test levels, frameworks, coverage targets |

### Implement Phase

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | React frontend, Node.js API, MySQL schema, application code |
| 🏗️ Platform Engineer | Infrastructure-as-code, deployment configuration |
| 🧪 Tester | Unit tests, integration tests, E2E tests |

> **Note:** 🎨 Designer already contributed the prototype ([PROTOTYPE.md](PROTOTYPE.md)) with 5 screens, Seaboard design system tokens, and responsive breakpoints. No further design work in Plan/Implement unless the user requests changes.

---

## Platform Constraints

These constraints are **binding** on all downstream agents. No agent may deviate without an Architect-approved revision to this document.

| # | Constraint |
|---|-----------|
| C1 | **Frontend = React + TypeScript on Azure SWA.** No custom server hosting for the frontend. |
| C2 | **Backend = Node.js (Express) on Azure App Service (Linux).** Approved per user's explicit SPEC preference. |
| C3 | **Persistence = MySQL (Departmental tier).** NOT SQLite. See override rationale above. |
| C4 | **Auth = Entra ID** via SWA built-in auth (frontend) + App Service EasyAuth (backend). No MSAL libraries. |
| C5 | **API style = REST.** Standard HTTP verbs, resource-based endpoints. |
| C6 | **No DDD.** Standard layered architecture. No aggregates, domain events, bounded contexts, or service architecture patterns. |
| C7 | **Authorization = Stub (Allow All).** All authenticated users have equal access. No role-based restrictions. |
| C8 | **No AI/GenAI features.** |
| C9 | **Design system = Seaboard Foods** (Lato, Primary Blue `#02519B`, Accent Orange `#F0682E`, Material Icons) as established in the prototype. |

---

## Risk & Trade-offs

| Decision | What we gain | What we give up |
|----------|-------------|----------------|
| MySQL over SQLite | Proper concurrency, multi-instance safety, automated backups | Slightly more infrastructure (MySQL service vs. flat file). Adds ~$5/mo cost on App Service. |
| Node.js over .NET | Matches user's SPEC preference, JavaScript full-stack simplicity | .NET is the org default — team unfamiliar with Node.js patterns may need ramp-up. |
| Stub (Allow All) auth | Zero authorization complexity for a 3-person trusted team | If the team grows, authorization must be explicitly added. |
| No DDD | Minimal ceremony, fast delivery for a proof-of-concept | If the app evolves into a production PMO tool, the flat architecture may need restructuring. |
