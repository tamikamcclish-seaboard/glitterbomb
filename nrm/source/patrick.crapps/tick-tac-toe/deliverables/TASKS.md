# Tic-Tac-Toe — Tasks

> **Status:** In Progress
> **Spec:** [SPEC.md](SPEC.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Date:** 2026-03-31
> **Approved by:** Pending

---

## Progress

- **Total:** 14
- **Complete:** 12 ✅
- **In Progress:** 0 🔄
- **Blocked:** 0 🚫
- **Remaining:** 2 ⬜

---

## Milestone 1 — Project Scaffold & Core Logic

> Walking skeleton: Vite + React + TypeScript project with game logic utilities and type definitions. No UI yet — just the foundation and testable game engine.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | Scaffold React + TypeScript project with Vite (`source/tick-tac-toe/`). Create `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx` with empty App shell. | `npm run dev` starts without errors | ✅ |
| 2 | ⚡ Developer | Create type definitions (`src/types/game.ts`): `Player`, `Scores`, `GameState`, `WinResult` types per PLAN.md Data Model section. | Types compile. No errors in `tsc --noEmit`. | ✅ |
| 3 | ⚡ Developer | Create game logic utilities (`src/utils/gameLogic.ts`): `calculateWinner(board)` and `checkDraw(board)` functions. Include `WINNING_LINES` constant. Per PLAN.md Data Model. | Functions export correctly. TypeScript compiles. | ✅ |
| 4 | 🧪 Tester | Write unit tests for game logic (`tests/gameLogic.test.ts`): All 8 winning lines for X, all 8 for O, no-winner partial board, draw (full board no winner), not-draw (empty cells remain), not-draw (winner exists). ~15 tests per PLAN.md Testing Strategy. | `npm test` — all game logic tests pass 100%. | ✅ |

---

## Milestone 2 — UI Components

> All visual components built and individually testable. Board renders, cells are clickable, status displays, scores show, buttons present.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 5 | ⚡ Developer | Build Header component (`src/components/Header/`): Gradient banner with "Tic-Tac-Toe" title. CSS Module for styling. Per PLAN.md Component Design — Header. | Component renders with gradient background and title text. | ✅ |
| 6 | ⚡ Developer | Build Cell component (`src/components/Cell/`): Clickable button, renders X (#02519B) / O (#F0682E) / empty, hover effect on empty, pulse animation on winning cells, ARIA labels, `prefers-reduced-motion` support. CSS Module. Per PLAN.md Component Design — Cell. | Component renders all states correctly; click fires handler; animations applied via CSS classes. | ✅ |
| 7 | ⚡ Developer | Build Board component (`src/components/Board/`): 3×3 CSS Grid of Cell components. Passes `isWinning` based on `winningLine` prop. CSS Module. Per PLAN.md Component Design — Board. | Board renders 9 cells in a grid; winning cells receive `isWinning=true`. | ✅ |
| 8 | ⚡ Developer | Build StatusBar, Scoreboard, and ActionButtons components (`src/components/`). StatusBar: turn/win/draw messages with `aria-live`. Scoreboard: three ScoreCards with accent bars. ActionButtons: New Game (primary) + Reset Scores (outlined). CSS Modules. Per PLAN.md Component Design. | All three components render correctly with proper props. | ✅ |
| 9 | 🧪 Tester | Write component tests (`tests/Cell.test.tsx`, `tests/Board.test.tsx`, `tests/StatusBar.test.tsx`, `tests/Scoreboard.test.tsx`): ~20 tests covering rendering, interaction, and class assertions per PLAN.md Testing Strategy. | `npm test` — all component tests pass 100%. | ✅ |

---

## Milestone 3 — Integration & Polish

> Wire everything together in App. Full game playable. Responsive. All tests green.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 10 | ⚡ Developer | Integrate all components in App (`src/App.tsx`, `src/App.module.css`): Wire state (`board`, `xIsNext`, `scores`), implement `handleCellClick`, `startNewGame`, `resetScores`. Connect all child components with props. Add responsive layout. Per PLAN.md Architecture Overview + Component Design — App. | Full game plays: marks placed, turns alternate, win/draw detected, scores update, New Game and Reset Scores work. Responsive at 320px+. | ✅ |
| 11 | 🧪 Tester | Write App integration tests (`tests/App.test.tsx`): Full game X wins, full game draw, New Game preserves scores, Reset Scores zeros all, cannot click occupied cell, cannot click after game over. Per PLAN.md Testing Strategy. | `npm test` — all App tests pass 100%. | ✅ |
| 12 | 🧪 Tester | Full suite verification: Run entire test suite (game logic + component + App). Confirm 100% pass, zero regressions. | `npm test` — 100% pass across all test files. | ✅ |

---

## Milestone 4 — Release

> User testing, security audit, final push.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 13 | 🛡️ Auditor | Security audit — OWASP Top 10 validation + dependency check. Produce `AUDIT.md`. | `AUDIT.md` produced. 0 Critical/High findings. | ⬜ |
| 14 | 🚀 Release Manager | Final commit and push to dev. Include all source, tests, deliverables, and AUDIT.md. | Code pushed to dev branch. | ⬜ |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| 🚫 | Blocked — see notes |
| ⏭️ | Skipped — reason noted |

---

## Blocker Log

| Task # | Blocker | Resolution | Resolved |
|--------|---------|------------|----------|

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | 📌 Project Manager | Initial task breakdown |
