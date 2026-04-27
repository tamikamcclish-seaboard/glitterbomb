# Tic Tac Toe — Calming Game App

## Overview

Tic Tac Toe — Calming Game App is a lightweight, browser-based wellness tool designed to give employees a brief, calming mental break during their workday. The application presents the classic Tic Tac Toe game in a serene visual environment built on soft blues, muted teals, and gentle grays — intentionally distanced from high-energy corporate branding. Players can enjoy a quick two-player game on a shared device or challenge an AI opponent at three difficulty levels. There is no login, no score tracking, and no backend — just a quiet, self-contained moment of play that loads instantly as a static single-page application.

---

## Domain & Capability

| Level | Value |
|-------|-------|
| **Level 1 Domain** | Innovation & Digital Transformation |
| **Level 2 Capability** | Digital Prototyping (R&D) |

This project is classified as an R&D digital prototype exploring low-friction wellness tooling for the employee experience.

---

## Users & Personas

### Persona 1 — Office Employee (Desktop)

- **Name:** Alex
- **Role:** Corporate office worker (finance, HR, operations, etc.)
- **Context:** Sitting at a desktop or laptop during a standard workday. Takes short breaks between tasks.
- **Goal:** Open a calming game in the browser for a 2–3 minute mental reset, then return to work refreshed.
- **Device:** Desktop or laptop, mouse and keyboard input.

### Persona 2 — Mobile Employee

- **Name:** Jordan
- **Role:** Field support, plant coordinator, or any employee away from a desk.
- **Context:** On a phone or tablet during a break in a break room, waiting area, or between meetings.
- **Goal:** Tap through a quick game on a touch device without needing to install anything or create an account.
- **Device:** Smartphone or tablet, touch input.

### Persona 3 — Team Lead

- **Name:** Sam
- **Role:** Supervisor or team lead who encourages wellness breaks for their team.
- **Context:** Shares the app link in a Teams chat or displays it on a shared screen during a team break.
- **Goal:** Use the two-player mode to play a quick round with a colleague, fostering a brief moment of connection and relaxation.
- **Device:** Desktop, laptop, or tablet.

---

## User Journeys

### Journey 1 — Starting a New Game (Mode & Difficulty Selection)

| Step | Action | System Response |
|------|--------|-----------------|
| 1 | User opens the app URL in a browser. | App loads and displays the main menu screen with the game title and a calming visual theme. |
| 2 | User selects a game mode: **Two Player** or **vs. Computer**. | If Two Player is selected, proceed to Journey 2. If vs. Computer is selected, continue to Step 3. |
| 3 | User selects a difficulty level: **Easy**, **Medium**, or **Hard**. | App displays the game board with the current turn indicator showing "X goes first." |

### Journey 2 — Playing Two-Player (Local, Same Device)

| Step | Action | System Response |
|------|--------|-----------------|
| 1 | Player X taps/clicks an empty cell on the 3×3 grid. | An X marker appears in the cell with a subtle placement transition. Turn indicator updates to "O's turn." |
| 2 | Player O taps/clicks a different empty cell. | An O marker appears with a subtle placement transition. Turn indicator updates to "X's turn." |
| 3 | Players alternate turns. If a player taps an occupied cell, nothing happens. | Board continues to fill. Each valid move is placed immediately. |
| 4 | A player completes a row, column, or diagonal of their marker. | Game detects the win. The winning line is visually highlighted. A result message displays (e.g., "X wins!"). Proceed to Journey 4. |
| 4a | All nine cells are filled with no winner. | Game detects a draw. A result message displays ("It's a draw!"). Proceed to Journey 4. |

### Journey 3 — Playing vs. Computer (AI)

| Step | Action | System Response |
|------|--------|-----------------|
| 1 | Human player (X) taps/clicks an empty cell. | X marker appears with a subtle transition. Turn indicator updates to "Computer's turn." |
| 2 | — (automatic) | AI computes its move based on the selected difficulty and places an O marker. Turn indicator updates to "Your turn." |
| 3 | Steps 1–2 repeat until a win or draw is reached. | Board fills progressively. AI moves appear promptly (<100 ms). |
| 4 | Win or draw is detected. | Result message displays. Proceed to Journey 4. |

### Journey 4 — Game Over (Win / Draw / Play Again)

| Step | Action | System Response |
|------|--------|-----------------|
| 1 | The game result is displayed (win or draw). | A calming result overlay or message appears with the outcome. |
| 2 | User taps **Play Again**. | The board resets. A new game begins with the same mode and difficulty settings. |
| 2a | User taps **Back to Menu**. | App returns to the main menu (Journey 1, Step 1), allowing the user to choose a different mode or difficulty. |

---

## Functional Requirements

| ID | Requirement |
|----|-------------|
| **F1** | The app SHALL display a 3×3 game grid as the primary playing surface. |
| **F2** | The app SHALL use **X** and **O** as the two player markers, each styled with distinct visual treatments (different colors, shapes, or weights) so they are immediately distinguishable. |
| **F3** | The app SHALL alternate turns between X and O, with X always taking the first move. |
| **F4** | The app SHALL prevent a player from placing a marker on an already-occupied cell. Tapping/clicking an occupied cell SHALL have no effect. |
| **F5** | The app SHALL detect a win when any player completes three of their markers in a horizontal row, vertical column, or diagonal. |
| **F6** | The app SHALL detect a draw when all nine cells are occupied and no player has achieved a winning combination. |
| **F7** | The app SHALL display a **mode selection screen** (main menu) on launch, offering two options: **Two Player** and **vs. Computer**. |
| **F8** | When the user selects **vs. Computer**, the app SHALL display a **difficulty selection** step with three options: **Easy**, **Medium**, and **Hard**. |
| **F9** | **AI — Easy:** The computer opponent SHALL select a random valid (unoccupied) cell for each move. |
| **F10** | **AI — Medium:** The computer opponent SHALL use a strategic move 70% of the time (blocking opponent wins, taking winning moves, or choosing center/corners) and a random valid move 30% of the time. |
| **F11** | **AI — Hard:** The computer opponent SHALL use the minimax algorithm to play optimally, making it unbeatable. The best possible outcome for the human player against Hard AI is a draw. |
| **F12** | The app SHALL display a **current turn indicator** that clearly shows whose turn it is (e.g., "X's turn" or "Your turn" / "Computer's turn"). |
| **F13** | Upon game completion, the app SHALL display a **game result message** indicating the winner ("X wins!" / "O wins!") or a draw ("It's a draw!"). |
| **F14** | Upon game completion, the app SHALL display a **Play Again** button that resets the board and starts a new game with the same mode and difficulty. |
| **F15** | Upon game completion, the app SHALL display a **Back to Menu** button that navigates the user back to the main mode selection screen. |
| **F16** | The game grid SHALL use **responsive sizing** that adapts to the viewport — large and comfortable on desktop, appropriately scaled on tablets and phones. |
| **F17** | The app SHALL apply a **calming visual theme** using soft blues (derived from #02519B), muted teals, gentle grays, and lavender accents. Corporate orange SHALL NOT be used. |
| **F18** | The app SHALL display **subtle hover states** on empty cells (desktop) to indicate interactivity, using a gentle color shift or soft glow consistent with the calming palette. |
| **F19** | The app SHALL use **smooth CSS transitions** for marker placement, providing a gentle fade-in or scale-in effect when X or O appears on the board. |
| **F20** | The winning combination (row, column, or diagonal) SHALL be **visually highlighted** upon win detection — using a subtle line, glow, or color change. |

---

## Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| **NF1** | Performance | The app SHALL load and become interactive in under **1 second** on a standard broadband connection. |
| **NF2** | Performance | AI move computation (all difficulty levels) SHALL complete in under **100 milliseconds**, ensuring the game feels instantaneous. |
| **NF3** | Accessibility | The app SHALL conform to **WCAG 2.1 Level AA** standards. |
| **NF4** | Accessibility | All interactive elements (cells, buttons) SHALL be fully operable via **keyboard navigation** (Tab, Enter, arrow keys). |
| **NF5** | Accessibility | The game board and all status messages SHALL be compatible with **screen readers**, using appropriate ARIA roles, labels, and live regions for turn/result announcements. |
| **NF6** | Accessibility | All interactive elements SHALL display visible **focus indicators** that meet WCAG contrast requirements. |
| **NF7** | Accessibility | All text and UI elements SHALL meet minimum **contrast ratios** (4.5:1 for normal text, 3:1 for large text) against their backgrounds. |
| **NF8** | Responsiveness | The app SHALL render correctly on viewports from **320px** (small phone) to **2560px** (ultrawide monitor) without horizontal scrolling or layout breakage. |
| **NF9** | Authentication | The app SHALL require **no authentication**. It is fully anonymous with no login, no user accounts, and no personal data collection. |
| **NF10** | UX — Calming | The app SHALL NOT use jarring colors, rapid animations, flashing elements, or aggressive visual feedback. All transitions and interactions must feel gentle and unhurried. |
| **NF11** | Touch | All tap targets (grid cells, buttons) SHALL be at least **44×44 CSS pixels** to ensure comfortable touch interaction per WCAG 2.5.5. |
| **NF12** | Deployment | The app SHALL be deployable as a **static SPA** (HTML, CSS, JS bundle) with no server-side runtime or backend dependency. |
| **NF13** | Browser Support | The app SHALL function correctly on the latest stable versions of Chrome, Edge, Firefox, and Safari (desktop and mobile). |

---

## Out of Scope

The following items are explicitly **not** included in this project:

- **Online multiplayer** — No networked play; two-player mode is local/same-device only.
- **Chat or messaging** — No in-app communication features.
- **User accounts or profiles** — No registration, login, or identity management.
- **Monetization** — No ads, in-app purchases, or premium features.
- **Backend / API** — No server-side logic, no API layer, no cloud functions.
- **Database or persistence** — No score tracking, game history, leaderboards, or statistics.
- **Audio / Sound effects** — No sounds, music, or audio feedback of any kind. The app is silent.
- **Game history / Statistics** — No record of previous games; each game is standalone.

---

## Success Criteria

| # | Criterion | Measurement |
|---|-----------|-------------|
| 1 | All four user journeys (menu → mode select → play → game over) function correctly end-to-end. | Manual walkthrough of each journey completes without errors. |
| 2 | Two-player mode correctly alternates turns and detects win/draw. | Play through at least 5 games covering wins (row, column, diagonal) and draws. |
| 3 | AI Easy makes only random valid moves with no discernible strategy. | Observe 10+ games; AI places on random open cells. |
| 4 | AI Medium plays strategically ~70% of moves and randomly ~30%. | Observe 20+ games; AI blocks wins and takes obvious wins most of the time but occasionally makes suboptimal moves. |
| 5 | AI Hard is unbeatable. | Play 20+ games against Hard AI; human player never wins (only draws or losses). |
| 6 | App is responsive across three form factors: phone (≤480px), tablet (481–1024px), desktop (≥1025px). | Visual inspection and interaction testing on each viewport size. |
| 7 | Accessibility audit passes WCAG 2.1 AA. | Automated audit (axe / Lighthouse) reports zero critical or serious violations. Keyboard-only navigation is verified. Screen reader announces turns and results. |
| 8 | App loads in under 1 second on broadband. | Lighthouse performance score ≥ 90; First Contentful Paint < 1s. |
| 9 | App deploys as a static SPA with no backend. | Successful deployment to a static hosting target (e.g., Azure Static Web Apps, GitHub Pages, or equivalent) with no server runtime. |
| 10 | Visual theme is calming — soft blues, teals, grays, lavender — with no corporate orange. | Design review confirms palette adherence. |

---

## Open Questions

| # | Question | Status | Notes |
|---|----------|--------|-------|
| 1 | Should a dark mode variant be offered? | **Deferred** | Not required for initial release. Could be added as a future enhancement. |
| 2 | Should session-level score tracking (win/loss/draw count) be added? | **Deferred** | Explicitly out of scope for v1. Could be added later without backend changes (in-memory or localStorage). |
| 3 | Should the app be deployed to Azure Static Web Apps or another static host? | **Open** | Hosting target to be confirmed during the Classify/Plan phase. No impact on spec. |

No critical open questions remain. All core requirements have been confirmed.

---

## Revision History

| Date | Version | Author | Description |
|------|---------|--------|-------------|
| 2026-03-24 | 1.0 | 🔍 Business Analyst | Initial draft — complete specification based on confirmed requirements. |
