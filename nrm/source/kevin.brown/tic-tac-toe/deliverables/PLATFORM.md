# Tic Tac Toe — Pigs & Bacon Edition — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-03-26
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | Vanilla HTML / CSS / JavaScript (static files) |
| **Backend** | N/A |
| **API Style** | N/A |
| **Persistence Tier** | Browser (in-memory) |
| **Persistence Technology** | JavaScript variables (session state only) |
| **Data Characteristic** | N/A |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | N/A |
| **Authorization Mode** | N/A |
| **AI/GenAI Application** | No |

---

## Category 1 — Application

### Classification Rationale

SPEC.md describes a user-facing interactive game where players click cells, view turn indicators, and interact with a game board. All three user journeys (J1 hot-seat, J2 vs computer, J3 reset/replay) are direct UI interactions on a single page. This is unambiguously an **Application** — no data movement (Integration), no exploratory analysis (Analysis), and no reporting dashboards (Visualization).

The spec explicitly mandates **vanilla HTML, CSS, and JavaScript** (NF8) with **no frameworks, no build tools, no npm dependencies**. It must be **deployable as static files or opened as a local file** (NF5). This is an intentional technology choice — the project is a lightweight R&D prototype in the Innovation & Digital Transformation domain, not an enterprise application.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Frontend | Vanilla HTML / CSS / JavaScript | NF8 mandates no frameworks. Single-page application built with plain web standards. |
| Backend | None | NF5 specifies static files only. No server-side logic, no API endpoints. Everything runs client-side. |
| Hosting | Any static file server or local file | NF5: "deployable to any static host or opened as a local file." No Azure infrastructure required. |
| Persistence | In-memory JS variables | Session-only state (scoreboard, game board). Resets on page refresh. No localStorage, no database. |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | 1–2 on same device | → Browser tier (lowest) |
| Data complexity | Flat state: 9-cell array, score counters, mode flag | → No relational model needed |
| Shared data | No — single device, same browser tab | → No server-side persistence |
| Multi-device | No | → No sync requirement |
| Data volume | ~50 bytes of game state | → Trivial |
| Compliance | None | → No Enterprise requirement |
| Data lifetime | Session only — resets on refresh or "New Game" | → In-memory is sufficient |

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🎨 Designer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🎨 Designer, 🧪 Tester, 📋 Documentor |

**Agent notes:**
- 🏗️ Platform Engineer is **not needed** — no Azure infrastructure, no Bicep, no CI/CD pipelines. Static files only.
- 🎨 Designer participates in Plan (visual fidelity to PROTOTYPE.md) and Implement (visual QA against the defined color palette, typography, and component library).
- 🧪 Tester covers testing strategy in Plan and writes/executes tests in Implement. Given the vanilla JS stack, tests will be browser-based (manual test scripts and/or a lightweight test approach compatible with NF8's no-npm constraint).
- 📋 Documentor produces user-facing README and any developer documentation in Implement phase.

---

## Platform Constraints

> Constraints that downstream agents (Plan and Implement phases) must respect.

- **No frameworks.** No React, Vue, Angular, Svelte, or any UI framework. Vanilla HTML, CSS, and JavaScript only (NF8).
- **No build tools.** No Webpack, Vite, Rollup, esbuild, or any bundler. No transpilation. No npm, no package.json.
- **No backend.** No Node.js server, no .NET API, no Azure Functions, no App Service. Everything runs client-side in the browser.
- **No database.** No MySQL, SQLite, CosmosDB, or any persistence technology. Game state lives in JavaScript variables.
- **No authentication.** No Entra ID, no OneLogin, no auth of any kind. It's a public game.
- **No Azure infrastructure.** No SWA, no App Service, no Bicep templates, no resource groups. Files can be hosted anywhere or opened locally.
- **Static files only.** The final deliverable is a folder of `.html`, `.css`, and `.js` files (plus any SVG/image assets) that work when opened directly in a browser.
- **Total bundle under 200 KB** (NF7). No external library dependencies.
- **Browser support:** Latest Chrome, Edge, Firefox, Safari (NF6).
- **Accessibility:** Keyboard navigation, ARIA labels, WCAG AA contrast, `prefers-reduced-motion` support (NF3, NF4).
- **Source organization:** Code should be organized into separate files (`index.html`, `style.css`, `game.js`, etc.) in a `source/tic-tac-toe/` folder for maintainability, rather than a single monolithic HTML file like the prototype.
- **Font:** Fredoka One (Google Font) as specified in PROTOTYPE.md. Must be loaded via `<link>` tag, not npm.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** This is a simple, stateless game with no business domain complexity. DDD would add ceremony without value.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Simple game rules: turn alternation, 8 win conditions, minimax AI | → DDD not warranted. Game logic fits in a single module. |
| Bounded contexts | Single concern: play a tic-tac-toe game | → No context boundaries needed |
| Persistence tier | Browser (in-memory) — lowest tier | → Far below Enterprise threshold |
| Expected lifespan | Short-lived prototype / fun project | → No long-term evolution expected |

Agents must use a straightforward modular structure (separate JS files for game logic, AI, UI rendering, etc.). Do not introduce DDD patterns (aggregates, domain events, bounded contexts, repositories).

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| E1 | Vanilla HTML/CSS/JS (no framework) | SPEC.md NF8 explicitly requires no frameworks. This deviates from the standard platform matrix which routes Applications to React SWA. The deviation is appropriate: this is an R&D prototype / fun project, not an enterprise application. The vanilla constraint is a deliberate user requirement, not an oversight. | Approved in SPEC.md |
| E2 | No hosting infrastructure | SPEC.md NF5 requires static-file-only deployment, including local file opening. No Azure SWA or App Service needed. Appropriate for a standalone prototype with no backend, no auth, and no multi-user requirements. | Approved in SPEC.md |
| E3 | No authentication | SPEC.md has no auth requirements. The game has no user accounts, no persistent data, and no sensitive information. Identity provider selection is N/A. | Approved in SPEC.md |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-26 | 🏛️ Architect | Initial classification |
