# PROTOTYPE — Tic Tac Toe: Pigs & Bacon Edition

> **Status:** Pending Approval  
> **Author:** 🎨 Designer  
> **Date:** 2026-03-26  
> **Spec:** SPEC.md (Tic Tac Toe — Pigs & Bacon Edition)

---

## Screen Inventory

| # | Screen | Purpose | Journey |
|---|--------|---------|---------|
| S1 | Welcome / Mode Selection | Landing screen — user picks 2 Player or vs Computer (with difficulty) | J1.1, J2.1 |
| S2 | Game Board | 3×3 grid with turn indicator, scoreboard, themed markers | J1.3–J1.7, J2.2–J2.4 |
| S3 | Win State (overlay) | Winning line highlight + themed victory message | J1.8, J2.5 |
| S4 | Draw State (overlay) | Themed draw message | J1.9 |
| S5 | Play Again / New Game (inline) | Buttons below board — reset round or full reset | J3.1, J3.2 |

---

## User Flow

```
┌──────────────────┐
│  S1: Welcome /   │
│  Mode Selection   │
│                  │
│  [2 Player]      │
│  [vs Computer]   │
│    └─ Easy/Hard  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  S2: Game Board  │◄────────────────┐
│                  │                 │
│  Turn Indicator  │                 │
│  3×3 Grid        │                 │
│  Scoreboard      │                 │
└──┬──────────┬────┘                 │
   │          │                      │
   ▼          ▼                      │
┌────────┐ ┌────────┐               │
│S3: Win │ │S4: Draw│               │
│ State  │ │ State  │               │
└───┬────┘ └───┬────┘               │
    │          │                     │
    ▼          ▼                     │
┌──────────────────┐                 │
│  S5: End Actions │                 │
│                  │                 │
│  [Play Again]────┼─────────────────┘
│  [New Game]──────┼──► Back to S1
└──────────────────┘
```

---

## Wireframes

### S1 — Welcome / Mode Selection (Desktop)

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│              🐷 🥓                                    │
│                                                      │
│         TIC TAC TOE                                  │
│       Pigs & Bacon Edition                           │
│                                                      │
│     ┌────────────────────────┐                       │
│     │     🎮 2 PLAYER        │                       │
│     └────────────────────────┘                       │
│                                                      │
│     ┌────────────────────────┐                       │
│     │   🤖 VS COMPUTER       │                       │
│     └────────────────────────┘                       │
│                                                      │
│     ┌─ Difficulty (shown if vs Computer) ──────┐     │
│     │  ( ) Easy    ( ) Hard                    │     │
│     └──────────────────────────────────────────┘     │
│                                                      │
│     ┌────────────────────────┐                       │
│     │       START GAME       │                       │
│     └────────────────────────┘                       │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### S1 — Welcome / Mode Selection (Mobile 375px)

```
┌───────────────────────┐
│                       │
│       🐷 🥓           │
│                       │
│     TIC TAC TOE       │
│  Pigs & Bacon Edition │
│                       │
│  ┌─────────────────┐  │
│  │  🎮 2 PLAYER    │  │
│  └─────────────────┘  │
│                       │
│  ┌─────────────────┐  │
│  │ 🤖 VS COMPUTER  │  │
│  └─────────────────┘  │
│                       │
│  ┌─ Difficulty ─────┐ │
│  │ (•) Easy         │ │
│  │ ( ) Hard         │ │
│  └──────────────────┘ │
│                       │
│  ┌─────────────────┐  │
│  │   START GAME    │  │
│  └─────────────────┘  │
│                       │
└───────────────────────┘
```

### S2 — Game Board (Desktop)

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│            🥓 Bacon's Turn                           │
│                                                      │
│     ┌──────────┬──────────┬──────────┐               │
│     │          │          │          │               │
│     │   🥓     │          │   🐷     │               │
│     │  (bacon) │ (empty)  │  (pig)   │               │
│     ├──────────┼──────────┼──────────┤               │
│     │          │          │          │               │
│     │          │   🐷     │          │               │
│     │ (empty)  │  (pig)   │ (empty)  │               │
│     ├──────────┼──────────┼──────────┤               │
│     │          │          │          │               │
│     │   🥓     │          │          │               │
│     │  (bacon) │ (empty)  │ (empty)  │               │
│     └──────────┴──────────┴──────────┘               │
│                                                      │
│           ┌──────────────────────┐                   │
│           │  SCOREBOARD          │                   │
│           │  🥓 Bacon: 2         │                   │
│           │  🐷 Pig:   1         │                   │
│           │  🤝 Draws: 0         │                   │
│           └──────────────────────┘                   │
│                                                      │
│     [Play Again]          [New Game]                 │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### S2 — Game Board (Mobile 375px)

```
┌───────────────────────┐
│                       │
│    🥓 Bacon's Turn    │
│                       │
│  ┌──────┬──────┬────┐ │
│  │  🥓  │      │ 🐷 │ │
│  ├──────┼──────┼────┤ │
│  │      │  🐷  │    │ │
│  ├──────┼──────┼────┤ │
│  │  🥓  │      │    │ │
│  └──────┴──────┴────┘ │
│                       │
│  ┌─────────────────┐  │
│  │ 🥓 2  🐷 1  🤝 0│  │
│  └─────────────────┘  │
│                       │
│  [Play Again][New Game│
│                       │
└───────────────────────┘
```

### S3 — Win State (Overlay on Game Board)

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│  ╔══════════════════════════════════════════╗         │
│  ║                                          ║         │
│  ║          🥓 BACON WINS! 🥓               ║         │
│  ║                                          ║         │
│  ║     The sizzle was too strong!           ║         │
│  ║                                          ║         │
│  ║     [Play Again]    [New Game]           ║         │
│  ║                                          ║         │
│  ╚══════════════════════════════════════════╝         │
│                                                      │
│  (Game board visible behind with winning              │
│   line glowing/pulsing)                              │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### S4 — Draw State (Overlay on Game Board)

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│  ╔══════════════════════════════════════════╗         │
│  ║                                          ║         │
│  ║           🤝 IT'S A TIE! 🤝             ║         │
│  ║                                          ║         │
│  ║     Neither pig nor bacon prevails!      ║         │
│  ║                                          ║         │
│  ║     [Play Again]    [New Game]           ║         │
│  ║                                          ║         │
│  ╚══════════════════════════════════════════╝         │
│                                                      │
└──────────────────────────────────────────────────────┘
```

---

## Component Library

| Component | Reuse | Description |
|-----------|-------|-------------|
| **BaconMarker** | Game Board cells | Inline SVG — two crossed bacon strips (wavy edges, red/brown) |
| **PigMarker** | Game Board cells | Inline SVG — round pink pig face with snout, ears, eyes |
| **GameCell** | 9× on Game Board | Clickable/tappable cell, shows marker or empty state, hover effect |
| **TurnIndicator** | Game Board header | Shows current player icon + "Player's Turn" text |
| **Scoreboard** | Below board | Tracks Bacon wins, Pig wins, Draws per session |
| **ModeButton** | Welcome screen | Large, themed button for mode selection |
| **DifficultyPicker** | Welcome screen | Radio group for Easy/Hard (conditionally shown) |
| **ActionButton** | End of round | "Play Again" and "New Game" styled buttons |
| **ResultOverlay** | Win/Draw states | Semi-transparent overlay with result message + action buttons |
| **GameTitle** | Welcome + Board header | "Tic Tac Toe — Pigs & Bacon Edition" logo/title |

---

## Interaction Notes

| Interaction | Behavior |
|-------------|----------|
| **Cell click/tap** | If cell is empty and game is active, place current player's marker with pop/scale animation (200ms ease-out). Switch turn. |
| **Cell hover** | Subtle background tint + scale(1.05) on desktop. Touch devices — no hover, active state only. |
| **Win detection** | After each move, check 8 win conditions. If found, highlight winning 3 cells with glow/pulse animation. Show result overlay with bounce-in. |
| **Draw detection** | If all 9 cells filled with no winner, show draw overlay. |
| **Play Again** | Clear board state, keep scores, keep current mode. Alternate who goes first (optional — Bacon always first is simpler). |
| **New Game** | Full reset — clear board, clear scores, return to Welcome/Mode Selection screen. |
| **vs Computer turn** | After human places marker, 400ms delay, then computer places marker. Prevents jarring instant response. |
| **Difficulty toggle** | Only visible when "vs Computer" mode is selected. Defaults to Easy. |
| **Keyboard nav** | Tab moves focus through cells (left-to-right, top-to-bottom). Enter/Space places marker. Focus ring visible. |

---

## Accessibility Considerations

| Area | Requirement | Implementation |
|------|-------------|----------------|
| **Keyboard** | All cells navigable via Tab, markers placed via Enter/Space | `tabindex="0"` on each cell, keydown handler |
| **Screen reader** | Cell state announced | `aria-label` = "Row 1 Column 1, empty" / "Row 1 Column 1, bacon" / "Row 1 Column 1, pig" |
| **Focus indicator** | Visible focus ring on all interactive elements | 3px solid outline in contrasting color, `outline-offset: 2px` |
| **Color independence** | Marker identity not color-dependent | Bacon and Pig are distinct shapes (crossed strips vs. round face), not just different colors |
| **Turn announcement** | Screen reader knows whose turn it is | `aria-live="polite"` on turn indicator |
| **Result announcement** | Screen reader knows game outcome | `aria-live="assertive"` on result overlay |
| **Touch targets** | Minimum 44×44px tap targets | Cells are at minimum 80×80px on mobile |
| **Reduced motion** | Respect `prefers-reduced-motion` | Disable animations when user prefers reduced motion |
| **Contrast** | Text meets WCAG AA 4.5:1 ratio | Dark text on light backgrounds, verified ratios |

---

## Color Palette (Farm Theme)

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg-cream` | `#FFF8F0` | Page background |
| `--bg-parchment` | `#F5E6D3` | Card/container backgrounds |
| `--board-wood` | `#8B6914` | Board grid lines (wood tone) |
| `--board-wood-dark` | `#6B4E12` | Board border, depth |
| `--bacon-red` | `#C0392B` | Bacon marker primary, accent |
| `--bacon-light` | `#E74C3C` | Bacon marker streaks |
| `--bacon-fat` | `#F5CBA7` | Bacon fat streaks |
| `--pig-pink` | `#F8BBD0` | Pig marker face |
| `--pig-dark` | `#E91E63` | Pig marker details (snout, ears) |
| `--text-dark` | `#3E2723` | Primary text (dark brown) |
| `--text-warm` | `#5D4037` | Secondary text |
| `--gold-accent` | `#F9A825` | Highlight, hover states |
| `--green-farm` | `#4CAF50` | Start button, success accents |
| `--win-glow` | `#FFD700` | Winning line glow |

---

## Typography

| Element | Font | Weight | Size (desktop / mobile) |
|---------|------|--------|------------------------|
| Game title | Fredoka One | 400 | 48px / 32px |
| Turn indicator | Fredoka One | 400 | 24px / 18px |
| Buttons | Fredoka One | 400 | 20px / 16px |
| Scoreboard | Fredoka One | 400 | 18px / 14px |
| Result message | Fredoka One | 400 | 36px / 28px |
| Sub-message | Fredoka One | 400 | 18px / 14px |

---

## Open Design Questions

| # | Question | Impact |
|---|----------|--------|
| Q1 | Should the starting player alternate each round, or should Bacon always go first? | Minor UX — alternating feels fairer but adds complexity. Recommended: Bacon always first for simplicity. |
| Q2 | Should the computer player use a pig emoji in the turn indicator, or a robot + pig combo (🤖🐷)? | Visual clarity — signals it's AI's turn. Recommended: 🤖 for computer indicator, 🐷 for human Pig player. |
| Q3 | Should there be a subtle background pattern (e.g., farm/checkerboard) or solid cream? | Aesthetic only — pattern adds character but may distract on small screens. Recommended: Solid cream with subtle warmth. |

---

## Revision History

| Date | Author | Change |
|------|--------|--------|
| 2026-03-26 | 🎨 Designer | Initial prototype — all screens, interactions, components, HTML prototype |
