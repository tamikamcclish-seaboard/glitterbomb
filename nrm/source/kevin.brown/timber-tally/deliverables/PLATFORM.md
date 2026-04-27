# Timber Tally — Platform Classification

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md) (Revision 5)
> **Author:** 🏛️ Architect
> **Date:** 2026-04-03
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
| **Persistence Tier** | Browser (in-memory + sessionStorage) |
| **Persistence Technology** | JavaScript variables (game state); sessionStorage (Best Day Profit, Animation Speed) |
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

SPEC.md describes a single-player interactive resource allocation puzzle game where the player clicks to assign components to contracts, manages a cellar, purchases upgrades in a shop, and replays days to optimize profit. All four user journeys (J1 multi-day game, J2 replay optimization, J3 hard mode speed run, J4 shop & upgrades) are direct UI interactions. This is unambiguously an **Application** — no data movement between systems (Integration), no exploratory data analysis (Analysis), and no reporting dashboards (Visualization).

The spec explicitly mandates **vanilla HTML, CSS, and JavaScript** (NF1) with **no frameworks, no build tools, no npm dependencies**. It must be **playable by opening a single HTML file** (NF2) and **make no network requests** (NF10). This is an intentional technology choice — the project is an R&D prototype in the Innovation & Digital Transformation domain, not an enterprise application.

### Platform Selection

| Component | Technology | Rationale |
|-----------|-----------|-----------|
| Frontend | Vanilla HTML / CSS / JavaScript | NF1 mandates no frameworks. All game logic, UI, and animations run client-side with plain web standards. |
| Backend | None | NF10 specifies no network requests. No server-side logic, no API endpoints. Everything runs in the browser. |
| Hosting | Local file (V1) | NF2: playable by opening a single HTML file. No Azure infrastructure required for V1. Future: Azure SWA for sharing. |
| Persistence | In-memory JS variables + sessionStorage | NF4: game state in memory, page refresh resets. sessionStorage for Best Day Profit and Animation Speed setting only. |

### Persistence Tier Signals

| Signal | Value | Implication |
|--------|-------|-------------|
| User count | 1 (single player on local device) | → Browser tier (lowest) |
| Data complexity | Game state: inventory counters, contract arrays, upgrade tiers, cellar contents, cumulative profit | → All representable as JS objects, no relational model needed |
| Shared data | No — single device, single browser tab | → No server-side persistence |
| Multi-device | No | → No sync requirement |
| Data volume | ~5 KB of game state at peak (10–15 contracts, inventory, upgrade tiers, leaderboard entries) | → Trivial |
| Compliance | None | → No Enterprise requirement |
| Data lifetime | Session-scoped. "New Game" resets everything. sessionStorage for best profit and animation speed only. | → In-memory + sessionStorage is sufficient |

### Technology Stack

| Layer | Technology | Details |
|-------|-----------|---------|
| Markup | HTML5 | Semantic HTML, `<dialog>` or panel-based screens, ARIA labels for accessibility |
| Styling | CSS3 | CSS animations, transitions, keyframes for all processing animations. CSS custom properties for the woodmill theme. `prefers-reduced-motion` media query support. No Canvas, no animation libraries. |
| Logic | ES6+ JavaScript | Game engine, contract generation, optimal profit solver, shop/upgrade system, animation orchestration. No external libraries. |
| Graphics | Emoji + CSS shapes + inline SVG | NF12: component and product graphics use emoji, CSS shapes, or inline SVG — no external image assets |
| Fonts | System fonts or embedded via `<link>` | Rustic/vintage typography for headings. Loaded via `<link>` tag if external, not npm. |

### Agent Roster

| Phase | Agents |
|-------|--------|
| **Plan** | ⚡ Developer, 🎨 Designer, 🧪 Tester |
| **Implement** | ⚡ Developer, 🎨 Designer, 🧪 Tester, 📋 Documentor |

**Agent notes:**
- 🏗️ Platform Engineer is **not needed** — no Azure infrastructure, no Bicep, no CI/CD pipelines. Static files only.
- 🎨 Designer participates in Plan (visual fidelity to PROTOTYPE.md / PROTOTYPE_R5.md — rustic woodmill theme, processing line animations, shop layout) and Implement (visual QA against the defined color palette, typography, animation timings, and woodmill aesthetic).
- 🧪 Tester covers testing strategy in Plan and writes/executes tests in Implement. Given the vanilla JS stack and NF1's no-npm constraint, tests will be browser-based (manual test scripts for animations and UI, plus lightweight automated testing compatible with static file deployment). The optimal profit solver (F15, SC7) requires particular test rigor — verification against hand-calculated scenarios.
- 📋 Documentor produces user-facing README and any developer documentation in Implement phase.
- ⚡ Developer handles game engine, contract generation, optimal profit solver, shop system, animation orchestration, and cellar mechanics.

---

## Platform Constraints

> Constraints that downstream agents (Plan and Implement phases) must respect.

- **No frameworks.** No React, Vue, Angular, Svelte, or any UI framework. Vanilla HTML, CSS, and JavaScript only (NF1).
- **No build tools.** No Webpack, Vite, Rollup, esbuild, or any bundler. No transpilation. No npm, no package.json.
- **No backend.** No Node.js server, no .NET API, no Azure Functions, no App Service. Everything runs client-side in the browser (NF10).
- **No network requests.** The game must be fully offline-capable. No CDN dependencies at runtime, no API calls, no analytics scripts (NF10).
- **No database.** No MySQL, SQLite, CosmosDB, or any persistence technology. Game state lives in JavaScript variables. sessionStorage is permitted only for Best Day Profit and Animation Speed setting (NF4).
- **No authentication.** No Entra ID, no OneLogin, no auth of any kind. Single-player game with no user accounts and no sensitive data.
- **No Azure infrastructure.** No SWA, no App Service, no Bicep templates, no resource groups for V1. Files are opened locally.
- **Static files only.** The final deliverable is a set of `.html`, `.css`, and `.js` files that work when opened directly in a browser via `file://` protocol (NF2).
- **CSS-only animations.** All processing animations (tree arrival, fulfillment, undo, cellar deposit) must use CSS transitions, CSS animations, or CSS keyframes. No HTML5 Canvas, no JavaScript animation libraries, no external image/asset dependencies (NF12).
- **No external image assets.** Graphics use emoji, CSS shapes, or inline SVG only (NF12).
- **Animation accessibility.** All animations must respect `prefers-reduced-motion: reduce` media query — replacing motion with instant transitions when active (NF13, F36).
- **Desktop-first.** Optimized for ≥1024px viewports. Mobile layout is out of scope for V1 (NF3).
- **Browser support:** Latest Chrome, Edge, Firefox, Safari (NF2).
- **Accessibility:** Keyboard navigation, ARIA labels, WCAG AA contrast (NF7).
- **Load performance:** Interactive within 1 second of page load (NF8).
- **Monetary display:** All dollar values shown with 2 decimal places and $ sign (NF9).
- **Source organization:** Code should be organized into separate files (`index.html`, `styles.css`, `game.js`, etc.) in a `source/timber-tally/` folder for maintainability, rather than a single monolithic HTML file like the prototype.

---

## Design Approach

**DDD Prescribed:** No

**Rationale:** This is a single-player puzzle game with no business domain complexity warranting DDD patterns. The game logic — while rich in rules (contract generation, variable branch costs, leaf processing cap, priority customers, cellar overflow, optimal solver) — is a single cohesive concern with no bounded contexts, no multi-user workflows, and no enterprise data integration.

| Signal | Value | Assessment |
|--------|-------|------------|
| Business logic complexity | Rich game rules but single-concern — all rules serve one gameplay loop | → DDD not warranted. Game logic fits in a modular but flat architecture. |
| Bounded contexts | Single concern: play and optimize the resource allocation puzzle | → No context boundaries needed |
| Persistence tier | Browser (in-memory + sessionStorage) — lowest tier | → Far below Enterprise threshold |
| Expected lifespan | R&D prototype / fun project with potential V2+ evolution | → DDD would add ceremony without value at this scale |

Agents must use a straightforward modular structure (separate JS files/modules for game engine, contract generation, optimal solver, shop system, UI rendering, animation controller, etc.). Do not introduce DDD patterns (aggregates, domain events, bounded contexts, repositories).

---

## Security Assessment

**Security posture: Minimal** — appropriate for a client-only, offline, single-player game with no server, no authentication, no network requests, and no sensitive data.

| OWASP Category | Applicability | Notes |
|----------------|---------------|-------|
| Broken Access Control | N/A | No server, no users, no access control needed |
| Cryptographic Failures | N/A | No sensitive data stored or transmitted |
| Injection | N/A | No database, no server-side processing, no user input rendered as HTML (game uses click/drag assignment, not free-text input) |
| Insecure Design | Low risk | All logic is client-side and inspectable. Game state manipulation by the player is acceptable — it's a single-player game. |
| Security Misconfiguration | N/A | No server or infrastructure to misconfigure |
| Vulnerable Components | N/A | No external dependencies (NF1) |
| Auth Failures | N/A | No authentication |
| Integrity Failures | N/A | No software supply chain (no npm, no build pipeline) |
| Logging/Monitoring | N/A | No server, no sensitive operations to log |
| SSRF | N/A | No server-side requests, no network requests at all (NF10) |

**Conclusion:** The zero-dependency, zero-network, client-only architecture eliminates nearly all OWASP attack surfaces. No security controls are required for V1. If a future version adds hosting (Azure SWA) or persistent leaderboards, the security posture should be re-evaluated.

---

## Exception Requests

| # | Requested Technology | Rationale | User Approved |
|---|---------------------|-----------|---------------|
| E1 | Vanilla HTML/CSS/JS (no framework) | SPEC.md NF1 explicitly requires no frameworks. This deviates from the standard platform matrix which routes Applications to React + TypeScript on SWA. The deviation is appropriate: this is an R&D prototype / game, not an enterprise application. The vanilla constraint is a deliberate user requirement. | Approved in SPEC.md |
| E2 | No hosting infrastructure | SPEC.md NF2 requires single-file playability via local browser. NF10 requires no network requests. No Azure SWA or App Service needed for V1. Appropriate for a standalone game with no backend, no auth, and no multi-user requirements. | Approved in SPEC.md |
| E3 | No authentication | SPEC.md has no auth requirements. The game has no user accounts, no persistent data beyond sessionStorage, and no sensitive information. Identity provider selection is N/A. | Approved in SPEC.md |
| E4 | sessionStorage (not just in-memory) | SPEC.md NF4 explicitly permits sessionStorage for Best Day Profit and Animation Speed setting. This is the lowest possible persistence — tab-scoped, cleared on tab close, no cross-tab or cross-session sharing. Below the Browser tier (localStorage/IndexedDB) in the persistence matrix. | Approved in SPEC.md |

---

## Future Considerations (Not V1 Decisions)

These are not platform decisions — they are noted so future versions don't require re-classification from scratch.

| Future Need | Likely Platform Impact |
|-------------|----------------------|
| V2+ hosting for sharing | Azure Static Web Apps (simplest static hosting). No backend needed unless persistent leaderboards are added. |
| Persistent leaderboard (localStorage) | Elevates to Browser persistence tier. No platform change needed — still client-side. |
| Sound effects / music (V2) | Audio files served alongside static files. May increase bundle size. No platform change. |
| Mobile layout (V2) | CSS responsive design. No platform change. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-04-03 | 🏛️ Architect | Initial classification from SPEC.md Revision 5 |
