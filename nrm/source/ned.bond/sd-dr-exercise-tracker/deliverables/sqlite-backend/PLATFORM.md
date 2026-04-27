# SD DR Exercise Tracker — SQLite Backend — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2025-04-15
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | React (Vite) — existing SPA, no changes to hosting model |
| **Backend** | Node.js (Express) — new, runs locally |
| **API Style** | REST |
| **Persistence Tier** | Embedded |
| **Persistence Technology** | SQLite (`better-sqlite3`) |
| **Data Characteristic** | Transactional |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | None (out of scope — internal trusted team) |
| **Authorization Mode** | None (out of scope) |
| **AI/GenAI Application** | No |

---

## Category 1 — Application

### Classification Rationale

This is an enhancement to an existing React SPA. Users interact via a UI to create, edit, and delete DR exercise plans (CRUD operations). The spec defines four user journeys — all interactive UI workflows. Adding a Node.js Express backend with SQLite replaces `localStorage` persistence with server-side storage, enabling data to survive browser changes and be shareable across team members.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Frontend | React + Vite + TypeScript | Already exists — no change. Vite dev server proxies `/api` to Express during development. |
| Backend | Node.js (Express) | Lightweight REST API for five CRUD endpoints. Express is the standard choice for simple Node.js APIs. TypeScript for consistency with the frontend. |
| Persistence | SQLite (`better-sqlite3`) | Single-server, small team (~2–5 users), low data volume. Synchronous driver simplifies the API layer. No database server to manage — just a file. |
| Hosting | Local / manual deployment | Single Express process serves both the built Vite assets and the API in production. No Azure infrastructure needed. |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | ~2–5 (Solutions Delivery team) | → Embedded tier sufficient |
| Data complexity | Single table, JSON blob for plan data | → Minimal relational needs |
| Shared data | Yes — team accesses same exercises | → Server-side persistence required (not Browser tier) |
| Data volume | Tens of exercises, each < 100KB | → SQLite handles easily |
| Concurrent writes | Low — last-write-wins acceptable per spec | → SQLite adequate, no need for MySQL |
| Compliance | None | → No Enterprise requirement |

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer |
| **Implement** | ⚡ Developer |

---

## Platform Constraints

- **Backend must be Express + TypeScript** — do not introduce other frameworks (Fastify, Koa, etc.)
- **Persistence is SQLite via `better-sqlite3`** — do not propose MySQL, PostgreSQL, or any other database
- **No Azure infrastructure** — no App Service, SWA, or cloud resources. Single local server.
- **No authentication** — explicitly out of scope per SPEC.md. Do not add auth middleware.
- **Single `npm run dev` command** must start both Vite and Express via `concurrently`
- **Production build** must serve Vite static assets from Express — single process deployment
- **SQL must use parameterized queries** — no string concatenation (NF9)
- **Database auto-creates on startup** — no separate migration tool or step (NF7)

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** This is a straightforward CRUD application with a single database table. There are no complex business rules, no multiple bounded contexts, and no domain events. The persistence tier is Embedded (SQLite), well below the Enterprise threshold where DDD becomes valuable.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple CRUD — create, read, update, delete exercises | → DDD not warranted |
| Bounded contexts | Single concern — exercise management | → No context boundaries |
| Persistence tier | Embedded (SQLite) | → Below Enterprise threshold |
| Expected lifespan | Medium — internal team tool | → Simplicity outweighs future-proofing |

Agents must use standard layered architecture. Do not introduce DDD patterns (aggregates, domain events, bounded contexts).

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2025-04-15 | 🏛️ Architect | Initial classification |
