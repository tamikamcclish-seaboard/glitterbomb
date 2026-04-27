# Tic-Tac-Toe

> **Status:** Approved
> **Author:** 🔍 Business Analyst
> **Date:** 2026-03-31
> **Approved by:** Patrick Crapps on 2026-03-31

---

## Overview

A classic two-player Tic-Tac-Toe game built as a client-side React application scaffolded with Vite. Two local players take turns placing X and O marks on a 3×3 grid. The app detects wins and draws, highlights the winning line with a subtle animation, tracks cumulative scores across rounds, and provides controls to start a new round or reset the score tally. The UI is clean and modern, fully responsive across mobile and desktop viewports, with no backend or authentication required.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Entertainment & Utilities |
| **Level 2 Capability** | Casual Gaming |
| **Rationale** | Standalone browser-based game with no enterprise data integration; falls under personal/utility tooling |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Player 1 (X) | Local human player | Win the game by placing three X marks in a row |
| Player 2 (O) | Local human player | Win the game by placing three O marks in a row |

---

## User Journeys

### Journey 1 — Play a Round

**Persona:** Player 1 and Player 2
**Trigger:** Players open the app in a browser

1. The app loads and displays an empty 3×3 grid with a turn indicator showing "X's Turn".
2. Player 1 (X) clicks an empty cell; the cell displays an X with a subtle placement animation, and the turn indicator switches to "O's Turn".
3. Player 2 (O) clicks a different empty cell; the cell displays an O with a subtle placement animation, and the turn indicator switches back to "X's Turn".
4. Players alternate turns until one player gets three marks in a row or all nine cells are filled.
5. If a player wins, the winning three cells are visually highlighted, a win message is displayed, and the winning player's score increments by one.
6. If all cells are filled with no winner, a draw message is displayed and the draw counter increments by one.

**Success:** A round completes with correct win/draw detection, the scoreboard reflects the result, and the board is ready to be reset for the next round.

### Journey 2 — Start a New Round

**Persona:** Player 1 or Player 2
**Trigger:** A round has ended (win or draw)

1. The player clicks the "New Game" button.
2. The board clears to an empty 3×3 grid.
3. The turn indicator resets to "X's Turn".
4. The cumulative scoreboard retains its current tallies.

**Success:** A fresh round begins with scores preserved from prior rounds.

### Journey 3 — Reset Scores

**Persona:** Player 1 or Player 2
**Trigger:** Players want to start a completely fresh session

1. The player clicks the "Reset Scores" button.
2. All score counters (X wins, O wins, draws) reset to zero.
3. The board also clears to an empty 3×3 grid with "X's Turn" displayed.

**Success:** All scores are zeroed and the board is cleared, returning the app to its initial state.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | Display a 3×3 grid of clickable cells | Must |
| F2 | Show a turn indicator displaying whose turn it is (X or O) | Must |
| F3 | Place the current player's mark (X or O) in a clicked empty cell | Must |
| F4 | Prevent placing a mark in an already-occupied cell | Must |
| F5 | Prevent placing a mark after the round has ended (win or draw) | Must |
| F6 | Detect a win when three identical marks align horizontally, vertically, or diagonally | Must |
| F7 | Visually highlight the three winning cells when a win is detected | Must |
| F8 | Detect a draw when all nine cells are filled with no winner | Must |
| F9 | Display a status message indicating the winner or a draw when the round ends | Must |
| F10 | Track cumulative scores: X wins, O wins, and draws | Must |
| F11 | Persist the scoreboard across rounds (maintained in component state) | Must |
| F12 | Provide a "New Game" button that clears the board and resets the turn to X without affecting scores | Must |
| F13 | Provide a "Reset Scores" button that zeros all score counters and clears the board | Must |
| F14 | Apply a subtle animation when a mark is placed in a cell | Should |
| F15 | Apply a subtle animation when the winning line is highlighted | Should |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Responsiveness | Layout adapts fluidly to mobile (≥ 320px) and desktop viewports |
| NF2 | Performance | Initial page load under 2 seconds on a standard broadband connection |
| NF3 | Accessibility | Interactive elements are keyboard-navigable; cells have appropriate ARIA labels |
| NF4 | Browser Support | Works in current versions of Chrome, Firefox, Safari, and Edge |
| NF5 | Architecture | Client-side only — no backend, no database, no network calls |
| NF6 | Tooling | React 18+ with Vite as the build tool and dev server |
| NF7 | Styling | One clean, modern default theme with consistent color palette and typography |
| NF8 | Hosting | Static files deployable to any static hosting provider (no server-side rendering required) |

---

## Seed Data

N/A — client-side only, no persistent data entities.

---

## Out of Scope

- AI / computer opponent
- Online multiplayer or networked play
- Board sizes other than 3×3
- Multiple visual themes or theme switching
- Sound effects
- User accounts or authentication
- Backend API or database persistence
- Leaderboards or player history beyond the current browser session
- Undo/redo move functionality

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | Two players can complete a full round of Tic-Tac-Toe | Manual play-through: place marks, detect win or draw |
| S2 | Win detection is correct for all eight possible winning lines | Test all 3 horizontal, 3 vertical, and 2 diagonal wins |
| S3 | Draw detection activates when all 9 cells are filled with no winner | Fill the board without a three-in-a-row; draw is declared |
| S4 | Scores persist across multiple rounds until explicitly reset | Play 3+ rounds; verify tallies increment correctly |
| S5 | "New Game" clears board but retains scores | Click New Game mid-session; scores unchanged, board empty |
| S6 | "Reset Scores" zeros all counters and clears the board | Click Reset Scores; all counters at 0, board empty |
| S7 | App is usable on a 320px-wide mobile viewport | Visual inspection — grid and controls are fully visible and tappable |
| S8 | Winning cells are visually distinguished from non-winning cells | Win highlight animation plays on the three winning cells |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|

None — user approved all assumptions.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | 🔍 Business Analyst | Initial draft |
