# Tic Tac Toe — Architecture

> **Project:** Tic Tac Toe — Calming Game App
> **Category:** Application (Frontend-only SPA)
> **Platform:** React 19 + TypeScript on Azure Static Web Apps
> **Date:** 2026-03-24

---

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                    React SPA                          │  │
│  │                                                       │  │
│  │  ┌─────────────────────────────────────────────────┐  │  │
│  │  │            UI Components (Layer 1)              │  │  │
│  │  │  MainMenu | DifficultySelect | GameBoard        │  │  │
│  │  │  Cell | MarkerX | MarkerO | TurnIndicator       │  │  │
│  │  │  GameOverOverlay                                │  │  │
│  │  └──────────────────┬──────────────────────────────┘  │  │
│  │                     │ props / callbacks                │  │
│  │  ┌──────────────────▼──────────────────────────────┐  │  │
│  │  │          Custom Hooks (Layer 2)                 │  │  │
│  │  │  useGameState (board, turns, status, lifecycle) │  │  │
│  │  │  useAI (move computation dispatcher)            │  │  │
│  │  └──────────────────┬──────────────────────────────┘  │  │
│  │                     │ function calls                   │  │
│  │  ┌──────────────────▼──────────────────────────────┐  │  │
│  │  │        Pure Utilities (Layer 3)                 │  │  │
│  │  │  gameLogic: checkWinner, checkDraw, getWinLine  │  │  │
│  │  │  ai: aiEasy, aiMedium, aiHard, minimax          │  │  │
│  │  └─────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  CSS Modules + CSS Custom Properties (theme.css)      │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│  HTTPS (TLS) — auto-managed by SWA                         │
├─────────────────────────────────────────────────────────────┤
│  Azure Static Web Apps (Free tier)                          │
│  Global CDN + SSL + SPA fallback routing                    │
└─────────────────────────────────────────────────────────────┘

External:
  Google Fonts CDN ──► Lato font + Material Icons (HTTPS)
```

No backend. No API. No database. All logic runs client-side.

---

## Component Hierarchy

```
App
├── MainMenu                         # gameStatus = "menu"
├── DifficultySelect                 # gameStatus = "difficulty-select"
├── GameBoard                        # gameStatus = "playing" | "game-over"
│   ├── TurnIndicator
│   ├── Cell [×9]
│   │   ├── MarkerX (when value = X)
│   │   └── MarkerO (when value = O)
│   └── Back to Menu button
└── GameOverOverlay                  # gameStatus = "game-over" (overlay on GameBoard)
```

Only one screen renders at a time, driven by the `gameStatus` state field:

| `gameStatus` | Screen |
|--------------|--------|
| `menu` | MainMenu |
| `difficulty-select` | DifficultySelect |
| `playing` | GameBoard |
| `game-over` | GameBoard + GameOverOverlay |

---

## State Management

All game state lives in the `useGameState` custom hook — a single source of truth.

### State Shape

| Field | Type | Purpose |
|-------|------|---------|
| `board` | `(Player \| null)[]` | 9-cell array. `null` = empty. |
| `currentPlayer` | `'X' \| 'O'` | Whose turn. X always starts. |
| `gameMode` | `'two-player' \| 'vs-computer' \| null` | Selected mode. |
| `difficulty` | `'easy' \| 'medium' \| 'hard' \| null` | AI difficulty. |
| `gameStatus` | `'menu' \| 'difficulty-select' \| 'playing' \| 'game-over'` | Current screen. |
| `winner` | `'X' \| 'O' \| 'draw' \| null` | Result. `null` while playing. |
| `winningLine` | `number[] \| null` | 3 cell indices of the win. |

### State Transitions

```
menu ──► difficulty-select ──► playing ──► game-over
  │                              ▲            │
  │         (two-player)         │            │
  └──────────────────────────────┘            │
                                              │
  menu ◄── backToMenu ◄──────────────────────┘
                                              │
  playing ◄── playAgain ◄─────────────────────┘
```

### Actions

| Action | Effect |
|--------|--------|
| `selectMode('two-player')` | → `gameStatus = 'playing'` |
| `selectMode('vs-computer')` | → `gameStatus = 'difficulty-select'` |
| `selectDifficulty(d)` | → `gameStatus = 'playing'`, `difficulty = d` |
| `makeMove(index)` | Place marker → check win/draw → toggle turn (or trigger AI) |
| `playAgain()` | Reset board + turn. Preserve mode and difficulty. |
| `backToMenu()` | Reset all state to initial values. |

---

## AI Strategy Pattern

AI strategies are **pluggable pure functions** — each accepts a board and returns a cell index. No side effects, no React dependency, fully unit-testable.

```
useAI.computeMove(board, difficulty)
  │
  ├── difficulty = "easy"   → aiEasy(board)    # Random valid cell
  ├── difficulty = "medium" → aiMedium(board)   # 70% strategic, 30% random
  └── difficulty = "hard"   → aiHard(board)     # Minimax — unbeatable
```

| Strategy | Algorithm | Behavior |
|----------|-----------|----------|
| `aiEasy` | Random selection | Picks any empty cell at random |
| `aiMedium` | Weighted heuristic | 70%: block wins, take wins, prefer center/corners. 30%: random |
| `aiHard` | Minimax | Exhaustive game tree search. Optimal play — best human outcome is a draw |

The `minimax` function scores terminal states: win = +10, loss = −10, draw = 0, adjusted by depth for shortest-path-to-win preference.

---

## Key Design Decisions

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | **No React Router** — state-based screen switching | 4 screens with linear transitions. No deep linking or back-button needed. KISS. |
| D2 | **No state management library** — `useState`/`useReducer` in a custom hook | State fits in a single hook. No cross-cutting state sharing needed. |
| D3 | **CSS Modules + Custom Properties** — no CSS-in-JS | Zero runtime overhead. Vite native support. Custom properties for theme tokens. |
| D4 | **Vite** over Create React App | CRA deprecated. Vite: faster dev server, optimized builds, native TS support. |
| D5 | **No authentication** | Approved exception — R&D prototype, zero data, anonymous access per spec. |
| D6 | **No backend** | All logic is client-side game rules. No data to persist or APIs to serve. |
| D7 | **Calming palette** — custom theme, no corporate branding | Wellness purpose. Soft blues, teals, lavender. Corporate orange excluded by spec. |

---

## Security Posture

Static-only deployment with no backend attack surface.

| Control | Implementation |
|---------|---------------|
| XSS prevention | React JSX auto-escaping. No `dangerouslySetInnerHTML`. |
| CSP | `Content-Security-Policy` header in `staticwebapp.config.json` |
| Framing | `X-Frame-Options: DENY` |
| MIME sniffing | `X-Content-Type-Options: nosniff` |
| Transport | HTTPS enforced by SWA with auto-managed TLS |
| Permissions | Camera, microphone, geolocation disabled via `Permissions-Policy` |
| Dependencies | `npm audit` in CI pipeline |

---

## Infrastructure

| Resource | Type | Tier |
|----------|------|------|
| Azure Static Web App | `Microsoft.Web/staticSites` | Free |

The Free tier provides: global CDN, auto-managed SSL, SPA fallback routing, and PR preview environments. No other Azure resources are provisioned.
