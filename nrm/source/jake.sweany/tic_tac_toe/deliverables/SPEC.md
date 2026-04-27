# Tic Tac Toe — 3D AI Game

> **Status:** Draft
> **Author:** 🔍 Business Analyst
> **Date:** 2026-03-31
> **Approved by:** —

---

## Overview

A modern, visually intense Tic Tac Toe game built with Three.js for a full 3D experience. The player competes against a computer opponent with three configurable difficulty levels (Easy, Medium, Hard). A right-side logic panel reveals the AI's step-by-step decision-making process in real time. The game tracks wins, losses, and draws across sessions via localStorage. The application builds to both a static web deployment (index.html + JS + CSS) and a standalone Electron desktop app. This is a personal demo/portfolio project — no authentication, no cloud hosting, no over-engineering.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Innovation & Digital Transformation |
| **Level 2 Capability** | Digital Prototyping (R&D) |
| **Rationale** | Personal demo project exploring Three.js 3D rendering and AI decision visualization — fits Rapid App Development under Digital Prototyping |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Player | Solo user / demo audience | Play Tic Tac Toe against configurable AI, enjoy modern 3D visuals, observe AI decision logic |

---

## User Journeys

### Journey 1 — Play a Game

**Persona:** Player
**Trigger:** Player opens the app (web or Electron)

1. Player sees the 3D Tic Tac Toe board with the scoreboard at top and AI logic panel on the right
2. Player clicks an empty cell on the 3D board to place X
3. The cell animates as the X piece appears with a smooth 3D placement effect
4. The AI logic panel shows "Thinking..." with a brief delay (~500ms)
5. The logic panel displays step-by-step reasoning (e.g., "Checking for winning move... No. Blocking opponent... No. Choosing center.")
6. The computer places O with a 3D animation
7. Steps 2–6 repeat until a win or draw is detected
8. **On win:** 3D celebration — particle effects burst from the winning line, camera zooms/rotates dramatically
9. **On draw:** Appropriate visual feedback (e.g., board shakes, muted particle effect)
10. The scoreboard updates and persists the new tallies to localStorage
11. The board resets automatically (or via prompt) for the next game

**Success:** Player completes a full game, sees AI logic in the side panel, and the scoreboard reflects the result.

### Journey 2 — Adjust Difficulty

**Persona:** Player
**Trigger:** Player wants a different challenge level

1. Player locates the difficulty selector UI (dropdown or segmented control)
2. Player selects Easy, Medium, or Hard
3. The current game resets (if in progress) or the setting takes effect on the next game
4. AI behavior changes according to the selected level:
   - **Easy:** Random valid moves
   - **Medium:** Some strategic play (block wins, take center) with occasional random moves
   - **Hard:** Minimax algorithm — unbeatable
5. The logic panel content matches the complexity of the selected difficulty

**Success:** AI behavior visibly changes between difficulty levels; Hard mode is unbeatable.

### Journey 3 — Reset Game

**Persona:** Player
**Trigger:** Player wants to start a new game mid-match or after completion

1. Player clicks the "Reset Game" button
2. The 3D board clears with a smooth animation
3. All cells become available again
4. The scoreboard remains unchanged (scores persist)
5. The AI logic panel clears, ready for the next game

**Success:** Board is cleared, scores are preserved, player can immediately start a new game.

### Journey 4 — View AI Logic

**Persona:** Player
**Trigger:** Computer takes its turn

1. During the AI's thinking delay, the right-side logic panel displays "Thinking..."
2. The panel then renders a step-by-step log of the AI's decision process:
   - Easy: "Selecting random empty cell → (row 2, col 1)"
   - Medium: "Checking for winning move... No → Checking for block... Yes → Blocking at (row 1, col 3)"
   - Hard: "Running minimax... Evaluating 4 possible moves → Best score: +10 at (row 2, col 2)"
3. Each step appears sequentially with a slight delay for readability
4. The log persists until the next AI turn or game reset

**Success:** Player can read and understand the AI's reasoning for every move.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | The system must render a 3×3 Tic Tac Toe grid using Three.js in a full 3D scene | Must |
| F2 | The player plays as X and the computer plays as O | Must |
| F3 | The system must support three AI difficulty levels: Easy, Medium, and Hard | Must |
| F4 | Hard mode must use the minimax algorithm and be unbeatable | Must |
| F5 | A right-side panel must display step-by-step AI decision logic in real time during the computer's turn | Must |
| F6 | A scoreboard at the top of the screen must display Player Wins, Computer Wins, and Draws | Must |
| F7 | Scores must persist across sessions using localStorage | Must |
| F8 | A "Reset Game" button must clear the board but preserve scores | Must |
| F9 | A "Reset Scores" button must zero out the scoreboard and clear localStorage scores | Must |
| F10 | The system must detect wins (three in a row, column, or diagonal) and trigger a 3D visual celebration with particle effects and camera animation | Must |
| F11 | The system must detect draws and display appropriate visual feedback | Must |
| F12 | The UI must use modern icons (Material Icons or similar icon library) | Should |
| F13 | The layout must be responsive across desktop and tablet screen sizes | Should |
| F14 | The build process must produce static web files (index.html, JS, CSS) in a `dist/` folder suitable for any static file host | Must |
| F15 | The build process must produce a standalone Electron desktop application | Must |
| F16 | The 3D board must animate piece placements and show hover effects on empty cells | Must |
| F17 | A difficulty selector UI control (dropdown or segmented control) must allow the player to switch difficulty levels | Must |
| F18 | The AI must have a configurable thinking delay (~500ms default) before placing its piece for realism | Should |
| F19 | The 3D scene must support camera controls allowing the player to rotate and zoom the board | Should |
| F20 | Particle effects must fire on game events (win, draw, piece placement) | Must |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | The 3D scene must render at 60 FPS on modern hardware; AI response (including thinking delay) under 1 second |
| NF2 | Security | No authentication required — standalone personal/demo project, exempt from Entra ID |
| NF3 | Accessibility | Keyboard navigation for cell selection; visible focus indicators; ARIA labels on interactive elements |
| NF4 | Hosting | Static files deployable to any web server (no server-side runtime). Electron build for desktop. No cloud hosting, no Azure |
| NF5 | Build | Single build toolchain (e.g., Vite or Webpack) producing both web and Electron targets |
| NF6 | Browser Support | Latest versions of Chrome, Edge, Firefox, Safari |
| NF7 | Complexity | Keep the implementation practical and focused — do not over-engineer |

---

## Seed Data

| # | Entity / Table | Volume | Description |
|---|---------------|--------|-------------|
| SD1 | Scoreboard (localStorage) | 1 record | Initial state: Player Wins = 0, Computer Wins = 0, Draws = 0 |

**Seed data principles:**
- On first launch, localStorage is empty — the app initializes scores to 0-0-0
- No database, no server-side state — all persistence is client-side localStorage

---

## Out of Scope

- **Multiplayer / network play** — this is a single-player vs. AI game only
- **User accounts or authentication** — standalone demo, no login
- **Cloud deployment or Azure hosting** — static files and Electron only
- **Mobile-optimized layout** — responsive for desktop and tablet, but mobile phone layout is not a priority
- **Customizable player symbols** — player is always X, computer is always O (may be revisited later)
- **Game history / replay** — no recording or playback of past games
- **Sound effects or music** — visual-only experience (may be added later)
- **Internationalization (i18n)** — English only

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | All four user journeys work end-to-end | Manual walkthrough of Play, Adjust Difficulty, Reset, View AI Logic all pass |
| S2 | Hard mode is unbeatable | 20 games against Hard AI result in 0 player wins |
| S3 | AI logic panel accurately reflects decision process | Side panel output matches the AI's actual chosen strategy for each move |
| S4 | Scores survive browser/app restart | Close and reopen app — scores are restored from localStorage |
| S5 | Web build produces working static site | `dist/` folder contents served via any static server render the game correctly |
| S6 | Electron build produces working desktop app | Packaged app launches and runs the game on Windows |
| S7 | 3D effects are visually compelling | Rotating board, particle effects, camera animations all render smoothly at 60 FPS |

---

## Open Questions

| # | Question | Owner | Resolution |
|---|----------|-------|------------|
| Q1 | Should the player be able to choose X or O, or always play as X? | User | Decided: Always X (out of scope for now) |
| Q2 | Should the Electron app auto-update? | User | Decided: No — keep it simple, no auto-update mechanism |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | 🔍 Business Analyst | Initial draft |
