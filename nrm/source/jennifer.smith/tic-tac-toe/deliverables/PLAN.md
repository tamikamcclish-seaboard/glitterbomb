# Tic Tac Toe — Calming Game App — Technical Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Contributors:** ⚡ Developer, 🎨 Designer, 🧪 Tester
> **Date:** 2026-03-24
> **Approved by:** —

---

## Architecture Overview

⚡ Developer

Frontend-only React single-page application. No backend, no API, no database. All game logic runs client-side. Game state is ephemeral React component state — discarded on refresh or navigation.

The architecture follows three clean layers within the client:

1. **UI Components** — React functional components for rendering screens and handling user interaction
2. **State Management Hooks** — Custom hooks (`useGameState`, `useAI`) encapsulating game state and AI coordination
3. **Pure Utility Functions** — Game logic (win detection, draw detection, AI strategies) as pure, testable functions with zero side effects

```
┌─────────────────────────────────────────────────────────┐
│                     App Shell                           │
│  (ThemeProvider via CSS custom properties + Lato font)  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│   ┌──────────┐  ┌──────────────────┐  ┌──────────┐     │
│   │ MainMenu │  │ DifficultySelect │  │GameBoard │     │
│   │          │→ │                  │→ │          │     │
│   │ (screen) │  │    (screen)      │  │ (screen) │     │
│   └──────────┘  └──────────────────┘  └──────────┘     │
│                                            │            │
│                                            ▼            │
│                                    ┌──────────────┐     │
│                                    │ GameOver     │     │
│                                    │ Overlay      │     │
│                                    └──────────────┘     │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                  Custom Hooks                           │
│  useGameState (board, turns, status, mode, difficulty)  │
│  useAI (computeMove delegates to strategy functions)    │
├─────────────────────────────────────────────────────────┤
│                  Pure Utilities                          │
│  checkWinner · checkDraw · getWinningLine               │
│  aiEasy · aiMedium · aiHard · minimax                   │
└─────────────────────────────────────────────────────────┘
```

**Screen navigation** is state-based (no React Router). A `gameStatus` state field drives which screen renders:

| `gameStatus` value | Screen rendered |
|--------------------|----------------|
| `menu` | MainMenu |
| `difficulty-select` | DifficultySelect |
| `playing` | GameBoard |
| `game-over` | GameBoard + GameOverOverlay |

---

## Tech Stack

⚡ Developer

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend | React + TypeScript | 19.x | Default per PLATFORM.md and react-standards. TypeScript mandatory per technology landscape. |
| Build | Vite | 6.x | Fast dev server, optimized production builds, native TS support. CRA is deprecated — Vite is the modern standard. |
| Hosting | Azure Static Web Apps | Free tier | Static SPA hosting with global CDN, free SSL, SPA fallback routing. Approved platform per PLATFORM.md. |
| Styling | CSS Modules + CSS Custom Properties | — | Lightweight styling approach appropriate for a small game app. No CSS-in-JS overhead. Custom properties for calming theme tokens. |
| Testing | Vitest + React Testing Library + Playwright | — | Per testing-standards: Vitest for unit/integration, RTL for component tests, Playwright for E2E journeys. |
| Linting | ESLint + Prettier | — | Per react-standards. Code quality and formatting consistency. |
| Icons | Material Icons (Google Fonts CDN) | — | Per design-system: Material UI Icons as primary icon library. CDN link avoids bundling icon fonts. |
| Font | Lato (Google Fonts CDN) | — | Per design-system: Lato is the mandatory primary typeface. CDN link with `font-display: swap` fallback. |

---

## Component Design

### ⚡ Developer — React Components

#### App

**Owner:** ⚡ Developer
**Purpose:** Root component. Applies CSS custom property theme tokens, loads Google Fonts, renders the active screen based on `gameStatus`.

| Aspect | Detail |
|--------|--------|
| Inputs | None (root) |
| Outputs | Renders one of: MainMenu, DifficultySelect, GameBoard (+ GameOverOverlay) |
| Dependencies | `useGameState` hook |
| Key decisions | No React Router — state-based screen switching driven by `gameStatus` field |

#### MainMenu

**Owner:** ⚡ Developer
**Purpose:** Mode selection screen. Displays game title, tagline, and two mode cards (Two Player / vs. Computer).

| Aspect | Detail |
|--------|--------|
| Inputs | `onSelectMode: (mode: GameMode) => void` |
| Outputs | Calls `onSelectMode('two-player')` or `onSelectMode('vs-computer')` |
| Dependencies | None |
| Key decisions | Card-style buttons with hover lift effect per PROTOTYPE.md. Full-width stacked cards on mobile. |
| SPEC refs | F7 |

#### DifficultySelect

**Owner:** ⚡ Developer
**Purpose:** AI difficulty picker shown when vs. Computer mode is selected. Three cards: Easy, Medium, Hard. Back button returns to menu.

| Aspect | Detail |
|--------|--------|
| Inputs | `onSelectDifficulty: (d: Difficulty) => void`, `onBack: () => void` |
| Outputs | Calls handler with selected difficulty or navigates back |
| Dependencies | None |
| Key decisions | Three elevated cards with icons (🌿/🌊/🏔️) and descriptions per PROTOTYPE.md wireframe |
| SPEC refs | F8 |

#### GameBoard

**Owner:** ⚡ Developer
**Purpose:** Main playing surface. Renders the 3×3 grid of Cell components, TurnIndicator, and Back to Menu button.

| Aspect | Detail |
|--------|--------|
| Inputs | `board`, `currentPlayer`, `gameMode`, `winningLine`, `onCellClick: (index: number) => void`, `onBackToMenu: () => void` |
| Outputs | Renders 9 Cell components in a CSS Grid layout |
| Dependencies | Cell, TurnIndicator |
| Key decisions | CSS Grid for the 3×3 layout. `role="grid"` with `role="row"` and `role="gridcell"` for accessibility. Arrow key navigation between cells. |
| SPEC refs | F1, F3, F4, F16 |

#### Cell

**Owner:** ⚡ Developer
**Purpose:** Individual grid cell. Renders empty, MarkerX, or MarkerO. Handles click/tap and keyboard activation. Shows hover glow when empty (desktop). Highlights when part of winning line.

| Aspect | Detail |
|--------|--------|
| Inputs | `value: Player \| null`, `index: number`, `disabled: boolean`, `highlighted: boolean`, `onClick: () => void` |
| Outputs | Renders marker or empty state. Fires `onClick` when empty cell is activated. |
| Dependencies | MarkerX, MarkerO |
| Key decisions | 44×44px minimum touch target (NF11). `aria-label` includes position and state. Fade-in/scale-in CSS transition on marker placement (F19). |
| SPEC refs | F2, F4, F18, F19, F20, NF11 |

#### MarkerX

**Owner:** ⚡ Developer
**Purpose:** SVG X marker in lavender (#9B8EC4). Scale-in animation on mount.

| Aspect | Detail |
|--------|--------|
| Inputs | `animated: boolean` |
| Outputs | SVG cross shape |
| Key decisions | Bold stroke weight. Distinct from MarkerO per F2. CSS `@keyframes` for scale-in. |

#### MarkerO

**Owner:** ⚡ Developer
**Purpose:** SVG O marker in soft teal (#6BAEA5). Scale-in animation on mount.

| Aspect | Detail |
|--------|--------|
| Inputs | `animated: boolean` |
| Outputs | SVG circle shape |
| Key decisions | Lighter stroke weight than MarkerX for visual distinction per F2. |

#### TurnIndicator

**Owner:** ⚡ Developer
**Purpose:** Displays whose turn it is with a color-coded dot and text label. Uses `aria-live="polite"` for screen reader announcements.

| Aspect | Detail |
|--------|--------|
| Inputs | `currentPlayer: Player`, `gameMode: GameMode` |
| Outputs | Text: "X's turn" / "O's turn" (two-player) or "Your turn" / "Computer's turn" (vs. computer) |
| Key decisions | Dot color matches current player marker color. ARIA live region per NF5. |
| SPEC refs | F12, NF5 |

#### GameOverOverlay

**Owner:** ⚡ Developer
**Purpose:** Modal overlay shown when game ends. Displays result message, Play Again button, and Back to Menu button. Spring-animated entrance with backdrop blur.

| Aspect | Detail |
|--------|--------|
| Inputs | `result: GameResult`, `onPlayAgain: () => void`, `onBackToMenu: () => void` |
| Outputs | Renders result message + two action buttons |
| Dependencies | None |
| Key decisions | `role="dialog"` with `aria-modal="true"`. Focus trap inside overlay. Spring easing entrance (`cubic-bezier(0.34, 1.56, 0.64, 1)`) per PROTOTYPE.md. Backdrop blur 4px. `Escape` key maps to Back to Menu. |
| SPEC refs | F13, F14, F15, NF10 |

---

### 🎨 Designer — Visual Design Notes

**Calming Palette Tokens** (from PROTOTYPE.md — diverges from standard corporate palette):

| CSS Custom Property | Hex | Usage |
|---------------------|-----|-------|
| `--color-primary` | `#5B8DB8` | Headers, primary buttons, focus rings |
| `--color-primary-deep` | `#3A6B8C` | Gradient ends, secondary actions |
| `--color-bg` | `#EEF4F8` | Page background |
| `--color-card` | `#F5F8FB` | Card surfaces, panels |
| `--color-accent-soft` | `#7BA7C9` | Hover highlights, borders |
| `--color-marker-x` | `#9B8EC4` | X marker (lavender) |
| `--color-marker-o` | `#6BAEA5` | O marker (soft teal) |
| `--color-text` | `#2C3E50` | Headings, primary text |
| `--color-text-muted` | `#6B7C8D` | Secondary text, labels |

**Excluded:** Corporate orange (`#F0682E`) is not used anywhere per SPEC.md F17.

**Visual Treatments:**

| Treatment | Specification |
|-----------|--------------|
| Card border radius | 12–16px |
| Button border radius | 8px |
| Card hover lift | `translateY(-4px)` + elevated shadow |
| Marker placement | Scale-in + fade-in, 200ms ease |
| Overlay entrance | Spring easing `cubic-bezier(0.34, 1.56, 0.64, 1)`, scale 0.9→1.0, 400ms |
| Overlay backdrop | `#2C3E50` at 40% opacity + `backdrop-filter: blur(4px)` |
| Win cell highlight | Background glow at 20% opacity of winner's color + single pulse (600ms) |
| Empty cell hover (desktop) | Background shift to `#E8F0F6` |
| Focus ring | 2px solid `#5B8DB8` with 2px offset |
| Reduced motion | Respect `prefers-reduced-motion: reduce` — disable all non-essential animations |
| Touch targets | 44×44px minimum on all interactive elements |
| Mobile breakpoint | Cards stack full-width, grid scales to ~90% viewport width |

**Typography (Lato from Google Fonts):**

| Element | Size | Weight |
|---------|------|--------|
| Page title | 20–22px | Bold (700) |
| Subheadings | 16–18px | Bold (700) |
| Body text | 14–16px | Normal (400) |
| Button labels | 14px | Bold (700) |

---

### ⚡ Developer — Custom Hooks

#### useGameState

**Purpose:** Central state management hook. Manages the entire game lifecycle — screen navigation, board state, turn alternation, win/draw detection, game reset.

**Interface:**

```typescript
interface UseGameStateReturn {
  board: Board;                    // (Player | null)[] — array of 9
  currentPlayer: Player;           // 'X' | 'O'
  gameMode: GameMode | null;       // 'two-player' | 'vs-computer' | null
  difficulty: Difficulty | null;   // 'easy' | 'medium' | 'hard' | null
  gameStatus: GameStatus;          // 'menu' | 'difficulty-select' | 'playing' | 'game-over'
  winner: GameResult;              // 'X' | 'O' | 'draw' | null
  winningLine: number[] | null;    // indices of 3 winning cells, or null
  selectMode: (mode: GameMode) => void;
  selectDifficulty: (d: Difficulty) => void;
  makeMove: (index: number) => void;
  playAgain: () => void;
  backToMenu: () => void;
}
```

**Key behaviors:**
- `makeMove` validates cell is empty and game is in `playing` status before placing
- After each valid move, calls `checkWinner` and `checkDraw`
- In vs-computer mode, triggers AI move after human places X (with 300ms artificial delay per PROTOTYPE.md recommendation)
- `playAgain` resets board and turn but preserves mode and difficulty
- `backToMenu` resets all state to initial values

#### useAI

**Purpose:** Encapsulates AI move computation. Returns a function that delegates to the correct strategy based on difficulty.

**Interface:**

```typescript
interface UseAIReturn {
  computeMove: (board: Board, difficulty: Difficulty) => number;
}
```

**Delegates to:** `aiEasy`, `aiMedium`, or `aiHard` pure functions.

---

### ⚡ Developer — Pure Utility Functions

All game logic lives in `src/utils/gameLogic.ts` and `src/utils/ai.ts` — pure functions with no React dependencies, fully unit-testable.

| Function | Signature | Purpose |
|----------|-----------|---------|
| `checkWinner` | `(board: Board) => Player \| null` | Checks all 8 win patterns (3 rows, 3 cols, 2 diagonals). Returns winner or null. |
| `checkDraw` | `(board: Board) => boolean` | Returns true if all 9 cells occupied and no winner. |
| `getWinningLine` | `(board: Board) => number[] \| null` | Returns the 3 indices of the winning combination, or null. |
| `aiEasy` | `(board: Board) => number` | Returns a random valid (empty) cell index. |
| `aiMedium` | `(board: Board) => number` | 70% chance: strategic move (block wins, take wins, prefer center/corners). 30% chance: random valid move. |
| `aiHard` | `(board: Board) => number` | Minimax algorithm — always chooses the optimal move. Unbeatable. |
| `minimax` | `(board: Board, depth: number, isMaximizing: boolean) => number` | Recursive minimax scoring function used by `aiHard`. |

---

## Design

⚡ Developer

**Governing skill:** `design-principles/SKILL.md`

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| DC1 | Policy over Preference | All choices governed by: `react-standards/SKILL.md` (project structure, component patterns), `design-system/SKILL.md` (typography, icons — calming palette adaptation per PROTOTYPE.md), `testing-standards/SKILL.md` (test frameworks, pass gates), `security-architecture/SKILL.md` (SC checklist). See Applicable Standards table below. |
| DC2 | Build for Change | Game logic is separated from UI as pure functions — AI strategies are pluggable (swap `aiHard` implementation without touching components). Theme tokens are CSS custom properties — palette changes require editing one file. N/A for API versioning — no API. |
| DC3 | DRY | Shared `Cell` component renders all 9 grid positions. Shared `MarkerX`/`MarkerO` SVG components used by Cell. Shared button styles via CSS Module. `checkWinner` and `getWinningLine` share win-pattern constants. |
| DC4 | KISS | No state management library (React `useState`/`useReducer` only). No CSS-in-JS library. No router library (state-based screen switching). No build-time CSS preprocessing. Every pattern is the simplest that meets requirements. |
| DC5 | YAGNI | Every component traces to a SPEC.md requirement or PROTOTYPE.md screen. No admin panel, no settings page, no dark mode toggle, no score tracking, no sound system, no analytics. All explicitly out of scope per SPEC.md. |
| DC6 | Separation of Concerns | Three clean layers — UI components (presentation), custom hooks (state management + coordination), pure utility functions (game logic + AI algorithms). Components never call AI functions directly; they go through hooks. |
| DC7 | Encapsulation | Game logic is exposed only through the `useGameState` hook interface. Components receive props — they don't access board state directly. AI strategies are pure functions hidden behind the `useAI` hook. |
| DC8 | Loose Coupling | AI strategy functions are pure — they receive a board array and return a move index. Components receive callbacks via props. No component directly depends on another component's internal state. Any AI strategy can be replaced without touching UI code. |
| DC9 | Single Source of Truth | Game state lives in the `useGameState` hook — one authoritative location. Theme tokens live in CSS custom properties (one `:root` declaration). Win patterns defined once as a constant array shared by `checkWinner` and `getWinningLine`. |

---

## Data Model

⚡ Developer

No persistent data model. All state is ephemeral React component state — discarded on page refresh or navigation away. Per PLATFORM.md: no localStorage, no IndexedDB, no database.

### Game State (in-memory only)

| Field | Type | Purpose |
|-------|------|---------|
| `board` | `(Player \| null)[]` | Array of 9 cells. `null` = empty, `'X'` or `'O'` = occupied. |
| `currentPlayer` | `'X' \| 'O'` | Whose turn it is. Always starts as `'X'`. |
| `gameMode` | `'two-player' \| 'vs-computer' \| null` | Selected game mode. `null` when on menu. |
| `difficulty` | `'easy' \| 'medium' \| 'hard' \| null` | AI difficulty. `null` for two-player or when unselected. |
| `gameStatus` | `'menu' \| 'difficulty-select' \| 'playing' \| 'game-over'` | Current screen/phase of the game. |
| `winner` | `'X' \| 'O' \| 'draw' \| null` | Game result. `null` while playing. |
| `winningLine` | `number[] \| null` | Indices of 3 winning cells for highlight. `null` if no win. |

### TypeScript Types

```typescript
type Player = 'X' | 'O';
type Board = (Player | null)[];
type GameMode = 'two-player' | 'vs-computer';
type Difficulty = 'easy' | 'medium' | 'hard';
type GameStatus = 'menu' | 'difficulty-select' | 'playing' | 'game-over';
type GameResult = Player | 'draw' | null;
```

---

## Infrastructure

⚡ Developer

Minimal infrastructure. No 🏗️ Platform Engineer needed per PLATFORM.md.

| Resource | Type | Tier | Purpose |
|----------|------|------|---------|
| Azure Static Web App | Microsoft.Web/staticSites | Free | Static SPA hosting with global CDN, free SSL, SPA route fallback |

**What SWA Free tier provides:**
- Global CDN distribution
- Free SSL/TLS certificate (auto-managed)
- SPA fallback routing (all routes → `index.html`)
- Preview environments on pull requests
- Custom domain support

**Not provisioned (not needed):**
- No App Service
- No Azure Functions
- No database (CosmosDB, SQL, etc.)
- No Key Vault (no secrets)
- No Application Insights (R&D prototype — SWA basic access logs suffice)

**SWA Configuration** — `staticwebapp.config.json`:

```json
{
  "navigationFallback": {
    "rewrite": "/index.html"
  },
  "globalHeaders": {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; script-src 'self'"
  }
}
```

---

## Security

⚡ Developer

**Governing skill:** `security-architecture/SKILL.md`
**Per-tier defaults:** Browser tier — client-only, minimal attack surface.

| # | Principle | How this project addresses it |
|---|-----------|------------------------------|
| SC1 | Security First | React's JSX auto-escaping prevents XSS by default. No `dangerouslySetInnerHTML` anywhere. Dependency vulnerability scanning via Snyk (npm audit as baseline). CSP headers configured in `staticwebapp.config.json` to restrict script and style sources. Security headers set from day one, not deferred. |
| SC2 | Observability | N/A for R&D prototype with no backend. SWA provides basic access logs (request counts, response codes). No Application Insights provisioned — acceptable for a zero-data, zero-auth wellness toy. |
| SC3 | Separation of Duties | N/A — no backend, no database, no multi-service architecture. Single static SPA with no privileged operations. |
| SC4 | Least Privilege | N/A — no RBAC, no database permissions, no API scoping. App has no privileged access to any resource. SWA deployment uses least-privilege CI/CD token scoped to the single SWA resource. |
| SC5 | Zero Trust | N/A — no authentication required (approved exception in PLATFORM.md). No API to protect. No tokens to validate. App is fully anonymous per SPEC.md NF9. |
| SC6 | Ownership | See Component Design section. Each component assigned to ⚡ Developer. |
| SC7 | Defense in Depth | **Application layer:** React JSX auto-escaping, CSP headers, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy` restricting camera/microphone/geolocation. **Transport layer:** SWA enforces HTTPS-only with auto-managed TLS certificate. **CDN layer:** Google Fonts loaded over HTTPS; consider Subresource Integrity (SRI) hashes on CDN links for font CSS. **No network/identity/data layers** — not applicable for a static frontend-only app. |
| SC8 | Secure by Design | Security headers configured in `staticwebapp.config.json` as the first infrastructure task (Milestone 1). CSP policy restrictive from the start. No security work deferred to "polish" phase. |
| SC9 | Least Exposure | Zero API surface. Only static files (HTML, CSS, JS, SVG) served from CDN. No backend endpoints, no Azure Functions, no database connections. External dependencies limited to Google Fonts CDN only. No query strings or URL parameters processed. |
| SC10 | Identity | N/A — no identity provider. No Entra ID, no OneLogin, no MSAL. Anonymous access explicitly approved in PLATFORM.md exception. SWA built-in auth is not configured. |
| SC11 | Auditability | N/A — no user actions to audit, no data mutations, no privileged operations. SWA provides basic HTTP access logs. |
| SC12 | Fail Securely | Invalid game states (corrupted board, unexpected `gameStatus` values) reset to menu screen — safe default. No user data at risk. Error boundaries in React catch rendering failures and show a clean "return to menu" fallback rather than a broken screen. |
| SC13 | Data Protection | No data collected, stored, or transmitted. No PII. No localStorage. No cookies (beyond SWA platform cookies). No analytics or tracking. HTTPS enforced for all content delivery. |
| SC14 | Automation | `npm audit` runs in CI to detect known vulnerabilities in dependencies. ESLint security-related rules enabled. SWA deployment automated via CI/CD — no manual portal deployments. |
| SC15 | App Security | No user input beyond cell clicks (grid index 0–8). React auto-escapes all rendered content. No form submissions, no query strings, no URL parameters, no file uploads, no SQL, no server-side processing. The only "input" is click/tap on grid cells — validated by checking `board[index] === null` before placing a marker. |

---

## Testing Strategy

🧪 Tester

**Governing skill:** `testing-standards/SKILL.md`

### Test Levels

| Level | Framework | Scope | Run When |
|-------|-----------|-------|----------|
| Unit | Vitest + React Testing Library | Game logic utilities, AI strategies, component rendering, custom hooks | Every task completion |
| Integration | Vitest | Hook integration (useGameState full game flows), AI + hook coordination | Every task completion |
| E2E | Playwright | Critical user journeys from SPEC.md (J1–J4), responsive, accessibility | Milestone completion |

### Unit Test Plan

**Game Logic (`src/utils/gameLogic.ts`):**

| Function | Test Cases |
|----------|-----------|
| `checkWinner` | X wins row 1, row 2, row 3; X wins col 1, col 2, col 3; X wins diag, anti-diag; O wins all same patterns; no winner on partial board; no winner on full draw board |
| `checkDraw` | Full board with no winner → true; partial board → false; board with winner → false |
| `getWinningLine` | Returns correct 3 indices for each of the 8 win patterns; returns null when no winner |

**AI (`src/utils/ai.ts`):**

| Function | Test Cases |
|----------|-----------|
| `aiEasy` | Returns a valid (empty) cell index; never returns an occupied cell; handles board with one empty cell |
| `aiMedium` | Returns a valid cell index; blocks opponent win when possible (strategic path); takes winning move when available |
| `aiHard` | Returns optimal move; takes immediate win over blocking; forces draw against perfect play; never loses (test 5+ specific board states from known minimax solutions) |
| `minimax` | Scores terminal states correctly (win=+10, loss=-10, draw=0); depth adjustment produces correct ordering |

**Components:**

| Component | Test Cases |
|-----------|-----------|
| `Cell` | Renders empty cell; renders MarkerX when value is X; renders MarkerO when value is O; calls onClick when empty cell clicked; does not call onClick when occupied cell clicked; shows highlighted state; has correct aria-label |
| `MarkerX` | Renders SVG with lavender color |
| `MarkerO` | Renders SVG with teal color |
| `TurnIndicator` | Shows "X's turn" / "O's turn" for two-player; shows "Your turn" / "Computer's turn" for vs-computer; has aria-live attribute |
| `MainMenu` | Renders Two Player and vs Computer buttons; calls onSelectMode with correct mode on click |
| `DifficultySelect` | Renders Easy, Medium, Hard cards; calls onSelectDifficulty on click; calls onBack on Back button click |
| `GameOverOverlay` | Shows "X wins!" / "O wins!" / "It's a draw!"; renders Play Again and Back to Menu buttons; calls correct handlers; has role=dialog and aria-modal |
| `GameBoard` | Renders 9 cells; has role=grid; renders TurnIndicator; renders Back to Menu button |

### Integration Test Plan

**`useGameState` hook:**

| Scenario | Test |
|----------|------|
| Two-player win | Select two-player → make alternating moves → X wins row → gameStatus=game-over, winner=X, winningLine=[0,1,2] |
| Two-player draw | Play all 9 cells to a draw → gameStatus=game-over, winner=draw |
| Occupied cell | Attempt move on occupied cell → board unchanged, currentPlayer unchanged |
| Play Again | Complete game → playAgain → board reset, gameStatus=playing, same mode/difficulty preserved |
| Back to Menu | Complete game → backToMenu → all state reset, gameStatus=menu |
| vs-computer flow | Select vs-computer → select difficulty → make move → AI responds → validate game progresses |

**AI integration:**

| Scenario | Test |
|----------|------|
| Easy full game | Play full game with aiEasy → all AI moves are valid |
| Hard never loses | Simulate 50 random-vs-hard games → hard AI never loses (only wins or draws) |

### E2E Test Plan (Playwright)

| Journey | File | Steps |
|---------|------|-------|
| J1 + J2: Two-Player Full Game | `two-player.spec.ts` | Load app → verify menu → click Two Player → play alternating moves → X wins → verify result overlay → click Play Again → verify board reset → play to draw → verify draw message → click Back to Menu → verify menu |
| J1 + J3: vs. Computer Full Game | `vs-computer.spec.ts` | Load app → click vs. Computer → verify difficulty screen → select Medium → verify game board → make moves → game ends → verify result → click Back to Menu → verify menu |
| J4: Responsive Layout | `responsive.spec.ts` | Run on 3 viewports: 375×667 (mobile), 768×1024 (tablet), 1920×1080 (desktop) → verify layout renders without overflow or horizontal scroll → verify touch targets ≥ 44px |
| J5: Keyboard Accessibility | `accessibility.spec.ts` | Tab to Two Player → Enter → Tab through grid → Arrow keys between cells → Enter to place → complete game via keyboard only → Tab to Play Again → Enter → verify full keyboard operability |

### Spec Requirement Traceability

| SPEC.md Requirement | Test(s) | Level |
|---------------------|---------|-------|
| F1 — 3×3 grid | GameBoard renders 9 cells | Unit |
| F2 — Distinct X/O markers | MarkerX lavender, MarkerO teal | Unit |
| F3 — Alternate turns, X first | useGameState alternation tests | Integration |
| F4 — Prevent occupied cell | Cell click guard + useGameState test | Unit + Integration |
| F5 — Win detection | checkWinner all 8 patterns | Unit |
| F6 — Draw detection | checkDraw tests | Unit |
| F7 — Mode selection screen | MainMenu render tests | Unit |
| F8 — Difficulty selection | DifficultySelect render tests | Unit |
| F9 — AI Easy (random) | aiEasy validity tests | Unit |
| F10 — AI Medium (70/30) | aiMedium strategy/random tests | Unit |
| F11 — AI Hard (minimax unbeatable) | aiHard optimality tests + hard-never-loses integration | Unit + Integration |
| F12 — Turn indicator | TurnIndicator render tests | Unit |
| F13 — Result message | GameOverOverlay result text | Unit |
| F14 — Play Again button | GameOverOverlay + useGameState playAgain | Unit + Integration |
| F15 — Back to Menu button | GameOverOverlay + useGameState backToMenu | Unit + Integration |
| F16 — Responsive grid | Responsive E2E on 3 viewports | E2E |
| F17 — Calming theme, no orange | Visual inspection in E2E; no `#F0682E` in CSS | E2E + manual |
| F18 — Hover states | Cell hover test (desktop E2E) | E2E |
| F19 — Smooth transitions | CSS transition verification | E2E |
| F20 — Win line highlight | getWinningLine + Cell highlighted state | Unit + E2E |
| NF1 — Load < 1s | Lighthouse performance audit | E2E |
| NF3–NF7 — Accessibility | Keyboard E2E + axe audit | E2E |
| NF8 — Responsive 320–2560px | Responsive E2E | E2E |
| NF11 — 44px touch targets | Responsive E2E size checks | E2E |

### Test Pass Gate

- **Task level:** 100% of tests for that task must pass before marking ✅
- **Milestone level:** Full suite run — 100% pass, zero regressions
- **Pre-release:** Final full suite — 100% pass required before 🚀 Release Manager pushes

---

## Deployment

⚡ Developer

| Environment | Trigger | Target | Notes |
|-------------|---------|--------|-------|
| Dev/Preview | Push to feature branch | SWA preview environment | Auto-deploy via SWA GitHub/DevOps integration. Preview URL per PR. |
| Production | Merge to `main` | SWA production slot | Single environment sufficient for R&D prototype. |

**Build process:**

1. `npm install` — install dependencies
2. `npm run lint` — ESLint + Prettier checks
3. `npm run test` — Vitest unit + integration tests
4. `npm run build` — Vite produces optimized static bundle in `dist/`
5. SWA CLI or CI/CD action deploys `dist/` to Azure Static Web Apps

**Vite output:** `dist/` directory containing `index.html`, hashed JS/CSS bundles, and static assets. No server runtime needed.

**No multi-environment promotion** needed for this R&D prototype. Dev preview via PR branches, production on `main`.

---

## Risks & Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| R1 | Minimax performance on 3×3 board | Low | Very Low | Max 9! = 362,880 game paths. Computes in <1ms on any modern device. Alpha-beta pruning available if needed but unnecessary for 3×3. |
| R2 | Google Fonts CDN unavailable | Low | Very Low | CSS `font-family` stack falls back to `system-ui, -apple-system, sans-serif`. App remains fully functional with system fonts. |
| R3 | Accessibility gaps discovered late | Medium | Low | E2E keyboard navigation test and axe audit planned in Milestone 3. ARIA roles, live regions, and focus management designed from the start per PROTOTYPE.md. |
| R4 | SWA Free tier limits | Low | Very Low | Free tier supports 100GB bandwidth/month, 2 custom domains. More than sufficient for an internal R&D prototype. |
| R5 | Browser compatibility edge cases | Low | Low | Target evergreen browsers only (Chrome, Edge, Firefox, Safari latest). CSS features used (Grid, custom properties, backdrop-filter) are widely supported. `backdrop-filter` has Safari prefix — accounted for in CSS. |

---

## Decision Log

### D1 — No React Router

**Context:** App has 4 screens with simple linear navigation flow.
**Decision:** Use state-based screen switching via `gameStatus` field instead of React Router.
**Rationale:** Simpler, no extra dependency, no URL management needed. Four screens with predictable transitions don't justify a routing library. Aligns with DC4 (KISS).
**Alternatives considered:** React Router v6 — rejected as over-engineering for 4 screens with no deep linking or back-button requirements.

### D2 — No State Management Library

**Context:** Game state is a small, self-contained object (board + meta).
**Decision:** Use React `useState`/`useReducer` within a custom hook.
**Rationale:** Game state fits comfortably in a single hook. No cross-component state sharing beyond prop drilling from App. Redux/Zustand/Context would add ceremony without benefit. Aligns with DC4 (KISS).
**Alternatives considered:** Zustand — lightweight but unnecessary. React Context — slight overhead for a single state tree that lives in App.

### D3 — CSS Modules + Custom Properties Over CSS-in-JS

**Context:** App needs a calming custom theme with scoped component styles.
**Decision:** CSS Modules for component scoping, CSS custom properties for theme tokens.
**Rationale:** Zero runtime CSS overhead. Vite supports CSS Modules natively. Custom properties provide a single source of truth for the calming palette. No library installation required. Aligns with DC4 (KISS).
**Alternatives considered:** styled-components — runtime overhead, extra dependency. Tailwind CSS — utility-first doesn't align well with a small, custom-themed app. Vanilla extract — build-time CSS-in-TS, more complex setup than needed.

### D4 — Vite Over Create React App

**Context:** Need a build tool for React + TypeScript.
**Decision:** Vite 6.x.
**Rationale:** CRA is officially deprecated. Vite is the modern standard with faster dev server (ESM-based), faster builds (Rollup), and native TypeScript support. Per react-standards.
**Alternatives considered:** CRA — deprecated. Next.js — SSR/SSG features unnecessary for a static SPA game. Parcel — less ecosystem support than Vite.

### D5 — No Audio / Sound Effects

**Context:** SPEC.md explicitly excludes audio.
**Decision:** No Web Audio API, no sound files, no audio feedback.
**Rationale:** Explicitly out of scope per SPEC.md. The app is intentionally silent — consistent with the calming wellness theme. Aligns with DC5 (YAGNI).
**Alternatives considered:** None — spec is clear.

### D6 — Artificial 300ms AI Delay

**Context:** AI computes moves in <1ms. Instant response feels robotic.
**Decision:** Add 300ms delay with "Computer's turn..." indicator before placing AI move.
**Rationale:** PROTOTYPE.md recommends this for a more natural game feel. Brief enough to stay under the 100ms perceived-instant threshold when combined with the visual transition. Aligns with NF10 (calming, unhurried interactions).
**Alternatives considered:** No delay (instant AI) — technically correct but UX research suggests brief pauses for "thinking" feel more natural. Longer delay (500ms+) — risks feeling sluggish.

---

## Applicable Standards & Skills

> Skills that govern implementation. Agents MUST read these before building.

| Skill | Path | Applies to |
|-------|------|------------|
| React Standards | `react-standards/SKILL.md` | Project structure, component patterns, SWA deployment, Vite config |
| Design System | `design-system/SKILL.md` | Typography (Lato), iconography (Material Icons), accessibility WCAG 2.1 AA, premium visual quality. Calming palette adaptation per PROTOTYPE.md. |
| Design Principles | `design-principles/SKILL.md` | DC1–DC9 compliance (Design section above) |
| Security Architecture | `security-architecture/SKILL.md` | SC1–SC15 compliance (Security section above) |
| Testing Standards | `testing-standards/SKILL.md` | Test levels, frameworks, coverage targets, pass gates, batch execution rules |
| Identity & Auth | `identity-auth/SKILL.md` | N/A — approved exception (no auth). Referenced for documentation completeness. |

---

## Project Structure

⚡ Developer

```
source/tic-tac-toe/frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── App.tsx
│   │   ├── App.module.css
│   │   ├── MainMenu.tsx
│   │   ├── MainMenu.module.css
│   │   ├── DifficultySelect.tsx
│   │   ├── DifficultySelect.module.css
│   │   ├── GameBoard.tsx
│   │   ├── GameBoard.module.css
│   │   ├── Cell.tsx
│   │   ├── Cell.module.css
│   │   ├── MarkerX.tsx
│   │   ├── MarkerO.tsx
│   │   ├── TurnIndicator.tsx
│   │   ├── TurnIndicator.module.css
│   │   ├── GameOverOverlay.tsx
│   │   └── GameOverOverlay.module.css
│   ├── hooks/
│   │   ├── useGameState.ts
│   │   └── useAI.ts
│   ├── utils/
│   │   ├── gameLogic.ts
│   │   └── ai.ts
│   ├── types/
│   │   └── game.ts
│   ├── styles/
│   │   └── theme.css          ← CSS custom properties (:root tokens)
│   ├── main.tsx
│   └── index.css
├── e2e/
│   ├── two-player.spec.ts
│   ├── vs-computer.spec.ts
│   ├── responsive.spec.ts
│   └── accessibility.spec.ts
├── index.html
├── staticwebapp.config.json
├── vite.config.ts
├── tsconfig.json
├── package.json
├── .eslintrc.cjs
├── .prettierrc
└── playwright.config.ts
```

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-24 | ⚡ Developer, 🎨 Designer, 🧪 Tester | Initial plan — complete architecture, component design, security, testing strategy, and deployment plan |
