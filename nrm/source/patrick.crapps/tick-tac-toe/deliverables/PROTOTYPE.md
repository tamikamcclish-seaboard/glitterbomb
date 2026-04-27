# Tic-Tac-Toe — Prototype

> **Status:** Draft
> **Author:** ⚡ Developer (standing in for 🎨 Designer)
> **Date:** 2026-03-31
> **Spec:** [SPEC.md](./SPEC.md)

---

## Interactive HTML Prototype

| Artifact | Path | Description |
|----------|------|-------------|
| Game Prototype | [`prototype/index.html`](./prototype/index.html) | Self-contained HTML/CSS/JS prototype — open in any browser |

**How to view:** Double-click `prototype/index.html` or run `Start-Process prototype/index.html` from PowerShell.

---

## Screen Inventory

| # | Screen | Route | Description |
|---|--------|-------|-------------|
| S1 | Game Board | `/` (single page) | 3×3 grid, turn indicator, score cards, action buttons — the entire app in one view |

This is a single-screen application. All states (playing, win, draw, new game) are expressed through dynamic content within the same view.

---

## User Flow

```
┌─────────────┐
│  App Loads   │
│  (S1: Game   │
│   Board)     │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  Players     │◄──────────────────────┐
│  Alternate   │                       │
│  Turns       │                       │
└──────┬──────┘                       │
       │                               │
       ▼                               │
┌─────────────┐    No winner,         │
│  Check for   │    cells remain       │
│  Win/Draw    │───────────────────────┘
└──────┬──────┘
       │ Win or Draw
       ▼
┌─────────────┐
│  Show Result │
│  Update      │
│  Scores      │
└──────┬──────┘
       │
       ├───── "New Game" ──► Clear board, keep scores ──► Back to Turns
       │
       └───── "Reset Scores" ──► Zero scores, clear board ──► Back to Turns
```

---

## Wireframes

### Desktop (≥ 601px)

```
┌──────────────────────────────────────────────────┐
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │
│  ▓          Tic-Tac-Toe                      ▓  │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓  │
│                                                  │
│               ○ X's Turn                         │
│                                                  │
│            ┌───────┬───────┬───────┐             │
│            │       │       │       │             │
│            │   X   │   O   │       │             │
│            │       │       │       │             │
│            ├───────┼───────┼───────┤             │
│            │       │       │       │             │
│            │       │   X   │       │             │
│            │       │       │       │             │
│            ├───────┼───────┼───────┤             │
│            │       │       │       │             │
│            │   O   │       │       │             │
│            │       │       │       │             │
│            └───────┴───────┴───────┘             │
│                                                  │
│       ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│       │ ▌X Wins  │ │ ▌O Wins  │ │ ▌Draws   │    │
│       │    3     │ │    1     │ │    2     │    │
│       └──────────┘ └──────────┘ └──────────┘    │
│                                                  │
│         [ New Game ]    [ Reset Scores ]         │
│                                                  │
└──────────────────────────────────────────────────┘
```

### Mobile (≤ 600px)

```
┌──────────────────────┐
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ ▓  Tic-Tac-Toe     ▓ │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│                      │
│      ○ X's Turn      │
│                      │
│   ┌─────┬─────┬─────┐│
│   │  X  │  O  │     ││
│   ├─────┼─────┼─────┤│
│   │     │  X  │     ││
│   ├─────┼─────┼─────┤│
│   │  O  │     │     ││
│   └─────┴─────┴─────┘│
│                      │
│   ┌──────────────┐   │
│   │ ▌X Wins: 3   │   │
│   └──────────────┘   │
│   ┌──────────────┐   │
│   │ ▌O Wins: 1   │   │
│   └──────────────┘   │
│   ┌──────────────┐   │
│   │ ▌Draws:  2   │   │
│   └──────────────┘   │
│                      │
│   [ New Game       ] │
│   [ Reset Scores   ] │
│                      │
└──────────────────────┘
```

---

## Component Library

| # | Component | Description | States |
|---|-----------|-------------|--------|
| C1 | **GameBoard** | 3×3 CSS Grid container holding 9 Cell components | Playing, Won, Draw |
| C2 | **Cell** | Individual grid cell; displays X, O, or empty | Empty (hoverable), Filled-X, Filled-O, Winning (pulsing glow) |
| C3 | **ScoreBoard** | Row of three score cards showing X wins, O wins, draws | Default, Updated (counter increments) |
| C4 | **StatusBar** | Text line below the header showing turn or result | X's Turn, O's Turn, X Wins!, O Wins!, Draw! |
| C5 | **ActionButtons** | Two buttons: "New Game" (primary filled) and "Reset Scores" (outlined) | Default, Hover, Active |

### Component Hierarchy

```
App
├── Header ("Tic-Tac-Toe")
├── StatusBar (C4)
├── GameBoard (C1)
│   └── Cell ×9 (C2)
├── ScoreBoard (C3)
│   ├── ScoreCard (X Wins)
│   ├── ScoreCard (O Wins)
│   └── ScoreCard (Draws)
└── ActionButtons (C5)
    ├── NewGameButton
    └── ResetScoresButton
```

---

## Interaction Notes

| # | Interaction | Trigger | Effect | Spec Ref |
|---|-------------|---------|--------|----------|
| I1 | Place mark | Click empty cell | Cell shows X or O with spring animation; turn switches | F3, F14 |
| I2 | Block occupied | Click filled cell | No effect — cell ignores the click | F4 |
| I3 | Block after game | Click any cell after win/draw | No effect — all cells disabled | F5 |
| I4 | Win detected | Third mark completes a line | Winning cells pulse with player color glow; status shows winner; score increments | F6, F7, F9, F10, F15 |
| I5 | Draw detected | 9th cell filled, no winner | Status shows "It's a Draw!"; draw counter increments | F8, F9, F10 |
| I6 | New game | Click "New Game" | Board clears, turn resets to X, scores unchanged | F12 |
| I7 | Reset scores | Click "Reset Scores" | Scores zero, board clears, turn resets to X | F13 |
| I8 | Cell hover | Mouse over empty cell | Subtle background tint (player color at 10% opacity) | — |

### Animation Specifications

| Animation | Duration | Easing | Effect |
|-----------|----------|--------|--------|
| Mark placement | 300ms | `cubic-bezier(0.34, 1.56, 0.64, 1)` (spring) | Scale from 0 → 1 with slight overshoot |
| Win highlight | 600ms infinite | ease-in-out | Pulsing box-shadow glow in player color |
| Button hover | 200ms | ease | Lift with enhanced shadow |
| Score update | 300ms | ease-out | Counter value scales up briefly |

---

## Accessibility Considerations

| # | Concern | Implementation |
|---|---------|----------------|
| A1 | Keyboard navigation | All cells are `<button>` elements, focusable via Tab, activated via Enter/Space |
| A2 | Screen reader labels | Each cell has `aria-label` e.g. "Row 1, Column 2, empty" or "Row 1, Column 2, X" |
| A3 | Game status announcement | Status bar uses `aria-live="polite"` so screen readers announce turn changes, wins, and draws |
| A4 | Color contrast | X (#02519B on white) = 5.9:1; O (#F0682E on white) = 3.1:1 — O text uses bold 900 weight for legibility |
| A5 | Motion preference | Animations respect `prefers-reduced-motion: reduce` — disables pulse and spring effects |
| A6 | Focus indicators | Visible focus ring on cells and buttons (2px solid with offset) |
| A7 | Semantic structure | Single `<main>` landmark, proper heading hierarchy (`<h1>` title, `<h2>` sections) |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-31 | ⚡ Developer | Initial prototype — single-screen game board with full interaction spec |
