# Tic Tac Toe — Calming Game App — Tasks

> **Status:** Draft
> **Spec:** [SPEC.md](SPEC.md)
> **Prototype:** [PROTOTYPE.md](PROTOTYPE.md)
> **Platform:** [PLATFORM.md](PLATFORM.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Author:** 📌 Project Manager
> **Date:** 2026-03-24
> **Approved by:** —

---

## Progress

| Metric | Value |
|--------|-------|
| Total tasks | 38 |
| Completed | 0 |
| In progress | 0 |
| Blocked | 0 |
| Remaining | 38 |
| Milestones | 6 |

---

## Milestone 1 — Walking Skeleton (Scaffold + Infrastructure)

Scaffold the React + TypeScript + Vite project, establish the calming theme tokens, define TypeScript types, and verify the build pipeline. This milestone produces a buildable, lintable project shell with zero components but all foundational infrastructure in place.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Developer | **Scaffold React + TypeScript + Vite project.** Create `source/tic-tac-toe/frontend/` using the Vite React-TS template. Set up `package.json` with Vitest, React Testing Library, Playwright, ESLint, and Prettier. Create `staticwebapp.config.json` with SPA fallback route (`/index.html`) and security headers (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) per PLAN.md Infrastructure section. Create `vite.config.ts`, `tsconfig.json`, `.eslintrc.cjs`, `.prettierrc`, and `playwright.config.ts`. Ref: PLAN.md Project Structure, PLAN.md Infrastructure. | `npm run build` succeeds with zero errors | ⬜ |
| 2 | ⚡ Developer | **Create calming theme CSS.** Create `src/styles/theme.css` with CSS custom properties for the full calming palette: `--color-primary` (#5B8DB8), `--color-primary-deep` (#3A6B8C), `--color-bg` (#EEF4F8), `--color-card` (#F5F8FB), `--color-accent-soft` (#7BA7C9), `--color-marker-x` (#9B8EC4), `--color-marker-o` (#6BAEA5), `--color-text` (#2C3E50), `--color-text-muted` (#6B7C8D). Add typography tokens (Lato font stack with system-ui fallback), shadow tokens, radius tokens (card 12–16px, button 8px), animation tokens (marker scale-in 200ms, overlay spring 400ms). Import Lato from Google Fonts + Material Icons via CDN link with `font-display: swap`. Add `prefers-reduced-motion: reduce` media query that disables all non-essential animations. Ref: PLAN.md Designer section, PROTOTYPE.md Calming Palette. | Theme file exists at `src/styles/theme.css` with all 9 color tokens, typography tokens, shadow tokens, radius tokens, animation tokens, and `prefers-reduced-motion` media query | ⬜ |
| 3 | ⚡ Developer | **Create TypeScript types.** Create `src/types/game.ts` with: `Player = 'X' \| 'O'`, `Board = (Player \| null)[]`, `GameMode = 'two-player' \| 'vs-computer'`, `Difficulty = 'easy' \| 'medium' \| 'hard'`, `GameStatus = 'menu' \| 'difficulty-select' \| 'playing' \| 'game-over'`, `GameResult = Player \| 'draw' \| null`. Ref: PLAN.md Data Model — TypeScript Types section. | File exists at `src/types/game.ts`, `tsc --noEmit` passes | ⬜ |
| 4 | 🧪 Tester | **Write unit tests for types + verify scaffold builds.** Verify `npm run build` succeeds, `npm run lint` passes with zero warnings/errors, `tsc --noEmit` compiles all types. Write a smoke test that imports all types from `game.ts` and verifies they are usable (e.g., assign valid values). | All checks pass: build ✅, lint ✅, types compile ✅, smoke test ✅ | ⬜ |
| 5 | 🧪 Tester | **Milestone 1 full suite verification.** Run the complete test suite. Verify zero regressions. | 100% pass, zero failures | ⬜ |

---

## Milestone 2 — Game Logic (Pure Utility Functions)

Implement all game logic and AI strategies as pure, side-effect-free utility functions. These functions have zero React dependencies and are fully unit-testable in isolation.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 6 | ⚡ Developer | **Implement game logic utilities.** Create `src/utils/gameLogic.ts` with: `WIN_PATTERNS` constant (array of 8 winning index triples — 3 rows, 3 cols, 2 diagonals), `checkWinner(board: Board): Player \| null` (checks all 8 patterns, returns winner or null), `checkDraw(board: Board): boolean` (returns true if all 9 cells occupied and no winner), `getWinningLine(board: Board): number[] \| null` (returns 3 indices of winning combo, or null). All pure functions, no side effects. Ref: PLAN.md Pure Utility Functions table. | File exists at `src/utils/gameLogic.ts` with `WIN_PATTERNS`, `checkWinner`, `checkDraw`, and `getWinningLine` exported | ⬜ |
| 7 | 🧪 Tester | **Write unit tests for game logic.** Test `checkWinner`: X wins row 0 [0,1,2], row 1 [3,4,5], row 2 [6,7,8]; X wins col 0 [0,3,6], col 1 [1,4,7], col 2 [2,5,8]; X wins diag [0,4,8], anti-diag [2,4,6]; repeat all 8 patterns for O; empty board returns null; partial board returns null; full draw board returns null. Test `checkDraw`: full board no winner → true; partial board → false; board with winner → false. Test `getWinningLine`: returns correct 3 indices for each of the 8 win patterns; returns null when no winner. Ref: PLAN.md Unit Test Plan — Game Logic. | All tests pass, 100% branch coverage of `gameLogic.ts` | ⬜ |
| 8 | ⚡ Developer | **Implement AI strategies.** Create `src/utils/ai.ts` with: `aiEasy(board: Board): number` — returns random valid (empty) cell index, `aiMedium(board: Board): number` — 70% strategic move (block opponent wins, take winning moves, prefer center/corners) / 30% random valid move, `aiHard(board: Board): number` — minimax algorithm, always optimal, unbeatable, `minimax(board: Board, depth: number, isMaximizing: boolean): number` — recursive scoring function (win=+10, loss=−10, draw=0, depth-adjusted). All pure functions. Ref: PLAN.md Pure Utility Functions table, SPEC.md F9–F11. | File exists at `src/utils/ai.ts` with `aiEasy`, `aiMedium`, `aiHard`, and `minimax` exported | ⬜ |
| 9 | 🧪 Tester | **Write unit tests for AI.** Test `aiEasy`: run 50 times on a board with multiple empty cells — all results are valid indices of empty cells; test on board with 1 empty cell — returns that cell. Test `aiMedium`: returns valid cell indices; blocks opponent win when possible; takes winning move when available. Test `aiHard` on specific board states: (a) takes immediate winning move, (b) blocks opponent's winning move, (c) never loses — play 100 random-vs-hard games where human plays randomly, hard AI never loses (only wins or draws). Test `minimax`: scores terminal states correctly (win=+10, loss=−10, draw=0). Ref: PLAN.md Unit Test Plan — AI, Integration Test Plan — AI integration. | All tests pass, `aiHard` undefeated in 100 random games | ⬜ |
| 10 | 🧪 Tester | **Milestone 2 full suite verification.** Run the complete test suite (Milestone 1 + 2 tests). Verify zero regressions from Milestone 1. | 100% pass, zero failures, zero regressions | ⬜ |

---

## Milestone 3 — State Management (Custom Hooks)

Implement the custom React hooks that wire game logic and AI strategies into React state. These hooks bridge the pure utility layer and the UI component layer.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 11 | ⚡ Developer | **Implement `useGameState` hook.** Create `src/hooks/useGameState.ts` per PLAN.md interface. State fields: `board` (9-element array), `currentPlayer` (starts 'X'), `gameMode` (null initially), `difficulty` (null initially), `gameStatus` ('menu' initially), `winner` (null initially), `winningLine` (null initially). Actions: `selectMode(mode)` — sets gameMode, navigates to difficulty-select (vs-computer) or playing (two-player); `selectDifficulty(d)` — sets difficulty, navigates to playing; `makeMove(index)` — validates empty cell + playing status, places marker, calls `checkWinner`/`checkDraw`, updates status/winner/winningLine on game end; `playAgain()` — resets board/turn/winner/winningLine, keeps mode+difficulty, sets status to playing; `backToMenu()` — resets all state to initial values. Ref: PLAN.md Custom Hooks — useGameState. | Hook file exists at `src/hooks/useGameState.ts` with full `UseGameStateReturn` interface implemented | ⬜ |
| 12 | 🧪 Tester | **Write integration tests for `useGameState`.** Using `renderHook` from RTL, test: (a) two-player game ending in X win — make alternating moves to complete row, verify gameStatus='game-over', winner='X', winningLine has correct indices; (b) two-player draw — fill all 9 cells with no winner, verify winner='draw'; (c) mode selection — selectMode('two-player') sets gameStatus='playing', selectMode('vs-computer') sets gameStatus='difficulty-select'; (d) playAgain resets board but preserves mode and difficulty; (e) backToMenu resets all state to initial values (gameStatus='menu', gameMode=null). Ref: PLAN.md Integration Test Plan — useGameState. | All tests pass | ⬜ |
| 13 | ⚡ Developer | **Implement `useAI` hook.** Create `src/hooks/useAI.ts` per PLAN.md interface. Returns `computeMove(board: Board, difficulty: Difficulty): number` that delegates to `aiEasy`, `aiMedium`, or `aiHard` from `src/utils/ai.ts` based on difficulty parameter. In vs-computer mode, integrates with `useGameState` to auto-trigger AI move after human places X, with a 300ms artificial delay (per PLAN.md Decision D6) before placing the AI's O marker. Ref: PLAN.md Custom Hooks — useAI, Decision D6. | Hook file exists at `src/hooks/useAI.ts` with `computeMove` function | ⬜ |
| 14 | 🧪 Tester | **Write integration tests for `useAI`.** Test: `computeMove` delegates to `aiEasy` when difficulty='easy', to `aiMedium` when difficulty='medium', to `aiHard` when difficulty='hard'. Verify each returns a valid (empty) cell index. Ref: PLAN.md Integration Test Plan — AI integration. | All tests pass | ⬜ |
| 15 | 🧪 Tester | **Milestone 3 full suite verification.** Run the complete test suite (Milestones 1–3). Verify zero regressions. | 100% pass, zero failures, zero regressions | ⬜ |

---

## Milestone 4 — UI Components (Screens + Interactions)

Build all React UI components — markers, cells, game board, overlays, menus, and selection screens. Each component follows PLAN.md specifications and matches PROTOTYPE.md visual treatments. Developer MUST read `prototype/index.html` before writing any component code.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 16 | ⚡ Developer | **Build MarkerX and MarkerO components.** Create `src/components/MarkerX.tsx` — SVG cross shape in lavender (#9B8EC4, `var(--color-marker-x)`), bold stroke weight, scale-in CSS animation on mount (200ms ease). Create `src/components/MarkerO.tsx` — SVG circle shape in soft teal (#6BAEA5, `var(--color-marker-o)`), lighter stroke weight than MarkerX for visual distinction per SPEC.md F2, scale-in CSS animation on mount. Both accept `animated: boolean` prop. Ref: PLAN.md Component Design — MarkerX, MarkerO; PROTOTYPE.md. | Both components render SVG markers with correct colors (#9B8EC4 for X, #6BAEA5 for O) and animation class present | ⬜ |
| 17 | 🧪 Tester | **Write unit tests for Marker components.** Test MarkerX: renders SVG element, SVG contains lavender color (#9B8EC4), animation CSS class present when animated=true. Test MarkerO: renders SVG element, SVG contains teal color (#6BAEA5), animation CSS class present when animated=true. Ref: PLAN.md Unit Test Plan — Components. | All tests pass | ⬜ |
| 18 | ⚡ Developer | **Build Cell component.** Create `src/components/Cell.tsx` + `src/components/Cell.module.css`. Renders empty state, MarkerX (when value='X'), or MarkerO (when value='O'). Props: `value`, `index`, `disabled`, `highlighted`, `onClick`. Click handler fires only when cell is empty and not disabled. Hover glow on empty cells (desktop, `--color-accent-soft` area or `#E8F0F6` background). Keyboard activation via Enter and Space keys. Visible focus ring (2px solid `--color-primary` with 2px offset). Disabled state prevents interaction. Winning highlight (background glow at 20% opacity of winner's color + pulse animation 600ms). 44×44px minimum touch target per NF11. ARIA: `role="gridcell"`, `aria-label` includes position (e.g., "Row 1, Column 2, empty" or "Row 1, Column 2, X"). Ref: PLAN.md Component Design — Cell; SPEC.md F2, F4, F18, F19, F20, NF11. | Component renders all 3 states (empty, X, O) with correct ARIA attributes, hover class, focus ring, and 44px min size | ⬜ |
| 19 | 🧪 Tester | **Write unit tests for Cell component.** Test: renders empty cell, renders MarkerX when value='X', renders MarkerO when value='O', calls onClick when empty cell clicked, does NOT call onClick when occupied cell clicked, does NOT call onClick when disabled=true, has `role="gridcell"`, has correct `aria-label` for each state, has correct CSS class when highlighted=true. Ref: PLAN.md Unit Test Plan — Components — Cell. | All tests pass | ⬜ |
| 20 | ⚡ Developer | **Build TurnIndicator component.** Create `src/components/TurnIndicator.tsx` + `src/components/TurnIndicator.module.css`. Displays current player with color-coded dot (lavender for X, teal for O) and text label. Two-player mode: "X's turn" / "O's turn". vs-computer mode: "Your turn" / "Computer's turn". Props: `currentPlayer: Player`, `gameMode: GameMode`. ARIA: `aria-live="polite"` for screen reader turn announcements per NF5. Ref: PLAN.md Component Design — TurnIndicator; SPEC.md F12, NF5. | Component renders correct text for all player/mode combinations with `aria-live="polite"` | ⬜ |
| 21 | ⚡ Developer | **Build GameBoard screen.** Create `src/components/GameBoard.tsx` + `src/components/GameBoard.module.css`. Renders 3×3 CSS Grid of 9 Cell components + TurnIndicator + Back to Menu button. Props: `board`, `currentPlayer`, `gameMode`, `winningLine`, `onCellClick`, `onBackToMenu`. ARIA: `role="grid"` on container, 3 `role="row"` wrappers each containing 3 `role="gridcell"` Cells. Arrow key navigation between cells (up/down/left/right moves focus). Responsive sizing: large on desktop, scales to ~90% viewport width on mobile. Ref: PLAN.md Component Design — GameBoard; SPEC.md F1, F3, F4, F16. | Board renders 9 cells in 3×3 grid layout with TurnIndicator, Back to Menu button, and ARIA grid structure | ⬜ |
| 22 | 🧪 Tester | **Write unit tests for TurnIndicator + GameBoard.** TurnIndicator: renders "X's turn" when currentPlayer='X' and gameMode='two-player'; renders "O's turn" when currentPlayer='O' and gameMode='two-player'; renders "Your turn" when currentPlayer='X' and gameMode='vs-computer'; renders "Computer's turn" when currentPlayer='O' and gameMode='vs-computer'; has `aria-live` attribute. GameBoard: renders 9 Cell components, has `role="grid"`, contains 3 row containers, renders TurnIndicator, renders Back to Menu button. Ref: PLAN.md Unit Test Plan — Components. | All tests pass | ⬜ |
| 23 | ⚡ Developer | **Build GameOverOverlay component.** Create `src/components/GameOverOverlay.tsx` + `src/components/GameOverOverlay.module.css`. Modal overlay with result message ("X wins!" / "O wins!" / "It's a draw!"), Play Again button, Back to Menu button. Props: `result: GameResult`, `onPlayAgain`, `onBackToMenu`. Spring animation entrance (`cubic-bezier(0.34, 1.56, 0.64, 1)`, scale 0.9→1.0, 400ms). Backdrop: `#2C3E50` at 40% opacity + `backdrop-filter: blur(4px)`. Focus trap inside overlay (Tab cycles through Play Again and Back to Menu only). ARIA: `role="dialog"`, `aria-modal="true"`, `aria-label` with result message. Escape key triggers Back to Menu. Ref: PLAN.md Component Design — GameOverOverlay; SPEC.md F13, F14, F15, NF10; PROTOTYPE.md wireframe. | Overlay renders with correct result message for X win, O win, and draw; both buttons rendered; `role="dialog"` and `aria-modal="true"` present | ⬜ |
| 24 | 🧪 Tester | **Write unit tests for GameOverOverlay.** Test: renders "X wins!" when result='X', renders "O wins!" when result='O', renders "It's a draw!" when result='draw'; Play Again button calls `onPlayAgain` handler; Back to Menu button calls `onBackToMenu` handler; has `role="dialog"`; has `aria-modal="true"`. Ref: PLAN.md Unit Test Plan — Components — GameOverOverlay. | All tests pass | ⬜ |
| 25 | ⚡ Developer | **Build MainMenu screen.** Create `src/components/MainMenu.tsx` + `src/components/MainMenu.module.css`. Displays game title ("Tic Tac Toe"), tagline ("A calming moment of play"), and two mode cards: "Two Player" and "vs. Computer". Card-style buttons with hover lift effect (`translateY(-4px)` + elevated shadow). Calming gradient header bar (`--color-primary` to `--color-primary-deep`). Responsive: full-width stacked cards on mobile. Props: `onSelectMode: (mode: GameMode) => void`. Ref: PLAN.md Component Design — MainMenu; PROTOTYPE.md Screen 1 wireframe; SPEC.md F7. | Menu renders with game title, tagline, both mode option cards, and gradient header | ⬜ |
| 26 | ⚡ Developer | **Build DifficultySelect screen.** Create `src/components/DifficultySelect.tsx` + `src/components/DifficultySelect.module.css`. Three elevated difficulty cards: Easy (🌿 "Random moves — relax and enjoy"), Medium (🌊 "A balanced challenge"), Hard (🏔️ "Unbeatable AI — can you draw?"). Hover lift effect on cards. Back button returns to menu. Props: `onSelectDifficulty: (d: Difficulty) => void`, `onBack: () => void`. Ref: PLAN.md Component Design — DifficultySelect; PROTOTYPE.md Screen 2 wireframe; SPEC.md F8. | Screen renders with 3 difficulty cards (Easy, Medium, Hard) with icons/descriptions and a Back button | ⬜ |
| 27 | 🧪 Tester | **Write unit tests for MainMenu + DifficultySelect.** MainMenu: renders game title text, renders 2 mode buttons/cards, clicking "Two Player" calls `onSelectMode('two-player')`, clicking "vs. Computer" calls `onSelectMode('vs-computer')`. DifficultySelect: renders 3 difficulty cards (Easy, Medium, Hard), clicking Easy calls `onSelectDifficulty('easy')`, clicking Medium calls `onSelectDifficulty('medium')`, clicking Hard calls `onSelectDifficulty('hard')`, clicking Back button calls `onBack`. Ref: PLAN.md Unit Test Plan — Components. | All tests pass | ⬜ |
| 28 | 🧪 Tester | **Milestone 4 full suite verification.** Run the complete test suite (Milestones 1–4). Verify zero regressions from previous milestones. | 100% pass, zero failures, zero regressions | ⬜ |

---

## Milestone 5 — Integration + App Shell

Wire all components, hooks, and logic together into the App shell. Verify the complete game loop works end-to-end. Run E2E tests covering all user journeys from SPEC.md.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 29 | ⚡ Developer | **Build App shell.** Create `src/components/App.tsx` + `src/components/App.module.css`. Wire `useGameState` + `useAI` hooks to all screen components. State-based screen switching per PLAN.md: `gameStatus='menu'` → MainMenu, `gameStatus='difficulty-select'` → DifficultySelect, `gameStatus='playing'` → GameBoard, `gameStatus='game-over'` → GameBoard + GameOverOverlay. Import and apply theme CSS (`src/styles/theme.css`). Update `src/main.tsx` to render App. Full game loop: menu → mode select → (difficulty select if vs-computer) → game board → AI auto-plays O in vs-computer mode with 300ms delay → game over overlay → play again (same settings) or back to menu. Ref: PLAN.md Architecture Overview, Component Design — App, Decision D1 (no router), Decision D2 (no state library). | App renders and full game flow works end-to-end: menu → play → game over → play again / menu, verified in dev server (`npm run dev`) | ⬜ |
| 30 | 🧪 Tester | **Write integration tests for App.** Test full rendering lifecycle: app starts on MainMenu screen; clicking "Two Player" navigates to GameBoard; clicking "vs. Computer" navigates to DifficultySelect; selecting a difficulty navigates to GameBoard; Back to Menu from DifficultySelect returns to MainMenu. Ref: PLAN.md Integration Test Plan. | All tests pass | ⬜ |
| 31 | 🧪 Tester | **Write E2E tests (Playwright).** 4 test files per PLAN.md E2E Test Plan: (J1) `e2e/two-player.spec.ts` — load app → verify menu → click Two Player → play alternating moves → X wins → verify result overlay → Play Again → verify reset → play to draw → verify draw message → Back to Menu → verify menu. (J2) `e2e/vs-computer.spec.ts` — load app → click vs. Computer → verify difficulty screen → select each difficulty → make moves → game ends → verify result → Back to Menu. (J3) `e2e/responsive.spec.ts` — run on 3 viewports: 375×667 (mobile), 768×1024 (tablet), 1920×1080 (desktop) → verify layout renders without overflow or horizontal scroll → verify touch targets ≥ 44px. (J4) `e2e/accessibility.spec.ts` — Tab to Two Player → Enter → Tab through grid → Arrow keys between cells → Enter to place → complete game via keyboard only → Tab to Play Again → Enter → verify full keyboard operability. Ref: PLAN.md E2E Test Plan, SPEC.md Journeys 1–4. | All 4 E2E test files pass across all viewports and input modes | ⬜ |
| 32 | 🧪 Tester | **Milestone 5 full suite verification.** Run the complete test suite: all unit tests + integration tests + E2E tests (Milestones 1–5). Verify zero regressions. | 100% pass (unit + integration + E2E), zero failures, zero regressions | ⬜ |

---

## Milestone 6 — Polish, Documentation, Audit, Release

Final accessibility polish, documentation, security audit, and release. This milestone gates the push to source control.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 33 | ⚡ Developer | **Accessibility polish pass.** Verify all ARIA attributes present and correct (`role="grid"`, `role="row"`, `role="gridcell"`, `role="dialog"`, `aria-modal`, `aria-live`, `aria-label` on all interactive elements). Verify focus management: focus moves to game board on game start, focus trap in GameOverOverlay works, focus returns to menu on Back to Menu. Verify keyboard navigation: Tab, Enter, Space, Arrow keys, Escape all function per PLAN.md. Verify screen reader announcements: turn changes and game results announced via `aria-live` regions. Verify `prefers-reduced-motion: reduce` disables all non-essential animations (marker scale-in, overlay spring, hover lift). Fix any gaps found during E2E accessibility tests (Task 31). Run Lighthouse accessibility audit. Ref: SPEC.md NF3–NF7, PLAN.md Security — SC1. | Manual accessibility walkthrough passes + Lighthouse accessibility score ≥ 90 | ⬜ |
| 34 | 🧪 Tester | **Re-run full test suite after polish.** Run all unit + integration + E2E tests to verify polish changes introduced no regressions. | 100% pass, zero failures, zero regressions | ⬜ |
| 35 | 📋 Documentor | **Write project README.** Create/update `source/tic-tac-toe/frontend/README.md` with: project description (calming wellness Tic Tac Toe game), how to install (`npm install`), how to run locally (`npm run dev`), how to build (`npm run build`), how to run tests (`npm test` for unit/integration, `npx playwright test` for E2E), tech stack (React 19, TypeScript, Vite 6, Vitest, Playwright, Azure SWA), folder structure overview, accessibility statement (WCAG 2.1 AA), deployment notes. | README exists at `source/tic-tac-toe/frontend/README.md` with all required sections | ⬜ |
| 36 | 🧪 Tester | **Pre-release full suite run.** Final gate run: all unit tests, integration tests, and E2E tests must pass. This is the release gate — no code ships until this passes. | 100% pass across all test levels, zero failures — release gate cleared | ⬜ |
| 37 | 🛡️ Auditor | **Security audit.** OWASP Top 10 (Web) code review — verify no XSS vectors (no `dangerouslySetInnerHTML`), no injection points, no sensitive data exposure. Snyk dependency scan (`snyk test` + `snyk code test`). Review CSP header in `staticwebapp.config.json` is restrictive and correct. Verify no secrets in source code. Verify HTTPS-only delivery via SWA. Produce `AUDIT.md` in `deliverables/tic-tac-toe/` per `security-audit/SKILL.md` template. Ref: PLAN.md Security section (SC1–SC15), PLATFORM.md Platform Constraints. | `AUDIT.md` produced in `deliverables/tic-tac-toe/` with 0 Critical and 0 High findings | ⬜ |
| 38 | 🚀 Release Manager | **Commit and push to dev.** Stage all source code (`source/tic-tac-toe/frontend/`) and all deliverable artifacts (`deliverables/tic-tac-toe/` — SPEC.md, PROTOTYPE.md, PLATFORM.md, PLAN.md, TASKS.md, AUDIT.md). Commit with descriptive message. Push to `dev` branch. | All files committed and pushed to `dev` branch | ⬜ |

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| ❌ | Failed — see Blocker Log |
| ⏸️ | Blocked — see Blocker Log |

---

## Blocker Log

| Date | Task # | Blocker | Resolution | Status |
|------|--------|---------|------------|--------|
| — | — | — | — | — |

---

## Revision History

| Date | Version | Author | Description |
|------|---------|--------|-------------|
| 2026-03-24 | 1.0 | 📌 Project Manager | Initial task decomposition — 38 tasks across 6 milestones |
