# HAT Voting V3 — Platform Classification

> **Status:** Draft | **Author:** 🏛️ Architect | **Date:** 2026-04-06
> **Approved by:** Pending

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Work Category** | Application (single category) |
| **Frontend** | React SPA (Vite + React + TypeScript) |
| **Frontend Hosting** | Azure Static Web Apps (azurestaticapps.net) |
| **Backend** | Node.js + Express |
| **Backend Hosting** | Azure App Service (Node.js runtime) |
| **API Style** | REST (Express routes) + WebSocket (Socket.IO) |
| **Persistence Technology** | SQLite (file-based, App Service disk) |
| **Persistence Tier** | Embedded |
| **Real-Time Transport** | Socket.IO (shared namespace, server-side admin filtering) |
| **DDD** | No |
| **Service Architecture** | No (DDD: No) |
| **Identity Provider** | Entra ID (Microsoft) — SWA built-in auth (see §Authentication) |
| **Authorization Mode** | SWA Built-In Auth (Entra ID) + Admin password gate (see §Authentication) |
| **AI / GenAI** | No |
| **Secondary Category** | None |

---

## Category 1 — Application

### Classification Rationale

HAT Voting V3 is unambiguously an **Application**. The SPEC.md defines two human personas (Admin and Participant) with three distinct user journeys driven by interactive screens, form inputs, CRUD operations, and real-time state updates visible in a browser. There are 11 named screens. All user engagement is via UI.

The project does **not** qualify for secondary categories:

| Category | Signal Required | Present? | Verdict |
|----------|----------------|----------|---------|
| Integration | Data movement between external systems | No | Excluded |
| Analysis | Exploratory notebooks, ML, statistical modeling | No | Excluded |
| Visualization | Standalone BI reports or dashboards | No | Excluded |

The Admin tally panel (F36) is an embedded real-time UI component, not a standalone BI visualization. It belongs to the Application category.

---

### Platform Selection

#### Frontend — Azure Static Web Apps

React SPA hosted on Azure Static Web Apps (the approved default for pro-code frontend). The SPA communicates with the backend via REST API calls and a persistent Socket.IO WebSocket connection established at session start.

| Attribute | Value |
|-----------|-------|
| Framework | React 18 + TypeScript |
| Build tool | Vite |
| Deployment | Azure SWA (GitHub Actions or Azure DevOps) — **Entra ID built-in auth enabled** |
| Base URL | `*.azurestaticapps.net` (custom subdomain optional) |

#### Backend — Azure App Service (Node.js)

Node.js + Express backend hosted on a single Azure App Service instance. Express serves all REST endpoints. The same HTTP server is upgraded by Socket.IO to handle WebSocket connections. A single App Service instance is required — horizontal scaling is **not supported** with SQLite embedded persistence (see §Known Risks).

| Attribute | Value |
|-----------|-------|
| Runtime | Node.js 20 LTS |
| Frameworks | Express 4.x + Socket.IO 4.x |
| App Service Plan | Free (F1) tier acceptable — cold starts may occur after idle periods but are acceptable given the spin-up/spin-down usage pattern |
| Instance count | 1 (fixed, never scale out) |
| Always On | **Not required** — the App Service is spun up for ~30-minute events and torn down afterward; cold starts during idle periods are accepted by design |

#### API Design

Two API surfaces exist on the same backend server:

| Surface | Protocol | Purpose |
|---------|----------|---------|
| REST | HTTPS (port 443 via App Service) | State mutations and queries (register, sign in, draw, vote, export, week management) |
| Socket.IO | WSS (same App Service) | Server-push state updates to all connected clients |

All REST endpoints are prefixed `/api/`. Socket.IO connects to the root path.

---

### Persistence Tier Signals

**Tier: Embedded (SQLite)**

| Signal | Observed Value | Tier Implication |
|--------|---------------|-----------------|
| Concurrent users | ≤ 50 (NF10) | Embedded acceptable |
| Data complexity | Single-schema event state; no joins across business domains | Low — embedded sufficient |
| Write concurrency | Multiple simultaneous voters (NF1) | Requires server-side serialization in Node.js (single-threaded event loop serializes SQLite writes naturally) |
| Cross-system data sharing | None | No shared database needed |
| Multi-instance hosting | Single App Service instance | SQLite file-based; multi-instance sharing would require shared disk or external DB — ruled out by scale decision |
| Offline capability | Not required | N/A |
| Data retention across restarts | Required (NF3) | SQLite file persisted on App Service disk; survives restarts under normal conditions |

**Decision:** Departmental tier (MySQL) is not warranted. The application serves a small, fixed team (≤ 50 users), operates on a single App Service instance, and requires no cross-system data sharing. SQLite's single-threaded write model is safe under Node.js's event loop, which serializes concurrent write operations without explicit locking.

**Constraint:** This tier decision locks the deployment to a **single App Service instance**. Scale-out is architecturally incompatible with a file-based embedded database. If future requirements push beyond 50 concurrent users or multiple instances, a migration to MySQL (Departmental tier) or Azure SQL (Enterprise tier) must be planned as a separate project phase.

---

### Authentication

> **Auth model: Entra ID via SWA built-in authentication. Custom PIN auth is eliminated. Admin password gate is retained as a second factor for admin panel access.**

All users must authenticate through Entra ID before accessing any part of the application. SWA built-in auth is enabled with Microsoft as the identity provider. The React SPA and its API proxy both operate behind the SWA auth layer.

#### Participant Authentication

| Attribute | Detail |
|-----------|--------|
| Mechanism | SWA built-in auth — Microsoft Entra ID (`/.auth/login/aad`) |
| Identity principal | SWA injects `x-ms-client-principal` header on every request after login |
| Auto-registration | Backend reads the principal header on first access and auto-registers the participant using their Entra display name and object ID — no manual registration step |
| PIN storage | **Eliminated** — no PIN collection, no PIN hashing, no `participants.pin_hash` column |
| Individual identity | Entra object ID (immutable) + display name |

#### Admin Authentication

| Attribute | Detail |
|-----------|--------|
| Base auth | Entra ID via SWA built-in auth (same as participants — all users are authenticated) |
| Second factor | Admin panel access additionally requires the shared admin password, verified against `ADMIN_PASSWORD_HASH` env var (SHA-256) |
| Storage | SHA-256 hash in `ADMIN_PASSWORD_HASH` environment variable (App Service Configuration) |
| Session scope | Browser session only; no persistent admin token beyond the SWA session |
| Plaintext storage | Prohibited (NF6) |

#### Principal Header Handling

The backend reads user identity **exclusively** from the `x-ms-client-principal` header injected by the SWA runtime. This header is base64-encoded JSON containing claims including the user's object ID and display name.

| Rule | Detail |
|------|--------|
| Header source | SWA runtime only — never from the client request body or custom headers |
| Server-side validation | Backend must validate that the header is present and parseable before trusting any claim |
| Client supply prohibited | Backend must never accept identity claims supplied by the client in the request body |

---

### Source Layout

The following folder structure shall be scaffolded under `source/hat-voting-v3/` in the repository root.

```
source/hat-voting-v3/
├── frontend/                  # React SPA (Vite + React + TypeScript)
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/             # Route-level page components (11 screens)
│   │   ├── hooks/             # Custom React hooks (useSocket, useAuth, etc.)
│   │   ├── context/           # React context providers (AppState, Auth)
│   │   ├── api/               # REST API client functions
│   │   ├── types/             # TypeScript type definitions
│   │   └── main.tsx           # Entry point
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
├── backend/                   # Node.js + Express + Socket.IO
│   ├── src/
│   │   ├── routes/            # Express REST route handlers
│   │   ├── db/                # SQLite setup, migrations, seed data
│   │   ├── socket/            # Socket.IO event handlers and emitter helpers
│   │   ├── middleware/        # Auth middleware (admin session, input validation)
│   │   └── index.ts           # Express + Socket.IO server entry point
│   ├── data/                  # SQLite database file storage (gitignored)
│   ├── package.json
│   └── .env.example
└── infra/                     # Azure Bicep templates
    ├── main.bicep             # Top-level orchestration template
    └── parameters/
        ├── dev.bicepparam
        └── prod.bicepparam
```

**Gitignore requirements:**
- `source/hat-voting-v3/backend/data/` — SQLite file must never be committed
- `source/hat-voting-v3/backend/.env` — environment secrets must never be committed
- `source/hat-voting-v3/frontend/dist/` — build output
- `source/hat-voting-v3/backend/dist/` — compiled output (if TypeScript build used)

---

### Open Questions Resolved

#### OQ2 — SQLite Backup Strategy

**Resolution: Backup is OUT OF SCOPE for V3 initial release.**

App Service disk storage is used with the following understanding and mitigations:

| Item | Detail |
|------|--------|
| Storage mechanism | App Service disk (Kudu file system, `/home/data/`) |
| Restart behavior | SQLite file survives normal App Service restarts |
| Scale event risk | App Service scale-out or platform maintenance events can wipe disk — **not applicable** because instance count is fixed at 1 |
| Platform maintenance risk | Infrequent (~monthly Azure platform updates); App Service preserves `/home` mount across restart for B-tier and above in most cases, but this is not guaranteed |
| Usage pattern | App Service is spun up before events and torn down afterward; cold starts during idle periods are **accepted by design** — no Always On required |
| Operational risk | **Known and accepted** — if App Service is restarted mid-event, the SQLite file may reflect state up to the last committed write; SQLite's write-ahead log (WAL) provides durability to the last committed transaction |
| Phase 2 feature | Nightly backup to Azure Blob Storage (using `az storage blob upload` on a scheduled WebJob or Logic App trigger) |

**Downstream constraint for 🏗️ Platform Engineer:** App Service deployment slot set to production-only. App Service Plan may be Free (F1) tier — Always On is not required. Cold starts during idle periods are accepted per the spin-up/spin-down usage pattern.

#### Auth Model — Entra ID via SWA Built-In Auth Selected

**Resolution:** Entra ID via SWA built-in authentication is the identity provider for all users. Custom PIN authentication is eliminated. The admin password gate is retained as a second factor for admin panel access only. All routes require authentication (`"allowedRoles": ["authenticated"]` in `staticwebapp.config.json`). Unauthenticated users are redirected to `/.auth/login/aad`.

---

#### OQ3 — Socket.IO Namespace Design

**Resolution: Single shared namespace; admin events filtered server-side.**

Socket.IO shall use a **single default namespace** (`/`) for all connections. The server maintains a server-side `Set<socketId>` of authenticated admin connections. Admin-only real-time events (e.g., live vote tallies — F36) are emitted exclusively to sockets in that set rather than broadcast to all. Participant clients never receive tally data.

| Event | Recipients |
|-------|-----------|
| `state:update` (pool, drawn, voting open, week) | All connected sockets (broadcast) |
| `winners:announced` | All connected sockets (broadcast) |
| `tally:update` (per-category live vote counts) | Admin sockets only (targeted emit) |

**Rationale:** Separate namespaces or rooms would require a more complex join/leave lifecycle and would not provide meaningfully stronger security than server-side filtering — the WebSocket payload itself is never exposed at the network layer for a TLS-encrypted connection. This satisfies OQ3 with minimal complexity.

**Downstream constraint for ⚡ Developer:** Admin socket registration must occur server-side after the admin session cookie/token is validated — never trust a client self-declaring as admin via socket event.

#### OQ4 — Category Count Limit

**Resolution: No hard limit enforced in V3. Known UI gap.**

The application shall render all categories returned by the API without pagination. The seed data defines 4 default categories; the spec does not define an upper bound. There is no database-level or API-level category count constraint in V3.

| Item | Detail |
|------|--------|
| Enforced limit | None |
| UI behavior | All categories rendered in a vertical list; no pagination |
| Known gap | Large category counts (>20) may produce a poor voting UX with a long scroll |
| Phase 2 consideration | Category limit (e.g., max 10) and/or paginated vote UI if stakeholders identify it as a problem post-launch |

---

### Known Risks & Mitigations

| # | Risk | Severity | Mitigation | Owner |
|---|------|----------|------------|-------|
| R1 | SQLite file lost during App Service platform maintenance or accidental delete | Medium | Single instance; backup deferred to Phase 2; event operators should export CSV (F48) at end of each event as a manual backup | 🏗️ Platform Engineer |
| R2 | Horizontal scale-out breaks SQLite (file not shared across instances) | High | Fixed at 1 instance — **scale-out must never be enabled**; document in App Service runbook | 🏗️ Platform Engineer |
| R3 | SHA-256 admin password hash without salt — brute-force if env var is exposed | Low | Admin password hash lives only in App Service Configuration (env var); never committed to source control; access requires Azure portal credentials; data sensitivity is low | 🏗️ Platform Engineer |
| R-Entra | SWA `x-ms-client-principal` header could be spoofed if backend is called directly (bypassing SWA proxy) | Medium | Backend must read the principal from SWA-injected headers only and must never accept identity claims from the client request body. Backend App Service must not be publicly routable directly — all traffic must flow through the SWA API proxy. | ⚡ Developer, 🏗️ Platform Engineer |
| R4 | Single shared admin password — no individual accountability | Low | Accepted per approved spec; internal use only; one shared account is an explicit requirement | N/A (by design) |
| R5 | No session expiry on admin browser session | Low | Admin must re-authenticate on page load if no active session (F2); closing the browser clears session state | ⚡ Developer |
| R6 | Socket.IO requires sticky sessions if multiple instances deployed | High | Single instance mandate (R2 mitigation covers this); document: do not enable ARR affinity settings — they won't be needed | 🏗️ Platform Engineer |
| R7 | Entra ID tenant misconfiguration could grant access to unintended external users | Low | SWA built-in auth restricts to the organization's Entra tenant by default; Platform Engineer must verify tenant restriction in SWA auth configuration | 🏗️ Platform Engineer |

---

### Agent Roster

#### Phase 2 — Plan

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | Backend architecture, REST API design, Socket.IO event model, SQLite schema, auth middleware, data model |
| 🎨 Designer | Component breakdown, design system token application, screen layout specs, accessibility |
| 🏗️ Platform Engineer | Bicep template design, App Service configuration (env vars, CORS), SWA configuration, deployment pipeline |

#### Phase 4 — Implement

| Agent | Responsibility |
|-------|---------------|
| ⚡ Developer | All frontend and backend application code, Socket.IO server, SQLite migrations, REST endpoints |
| 🎨 Designer | UI component styling, design token implementation, responsive layout, celebration animation |
| 🏗️ Platform Engineer | Bicep provisioning, App Service deployment, SWA build pipeline, environment variable configuration |
| 🧪 Tester | Unit tests (business logic, voting rules, PIN hashing), integration tests (REST endpoints), E2E tests (full event lifecycle journeys) |
| 🛡️ Auditor | OWASP Top 10 validation, input sanitization audit, credential handling review, AUDIT.md |
| 📋 Documentor | README, runbook (DB restore procedure, admin password rotation, spin-up/spin-down procedure), API reference |

---

### Platform Constraints for Downstream Agents

The following constraints flow from platform decisions and must be respected by all downstream agents. Violations will be flagged during Plan review.

| Constraint | Applies to | Detail |
|------------|------------|--------|
| Single App Service instance — never scale out | 🏗️ Platform Engineer | SQLite is not compatible with multi-instance deployments |
| Always On | 🏗️ Platform Engineer | **Not configured** — cold starts during idle periods are accepted by design (spin-up/spin-down usage pattern); F1 tier is acceptable |
| `ADMIN_PASSWORD_HASH` in App Service Configuration only — never in code or SQLite | ⚡ Developer, 🏗️ Platform Engineer | NF6 compliance |
| No plaintext passwords persisted anywhere | ⚡ Developer | NF6 compliance — SHA-256 hash for admin password only; PIN storage eliminated |
| All inputs validated on both client AND server | ⚡ Developer | NF7 compliance — F54, F55, F56 |
| Admin socket registration validated server-side | ⚡ Developer | OQ3 resolution — never trust client self-declaration |
| SQLite database file gitignored | ⚡ Developer | `source/hat-voting-v3/backend/data/` must be in `.gitignore` |
| `.env` file gitignored | ⚡ Developer | `source/hat-voting-v3/backend/.env` must never be committed |
| React SPA must not poll — Socket.IO push only | ⚡ Developer | F9 — all client-side polling from v2 is prohibited in v3 |
| CORS must restrict backend API to SWA origin only | ⚡ Developer, 🏗️ Platform Engineer | Security — wildcard CORS is prohibited |
| SWA built-in auth ENABLED — provider: Microsoft Entra ID | 🏗️ Platform Engineer | SWA built-in authentication is ENABLED with the Microsoft Entra ID provider (`/.auth/login/aad`). All routes require authentication. Platform Engineer must produce a `staticwebapp.config.json` in the frontend root with: (1) `"allowedRoles": ["authenticated"]` applied to all routes, (2) `"identityProviders"` set to Azure Active Directory (aad), and (3) redirect for unauthenticated requests to `/.auth/login/aad`. |
| `x-ms-client-principal` header must never be accepted from client | ⚡ Developer | Backend reads the Entra principal exclusively from SWA-injected headers; client-supplied identity claims in request body are prohibited (R-Entra mitigation) |
