# Application Architecture Document

> **Project:** My Kewl Todo App
> **Date:** February 22, 2026
> **Architect:** AI-Assisted Architecture Design
> **Requirements Source:** deliverables/requirements-document.md
> **Status:** Draft — Pending Review

---

## 1. Architecture Overview

A personal todo list web application with a simple three-tier architecture: a browser-based front end, a REST API back end, and a single relational database. The app is a standalone, self-contained system with no external integrations, analytics, or reporting beyond what's built into the UI.

### Tier Applicability

| Tier | Applicable | Rationale |
|---|---|---|
| Front Tier (UX/UI) | Yes | Web browser — form-driven CRUD for task and project management |
| Back Tier (API & Logic) | Yes | REST API handling tasks, projects, tags with simple validation |
| Persistence Tier | Yes | Single relational store for tasks, projects, and tags |
| Integration Tier | No | No external systems — fully self-contained application |
| Analytics Tier | No | No BI, ML, or stream processing needed — single user, low volume |
| Visualization Tier | No | Filtering, sorting, and task views are built into the Front Tier |

### High-Level Tier Diagram

```
┌───────────────┐     ┌───────────────────┐     ┌────────────────┐
│  Front Tier   │────►│   Back Tier        │────►│ Persistence    │
│  (React SPA)  │◄────│  (REST API)        │◄────│   Tier (SQL)   │
└───────────────┘     └───────────────────┘     └────────────────┘
     Browser              API Server               Database
```

---

## 2. Front Tier (UX/UI)

### 2.1 User Channels

Single channel: web browser (desktop and mobile-responsive).

### 2.2 Interaction Patterns

| Channel | Primary Interaction Model | Key Characteristics |
|---|---|---|
| Web Browser | Form-driven CRUD | Responsive layout (desktop + mobile), task list views with filtering/sorting, project navigation |

### 2.3 Offline Capability

N/A — online-only. No offline requirements.

### 2.4 Accessibility & Personalization

- Best-effort semantic HTML and accessible form patterns
- No formal WCAG compliance required
- Single user — no role-based views
- No theming or white-labeling required

### 2.5 Front Tier to Back Tier Contract

Synchronous request/response. The Front Tier sends HTTP requests to the Back Tier's REST API and renders the responses. No real-time push (WebSockets) or polling required — standard request/response is sufficient for a single-user task manager.

---

## 3. Back Tier (API & Business Logic)

### 3.1 API Surface

| Consumer | Interaction Style | Description |
|---|---|---|
| Front Tier | Synchronous request/response | Serves all UI operations (CRUD for tasks, projects, tags; filtering; search) |

No other consumers — no external partners, no integration tier, no background consumers.

### 3.2 Domain Modules

| Module | Responsibility | Rule Complexity |
|---|---|---|
| Task Management | Create, read, update, delete tasks; mark complete/incomplete; assign to projects; attach tags; filter/sort/search | Simple — validation, status toggling, query filtering |
| Project Management | Create, read, update, delete projects; list tasks per project | Simple — basic CRUD with cascading behavior (e.g., what happens to tasks when a project is deleted) |
| Tag Management | Create, read, delete tags; assign/remove tags from tasks | Simple — many-to-many relationship management |
| Authentication | Validate user identity, restrict access to single authorized user | Simple — token validation, single-user gate |

### 3.3 Authentication & Authorization

- Identity is validated via Entra ID tokens (OAuth 2.0 / OIDC)
- The Back Tier validates the token on every request
- Authorization enforces that only the single allowed user identity can access any endpoint — all other identities are rejected with 403
- No role-based permissions needed (single user has full access)

### 3.4 Processing Style

Entirely request/response. No background jobs, no scheduled processing, no event-driven processing. Every operation is triggered by a user action in the Front Tier.

---

## 4. Persistence Tier

### 4.1 Logical Data Stores

| Store | Data Shape | Purpose | Access Pattern |
|---|---|---|---|
| Primary relational store | Highly relational, normalized | Tasks, Projects, Tags, and their relationships | Balanced — reads for listing/filtering, writes for CRUD operations |

Single data store is sufficient. No document store, file storage, or cache needed.

### 4.2 Transaction Requirements

Single-entity transactions for most operations (create task, update task, delete task). Multi-entity transactions for: deleting a project (cascade to tasks), bulk tag operations. All within a single database — no distributed transactions. Strong consistency (ACID).

### 4.3 Data Volume & Growth

| Attribute | Value |
|---|---|
| Initial Volume | < 1 MB (hundreds of tasks) |
| Annual Growth | Negligible — single user |
| Hot / Warm / Cold Split | All data is hot (active) — volume is too small for tiering |

### 4.4 Retention & Archival

Indefinite retention. No archival strategy needed — data volume will never reach a scale that requires it. Completed tasks remain in the database for reference.

### 4.5 Data Residency & Sovereignty

No geographic constraints. Single Azure region is sufficient.

---

## 5. Integration Tier

Not applicable. This application is fully self-contained with no external system dependencies.

---

## 6. Analytics Tier

Not applicable. No BI, ML, or analytical processing needed. Standard database queries serve all filtering and sorting needs.

---

## 7. Visualization Tier

Not applicable. All data presentation (task lists, filtered views, project views) is handled directly in the Front Tier's operational UI. No separate dashboards or reports required.

---

## 8. Inter-Tier Communication

### 8.1 Communication Flows

| From | To | Pattern | Description |
|---|---|---|---|
| Front Tier | Back Tier | Synchronous request/response (HTTPS) | User actions trigger API calls; API returns data for rendering |
| Back Tier | Persistence Tier | Direct data access | API reads/writes to the relational database |

Only two communication paths exist — this is a straightforward three-tier flow.

### 8.2 Cross-Cutting Concerns

| Concern | Approach |
|---|---|
| **Logging & Observability** | Basic platform-level logging; structured logs at the Back Tier for debugging |
| **Authentication** | Entra ID token issued at Front Tier, validated at Back Tier on every request |
| **Configuration** | Externalized config per environment (Dev, Test, Prod); database connection strings and auth settings |
| **Secrets Management** | Centralized secrets store; no secrets in code or config files |
| **Health Monitoring** | Back Tier exposes a health check endpoint; platform-level monitoring |

---

## 9. Non-Functional Architecture Mapping

| NFR | Architectural Response |
|---|---|
| **Availability (best effort)** | Single instance is sufficient; platform auto-restart on failure |
| **Performance (< 3s page load, < 500ms API)** | Simple queries against a small dataset — no caching or optimization needed |
| **Scalability** | Not required — single user, single instance |
| **Security** | Entra ID authentication, single-user authorization gate, TLS in transit, platform encryption at rest |
| **Disaster Recovery (24h RPO / 48h RTO)** | Platform-default database backups; manual restore if needed |

---

## 10. Architectural Risks & Trade-Offs

| # | Risk / Trade-Off | Impact | Mitigation |
|---|---|---|---|
| 1 | Single-user restriction relies on app-level enforcement — misconfiguration could expose data | Med | Validate Entra ID token claims (e.g., object ID or UPN) on every API request |
| 2 | No redundancy — single instance means downtime during deployments or failures | Low | Acceptable for a personal app; platform auto-restart mitigates most failures |

---

## 11. Decisions Deferred to Platform Selection

| # | Decision | Options to Evaluate | Constraint |
|---|---|---|---|
| 1 | Database product | Fabric SQL Database vs. Azure SQL Database | Low volume, low cost, simple relational |
| 2 | Front Tier framework | React.js (standard) | Per org standards |
| 3 | Back Tier runtime | Node.js vs. .NET Core | Per stove-pipe vs. full decision |

---

## 12. Approval

| Stakeholder | Role | Date | Signature |
|---|---|---|---|
| User | Owner / Sole Stakeholder | Pending | ☐ |

---

*This document was generated using the Architecture Design agent skill. It is technology-agnostic by design — specific platforms and products will be selected in the Platform Selection phase.*
