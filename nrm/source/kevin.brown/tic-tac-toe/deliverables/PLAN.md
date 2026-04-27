# Tic Tac Toe — Pigs & Bacon Edition — Technical Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Contributors:** ⚡ Developer (architecture, security), 🎨 Designer (visual fidelity), 🧪 Tester (testing strategy)
> **Date:** 2026-03-26
> **Approved by:** —

---

## Architecture Overview

Single-page application built with vanilla HTML, CSS, and JavaScript — no frameworks, no build step, no backend. The game runs entirely client-side as three static files in a `source/tic-tac-toe/` folder. Users open `index.html` directly in a browser or serve it from any static host.

The application is organized into two screens (Welcome/Mode Selection and Game Board) with overlay elements (Result, Stats Panel, Confetti, Easter Egg). JavaScript is structured as logical modules within a single file, communicating through shared state and function calls.

```
┌─────────────────────────────────────────────────────────┐
│                     index.html                          │
│  ┌───────────────────────────────────────────────────┐  │
│  │  Welcome Screen          │   Game Screen          │  │
│  │  ┌─────────────────┐     │   ┌─────────────────┐  │  │
│  │  │ Mode Selection   │◄───┼───│ New Game Button  │  │  │
│  │  │ Difficulty Picker│     │   └─────────────────┘  │  │
│  │  │ Start Button     │─────┼──►┌─────────────────┐  │  │
│  │  └─────────────────┘     │   │ Turn Indicator   │  │  │
│  │                          │   │ Game Board (3×3) │  │  │
│  │                          │   │ Scoreboard       │  │  │
│  │                          │   │ Action Buttons   │  │  │
│  │                          │   └─────────────────┘  │  │
│  └───────────────────────────────────────────────────┘  │
│                                                         │
│  ┌─ Overlays ──────────────────────────────────────────┐│
│  │ Result Overlay (win/draw) │ Stats Panel (slide-out) ││
│  │ Confetti Container        │ Dancing Pig (easter egg)││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
│  ┌─ Background ────────────────────────────────────────┐│
│  │ Farm Scene (inline SVG: sky, barn, silo, fence,     ││
│  │ hills, clouds, grass) — fixed, z-index: 0           ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                     styles.css                          │
│  CSS Variables (design tokens) → Reset/Base → Animations│
│  → Screen layout → Welcome components → Game components │
│  → Result overlay → Stats panel → Confetti → Easter egg │
│  → Responsive breakpoints → Reduced-motion media query  │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                      game.js                            │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │  Game     │  │  AI      │  │ Renderer │              │
│  │  Engine   │  │  Module  │  │          │              │
│  │          │──►│          │  │          │              │
│  │ state    │  │ easy()   │  │ createBoard()           │
│  │ turns    │  │ minimax()│  │ placeSVG()              │
│  │ win/draw │  │          │  │ updateTurn()            │
│  └──────┬───┘  └──────────┘  └──────┬───┘              │
│         │                           │                   │
│  ┌──────▼───┐  ┌──────────┐  ┌─────▼────┐              │
│  │  Score-  │  │  Effects │  │   UI     │              │
│  │  board   │  │          │  │ Control  │              │
│  │          │  │ confetti │  │          │              │
│  │ scores   │  │ highlight│  │ screens  │              │
│  │ stats    │  │ easterEgg│  │ buttons  │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└─────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Markup | HTML5 | Current | Semantic structure; NF8 mandates vanilla web standards |
| Styling | CSS3 | Current | Custom properties for theming, Grid/Flexbox for layout, keyframe animations |
| Logic | JavaScript (ES6+) | Current | Game engine, AI, DOM manipulation; NF8 prohibits frameworks |
| Font | Google Fonts (Fredoka One) | CDN | Playful rounded typeface per PROTOTYPE.md; loaded via `<link>` |
| Hosting | Any static file server / local file | N/A | NF5: static files only, zero infrastructure |

**No build tools, no npm, no bundler, no transpilation.** The deliverable is three files (`index.html`, `styles.css`, `game.js`) that work when opened directly in a browser.

---

## Component Design

### Component 1 — Game Engine

**Owner:** ⚡ Developer
**Purpose:** Core game state management — board array, turn alternation, win/draw detection, game lifecycle.

| Aspect | Detail |
|--------|--------|
| Inputs | Cell click index, game mode, difficulty selection |
| Outputs | Updated board state, game-over signals (winner or draw), current player |
| Dependencies | None — pure game logic |
| Key decisions | Board represented as flat 9-element array (`null`, `'bacon'`, `'pig'`). Win detection checks 8 hardcoded line patterns after every move. First player determined by coin flip each round (F19). |

**State variables:**
- `board[]` — 9-cell array, each `null | 'bacon' | 'pig'`
- `currentPlayer` — `'bacon' | 'pig'`
- `gameOver` — boolean flag
- `gameMode` — `'2player' | 'computer'`
- `difficulty` — `'easy' | 'hard'`
- `computerThinking` — boolean, prevents input during AI delay

**Key functions:** `handleCellClick(index)`, `placeMarker(index, player)`, `checkEnd()`, `getWinner(board)`, `resetBoard()`

**Win line constant:**
```javascript
const WIN_LINES = [
  [0,1,2],[3,4,5],[6,7,8], // rows
  [0,3,6],[1,4,7],[2,5,8], // cols
  [0,4,8],[2,4,6]          // diagonals
];
```

### Component 2 — AI Module

**Owner:** ⚡ Developer
**Purpose:** Computer opponent logic for "vs Computer" mode with two difficulty levels.

| Aspect | Detail |
|--------|--------|
| Inputs | Current board state, difficulty level |
| Outputs | Selected cell index for computer's move |
| Dependencies | Game Engine (reads board state) |
| Key decisions | Easy = random valid cell. Hard = minimax algorithm (optimal play, unbeatable). 400ms artificial delay before computer move for natural feel. |

**Key functions:** `getComputerMove()`, `minimaxBest()`, `minimax(board, depth, isMaximizing)`

**Minimax scoring:** `pig` win = `10 - depth`, `bacon` win = `depth - 10`, draw = `0`. Depth penalty ensures AI picks the fastest winning path.

### Component 3 — Renderer

**Owner:** ⚡ Developer
**Purpose:** DOM manipulation — board creation, SVG marker injection, hover previews, turn indicator updates.

| Aspect | Detail |
|--------|--------|
| Inputs | Game state changes (cell placement, turn change, game over) |
| Outputs | Updated DOM — cells with SVG markers, turn text, highlighted win cells |
| Dependencies | Game Engine (reads state), SVG templates (in HTML) |
| Key decisions | SVG markers cloned from hidden `<svg>` templates in the HTML. Hover previews (F14) are appended as 30%-opacity SVG clones. Markers use CSS `popIn` animation on placement. |

**Key functions:** `createBoard()`, `getBaconSVG()`, `getPigSVG()`, `updateTurnIndicator()`, `updateHoverPreviews()`, `highlightWin(line)`

**SVG templates:** Two hidden `<svg>` elements in `index.html`:
- `#svg-bacon-template` — Two crossed bacon strips with wavy edges, fat streaks, red/brown palette
- `#svg-pig-template` — Round pink pig face with ears, eyes, snout, nostrils, smile

### Component 4 — UI Controller

**Owner:** ⚡ Developer
**Purpose:** Screen transitions, mode selection, button handlers, difficulty picker, overlay management.

| Aspect | Detail |
|--------|--------|
| Inputs | User clicks on mode buttons, start, play again, new game |
| Outputs | Screen transitions (welcome ↔ game), overlay show/hide, mode state |
| Dependencies | Game Engine (triggers reset), Renderer (triggers board creation), Scoreboard (triggers reset) |
| Key decisions | Screen transitions use CSS `slideOutLeft` / `slideInRight` animations (350ms per F16). Screens toggle via `.active` class. Welcome screen defaults to no mode selected; Start button auto-selects 2 Player if none chosen. `startGame()` and `playAgain()` both trigger the animated coin flip (F19) before transitioning to the game board — the coin result sets `currentPlayer` for the round. |

**Key functions:** `selectMode(mode)`, `startGame()`, `showScreen(id)`, `playAgain()`, `newGame()`, `showResult(result)`, `hideOverlay()`

**Screen management pattern:** Only one `.screen.active` at a time. Transition: current screen gets `.exiting` class → 350ms delay → remove `.active` → add `.active` + `.entering` to next screen → 350ms delay → remove `.entering`.

### Component 5 — Scoreboard & Stats

**Owner:** ⚡ Developer
**Purpose:** Session score tracking (wins/draws) and stats dashboard (F17).

| Aspect | Detail |
|--------|--------|
| Inputs | Game results (winner or draw), move counts |
| Outputs | Updated score display, stats panel data |
| Dependencies | Game Engine (provides results) |
| Key decisions | Scores are in-memory only — reset on page refresh or "New Game". Stats panel is a slide-out panel from the right (320px wide) with backdrop overlay. |

**State variables:**
- `scores` — `{ bacon: 0, pig: 0, draw: 0 }`
- `stats` — `{ totalGames, baconWins, pigWins, draws, fastestWin, longestGame, currentMoves }`

**Stats calculations:**
- Win % = `Math.round(wins / totalGames * 100)` — shown as `—` when no games played
- Fastest win = minimum `currentMoves` across all winning games (minimum possible: 5)
- Longest game = maximum `currentMoves` across all completed games (maximum: 9)

**Key functions:** `updateScoreboard()`, `toggleStats()`, `updateStatsPanel()`

### Component 6 — Effects

**Owner:** ⚡ Developer
**Purpose:** Visual effects — confetti animation (F15), victory cell highlight, dancing pig easter egg (F18).

| Aspect | Detail |
|--------|--------|
| Inputs | Win detection trigger, barn click events |
| Outputs | Confetti particles, win-cell glow, dancing pig animation |
| Dependencies | None — triggered by Game Engine and DOM events |
| Key decisions | Confetti: 50 emoji particles (🥓/🐷) rain down via CSS `confettiFall` animation for ~2.5s, then cleared. Win glow: CSS `pulseGlow` keyframe on `.win-cell`. Easter egg: 5 barn clicks within 3 seconds triggers `pigDance` CSS animation on a fixed-position pig emoji. |

**Key functions:** `launchConfetti()`, `onBarnClick()`, `triggerDancingPig()`

**Confetti implementation:** Dynamically create `<span>` elements with random horizontal position, drift, delay, and size. Each has `--drift` CSS custom property for horizontal movement during fall. Container cleared after 3.5s timeout.

### Component 7 — Farm Background

**Owner:** 🎨 Designer
**Purpose:** Inline SVG farm scene providing visual atmosphere behind the game.

| Aspect | Detail |
|--------|--------|
| Inputs | None — static scene |
| Outputs | Fixed-position background layer at 40% opacity |
| Dependencies | None |
| Key decisions | Implemented as a single inline `<svg>` with `viewBox="0 0 1200 800"` and `preserveAspectRatio="xMidYMax slice"`. Fixed position, full viewport, z-index: 0, `pointer-events: none` (except barn click area for F18). |

**Scene elements:** Sky gradient, sun with glow, rolling hills (3 layers), barn with roof/door/X-detail, silo with cap, fence with posts and rails, green ground (2 layers), grass tufts, two cloud groups.

**Barn click area:** Transparent `<rect>` over barn with `pointer-events: auto` and `cursor: pointer` for F18 easter egg.

---

## Design

**Governing skill:** `design-principles/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| DC1 | Policy over Preference | Color palette, typography, and component patterns follow PROTOTYPE.md and the color token table. CSS custom properties enforce consistent theming across all elements. |
| DC2 | Build for Change | All visual values stored in CSS custom properties (`:root` variables). Color palette, spacing, and timing values can be updated in one place. Game logic separated from rendering for independent modification. |
| DC3 | DRY | SVG marker templates defined once, cloned for every cell placement and hover preview. CSS variables eliminate color/font repetition. Win detection uses a single loop over `WIN_LINES` constant. Scoreboard update and stats calculation share the same `scores`/`stats` objects. |
| DC4 | KISS | Vanilla JS with no abstractions beyond what the 18 requirements demand. No class hierarchies, no event bus, no state management library. Functions call functions. State is module-level variables. The entire game fits in three files. |
| DC5 | YAGNI | Every module traces to specific SPEC.md requirements. Game Engine → F1-F4. AI → F9-F10. Renderer → F5, F11, F14. UI Controller → F6, F8, F13, F16. Scoreboard → F7, F17. Effects → F12, F15, F18. No speculative features — no localStorage, no undo, no custom board sizes. |
| DC6 | Separation of Concerns | `styles.css` owns all presentation (colors, layout, animations, responsive breakpoints). `game.js` owns all behavior (game logic, AI, DOM updates, event handling). `index.html` owns structure (semantic elements, SVG templates, screen containers). CSS handles hover/focus states; JS handles game state transitions. |
| DC7 | Encapsulation | Each JS module (Game Engine, AI, Renderer, etc.) exposes specific functions and reads/writes only its own state slice. AI module only reads `board` and returns a move index — it doesn't manipulate the DOM. Renderer only updates DOM — it doesn't decide game logic. |
| DC8 | Loose Coupling | Modules communicate through shared state objects and direct function calls with minimal parameters. AI module depends only on the board array format, not on DOM structure. Renderer depends only on game state values, not on AI implementation. CSS animations are self-contained keyframes triggered by class toggles. |
| DC9 | Single Source of Truth | Board state: `board[]` array. Scores: `scores` object. Stats: `stats` object. Current player: `currentPlayer` variable. Game mode: `gameMode` variable. All DOM updates derive from these sources — the DOM is a reflection of state, never the source. |

---

## Data Model

All state is in-memory JavaScript variables. No database, no localStorage, no persistence beyond the browser session.

| Object | Type | Fields | Lifecycle |
|--------|------|--------|-----------|
| `board` | `Array(9)` | Each cell: `null \| 'bacon' \| 'pig'` | Reset on Play Again / New Game |
| `currentPlayer` | `string` | `'bacon' \| 'pig'` | Alternates each turn, resets to `'bacon'` each round |
| `gameOver` | `boolean` | `true` when win or draw detected | Reset each round |
| `gameMode` | `string \| null` | `null \| '2player' \| 'computer'` | Set on mode selection, cleared on New Game |
| `difficulty` | `string` | `'easy' \| 'hard'` | Set when vs Computer selected, defaults to `'easy'` |
| `computerThinking` | `boolean` | `true` during AI delay | Reset each round |
| `scores` | `object` | `{ bacon: number, pig: number, draw: number }` | Persist across rounds, reset on New Game |
| `stats` | `object` | `{ totalGames, baconWins, pigWins, draws, fastestWin, longestGame, currentMoves }` | Persist across rounds, reset on New Game |
| `barnClicks` | `number` | Easter egg click counter | Resets after 3s timeout or trigger at 5 |
| `WIN_LINES` | `Array(8)` | Constant — all winning cell triplets | Immutable |

**State flow:**
```
User clicks cell
  → handleCellClick(index)
    → placeMarker(index, currentPlayer)   // updates board[], stats.currentMoves
    → checkEnd()                           // checks WIN_LINES, updates scores/stats
      → win?  → highlightWin(), showResult(), launchConfetti()
      → draw? → showResult()
      → neither → switch currentPlayer, updateTurnIndicator()
        → computer mode? → 400ms delay → getComputerMove() → placeMarker() → checkEnd()
```

---

## Infrastructure

**Owner:** N/A — no infrastructure required.

No Azure resources, no Bicep templates, no CI/CD pipelines. The deliverable is a folder of static files:

```
source/tic-tac-toe/
├── index.html    (markup + SVG templates + farm background)
├── styles.css    (all styling, animations, responsive breakpoints)
└── game.js       (all game logic, AI, DOM manipulation, effects)
```

**Deployment:** Copy the three files to any web server, or open `index.html` directly from the file system. No server-side processing required.

**Bundle size target:** < 200 KB total (NF7). Expected actual size: ~30-50 KB across all three files plus Google Fonts CDN load.

---

## Security

**Governing skill:** `security-architecture/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| SC1 | Security First | No sensitive data, no user accounts, no backend, no API. Security risk is minimal — the application is a static game running entirely in the user's browser. No architectural trade-offs needed for security. |
| SC2 | Observability | N/A — no server, no logging infrastructure. Browser developer tools provide sufficient debugging for a client-side game. |
| SC3 | Separation of Duties | N/A — single-page client-side application with no service boundaries or role-based access. |
| SC4 | Least Privilege | N/A — no permissions, no APIs, no file system access, no network requests beyond Google Fonts CDN. |
| SC5 | Zero Trust | N/A — no authentication, no tokens, no service-to-service communication. |
| SC6 | Ownership | Component owners defined in Component Design section above. |
| SC7 | Defense in Depth | N/A — no attack surface beyond the static HTML file. No user input beyond cell clicks (button elements with predefined actions). |
| SC8 | Secure by Design | Game logic validates moves before processing: `handleCellClick` rejects clicks on occupied cells (`board[index] !== null`), clicks during game-over state, and clicks during computer's turn (`computerThinking`). These guards are implemented from the start. |
| SC9 | Least Exposure | No API endpoints, no server, no external data fetches (except Google Fonts CDN). Zero attack surface. The only external dependency is a font CDN loaded via `<link>`. |
| SC10 | Identity | N/A — no users, no accounts, no authentication of any kind. |
| SC11 | Auditability | N/A — no auditable actions. Game state is ephemeral and visible only to the local player(s). |
| SC12 | Fail Securely | Game logic handles all edge cases gracefully: clicking occupied cells is a no-op, clicking during game-over is ignored, AI gracefully handles a full board (returns -1). No error states that expose information. |
| SC13 | Data Protection | N/A — no persistent data, no PII, no data at rest. Session state exists only in JavaScript variables. |
| SC14 | Automation | N/A — no infrastructure to automate. Static files require no deployment pipeline or security scanning. |
| SC15 | App Security | No user text input — all interaction is via button clicks and cell clicks. No `innerHTML` from user data — all DOM content is either static HTML or programmatically created elements with `textContent`. No SQL, no queries, no API calls. XSS risk is zero. CSRF is not applicable (no server). SVG templates are author-controlled inline content, not user-supplied. |

---

## Testing Strategy

**Governing skill:** `testing-standards/SKILL.md`
**Owner:** 🧪 Tester

> Given the vanilla JS stack with no npm/no build constraint (NF8), traditional testing frameworks (Jest, Vitest) cannot be used without violating platform constraints. Testing uses a **structured manual test protocol** with a browser-based approach.

### Test Levels

| Level | Approach | Scope | Run When |
|-------|----------|-------|----------|
| Unit (logical) | Browser console verification + inline test runner (optional lightweight `<script>` test harness) | Game engine functions: win detection, turn logic, AI correctness, score tracking | Every task completion |
| Integration | Manual walkthrough per test case | Screen transitions, mode selection → game flow, scoreboard updates, stats panel | Every task completion |
| E2E | Structured manual test protocol | Full user journeys (J1 hot-seat, J2 vs computer, J3 reset/replay) | Milestone completion |
| Visual | Browser inspection at target viewport sizes | Layout, responsiveness, SVG rendering, color fidelity to PROTOTYPE.md | Milestone completion |

### Coverage Targets

| What | Coverage |
|------|----------|
| SPEC.md functional requirements (F1-F18) | Every FR has at least one test case |
| Win conditions | All 8 win patterns (3 rows, 3 cols, 2 diags) + draw condition verified for both players |
| AI behavior | Easy: makes valid random moves. Hard: never loses (verified over multiple games) |
| Responsive layouts | 375px (mobile), 768px (tablet), 1440px (desktop) |
| Keyboard accessibility | Full tab navigation, Enter/Space placement, focus ring visibility |
| Screen reader | ARIA labels verified on cells, turn indicator (`aria-live="polite"`), result overlay (`aria-live="assertive"`) |

### Spec Requirement Traceability

| SPEC.md Requirement | Test Case(s) | Level |
|---------------------|-------------|-------|
| F1 — 3×3 board accepts click/tap | TC1: Click each of 9 cells, verify marker appears | Integration |
| F2 — Turn alternation, Bacon first | TC2: Place markers alternately, verify Bacon→Pig→Bacon | Integration |
| F3 — Win detection + highlight | TC3: Test all 8 win patterns for Bacon; TC4: all 8 for Pig; verify glow animation | Unit + Integration |
| F4 — Draw detection | TC5: Fill board with no winner, verify draw state | Unit + Integration |
| F5 — Turn indicator with icons | TC6: Verify indicator text and icon update each turn | Integration |
| F6 — Play Again preserves scores | TC7: Win a game, click Play Again, verify scores persist and board resets | Integration |
| F7 — Session scoreboard | TC8: Play 5 rounds, verify tally accuracy for wins/draws | Integration |
| F8 — 2 Player mode | TC9: Select 2 Player, complete a full game, verify both players can place markers | E2E |
| F9 — vs Computer mode | TC10: Select vs Computer, place a marker, verify computer responds | E2E |
| F10 — AI difficulty levels | TC11: Easy — plays random valid moves (multiple games). TC12: Hard — never loses (play 20+ games including optimal lines) | Unit + E2E |
| F11 — Marker placement animations | TC13: Visual check — SVG markers animate with pop-in effect | Visual |
| F12 — Win line highlight animation | TC14: Visual check — winning cells pulse with gold glow | Visual |
| F13 — New Game resets everything | TC15: Click New Game, verify scores reset, mode selection screen appears | Integration |
| F14 — Cell hover preview | TC16: Hover over empty cells, verify 30% opacity ghost marker; verify correct player marker; verify no preview on taken cells | Integration |
| F15 — Victory confetti | TC17: Win a game, verify confetti particles (🥓/🐷) rain down ~2.5s; verify no confetti on draw | Visual |
| F16 — Screen transitions | TC18: Navigate welcome→game and game→welcome, verify slide animations (not instant) | Visual |
| F17 — Stats dashboard | TC19: Click Stats button, verify panel opens with correct data; play games, verify stats update; verify New Game resets stats | Integration |
| F18 — Dancing pig easter egg | TC20: Click barn 5 times quickly, verify pig dance animation; verify no UI hint exists | Integration |

### Non-Functional Requirement Tests

| Requirement | Test Case | Level |
|-------------|-----------|-------|
| NF1 — < 1s load | TC-NF1: Open game in clean browser tab, verify interactive within 1 second | Manual timing |
| NF2 — Responsive (≥320px) | TC-NF2: Test at 375px, 768px, 1440px viewports; verify no overflow, no broken layout | Visual |
| NF3 — Keyboard navigation | TC-NF3: Tab through all cells, place markers with Enter/Space, verify focus ring visible | Integration |
| NF4 — Color independence | TC-NF4: Verify Bacon (crossed strips) and Pig (round face) are distinguishable by shape, not just color | Visual |
| NF5 — Static files / local file | TC-NF5: Open `index.html` directly from file system (`file://` protocol), verify functional | E2E |
| NF6 — Browser support | TC-NF6: Full playthrough on Chrome, Edge, Firefox, Safari | E2E |
| NF7 — < 200 KB bundle | TC-NF7: Measure total file sizes of HTML + CSS + JS | Manual check |
| NF8 — No frameworks | TC-NF8: Verify no `node_modules`, no `package.json`, no build artifacts | Manual check |

### Success Criteria Verification

| Criterion | Test Coverage |
|-----------|--------------|
| S1 — Full hot-seat game with correct detection | TC3, TC4, TC5, TC9 |
| S2 — AI plays valid moves at both difficulties | TC11, TC12 |
| S3 — Scoreboard accuracy across rounds | TC8 |
| S4 — Playable on mobile (375px) and desktop (1440px) | TC-NF2 |
| S5 — All cells keyboard-accessible | TC-NF3 |
| S6 — Fun, themed, smooth | TC13, TC14, TC17, visual review |
| S7 — Markers clearly distinguishable | TC-NF4 |

### Test Pass Gate

- **Task level:** 100% of relevant test cases for that task must pass before marking ✅
- **Milestone level:** Full protocol run — 100% pass, zero regressions
- **Pre-release:** Final full protocol — all TC1-TC20 + TC-NF1 through TC-NF8 pass, verified on all 4 browsers

---

## Deployment

| Environment | Trigger | Target | Notes |
|-------------|---------|--------|-------|
| Local | Developer opens `index.html` | File system (`file://` protocol) | Primary development and testing workflow |
| Any static host | Manual file copy | Web server serving `source/tic-tac-toe/` | Optional — works on GitHub Pages, Netlify, any HTTP server |

No CI/CD pipeline. No build step. No environment-specific configuration. Copy the three files and they work.

---

## Risks & Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| R1 | SVG rendering differences across browsers | Medium | Low | Test bacon/pig SVG markers on all 4 target browsers (Chrome, Edge, Firefox, Safari). SVGs use basic elements (paths, circles, ellipses) with no browser-specific features. |
| R2 | Google Fonts CDN unavailable | Low | Very Low | Declare fallback font stack: `'Fredoka One', 'Nunito', 'Rounded Mplus 1c', cursive, sans-serif`. Game remains fully playable with fallback fonts. |
| R3 | Minimax AI performance on slow devices | Low | Very Low | Board is 3×3 — worst case is 9! = 362,880 nodes, but alpha-beta pruning isn't even needed at this scale. Minimax completes in < 1ms on any modern device. |
| R4 | `file://` protocol restrictions block fonts | Low | Medium | Google Fonts loads via HTTPS `<link>` tag, which works from `file://` protocol in all modern browsers. If blocked, fallback font stack applies. |
| R5 | CSS animations cause jank on low-end mobile | Low | Low | Confetti limited to 50 particles. All animations use `transform` and `opacity` (GPU-composited properties). `prefers-reduced-motion` disables animations entirely. |

---

## Decision Log

### D1 — Three Separate Files vs Single HTML File

**Context:** The prototype is a single HTML file with inline CSS and JS. PLATFORM.md recommends separating into `index.html`, `styles.css`, and `game.js` for maintainability.
**Decision:** Separate into three files.
**Rationale:** Separation of concerns — CSS edits don't touch JS, game logic changes don't touch markup. Easier to review, test, and maintain. Still zero build step — just `<link>` and `<script>` tags.
**Alternatives considered:** Single file (prototype approach) — rejected because it creates a ~1200+ line monolith that's hard to navigate and modify.

### D2 — SVG Markers vs Emoji

**Context:** Markers need to represent bacon (X) and pig (O) with visual quality.
**Decision:** Inline SVG markers defined as templates, cloned into cells.
**Rationale:** SVGs scale perfectly, support theme colors (bacon reds/browns, pig pinks), render consistently, and allow detailed visuals (wavy bacon edges, pig facial features). Emojis vary dramatically across platforms and can't be themed.
**Alternatives considered:** Emoji markers (🥓/🐷) — rejected for inconsistent rendering. Image files — rejected to keep bundle self-contained and under 200 KB.

### D3 — No localStorage

**Context:** Scores and stats could persist across page refreshes using `localStorage`.
**Decision:** Session-only state — everything resets on refresh.
**Rationale:** SPEC.md explicitly scopes to session-only state ("no persistent profiles," "no saved stats across sessions"). Keeping state in-memory simplifies implementation and aligns with the spec's "Out of Scope" section.
**Alternatives considered:** `localStorage` for score persistence — rejected as out of scope per SPEC.md.

### D4 — Modular Functions vs Classes

**Context:** Game code could be organized as ES6 classes or as module-level functions.
**Decision:** Module-level functions with shared state variables.
**Rationale:** KISS — a tic-tac-toe game doesn't need class hierarchies. Functions are simpler to understand, test, and debug. No `this` binding issues. State is a handful of variables at module scope.
**Alternatives considered:** ES6 classes (GameEngine, AIPlayer, etc.) — rejected as over-engineering for this scope.

### D5 — AI Delay (400ms)

**Context:** Computer moves could execute instantly or with a delay.
**Decision:** 400ms `setTimeout` before computer places its marker.
**Rationale:** Per PROTOTYPE.md interaction notes — prevents jarring instant response, makes the game feel like the computer is "thinking." Short enough to not feel sluggish.
**Alternatives considered:** No delay (instant) — rejected as it feels robotic. Longer delay (1s+) — rejected as tedious.

---

## Applicable Standards & Skills

| Skill | Path | Applies to |
|-------|------|------------|
| Design System | `design-system/SKILL.md` | Color tokens, typography — adapted for game (farm theme) rather than corporate branding. PROTOTYPE.md color palette takes precedence. |
| Design Principles | `design-principles/SKILL.md` | DC1-DC9 addressed in Design section above |
| Security Architecture | `security-architecture/SKILL.md` | SC1-SC15 addressed in Security section above |
| Testing Standards | `testing-standards/SKILL.md` | Manual test protocol adapted for vanilla JS (no npm test runners per NF8) |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-26 | ⚡ Developer | Initial plan with architecture, component design, security, data model |
| 2026-03-26 | 🎨 Designer | Design principles (DC1-DC9), Farm Background component, visual fidelity notes |
| 2026-03-26 | 🧪 Tester | Testing strategy, test protocol, spec traceability matrix, pass gates |
