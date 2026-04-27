# Tic Tac Toe — Calming Game App — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-03-24
> **Approved by:** —

---

## Classification Summary

| Aspect | Decision |
|--------|----------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | React SWA (Azure Static Web Apps) |
| **Backend** | N/A — frontend-only, no server-side logic |
| **API Style** | N/A |
| **Persistence Tier** | Browser (in-memory only — no localStorage, no IndexedDB) |
| **Persistence Technology** | N/A — game state held in React component state; no data persisted |
| **Data Characteristic** | N/A |
| **Integration Platform** | N/A |
| **Analysis Platform** | N/A |
| **Visualization Platform** | N/A |
| **Design Approach (DDD)** | No |
| **Identity Provider** | None — approved exception (see Exception Requests) |
| **Authorization Mode** | N/A |
| **AI/GenAI Application** | No — the "AI" is game AI (minimax algorithm), not LLM/GenAI |

---

## Category 1 — Application

### Classification Rationale

SPEC.md describes a browser-based interactive game where users click cells, select modes, and view game outcomes — classic Application category signals. All four user journeys (menu, two-player, vs. computer, game over) describe a human interacting with a UI. There is no data movement between systems (not Integration), no exploratory analysis (not Analysis), and no reporting or dashboards (not Visualization). Single category.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| **Frontend** | Azure Static Web Apps (React + TypeScript) | Default for all pro-code web apps per platform standards. SWA provides global CDN, free SSL, and SPA routing out of the box. |
| **Backend** | N/A | SPEC.md explicitly places backend/API out of scope. No server-side logic, no auth, no database. SWA static hosting only — no SWA APIs needed. |
| **Persistence** | N/A (in-memory React state) | SPEC.md explicitly excludes score tracking, game history, leaderboards, and all persistence. Each game is standalone. Game state lives in React component state and is discarded on navigation or refresh. |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | Anonymous, unlimited concurrent | No shared data → no server-side persistence needed |
| Data complexity | None — no data model | No structured data to persist |
| Multi-device | No — each session is independent | No sync needed |
| Shared data | No — players share one device in two-player mode | No server-mediated state |
| Data volume | Zero rows | N/A |
| Compliance | None | No regulatory or audit requirements |

**Tier verdict:** Browser tier in the classification matrix, but even simpler — no localStorage or IndexedDB needed. All state is ephemeral React component state. This is the absolute minimum persistence footprint.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer (frontend architecture, game logic), 🎨 Designer (component design, calming theme), 🧪 Tester (testing strategy) |
| **Implement** | ⚡ Developer (build code), 🎨 Designer (design review), 🧪 Tester (write and run tests), 🛡️ Auditor (security audit), 📋 Documentor (documentation) |

**Note:** 🏗️ Platform Engineer is **not** needed in the Plan or Implement phases. There is no backend infrastructure, no Bicep templates, no App Service, no database, and no managed identity to provision. SWA deployment is handled by ⚡ Developer as part of the standard React build pipeline. If SWA infrastructure-as-code is needed later, 🏗️ Platform Engineer can be brought in at that time.

---

## Platform Constraints

- **Frontend-only React SPA on Azure SWA** — no App Service, no Azure Functions, no backend runtime of any kind. The deployed artifact is a pure static bundle (HTML, CSS, JS).
- **No persistence layer** — game state is in-memory React state only. Do not introduce localStorage, IndexedDB, or any database.
- **No authentication** — anonymous access. SWA built-in auth is not configured. No `/.auth/*` routes, no `X-MS-CLIENT-PRINCIPAL`, no MSAL. See Exception Requests for rationale.
- **No API layer** — no REST, no GraphQL, no SWA managed functions. All logic runs client-side.
- **Calming theme palette** — the app uses a custom calming palette (soft blues, muted teals, gentle grays, lavender accents) defined in PROTOTYPE.md. Corporate orange (`#F0682E`) is explicitly excluded. The standard Seaboard corporate palette does not apply to this project.
- **TypeScript mandatory** — all new frontend code must be TypeScript per technology landscape standards.
- **Mobile-first responsive design** — must work from 320px to 2560px viewports per SPEC.md NF8.
- **WCAG 2.1 AA** — full accessibility compliance per SPEC.md NF3–NF7.
- **No audio** — the app is silent; no sound effects or music per SPEC.md Out of Scope.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** This is a simple, stateless, single-page game with no business domain complexity. Every DDD signal points firmly to "No":

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Game rules (win detection, turn alternation, minimax) — algorithmic, not business domain | DDD not warranted. Game logic is pure functions, not domain models. |
| Bounded contexts | Single concern — one game, one screen flow | No context boundaries needed. Everything belongs to one module. |
| Persistence tier | Browser (in-memory only) | Far below Enterprise threshold. No data layer to model. |
| Expected lifespan | R&D prototype / wellness toy | Short-lived tool. Not an evolving enterprise system. |
| Domain language | Generic game terminology (board, cell, player, turn, win, draw) | No specialized business vocabulary requiring ubiquitous language. |

**Architecture directive:** Agents must use **standard component-based React architecture**. Do not introduce DDD patterns (aggregates, domain events, bounded contexts, repositories, domain services). The appropriate structure is:

- **Components** — React functional components for UI (Board, Cell, Menu, GameOver, etc.)
- **Hooks** — Custom hooks for game state management (`useGameState`, `useTicTacToe`, etc.)
- **Utils/Logic** — Pure functions for game rules (win detection, AI strategies, minimax)
- **Types** — TypeScript interfaces for game types (Player, GameMode, Difficulty, BoardState)

This is a textbook KISS application. Keep it simple.

---

## Exception Requests

| # | Requested Exception | Standard Requirement | Rationale | User Approved |
|---|--------------------|--------------------|-----------|---------------|
| 1 | **No authentication** — app is fully anonymous | `identity-auth/SKILL.md`: "No application ships without authentication. No exceptions." | This is an R&D digital prototype (Innovation & Digital Transformation → Digital Prototyping domain). It collects zero personal data, has no backend, no API, no database, and no user-specific state. The SPEC.md explicitly requires anonymous access (NF9). Adding Entra ID authentication would contradict the spec's core design goal of zero-friction instant access and would require backend infrastructure that doesn't exist. The user has explicitly approved this exception. | **Yes** — user-directed |

**Note to downstream agents:** Because there is no authentication, several security checklist items (SC3 Separation of Duties, SC4 Least Privilege, SC5 Zero Trust, SC10 Identity) will be documented as N/A with rationale in PLAN.md. The security posture for this app is: static files served over HTTPS from a CDN with no backend attack surface. The 🛡️ Auditor should focus on client-side concerns: XSS prevention (React handles this by default), dependency vulnerability scanning, and CSP headers.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-24 | 🏛️ Architect | Initial classification |
