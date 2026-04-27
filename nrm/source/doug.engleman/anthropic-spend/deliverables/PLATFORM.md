# PLATFORM.md — Claude API Spend Dashboard

**Status:** Draft — Awaiting Approval
**Author:** 🏛️ Architect
**Date:** 2026-04-17
**Project:** anthropicSpend
**Spec source:** `deliverables/SPEC.md`
**Prototype source:** `deliverables/PROTOTYPE.md`

---

## Work Category

**Application — local prototype (single-user, no cloud deployment)**

| Signal | Value | Drives |
|--------|-------|--------|
| User journeys | 7 UJs: clicking, filtering, charting, group management | Application category |
| Personas | IT Lead, Innovation Lead, IT Admin — likely same person | Single-user |
| Data interactions | CRUD groups, read-only Anthropic API data | Application, not Integration |
| Charting / visualization | Embedded in the app (coded) | Application only — no separate Visualization category |
| Integration | None — app calls Anthropic API directly, no Fabric ETL | No Integration category |
| Deployment | Local laptop only (NF6, NF8) | No Azure hosting |

---

## Exception: Local Prototype — No Azure Deployment

> **Standard platform:** The approved default for Application category is
> **Azure Static Web Apps (React) + Azure App Service (.NET or Node.js)**.
>
> **Exception granted — Reason:** SPEC.md NF6 and NF7 explicitly require a
> locally-runnable prototype with no cloud infrastructure. The user has
> confirmed this intent. No Azure resources are provisioned for this project.
>
> **Approved local stack:**
> - Frontend: **React 18 + TypeScript + Vite** — local dev server (`npm run dev`)
> - Backend: **Node.js 20 LTS + Express + TypeScript** — local process (`npm run dev`)
> - No SWA, no App Service, no Azure resource group.
>
> **Rationale for Node.js over .NET (backend):**
> The standard backend is .NET, but this exception is warranted because:
> 1. `keytar` (and its successors) are **Node.js native addins** — they bind
>    directly to Windows Credential Manager via N-API. No .NET equivalent
>    exists in the approved library catalog for this pattern.
> 2. The backend is a thin API proxy (pass-through to Anthropic + local cache).
>    Node.js async/HTTP patterns are well-matched; no business logic layer
>    complexity justifies .NET.
> 3. A shared `package.json` monorepo with both frontend and backend reduces
>    toolchain friction for a single-developer prototype.
>
> **This exception is scoped to the prototype only.** If this tool is promoted
> to a production deployment, a full re-classification against the standard
> matrix (including Azure hosting, auth, and .NET vs Node.js evaluation) is
> required.

---

## Technology Stack

### Frontend

| Concern | Choice | Rationale |
|---------|--------|-----------|
| **Framework** | React 18 + TypeScript + Vite | Fast HMR for prototype iteration; TypeScript enforced per landscape standards |
| **Charting** | **Recharts** | React-native component model; declarative composition fits the chart patterns in UJ-2, UJ-3, UJ-4; lighter than Chart.js for a React-only project; no Canvas API friction for tooltips |
| **Time zone** | **Luxon** | Full DST-correct IANA tz support; `DateTime.fromISO(...).setZone('America/Chicago')` handles spring-forward / fall-back per F32; more ergonomic than `date-fns-tz` for the recompute-on-tz-change pattern required by F31 |
| **State management** | **Zustand** | Lightweight global store; no boilerplate vs Redux; simpler than Context + useReducer for cross-tab state (selected TZ, date range, group assignments in memory); well-suited for prototype scale |
| **Styling** | **Tailwind CSS** | Utility-first; matches PROTOTYPE.md token colors via `tailwind.config`; rapid iteration without context-switching to CSS files |
| **Build** | Vite 5+ | Default for React + TypeScript prototypes; fast cold start; HMR |

### Backend

| Concern | Choice | Rationale |
|---------|--------|-----------|
| **Runtime** | Node.js 20 LTS + Express + TypeScript | See exception rationale above |
| **OS keyring** | **`keytar`** (v7, with migration path documented) | See [Open Technical Questions](#open-technical-questions) — OQ-5. `keytar` v7 remains functional on Windows but is maintenance-only. Plan phase MUST confirm replacement library (`@keytarjs/keytar` or `node-keytar`) before implementation. |
| **HTTP client** | **`axios`** | Promise-based; interceptor support for rate limiting and logging without leaking key values; `got` is a valid alternative but axios is more familiar in the team's existing code. |
| **Caching** | **SQLite** (via `better-sqlite3`) | Structured query capability enables TTL expiry (`WHERE fetched_at > ?`) and per-window cache lookup without loading the full JSON blob; human-readable via any SQLite viewer; cache file excluded via `.gitignore`. Flat JSON is acceptable only if API response volume stays under ~100 KB per window — SQLite is the safer default given 90-day windows with per-key daily rows. |
| **API style** | REST | Single consumer (the frontend). No graph traversal needed. REST is the approved default. |
| **Key masking middleware** | Custom Express middleware | Sanitizes all log output to redact `sk-ant-admin` patterns before any logger writes to disk — satisfies F10 and NF1. |

### Persistence

| Store | Technology | Location | Notes |
|-------|-----------|----------|-------|
| **Groups config** | `groups.json` (flat JSON) | `backend/data/groups.json` | Human-readable per NF10; edited via UI only; `.gitignore` excludes it; structure: `{ groups: [...], keyAssignments: {...} }` |
| **API response cache** | SQLite (`cache.db`) | `backend/data/cache.db` | TTL default 1 hour (configurable); key: `(window_start, window_end)`; excluded via `.gitignore` |
| **API key (OS keyring)** | Windows Credential Manager | OS-managed | Never written to disk by the app; accessed via keytar/successor on opt-in only |
| **Demo mock data** | Static JSON fixture | `backend/src/mock/mockData.json` | Committed to repo; spans 90 days including DST boundary (March spring-forward) |

---

## Repository Structure

```
anthropicSpend/
├── deliverables/          ← spec artifacts (SPEC.md, PROTOTYPE.md, PLATFORM.md)
├── frontend/              ← React 18 + TypeScript + Vite
│   ├── src/
│   │   ├── components/    ← UI components (PascalCase)
│   │   ├── hooks/         ← Custom React hooks (camelCase)
│   │   ├── services/      ← API client (calls backend)
│   │   ├── store/         ← Zustand stores
│   │   ├── types/         ← Shared TypeScript interfaces
│   │   └── mock/          ← Demo mode fixture data
│   ├── vite.config.ts
│   └── package.json
├── backend/               ← Node.js 20 + Express + TypeScript
│   ├── src/
│   │   ├── routes/        ← Express route handlers
│   │   ├── services/      ← Anthropic API proxy, keyring, cache
│   │   ├── middleware/     ← Key-redaction logger middleware
│   │   └── types/         ← Shared TypeScript interfaces
│   ├── data/              ← Runtime data files (gitignored)
│   │   ├── groups.json
│   │   └── cache.db
│   └── package.json
└── package.json           ← Root: `npm run dev` starts both concurrently
```

---

## Agent Roster

| Phase | Agents | Responsibilities |
|-------|--------|-----------------|
| **Plan** | ⚡ Developer, 🧪 Tester | PLAN.md: technical design, component breakdown, API contract, test strategy |
| **Implement** | ⚡ Developer, 🧪 Tester, 🛡️ Auditor | Code, tests, OWASP audit (AUDIT.md before release) |
| **Document** | 📋 Documentor | README.md, local setup guide, .env.example |
| **Release** | 🚀 Release Manager | Git commit and push only |

> **Note:** 🎨 Designer is **not** included — the prototype wireframes in PROTOTYPE.md are
> complete and the Developer is expected to implement them directly. 🏗️ Platform Engineer is
> **not** included — no Azure infrastructure is provisioned for this prototype.

---

## DDD Decision

**DDD: No**

| Signal | Assessment |
|--------|-----------|
| Business logic complexity | Simple read-aggregation with group mapping. No domain rules, state machines, or workflow transitions. |
| Bounded contexts | Single concern: API spend visibility. One backend, one data source. |
| Persistence tier | Embedded (SQLite + JSON). Below the Enterprise threshold for DDD. |
| Expected lifespan | Prototype — explicit out-of-scope statement says no production-grade architecture. |

**Consequence:** Agents MUST NOT introduce DDD patterns (aggregates, domain events, bounded contexts, repositories as objects). A layered architecture (routes → services → data) is sufficient and required.

---

## Security Decisions

| Control | Decision | Satisfies |
|---------|---------|-----------|
| **API key never in source** | `.gitignore` excludes `.env`, `data/` directory. No hardcoded keys anywhere. | F6, NF1, SC-5 |
| **API key never in logs** | Express middleware sanitizes all log lines matching `sk-ant-admin[\w-]+` before write. | F10, NF1 |
| **API key masking in UI** | Frontend masks all but last 4 characters after entry; raw key never stored in React state after validation. | F8 |
| **OS keyring** | Windows Credential Manager via keytar (or confirmed successor). Plaintext key storage outside keyring is prohibited. | F11, NF2 |
| **No injection in proxy routes** | Express routes validate and sanitize all query parameters before forwarding to Anthropic API. No dynamic SQL string concatenation (SQLite uses parameterized queries only). | NF3, OWASP A03 |
| **No XSS via key display or chart labels** | All user-supplied strings (group names, key display names) are sanitized before rendering. React escapes by default; dangerouslySetInnerHTML is prohibited. | NF3, OWASP A03 |
| **No sensitive data in URLs** | API key is never passed as a query parameter. All key operations use POST body or header. | NF3, OWASP A01 |
| **CORS** | Backend restricts `Access-Control-Allow-Origin` to `http://localhost:5173` only. | Defense in depth for local prototype |
| **`.gitignore` required entries** | `.env`, `backend/data/groups.json`, `backend/data/cache.db`, `*.sqlite`, `node_modules/` | NF1, SC-5 |
| **AUDIT.md gate** | 🛡️ Auditor produces AUDIT.md before 🚀 Release Manager is authorized to push. | OWASP Top 10 compliance |

---

## Open Technical Questions

These questions are **deferred to the Plan phase** and must be resolved before implementation begins:

| # | Question | Impact on Implementation |
|---|----------|--------------------------|
| **OQ-1** | **Exact Anthropic Admin API endpoints** — Are `/v1/organizations/usage_report/messages` and `/v1/organizations/cost_report` correct and available? What is the exact JSON shape and pagination style? | Determines backend data mapping, cache schema, and whether per-key daily granularity is available |
| **OQ-2** | **Per-key daily granularity** — Does the Admin API return spend broken down by key per day, or aggregated only? | Could require redesign of the Daily Spend by Key view (UJ-3, S3) if per-key data is unavailable |
| **OQ-3** | **Key display names from API** — Does the Admin API return human-readable key names, or only masked IDs? | Affects Key Management UX; may add a user-editable display name field |
| **OQ-4** | **API rate limits and max lookback** — What rate limits apply? Is a 90-day window feasible in one request? | Determines cache TTL design and whether chunked fetching is needed |
| **OQ-5** | **keytar replacement** — `keytar` v7 is maintenance-only (deprecated). The confirmed replacement for Windows Credential Manager in Node.js 20 must be selected. Candidates: `@keytarjs/keytar`, `node-keytar`, `keytar` v7 (if still functional on Node 20). Developer MUST benchmark and confirm before coding the keyring integration. | Blocks the OS keyring feature (F11, F12). If no replacement is viable, fallback is session-only key (not persisted). |
| **OQ-6** | **`better-sqlite3` vs `@sqlite.org/sqlite-wasm`** — `better-sqlite3` requires a native build step (`node-gyp`) which may complicate setup on some Windows environments. If native builds are problematic, the JSON file fallback becomes the default cache strategy. | Affects backend setup complexity and cache query design |
| **OQ-7** | **Monorepo runner** — `concurrently` (npm package) is the standard choice to run both frontend and backend from a single `npm run dev`. Confirm this is acceptable or if a task runner (e.g., `turbo`) is preferred. | Affects root `package.json` scripts and developer experience on first setup |

---

## Constraints Imposed on Downstream Agents

The following constraints flow from this classification and MUST be respected by ⚡ Developer and 🧪 Tester:

1. **No Azure resources.** No Bicep, no SWA config, no App Service deployment — ever, for this prototype.
2. **No authentication middleware.** The app is single-user local. No MSAL, no Passport.js, no session tokens.
3. **No DDD patterns.** Layered architecture only: Express route → service function → data access helper.
4. **SQLite must use parameterized queries.** No string interpolation in SQL. `better-sqlite3` prepared statements required.
5. **keytar (or confirmed successor) only for OS keyring.** No plaintext `.env` storage of the Admin API key in production usage. The `.env` is for demo/dev convenience only and MUST be gitignored.
6. **Recharts + Luxon are the chosen libraries.** Developer MUST NOT substitute alternatives (e.g., Chart.js, moment.js) without a PLATFORM.md revision.
7. **OQ-5 (keytar replacement) must be resolved in Plan phase before any keyring code is written.**

---

*Please review and approve, or request changes before the Plan phase begins.*
