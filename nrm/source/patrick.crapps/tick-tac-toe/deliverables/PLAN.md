# Tic-Tac-Toe — Plan

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Author:** ⚡ Developer
> **Date:** 2026-03-31

---

## Architecture Overview

Single-page React 18 application built with Vite. All game state lives in the root `App` component and flows down via props. No routing, no backend, no network calls. The entire app renders one screen with dynamic content for playing, win, and draw states.

### Component Tree

```
App
├── Header              — static gradient banner with title
├── StatusBar           — turn indicator / win / draw message
├── Board               — 3×3 CSS Grid container
│   └── Cell ×9         — individual clickable square
├── Scoreboard          — three score cards in a row
│   ├── ScoreCard (X)
│   ├── ScoreCard (O)
│   └── ScoreCard (Draws)
└── ActionButtons       — New Game + Reset Scores
```

### Data Flow

```
App (state: board, xIsNext, scores)
 │
 ├──► Header            (no props)
 ├──► StatusBar          (winner, isDraw, xIsNext)
 ├──► Board              (cells, winningLine, onCellClick)
 │     └──► Cell ×9      (value, isWinning, onClick)
 ├──► Scoreboard         (scores)
 └──► ActionButtons      (onNewGame, onResetScores)
```

State is lifted to `App`. Child components are pure presentational. Event handlers (`onCellClick`, `onNewGame`, `onResetScores`) are defined in `App` and passed down.

---

## Tech Stack

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend | React + TypeScript | 18.x | Per PLATFORM.md and SPEC NF6 |
| Build | Vite | 5.x | Per SPEC NF6 — fast HMR, optimized production builds |
| Testing | Vitest + React Testing Library | latest | Per testing-standards — Vitest integrates natively with Vite |
| Styling | CSS Modules | N/A | Zero runtime overhead, scoped class names, native Vite support |
| Linting | ESLint + TypeScript ESLint | latest | Type-aware linting for React + TS |

---

## Component Design

### App (root) — ⚡ Developer

**Responsibility:** Owns all game state, computes derived values, delegates rendering to children.

| State | Type | Purpose |
|-------|------|---------|
| `board` | `(Player \| null)[]` | 9-element array representing cell contents |
| `xIsNext` | `boolean` | Whose turn it is |
| `scores` | `Scores` | Cumulative win/draw tallies |

| Function | Purpose | Spec Ref |
|----------|---------|----------|
| `handleCellClick(index)` | Places mark if cell is empty and game is active | F3, F4, F5 |
| `startNewGame()` | Resets board and turn to X, preserves scores | F12 |
| `resetScores()` | Zeros scores, clears board, resets turn to X | F13 |

Derived values (computed each render, not stored in state):
- `winner` — result of `calculateWinner(board)`
- `isDraw` — `!winner && board.every(cell => cell !== null)`
- `winningLine` — indices of the three winning cells (or `null`)

### Header — ⚡ Developer

**Responsibility:** Static gradient banner displaying "Tic-Tac-Toe".

| Props | None |
|-------|------|

- Gradient background using brand colors (#02519B → #0367C6)
- White title text, centered
- Spec Ref: PROTOTYPE wireframe

### StatusBar — ⚡ Developer

**Responsibility:** Displays the current game status.

| Prop | Type | Purpose |
|------|------|---------|
| `winner` | `Player \| null` | The winning player, if any |
| `isDraw` | `boolean` | Whether the game ended in a draw |
| `xIsNext` | `boolean` | Whose turn it is |

| State | Display Text | Spec Ref |
|-------|-------------|----------|
| Playing, X's turn | "X's Turn" | F2 |
| Playing, O's turn | "O's Turn" | F2 |
| X wins | "X Wins!" | F9 |
| O wins | "O Wins!" | F9 |
| Draw | "It's a Draw!" | F9 |

- Uses `aria-live="polite"` for screen reader announcements (NF3, PROTOTYPE A3)

### Board — ⚡ Developer

**Responsibility:** Renders the 3×3 grid of Cell components.

| Prop | Type | Purpose |
|------|------|---------|
| `cells` | `(Player \| null)[]` | 9-element board array |
| `winningLine` | `number[] \| null` | Indices of winning cells |
| `onCellClick` | `(index: number) => void` | Click handler |

- CSS Grid layout: `grid-template-columns: repeat(3, 1fr)`
- Passes `isWinning` boolean to each Cell based on `winningLine`
- Spec Ref: F1

### Cell — ⚡ Developer

**Responsibility:** Renders a single cell as a clickable button.

| Prop | Type | Purpose |
|------|------|---------|
| `value` | `Player \| null` | Cell content (X, O, or empty) |
| `isWinning` | `boolean` | Whether this cell is part of the winning line |
| `onClick` | `() => void` | Click handler |

- X rendered in `#02519B` (blue), O in `#F0682E` (orange)
- Empty cells show hover tint on mouse-over (PROTOTYPE I8)
- Placement animation: 300ms spring scale (F14, PROTOTYPE Animation Specs)
- Winning cells: 600ms infinite pulse glow in player color (F15, PROTOTYPE Animation Specs)
- Animations respect `prefers-reduced-motion: reduce` (PROTOTYPE A5)
- `<button>` element with `aria-label` e.g. "Row 1, Column 2, empty" (NF3, PROTOTYPE A2)
- Disabled when occupied or game is over (F4, F5)
- Spec Ref: F1, F3, F4, F5, F7, F14, F15

### Scoreboard — ⚡ Developer

**Responsibility:** Displays three score cards for X wins, O wins, and draws.

| Prop | Type | Purpose |
|------|------|---------|
| `scores` | `Scores` | `{ x: number; o: number; draws: number }` |

- Three cards in a horizontal row (stacked vertically on mobile)
- Each card has a colored accent bar: blue for X, orange for O, gray for Draws
- Score update animation: 300ms scale on counter change (PROTOTYPE Animation Specs)
- Spec Ref: F10, F11

### ActionButtons — ⚡ Developer

**Responsibility:** New Game and Reset Scores controls.

| Prop | Type | Purpose |
|------|------|---------|
| `onNewGame` | `() => void` | Clears board, keeps scores |
| `onResetScores` | `() => void` | Zeros scores, clears board |

- "New Game" — primary filled button (blue)
- "Reset Scores" — outlined secondary button
- Hover animation: 200ms lift with enhanced shadow (PROTOTYPE Animation Specs)
- Spec Ref: F12, F13

---

## Design Principles

| # | Principle | Application |
|---|-----------|-------------|
| DC1 | **KISS** | Flat component tree, no Context API or state management library — prop drilling is trivial with 2 levels of depth |
| DC2 | **YAGNI** | No routing, no themes, no undo/redo, no AI opponent — build exactly what the spec requires |
| DC3 | **Single Source of Truth** | All mutable state lives in `App`; child components are pure and stateless |
| DC4 | **Separation of Concerns** | Game logic (`calculateWinner`, `checkDraw`) isolated in `utils/gameLogic.ts`; UI components handle only rendering |
| DC5 | **DRY** | Score card rendering uses the same `ScoreCard` sub-component with different color props |
| DC6 | **Accessibility First** | Semantic `<button>` elements, ARIA labels, keyboard navigation, `prefers-reduced-motion` support — baked in from the start |
| DC7 | **Mobile First** | Base styles target small viewports; media queries progressively enhance for desktop |
| DC8 | **CSS-Only Animation** | All animations use CSS transitions/keyframes for GPU acceleration — no JS animation libraries |
| DC9 | **Spec Traceability** | Every component maps to at least one functional requirement; every requirement maps to at least one test |

---

## Data Model

No database. All state is ephemeral — lives in React component state and resets when the browser tab closes.

```typescript
/** Player mark */
type Player = 'X' | 'O';

/** Score tallies */
interface Scores {
  x: number;
  o: number;
  draws: number;
}

/** Full game state (managed in App component) */
interface GameState {
  board: (Player | null)[];   // 9 cells, left-to-right, top-to-bottom
  xIsNext: boolean;            // true = X's turn, false = O's turn
  scores: Scores;              // cumulative across rounds
}

/** Result of calculateWinner() */
interface WinResult {
  winner: Player;
  line: number[];              // indices of the 3 winning cells
}
```

### Board Index Mapping

```
 0 | 1 | 2
-----------
 3 | 4 | 5
-----------
 6 | 7 | 8
```

### Winning Lines (8 total)

```typescript
const WINNING_LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],  // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8],  // columns
  [0, 4, 8], [2, 4, 6],              // diagonals
];
```

---

## Security Controls

Most OWASP controls are N/A for a client-side game with no backend, no auth, no data persistence, and no network calls.

| # | Control | Status | Notes |
|---|---------|--------|-------|
| SC1 | Sensitive data protection | N/A | No sensitive data exists |
| SC2 | Authentication | N/A | No users, no login |
| SC3 | Authorization | N/A | No roles, no permissions |
| SC4 | Input validation | Addressed | Cell clicks are bounded to indices 0–8; invalid indices are no-ops |
| SC5 | Output encoding | N/A | React auto-escapes JSX output |
| SC6 | CSRF | N/A | No forms, no server |
| SC7 | SQL injection | N/A | No database |
| SC8 | XSS | Addressed | React's JSX escaping prevents XSS; no `dangerouslySetInnerHTML` used |
| SC9 | API security | N/A | No endpoints exposed |
| SC10 | Dependency security | Addressed | Minimal dependencies; `npm audit` in CI |
| SC11 | Secrets management | N/A | No secrets exist |
| SC12 | Fail securely | Addressed | Invalid clicks are silent no-ops; game state cannot reach an inconsistent state |
| SC13 | Logging | N/A | No server-side logging needed |
| SC14 | Error handling | Addressed | React error boundary at App level for graceful failure |
| SC15 | Injection vectors | N/A | No user text input beyond cell clicks |

---

## Testing Strategy — 🧪 Tester

### Test Levels

| Level | Framework | Scope | Count (est.) |
|-------|-----------|-------|-------------|
| Unit | Vitest | Game logic functions (`calculateWinner`, `checkDraw`) | ~15 |
| Component | Vitest + React Testing Library | Component rendering, interaction, state | ~20 |
| E2E | N/A | Not needed — single page, no backend, no routing | 0 |

### Unit Tests — `gameLogic.test.ts`

| Test | Description | Spec Ref |
|------|-------------|----------|
| `calculateWinner` returns X for each of 8 winning lines | All horizontal, vertical, diagonal wins for X | F6 |
| `calculateWinner` returns O for each of 8 winning lines | All horizontal, vertical, diagonal wins for O | F6 |
| `calculateWinner` returns null when no winner | Partial board, no three-in-a-row | F6 |
| `checkDraw` returns true when board is full with no winner | 9 non-null cells, no winning line | F8 |
| `checkDraw` returns false when board has empty cells | Incomplete board | F8 |
| `checkDraw` returns false when there is a winner | Full board with a winner | F8 |

### Component Tests

| File | Test | Spec Ref |
|------|------|----------|
| `Cell.test.tsx` | Renders X with correct color | F3 |
| `Cell.test.tsx` | Renders O with correct color | F3 |
| `Cell.test.tsx` | Renders empty when value is null | F1 |
| `Cell.test.tsx` | Calls onClick when clicked and empty | F3 |
| `Cell.test.tsx` | Does not call onClick when occupied | F4 |
| `Cell.test.tsx` | Applies winning class when isWinning is true | F7, F15 |
| `Cell.test.tsx` | Has correct aria-label | NF3 |
| `Board.test.tsx` | Renders 9 cells | F1 |
| `Board.test.tsx` | Passes click events to parent handler | F3 |
| `Board.test.tsx` | Marks winning cells correctly | F7 |
| `StatusBar.test.tsx` | Shows "X's Turn" when xIsNext and no winner | F2 |
| `StatusBar.test.tsx` | Shows "O's Turn" when !xIsNext and no winner | F2 |
| `StatusBar.test.tsx` | Shows "X Wins!" when winner is X | F9 |
| `StatusBar.test.tsx` | Shows "O Wins!" when winner is O | F9 |
| `StatusBar.test.tsx` | Shows "It's a Draw!" when isDraw is true | F9 |
| `Scoreboard.test.tsx` | Displays correct score values | F10 |
| `App.test.tsx` | Full game: X wins, score increments | F6, F10 |
| `App.test.tsx` | Full game: draw, draw counter increments | F8, F10 |
| `App.test.tsx` | New Game clears board, preserves scores | F12 |
| `App.test.tsx` | Reset Scores zeros counters, clears board | F13 |
| `App.test.tsx` | Cannot click occupied cell | F4 |
| `App.test.tsx` | Cannot click after game over | F5 |

### Coverage Target

100% of functional requirements (F1–F15) covered by at least one test.

---

## Spec Requirement Traceability

| Req | Description | Component | Test Level |
|-----|-------------|-----------|------------|
| F1 | 3×3 grid of clickable cells | Board, Cell | Component |
| F2 | Turn indicator | StatusBar | Component |
| F3 | Place mark in clicked cell | App, Cell | Component |
| F4 | Prevent mark in occupied cell | App, Cell | Component |
| F5 | Prevent mark after game over | App | Component |
| F6 | Win detection (8 lines) | `calculateWinner` | Unit |
| F7 | Highlight winning cells | Board, Cell | Component |
| F8 | Draw detection | `checkDraw` | Unit |
| F9 | Status message (win/draw) | StatusBar | Component |
| F10 | Cumulative score tracking | Scoreboard, App | Component |
| F11 | Scores persist across rounds | App | Component |
| F12 | New Game button | ActionButtons, App | Component |
| F13 | Reset Scores button | ActionButtons, App | Component |
| F14 | Mark placement animation | Cell | Component (class assertion) |
| F15 | Win highlight animation | Cell | Component (class assertion) |

---

## Risks & Mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| R1 | Animation jank on low-end mobile | Choppy pulse/glow effects | Low | Use CSS animations only (GPU-accelerated); respect `prefers-reduced-motion` |
| R2 | Accessibility gaps | Screen reader users can't play | Medium | Semantic `<button>` elements, ARIA labels, `aria-live` region, keyboard navigation — test with screen reader |
| R3 | Color contrast for O (#F0682E on white = 3.1:1) | Fails WCAG AA for normal text | Medium | Use bold 900 weight + larger font size to meet WCAG AA Large Text (3:1) threshold, per PROTOTYPE A4 |

---

## Decision Log

| # | Decision | Rationale | Alternatives Considered |
|---|----------|-----------|------------------------|
| D1 | TypeScript over JavaScript | Type safety catches bugs at compile time; self-documenting interfaces for game state | Plain JS — rejected due to lack of type checking |
| D2 | CSS Modules over styled-components | Zero runtime overhead, scoped class names, native Vite support, no extra dependency | styled-components (runtime CSS-in-JS), Tailwind (utility classes), plain CSS (global scope risks) |
| D3 | State in App via `useState` over Context/Redux | Game state is small (board + turn + scores) and the component tree is 2 levels deep — prop drilling is trivial | React Context (unnecessary indirection), Redux/Zustand (massive overkill for 3 state variables) |
| D4 | Game logic in `utils/gameLogic.ts` over inline in App | Enables isolated unit testing of win/draw detection without rendering components | Inline in App — harder to test, violates separation of concerns |
| D5 | CSS keyframe animations over JS animation libraries | GPU-accelerated, no bundle size impact, easily disabled via `prefers-reduced-motion` | Framer Motion (15KB+), react-spring (20KB+) — unnecessarily heavy for simple animations |

---

## Applicable Standards

| Skill | Path | Applies To |
|-------|------|------------|
| React Standards | `react-standards/SKILL.md` | All components, project structure, TypeScript conventions |
| Testing Standards | `testing-standards/SKILL.md` | Test file organization, naming, coverage requirements |
| Design System | `design-system/SKILL.md` | Color tokens (#02519B, #F0682E), typography, spacing |

---

## Folder Structure

```
source/tick-tac-toe/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── App.module.css
│   ├── components/
│   │   ├── Header/
│   │   │   ├── Header.tsx
│   │   │   └── Header.module.css
│   │   ├── StatusBar/
│   │   │   ├── StatusBar.tsx
│   │   │   └── StatusBar.module.css
│   │   ├── Board/
│   │   │   ├── Board.tsx
│   │   │   └── Board.module.css
│   │   ├── Cell/
│   │   │   ├── Cell.tsx
│   │   │   └── Cell.module.css
│   │   ├── Scoreboard/
│   │   │   ├── Scoreboard.tsx
│   │   │   └── Scoreboard.module.css
│   │   └── ActionButtons/
│   │       ├── ActionButtons.tsx
│   │       └── ActionButtons.module.css
│   ├── utils/
│   │   └── gameLogic.ts
│   └── types/
│       └── game.ts
└── tests/
    ├── gameLogic.test.ts
    ├── App.test.tsx
    ├── Board.test.tsx
    ├── Cell.test.tsx
    ├── Scoreboard.test.tsx
    └── StatusBar.test.tsx
```

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | ⚡ Developer | Initial draft |
