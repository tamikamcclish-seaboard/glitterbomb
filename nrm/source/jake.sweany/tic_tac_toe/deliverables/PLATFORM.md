# Tic Tac Toe 3D AI Game — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-03-31
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | Static HTML/JS/CSS (Vanilla JS + Three.js, bundled with Vite) |
| **Backend** | N/A (no server) |
| **API Style** | N/A |
| **Persistence Tier** | Browser |
| **Persistence Technology** | localStorage |
| **Data Characteristic** | N/A |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | N/A — standalone demo, no auth |
| **Authorization Mode** | N/A |
| **AI/GenAI Application** | No (minimax is algorithmic, not AI/ML) |

---

## Category 1 — Application

### Classification Rationale

SPEC.md describes a single-player game where a human interacts with a 3D rendered board via mouse clicks, selects difficulty levels, views AI decision logs, and tracks scores. All user journeys are screen-based interactions. There is no data movement between systems (not Integration), no exploratory analysis (not Analysis), and no BI reporting (not Visualization). This is a standalone Application.

The project is a personal demo/innovation prototype — no enterprise users, no cloud deployment, no authentication. It builds to static web files and an Electron desktop app.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Rendering | Three.js | SPEC.md requires 3D board, particle effects, camera animations |
| Build Tool | Vite | Fast bundler, produces static dist/ for both web and Electron targets |
| Language | JavaScript (or TypeScript) | Standard web development; user specified "just index, js, css" |
| Desktop Packaging | Electron | SPEC.md requires standalone desktop app alongside web build |
| Persistence | localStorage | Score persistence for single user, single device — simplest viable option |
| Icons | Material Icons (CDN) | Per design system conventions |
| Fonts | Google Fonts (Orbitron + Inter) | Per PROTOTYPE.md dark gaming theme |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | 1 (single player) | → Browser tier |
| Data complexity | Single key-value (scores object) | → localStorage sufficient |
| Shared data | No | → No server needed |
| Data volume | ~1 record | → Trivial |
| Multi-device | No | → No sync requirement |
| Compliance | None | → No enterprise requirement |
| Integration | None | → No external data sources |

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🧪 Tester |

**Excluded agents and rationale:**
- 🎨 Designer — PROTOTYPE.md is the binding visual contract; no additional design work needed
- 🏗️ Platform Engineer — No Azure resources to provision; static files only
- 🔌 Integrator — No data pipelines or external system connections
- 🧊 Modeler — No data modeling required
- 📊 Analyst — No analytical work
- 📈 Visualizer — No BI dashboards

---

## Platform Constraints

- **No React** — use vanilla JS/TS with Three.js. The user specified "just index, js, css." Do not introduce React, Vue, Angular, or any UI framework.
- **No server-side code** — everything runs in the browser or Electron. No Express, no API endpoints, no backend.
- **No Azure, no cloud hosting** — static files only. No SWA, no App Service, no Functions.
- **No authentication** — standalone personal demo. No Entra ID, no OneLogin.
- **Vite for build tooling** — produces both web dist/ and Electron builds. No Webpack, no Rollup standalone.
- **Three.js for all 3D rendering** — no Babylon.js, no alternative 3D libraries.
- **localStorage only** — do not introduce IndexedDB, SQLite, or any other persistence mechanism.
- **No DDD patterns** — no domain events, aggregates, repositories, or bounded contexts.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** This is a single-concern game with trivial persistence. Every DDD signal points away from it.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple game rules + minimax AI | DDD not warranted — no rich domain rules or workflows |
| Bounded contexts | Single concern (game) | No context boundaries needed |
| Persistence tier | Browser / localStorage | Far below Enterprise threshold |
| Expected lifespan | Demo / prototype | DDD overhead unjustified for a personal project |

Agents must use standard modular architecture (e.g., separate modules for game logic, AI, rendering, UI). Do not introduce DDD patterns (aggregates, domain events, bounded contexts, repositories).

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| 1 | Vanilla JS + Vite (instead of React SWA) | User explicitly requested "just index, js, css." This is a standalone game, not an enterprise web app. React adds unnecessary complexity. | Pending |
| 2 | No authentication | Personal demo project with no users to authenticate. No enterprise data at risk. | Pending |
| 3 | No cloud hosting | Standalone desktop + local static files. No deployment target needed. | Pending |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | 🏛️ Architect | Initial classification |
