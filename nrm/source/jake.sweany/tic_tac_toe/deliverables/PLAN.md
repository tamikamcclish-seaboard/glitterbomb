# Tic Tac Toe 3D AI Game — Technical Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Author:** ⚡ Developer, 🧪 Tester
> **Date:** 2026-03-31
> **Approved by:** —

---

## Architecture Overview

Single-screen modular vanilla JavaScript application rendered in the browser (or Electron shell). The architecture separates concerns into five layers: game logic, AI decision-making, 3D rendering, DOM-based UI, and persistence. All layers are ES Modules imported by a single entry point (`main.js`). No server, no framework, no state management library.

```
Browser / Electron
├── main.js                    ← Entry point — initializes all modules
├── game/
│   ├── GameState.js           ← Board state, turn tracking, win/draw detection
│   └── constants.js           ← Player symbols, board size, game status enums
├── ai/
│   ├── AIEngine.js            ← Difficulty routing, move selection, thinking delay
│   ├── strategies/
│   │   ├── easyStrategy.js    ← Random valid move
│   │   ├── mediumStrategy.js  ← Block/win/center heuristics + random fallback
│   │   └── hardStrategy.js    ← Minimax with alpha-beta pruning
│   └── AILogger.js            ← Builds step-by-step decision log entries
├── renderer/
│   ├── SceneManager.js        ← Three.js scene, camera, lighting, renderer
│   ├── BoardRenderer.js       ← 3D grid lines, cell positioning
│   ├── PieceRenderer.js       ← X and O 3D meshes with placement animations
│   ├── ParticleSystem.js      ← Particle effects for wins/draws/placements
│   └── CameraController.js    ← OrbitControls, win celebrations, smooth transitions
├── ui/
│   ├── Scoreboard.js          ← Score display, reads/writes ScoreStorage
│   ├── AIPanel.js             ← Right-side logic panel, log entries, thinking indicator
│   ├── DifficultySelector.js  ← Segmented control (Easy / Medium / Hard)
│   ├── Overlay.js             ← Win/draw/loss overlay with backdrop blur
│   └── Controls.js            ← Reset Game, Reset Scores buttons
├── storage/
│   └── ScoreStorage.js        ← localStorage abstraction for scores
├── index.html                 ← Single HTML page
└── styles/
    └── main.css               ← All styles (dark theme, neon accents, animations)
```

**Data Flow:**

```
Player Click → GameState.makeMove() → Win/Draw Check
                                         │
                              ┌──────────┼──────────┐
                              ▼          ▼          ▼
                          Continue    Win State   Draw State
                              │          │          │
                              ▼          │          │
                    AIEngine.getMove()   │          │
                         │               │          │
                         ▼               ▼          ▼
                   AILogger.log()   Overlay.show()  Overlay.show()
                         │          ParticleSystem   ParticleSystem
                         ▼          CameraController Scoreboard
                   GameState.makeMove()              ScoreStorage
                         │
                         ▼
                   PieceRenderer.place()
                   AIPanel.addEntry()
```

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| 3D Rendering | Three.js | latest | Required by SPEC.md (F1, F10, F16, F19, F20) for 3D board, particles, camera |
| Build Tool | Vite | 6.x | Fast dev server, clean `dist/` output, ESM-native — per PLATFORM.md |
| Language | JavaScript (ES Modules) | ES2022 | User specified "just index, js, css" — per PLATFORM.md constraint |
| Desktop | Electron | latest | Required by SPEC.md (F15) for standalone desktop app |
| Electron Build | electron-builder | latest | Packages Electron app for distribution |
| Camera Controls | three/addons (OrbitControls) | bundled with Three.js | Board rotation/zoom (F19) |
| Icons | Material Icons | CDN | Per PROTOTYPE.md design tokens |
| Fonts | Google Fonts (Orbitron, Inter) | CDN | Per PROTOTYPE.md design tokens |
| Persistence | localStorage | Browser built-in | Per PLATFORM.md — single key-value record |

---

## Component Design

### Component 1 — GameState

**Owner:** ⚡ Developer
**Purpose:** Manages the board array, current turn, win/draw detection, and game reset.
**SPEC.md Refs:** F2, F8, F10, F11

| Aspect | Detail |
|--------|--------|
| Data structure | 1D array of 9 elements: `null` = empty, `'X'` = player, `'O'` = computer |
| Turn tracking | Boolean or symbol indicating whose turn it is; player always goes first |
| Win detection | Check 8 win combinations (3 rows, 3 columns, 2 diagonals) after each move |
| Draw detection | All 9 cells occupied with no winner |
| Public API | `makeMove(index)`, `reset()`, `getBoard()`, `getStatus()`, `getWinningLine()` |
| Dependencies | `constants.js` |
| Key decision | Flat 1D array `[0-8]` over 2D `[3][3]` — simpler iteration, easier win-pattern matching |

### Component 2 — AIEngine + Strategies

**Owner:** ⚡ Developer
**Purpose:** Selects AI moves based on difficulty level. Routes to strategy modules. Applies thinking delay.
**SPEC.md Refs:** F3, F4, F5, F18

| Aspect | Detail |
|--------|--------|
| Routing | `AIEngine.getMove(board, difficulty)` → dispatches to the selected strategy function |
| Easy strategy | Pick a random empty cell. Log: "Selecting random empty cell → (row, col)" |
| Medium strategy | Priority chain: check for winning move → check for block → take center → take corner → random. Log each step evaluated. |
| Hard strategy | Minimax with alpha-beta pruning. Log: "Running minimax... Evaluating N possible moves → Best score: +10 at (row, col)" |
| Thinking delay | 500ms `setTimeout` before returning the move (F18) — board cells disabled during delay |
| Dependencies | `GameState` (read-only board access), `AILogger` |
| Key decision | Each strategy is a pure function `(board) → { index, log[] }` — pluggable, independently testable |

### Component 3 — AILogger

**Owner:** ⚡ Developer
**Purpose:** Builds structured step-by-step decision log entries for the AI panel.
**SPEC.md Refs:** F5

| Aspect | Detail |
|--------|--------|
| Data structure | `AILogEntry { moveNumber, steps: string[], chosenCell: number }` |
| Consumption | `AIPanel.js` reads log entries and renders them in the right-side panel |
| Public API | `createEntry(moveNumber)`, `addStep(text)`, `finalize(chosenCell)` |

### Component 4 — SceneManager

**Owner:** ⚡ Developer
**Purpose:** Three.js scene setup — scene object, camera, lighting, and WebGL renderer.
**SPEC.md Refs:** F1, NF1

| Aspect | Detail |
|--------|--------|
| Scene | Dark background matching `--bg-primary` (#0a0a1a) |
| Camera | PerspectiveCamera, positioned at a slight angle for 3D depth |
| Lighting | Ambient light (soft fill) + directional light (shadows/highlights) |
| Renderer | WebGLRenderer with antialiasing enabled, attached to a DOM container |
| Animation loop | `requestAnimationFrame` loop driving renderer + all animation updates |
| Resize handling | Responsive canvas resize on window resize events |
| Public API | `init(container)`, `getScene()`, `getCamera()`, `getRenderer()`, `addToLoop(callback)` |

### Component 5 — BoardRenderer

**Owner:** ⚡ Developer
**Purpose:** Renders the 3D grid lines and manages cell positions for piece placement and click detection.
**SPEC.md Refs:** F1, F16

| Aspect | Detail |
|--------|--------|
| Grid lines | Neon-glowing lines (emissive material) forming the 3×3 grid |
| Cell positions | Array of 9 Vector3 positions mapping board indices to 3D world coordinates |
| Hover effects | Raycasting from mouse position; subtle glow on empty cells (F16) |
| Click detection | Raycasting → returns board index of clicked cell |
| Public API | `init(scene)`, `getCellPosition(index)`, `getClickedCell(mouse, camera)`, `highlightWinLine(indices)` |

### Component 6 — PieceRenderer

**Owner:** ⚡ Developer
**Purpose:** Creates and animates X and O 3D meshes.
**SPEC.md Refs:** F2, F16, F20

| Aspect | Detail |
|--------|--------|
| X mesh | Two crossed bars — cyan neon (`#00d4ff`), MeshStandardMaterial with emissive |
| O mesh | Torus geometry — orange neon (`#ff6b35`), MeshStandardMaterial with emissive |
| Placement animation | Scale from 0 → 1 over ~200ms with easing |
| Win highlight | Winning pieces pulse with increased emissive intensity |
| Public API | `placeX(position)`, `placeO(position)`, `highlightPieces(indices)`, `clearAll()` |

### Component 7 — ParticleSystem

**Owner:** ⚡ Developer
**Purpose:** Particle effects using Three.js Points/BufferGeometry.
**SPEC.md Refs:** F10, F11, F20

| Aspect | Detail |
|--------|--------|
| Win effect | Burst of particles from winning line cells, bright colors matching winner |
| Draw effect | Subtle muted particle shower, yellow tones |
| Placement effect | Small particle pop on each piece placement |
| Rendering | BufferGeometry + PointsMaterial with additive blending for glow |
| Lifecycle | Particles spawn, drift outward with gravity/fade, then dispose |
| Public API | `emitWin(positions)`, `emitDraw()`, `emitPlacement(position)`, `update(deltaTime)` |

### Component 8 — CameraController

**Owner:** ⚡ Developer
**Purpose:** User camera manipulation via OrbitControls + animated camera sequences.
**SPEC.md Refs:** F10, F19

| Aspect | Detail |
|--------|--------|
| Orbit controls | Three.js OrbitControls — drag to rotate, scroll to zoom, with damping |
| Default position | Slightly angled top-down view of the board |
| Win celebration | Dramatic camera sweep/zoom around the board (~2 seconds) |
| Transitions | Smooth LERP between camera positions |
| Constraints | Min/max zoom distance, limited vertical rotation to prevent flipping |
| Public API | `init(camera, renderer)`, `playWinSequence()`, `reset()`, `update()` |

### Component 9 — UI Layer (Scoreboard, AIPanel, DifficultySelector, Overlay, Controls)

**Owner:** ⚡ Developer
**Purpose:** HTML/CSS overlay UI elements positioned on top of the Three.js canvas.
**SPEC.md Refs:** F5, F6, F7, F8, F9, F12, F13, F17

| Sub-component | Detail |
|---------------|--------|
| **Scoreboard** | 3 ScoreCard elements (Player Wins / Computer Wins / Draws) at top. Pulse animation on score change. Reads from ScoreStorage on init. |
| **AIPanel** | Right-side scrollable panel. Displays AILogEntry items with staggered line reveals (~100ms per step). ThinkingIndicator (animated dots) shown during AI delay. `aria-live="polite"` for screen reader support. |
| **DifficultySelector** | Segmented control with 3 options (Easy / Medium / Hard). Dispatches custom event on change. Resets current game on selection change. Positioned inside the AI panel per PROTOTYPE.md Q3. |
| **Overlay** | Full-screen modal with backdrop blur. Three variants: Win (green glow `#00ff88`), Draw (yellow glow `#ffd700`), Loss (red glow `#ff4444`). "Play Again" button triggers game reset. |
| **Controls** | Footer with two buttons: Reset Game (🔄 clears board, preserves scores) and Reset Scores (🗑️ zeros scoreboard + localStorage). Material Icons. |

### Component 10 — ScoreStorage

**Owner:** ⚡ Developer
**Purpose:** localStorage abstraction for score persistence.
**SPEC.md Refs:** F7, F9

| Aspect | Detail |
|--------|--------|
| Storage key | `'tictactoe_scores'` |
| Data shape | `{ playerWins: number, computerWins: number, draws: number }` |
| Corrupt data handling | If `JSON.parse` fails or data is malformed, reset to `{0, 0, 0}` |
| Public API | `load()`, `save(scores)`, `reset()` |
| Key decision | Single JSON object per key rather than three separate keys — atomic read/write |

---

## Design Principles

Per `design-principles/SKILL.md`:

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| DC1 | Policy over Preference | PLATFORM.md governs: Vanilla JS, Three.js, Vite, Electron. No alternatives introduced. Skills referenced in Applicable Standards table below. |
| DC2 | Build for Change | AI strategies are pluggable modules — new difficulty levels can be added without touching AIEngine. Difficulty selector is event-driven, decoupled from strategies. N/A for API versioning (no API). |
| DC3 | DRY | ScoreStorage shared by Scoreboard + Overlay. `constants.js` centralizes player symbols, board size, win patterns, game status enums. Particle emission API shared across win/draw/placement contexts. |
| DC4 | KISS | No framework, no state management library, no build complexity beyond Vite. Each module is a focused ES Module with a small public API. |
| DC5 | YAGNI | Every module traces directly to a SPEC.md requirement. No multiplayer, no accounts, no sound system, no game history — all confirmed out of scope. |
| DC6 | Separation of Concerns | `game/` (logic) → `ai/` (intelligence) → `renderer/` (3D visuals) → `ui/` (DOM overlays) → `storage/` (persistence). Each layer has a single responsibility. |
| DC7 | Encapsulation | Each module exposes a minimal public API. Internal board state only accessible via `GameState.getBoard()`. AI strategies are pure functions behind `AIEngine`. Three.js scene internals hidden behind SceneManager. |
| DC8 | Loose Coupling | Modules communicate via direct method calls with simple data (board array, cell indices, score objects). No deep object sharing. UI dispatches custom DOM events for difficulty changes. |
| DC9 | Single Source of Truth | Board state: `GameState`. Scores: `ScoreStorage` (backed by localStorage). Current difficulty: single variable in `main.js` or DifficultySelector. |

**DDD:** No — per PLATFORM.md. Simple modular architecture as described above. No domain events, aggregates, repositories, or bounded contexts.

---

## Data Model

No database. Single localStorage record:

```json
{
  "playerWins": 0,
  "computerWins": 0,
  "draws": 0
}
```

| Field | Type | Description |
|-------|------|-------------|
| `playerWins` | `number` | Cumulative player (X) victories |
| `computerWins` | `number` | Cumulative computer (O) victories |
| `draws` | `number` | Cumulative draw games |

**Key:** `tictactoe_scores`

---

## Seed Data Strategy

On first launch, `localStorage.getItem('tictactoe_scores')` returns `null`. The `ScoreStorage.load()` method detects this and returns the default `{ playerWins: 0, computerWins: 0, draws: 0 }`. No seed script, no migration, no external data file needed.

---

## Infrastructure

N/A — no cloud resources, no Azure, no server. The application runs as:

1. **Static web files** — served from any web server or opened directly via `file://`
2. **Electron desktop app** — packaged executable wrapping the same static files

No infrastructure provisioning required. No 🏗️ Platform Engineer involvement.

---

## Security

Per `security-architecture/SKILL.md`:

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| SC1 | Security First | N/A — no authentication, no server, no sensitive data. Client-only game with no network requests. |
| SC2 | Observability Always | Console logging in dev mode for debugging. No telemetry or analytics in production. |
| SC3 | Separation of Duties | N/A — single-user standalone application with no roles or permissions. |
| SC4 | Least Privilege | N/A — no permissions model. Electron app requests no special OS permissions. |
| SC5 | Zero Trust | N/A — no network requests, no API calls, no token validation needed. |
| SC6 | Explicit Ownership | Each module is owned by ⚡ Developer (single developer project). Ownership documented in Component Design section. |
| SC7 | Defense in Depth | N/A — no network attack surface. No server endpoints. |
| SC8 | Secure by Design | Cell click indices validated (0–8 range, not already occupied) before processing. No `eval()`. No `innerHTML` with user-supplied content — all DOM manipulation uses `textContent` or `createElement`. |
| SC9 | Least Exposure | No endpoints exposed. All code runs locally in the browser or Electron. |
| SC10 | Identity | N/A — no authentication required. Personal demo, exempt per SPEC.md NF2 and PLATFORM.md. |
| SC11 | Auditability | N/A — no audit trail needed for a single-player game. |
| SC12 | Fail Securely | Corrupt localStorage data handled gracefully — `ScoreStorage.load()` returns defaults on parse failure. Game state resets cleanly on errors without exposing internal state. |
| SC13 | Data Protection | N/A — scores are non-sensitive data. No PII, no credentials, no secrets. |
| SC14 | Automation | Vite handles build automation. `npm run build` for web, `npm run build:electron` for desktop. No manual build steps. |
| SC15 | App Security | No user-supplied text rendered as HTML. Cell indices validated before use. No dynamic script loading. No third-party scripts beyond CDN fonts/icons (loaded over HTTPS with SRI where supported). |

---

## Testing Strategy

**Section Owner:** 🧪 Tester

### Test Levels

| Level | Framework | Scope | Run When |
|-------|-----------|-------|----------|
| Unit | Vitest | GameState, AIEngine, all strategies, AILogger, ScoreStorage | Every task completion |
| Integration | Vitest | Full game flow: player move → AI response → state update → win/draw detection → score persistence | Every task completion |
| E2E | Manual | Full game playthrough in browser + Electron across all difficulties | Milestone completion |

### Coverage Targets

| Module | Coverage Focus |
|--------|----------------|
| GameState | All 8 win patterns detected. Draw detected on full board with no winner. In-play state when game is not over. Reset clears board and status. Invalid move (occupied cell) rejected. |
| AI Easy | Returns a random valid (empty) cell index. Produces log entry with reasoning. |
| AI Medium | Priority chain: win → block → center → corner → random. Each priority tested in isolation. Produces log entries for each evaluated step. |
| AI Hard (minimax) | Unbeatable: 20-game simulation from all possible openings results in 0 AI losses. Alpha-beta pruning produces same result as naive minimax. Log entry includes move count and best score. |
| AILogger | Creates entry with move number. Steps accumulate. Finalize sets chosen cell. |
| ScoreStorage | `load()` returns defaults when localStorage is empty. `load()` returns saved data. `save()` persists to localStorage. `reset()` clears to defaults. Corrupt JSON data handled gracefully (returns defaults). |

### Spec Requirement Traceability

| SPEC.md Req | Test Description | Level |
|-------------|-----------------|-------|
| F1 | 3D grid renders with 9 interactive cells | E2E (visual) |
| F2 | Player places X, computer places O | Integration |
| F3 | AIEngine routes to correct strategy per difficulty | Unit |
| F4 | Hard mode unbeatable — 20-game simulation, 0 AI losses | Unit |
| F5 | Each strategy produces structured log entries with reasoning steps | Unit |
| F6 | Scoreboard increments on win/draw/loss | Integration |
| F7 | Scores persist across simulated reload (localStorage read/write) | Integration |
| F8 | Reset Game clears board, scores unchanged | Integration |
| F9 | Reset Scores zeros out scores and clears localStorage | Unit |
| F10 | All 8 win patterns detected correctly | Unit |
| F11 | Full board with no winner = draw | Unit |
| F12 | Material Icons render in UI elements | E2E (visual) |
| F13 | Layout responsive at 1366px+ and 768px–1365px | E2E (visual) |
| F14 | `npm run build` produces `dist/` with working static files | E2E |
| F15 | Electron app launches and runs the game | E2E |
| F16 | Piece placement animates; hover effect on empty cells | E2E (visual) |
| F17 | Difficulty selector switches between Easy/Medium/Hard | Integration |
| F18 | AI has ~500ms delay before placing piece | Integration |
| F19 | OrbitControls allow camera rotate/zoom | E2E (visual) |
| F20 | Particles fire on win, draw, and placement events | E2E (visual) |

### Test Pass Gate

| Gate | Requirement |
|------|------------|
| Per-task | 100% of unit + integration tests pass before marking task ✅ |
| Milestone | Full test suite run — 100% pass required |
| Pre-release | Final full suite — 100% pass required. Manual E2E walkthrough of all 4 user journeys. |

---

## Deployment

| Target | Command | Output | Description |
|--------|---------|--------|-------------|
| Dev server | `npm run dev` | `localhost:5173` (default) | Vite dev server with HMR for development |
| Web build | `npm run build` | `dist/` folder | Static `index.html` + bundled JS + CSS, deployable to any static host |
| Electron dev | `npm run dev:electron` | Desktop window | Electron loads Vite dev server for development |
| Electron build | `npm run build:electron` | Platform-specific executable | electron-builder packages `dist/` into a standalone app |

### Build Configuration

**Vite (`vite.config.js`):**
- Entry: `index.html`
- Output: `dist/`
- Assets: bundled and hashed

**Electron (`electron/main.cjs`):**
- Loads `dist/index.html` in production or Vite dev server URL in development
- `BrowserWindow` with `nodeIntegration: false`, `contextIsolation: true` (security best practice)

**Package scripts (`package.json`):**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "dev:electron": "...",
    "build:electron": "electron-builder"
  }
}
```

---

## Risks & Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| R1 | Three.js performance on older/integrated GPUs | Medium | Low | Keep polygon count low — simple geometries for X/O. Use BufferGeometry for particles. Test on integrated GPU. Target 60 FPS per NF1. |
| R2 | Electron bundle size too large | Low | Medium | Use electron-builder with asar packaging. Exclude devDependencies. Minimize node_modules in packaged app. |
| R3 | Minimax computation slow on first move (branching factor) | Low | Low | Alpha-beta pruning reduces search space significantly. Max depth is 9 (tic tac toe). No perceptible delay even without optimization. |
| R4 | CDN fonts/icons unavailable offline in Electron | Medium | Low | Bundle Google Fonts and Material Icons locally for Electron build, or accept CDN dependency with graceful fallback. |
| R5 | localStorage quota exceeded or unavailable | Low | Very Low | Only storing ~50 bytes. Handle `SecurityError` from localStorage in private browsing mode — fallback to in-memory scores for the session. |

---

## Decision Log

### D1 — Vanilla JS over TypeScript

| Aspect | Detail |
|--------|--------|
| **Context** | PLATFORM.md records that user said "just index, js, css" |
| **Decision** | Use ES Module JavaScript (ES2022), no TypeScript |
| **Rationale** | Minimal build complexity, honors user's explicit preference, PLATFORM.md constraint |
| **Alternatives** | TypeScript — rejected per user's explicit simplicity request and PLATFORM.md |

### D2 — Vite over Webpack

| Aspect | Detail |
|--------|--------|
| **Context** | Need a build tool that produces clean `dist/` and supports Electron |
| **Decision** | Vite 6.x |
| **Rationale** | Faster builds, simpler config, native ESM support, clean `dist/` output, per PLATFORM.md |
| **Alternatives** | Webpack (heavier config, slower), Rollup (less DX), no bundler (no HMR, no tree-shaking) |

### D3 — Modular file structure over single file

| Aspect | Detail |
|--------|--------|
| **Context** | App has distinct concerns: game logic, AI algorithms, 3D rendering, DOM UI, persistence |
| **Decision** | Separate ES modules per concern, all imported by `main.js` |
| **Rationale** | Each module is focused and independently testable without introducing framework overhead. Aligns with SoC (DC6), Encapsulation (DC7), and KISS (DC4). |
| **Alternatives** | Single file — unmaintainable at this scope (~20 functions). Framework — overengineered per NF7 and YAGNI. |

### D4 — Three.js OrbitControls for camera

| Aspect | Detail |
|--------|--------|
| **Context** | SPEC.md F19 requires camera rotation and zoom |
| **Decision** | Use Three.js built-in OrbitControls from `three/addons` |
| **Rationale** | Proven, maintained, ships with Three.js — no additional dependency |
| **Alternatives** | Custom camera controls — unnecessary effort for a solved problem |

### D5 — Flat 1D board array

| Aspect | Detail |
|--------|--------|
| **Context** | Need a data structure for the 3×3 board |
| **Decision** | 1D array of 9 elements `[0-8]`, mapping `index = row * 3 + col` |
| **Rationale** | Simpler win-pattern checking (pre-defined index triples), easier iteration, less indexing overhead than 2D `[row][col]` |
| **Alternatives** | 2D array — more intuitive for display but adds indexing complexity for win checks and AI evaluation |

### D6 — Pure function strategies

| Aspect | Detail |
|--------|--------|
| **Context** | Three AI difficulty strategies need to be interchangeable |
| **Decision** | Each strategy is a pure function `(board) → { index, log[] }` |
| **Rationale** | Pure functions are independently testable, stateless, and trivially swappable. AIEngine dispatches without knowing strategy internals. |
| **Alternatives** | Class hierarchy with Strategy pattern — unnecessary ceremony for 3 small functions |

---

## Applicable Standards & Skills

| Skill | Applies to | How |
|-------|------------|-----|
| `design-principles/SKILL.md` | Entire project | DC1–DC9 addressed in Design Principles section above |
| `security-architecture/SKILL.md` | Entire project | SC1–SC15 addressed in Security section above |
| `testing-standards/SKILL.md` | 🧪 Tester | Test levels, coverage targets, pass gates defined in Testing Strategy section |
| `design-system/SKILL.md` | UI layer (adapted) | Color tokens, typography from PROTOTYPE.md gaming theme (not corporate Seaboard theme) |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | ⚡ Developer, 🧪 Tester | Initial plan |
