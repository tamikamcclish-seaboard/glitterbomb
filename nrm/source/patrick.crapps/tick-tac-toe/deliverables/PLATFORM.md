# Tic-Tac-Toe — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Author:** 🏛️ Architect
> **Date:** 2026-03-31

---

## Classification Summary

| Field | Value |
|-------|-------|
| **Primary Category** | Application |
| **Secondary Category** | None |
| **Frontend** | React 18+ (Vite) |
| **Backend** | N/A (client-side only) |
| **API Style** | N/A |
| **Persistence Tier** | Browser (React component state — session only) |
| **Persistence Technology** | N/A (React component state; no localStorage, no IndexedDB) |
| **Identity Provider** | N/A (no authentication required) |
| **Authorization Mode** | N/A |
| **DDD** | No |
| **AI / GenAI** | No |

---

## Category 1 — Application

### Classification Rationale

The spec describes two local players interacting via a browser-based UI — clicking cells, viewing a scoreboard, pressing buttons. All three user journeys (Play a Round, Start a New Round, Reset Scores) involve direct screen interaction. This squarely matches the **Application** category signal: *"Users interact via a UI — forms, dashboards, CRUD operations."*

No data moves between systems (not Integration). No exploratory analysis or ML (not Analysis). No dashboards, reports, or KPIs fed from a data source (not Visualization). Single category: **Application**.

### Platform Selection

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | React 18+ with Vite | Spec explicitly requires React 18+ with Vite (NF6). Pro-code web app — React + TypeScript is the approved default. |
| **Hosting** | Static files (any static host) | Spec NF8 states "static files deployable to any static hosting provider." This is a personal/sandbox project — Azure SWA is available but not required. A simple `npm run build` producing static files is sufficient. |
| **Backend** | N/A | Spec NF5: "Client-side only — no backend, no database, no network calls." No server-side processing required. |
| **API** | N/A | No backend means no API. |

### Persistence Tier Signals

| # | Signal | Spec Answer | Tier Implication |
|---|--------|-------------|------------------|
| P1 | User count | 2 local players, same screen | Browser |
| P2 | Data complexity | Three counters (X wins, O wins, draws) | Browser |
| P3 | Multi-device | No — same screen, same browser | Browser |
| P4 | Shared data | No — both players share one screen | Browser |
| P5 | Data volume | 3 integer counters + 9-cell board state | Browser |
| P6 | Compliance | None | Browser |
| P7 | Integration | None — no external data | Browser |

**Result:** All seven signals point to **Browser** tier. The spec explicitly states scores live in React component state (F11) and are not persisted beyond the session. No localStorage or IndexedDB is needed — component state suffices.

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer |
| **Implement** | ⚡ Developer, 🧪 Tester |

**Rationale:** This is a small, single-page React application with no backend, no infrastructure, and no complex design system requirements. ⚡ Developer handles planning and implementation. 🧪 Tester writes unit tests for game logic (win/draw detection, state transitions) and component tests for the UI. No 🎨 Designer needed (no design system tokens to configure). No 🏗️ Platform Engineer needed (no Azure resources to provision).

---

## Platform Constraints

- **Client-side only.** No backend server, no API endpoints, no server-side rendering. All logic runs in the browser.
- **No authentication.** No identity provider, no login flow, no tokens. The app is an open game.
- **No persistent storage.** Scores live in React component state and reset when the browser tab closes. No localStorage, IndexedDB, or cookies for data persistence.
- **No network calls.** The app makes zero HTTP requests at runtime. All assets are bundled at build time.
- **React 18+ with Vite.** The toolchain is fixed by the spec (NF6). Do not substitute with Create React App, Next.js, or other frameworks.
- **Static output.** `npm run build` must produce a self-contained `dist/` folder deployable to any static host without server configuration.
- **Responsive.** Layout must work on viewports ≥ 320px (NF1). Mobile-first approach.

---

## Design Approach

**DDD: No** — This is a simple game with no business logic complexity. Standard component-based React architecture is the correct fit.

| Signal | Assessment | DDD Needed? |
|--------|-----------|-------------|
| Business logic complexity | Win detection is 8 `if` checks. Score tracking is incrementing counters. No workflows, rules engines, or state machines. | No |
| Bounded contexts | Single concern: play a tic-tac-toe game. No distinct business areas. | No |
| Persistence tier | Browser (component state). Well below the Enterprise threshold for DDD. | No |
| Expected lifespan | Personal/sandbox project. Not a long-lived evolving enterprise system. | No |

**Directive to agents:** Use standard React component-based architecture. Do not introduce DDD patterns (aggregates, domain events, bounded contexts, repositories). Keep the component tree simple: a top-level `App` component managing game state, a `Board` component rendering the grid, a `Cell` component for individual squares, and a `Scoreboard` component for tallies. This is not prescriptive — the Developer may adjust the component breakdown during planning — but it must remain simple.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | 🏛️ Architect | Initial classification |
