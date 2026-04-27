# Tic Tac Toe — Pigs & Bacon Edition

> **Status:** Pending Approval
> **Author:** 🔍 Business Analyst
> **Date:** 2026-03-26
> **Approved by:** —

---

## Overview

A simple, fun, interactive Tic Tac Toe web game with a playful "Pigs & Bacon" theme. Two players can compete locally (hot-seat) on the same device, or a single player can challenge a built-in AI opponent. Instead of traditional X and O markers, the game uses **crossed bacon strips** (X) and **pig icons** (O), giving the classic 3×3 grid game a unique, delightful personality. Built with vanilla HTML, CSS, and JavaScript — no frameworks, no servers — just open the page and play.

---

## Domain & Capability

| Aspect | Value |
|--------|-------|
| **Level 1 Domain** | Innovation & Digital Transformation |
| **Level 2 Capability** | Digital Prototyping (R&D) |
| **Rationale** | Standalone prototype/fun application — a rapid app build outside core business domains. Exercises front-end development patterns in a contained, low-risk context. |

---

## Users & Personas

| Persona | Role | Goal |
|---------|------|------|
| Casual Player | Anyone who opens the game | Play a quick, fun round of Tic Tac Toe against a friend or the computer |

---

## User Journeys

### Journey 1 — Play Against a Friend (Hot-Seat)

**Persona:** Casual Player
**Trigger:** User opens the game in a browser

1. User lands on the game screen and sees a welcome state with mode selection
2. User selects "2 Player" mode
3. A fresh 3×3 board appears. Bacon (X) goes first
4. Bacon player taps/clicks a cell — the cell animates with crossed bacon strips
5. Turn indicator updates to Pig player (O)
6. Pig player taps/clicks a cell — the cell animates with a pig icon
7. Players alternate turns until a win or draw is detected
8. On win: winning line highlights with animation, themed victory message displays (e.g., "Bacon wins! 🥓"), scoreboard updates
9. On draw: board indicates a draw with themed message, scoreboard updates
10. User clicks "Play Again" to start a new round (scores persist)

**Success:** Two players can complete a full game with clear turn indication, win/draw detection, and score tracking.

### Journey 2 — Play Against the Computer

**Persona:** Casual Player
**Trigger:** User selects "vs Computer" mode

1. User selects "vs Computer" mode and picks a difficulty (Easy / Hard)
2. User plays as Bacon (X), computer plays as Pig (O)
3. User places bacon — computer responds after a brief thinking delay (for feel)
4. Game proceeds with alternating turns until win or draw
5. Results display with themed messages and scoreboard updates

**Success:** Single player can enjoy a game against AI that feels responsive and appropriately challenging.

### Journey 3 — Reset and Replay

**Persona:** Casual Player
**Trigger:** A game ends (win or draw) or user wants to start over

1. User clicks "Play Again" to start a new round (preserving scores)
2. User clicks "New Game" to reset everything — scores, board, and mode selection

**Success:** User can seamlessly replay without refreshing the page.

---

## Functional Requirements

| # | Requirement | Priority |
|---|-------------|----------|
| F1 | The system must display a 3×3 game board that accepts click/tap input on empty cells | Must |
| F2 | The system must alternate turns between Bacon (X) and Pig (O), with the starting player determined by the coin flip (F19) each round | Must |
| F3 | The system must detect a win (3 in a row: horizontal, vertical, or diagonal) and highlight the winning line | Must |
| F4 | The system must detect a draw (all cells filled, no winner) | Must |
| F5 | The system must display a clear turn indicator showing whose turn it is (with themed icons) | Must |
| F6 | The system must provide a "Play Again" button that resets the board but preserves the session scoreboard | Must |
| F7 | The system must track and display a session scoreboard (Bacon wins, Pig wins, Draws) | Must |
| F8 | The system must support a "2 Player" (hot-seat) game mode | Must |
| F9 | The system must support a "vs Computer" game mode with AI opponent | Should |
| F10 | The AI must support two difficulty levels: Easy (random moves) and Hard (minimax — unbeatable) | Should |
| F11 | The system must animate Bacon and Pig placement with smooth, themed visual transitions | Should |
| F12 | The system must animate the winning line highlight | Should |
| F13 | The system must provide a "New Game" option that resets scores and returns to mode selection | Should |
| F14 | When hovering over an empty cell, a ghost/silhouette of the current player's marker (bacon or pig) must appear at ~30% opacity as a placement preview. The preview disappears on mouse-out. Not applicable on touch devices (no hover). | Must |
| F15 | Victory confetti must be context-aware: when any player wins, bacon strips (🥓) rain down as celebration. When the human player loses to the computer specifically, tiny axes (🪓) rain down instead. No confetti on draws. Confetti lasts ~2-3 seconds and does not block gameplay controls. | Should |
| F16 | Smooth animated transitions (slide or fade, 300-400ms) must occur between the welcome/mode-selection screen and the game board screen, replacing instant show/hide | Should |
| F17 | A session stats dashboard accessible via a "📊 Stats" button on the game screen must display: total games played, win percentage for each player (Bacon %, Pig %), fastest win (fewest moves, minimum 5), and longest game (most moves, maximum 9). Shown as a slide-out panel or modal. Resets when "New Game" is clicked. | Should |
| F18 | If the user clicks on the barn in the farm background 5 times, a hidden animation triggers — a pig character does a dance animation on screen for ~3 seconds, then fades away. No UI hint; pure discovery easter egg. | Could |
| F19 | Before each round (on Start Game and Play Again), an animated pig-themed coin flip determines which player goes first. The coin shows a pig face (🐷) on one side and bacon (🥓) on the other, spins for ~1-1.5 seconds, then reveals the result with a brief message ("Bacon goes first!" or "Pig goes first!"). In vs Computer mode, if Pig goes first, the computer takes the first move automatically. | Must |

---

## Visual Theme — Pigs & Bacon

| Element | Design |
|---------|--------|
| **X marker** | Two pieces of bacon crossed in an X pattern (SVG or styled graphic) |
| **O marker** | A pig icon (SVG or emoji-based pig graphic) |
| **Color palette** | Warm, playful tones complementing the farm/food theme (bacon reds/browns, pig pinks, farm greens/golds) |
| **Typography** | Fun, rounded font that fits the playful theme |
| **Victory messages** | Themed — e.g., "Bacon wins! 🥓", "Pig wins! 🐷", "It's a tie!" |
| **Board styling** | Stylized grid that fits the theme — could include wood-grain texture, farm-inspired borders |
| **Overall feel** | Playful, lighthearted, smile-inducing — the theme should make people grin |

---

## Non-Functional Requirements

| # | Category | Requirement |
|---|----------|-------------|
| NF1 | Performance | Page must load and be interactive in under 1 second on a modern browser |
| NF2 | Responsiveness | Layout must adapt cleanly to mobile (≥320px), tablet, and desktop viewports |
| NF3 | Accessibility | Game board cells must be keyboard-navigable and screen-reader-friendly (ARIA labels for Bacon, Pig, empty) |
| NF4 | Accessibility | Color is not the sole indicator of game state — symbols, text, and patterns must convey meaning |
| NF5 | Hosting | Static files only — no backend server required. Deployable to any static host or opened as a local file |
| NF6 | Browser Support | Must work in latest Chrome, Edge, Firefox, and Safari |
| NF7 | Bundle Size | Total application size should be under 200 KB — vanilla HTML/CSS/JS, no framework overhead |
| NF8 | Tech Stack | Vanilla HTML, CSS, and JavaScript only — no frameworks, no build tools, no npm dependencies |

---

## Out of Scope

- **Online multiplayer** — no networking, WebSockets, or matchmaking
- **User accounts / persistent profiles** — no login, no saved stats across sessions
- **Leaderboards** — no server-side score storage
- **Game variations** — no 4×4, 5×5, or custom board sizes (classic 3×3 only)
- **Monetization** — no ads, in-app purchases, or analytics tracking
- **Native mobile app** — web only, though responsive design makes it mobile-friendly
- **Sound effects / audio** — visual feedback only, no audio files

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| S1 | Two players can complete a full hot-seat game with correct win/draw detection | Manual walkthrough — all 8 win conditions + draw verified |
| S2 | AI opponent plays valid moves at both Easy and Hard difficulty | Manual test — Easy makes random valid moves; Hard never loses |
| S3 | Scoreboard accurately tracks results across multiple rounds | Play 5+ rounds, verify tally |
| S4 | Game is playable and visually polished on mobile (375px viewport) and desktop (1440px) | Visual inspection on both viewport sizes |
| S5 | All board cells are keyboard-accessible | Tab through all cells, place marks with Enter/Space |
| S6 | Game feels fun — bacon and pig theme is visible, animations are smooth, feedback is immediate | Subjective review by user |
| S7 | Bacon (X) and Pig (O) markers are clearly distinguishable and thematically on-point | Visual inspection — markers look like bacon and pigs |

---

## Open Questions

None — all questions resolved.

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-26 | 🔍 Business Analyst | Initial draft |
| 2026-03-26 | 🔍 Business Analyst | Resolved Q1-Q3: Vanilla HTML/CSS/JS, no audio, Pigs &amp; Bacon theme |
| 2026-03-26 | 🔍 Business Analyst | Added 5 creative features: cell hover preview, victory confetti, screen transitions, stats dashboard, easter egg |
| 2026-03-26 | 🔍 Business Analyst | Updated F15: context-aware confetti — bacon rain for wins, axe rain for losses vs computer |
| 2026-03-26 | 🔍 Business Analyst | Added F19: randomized coin flip for first player; updated F2 to reference coin flip |
