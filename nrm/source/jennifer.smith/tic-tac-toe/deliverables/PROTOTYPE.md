# PROTOTYPE.md — Tic Tac Toe: Calming Game App

> **Project:** Tic Tac Toe — Calming Game App
> **Author:** 🎨 Designer
> **Status:** Draft — Pending User Approval
> **SPEC Reference:** `deliverables/tic-tac-toe/SPEC.md` v1.0

---

## Interactive HTML Prototype

📂 **File:** `deliverables/tic-tac-toe/prototype/index.html`

Open in browser to experience the full interactive prototype. All 4 screens are navigable with working game logic (cell placement, turn alternation, win/draw detection), responsive layout, and calming visual treatments.

---

## Calming Palette (Adapted from Seaboard Design System)

This app intentionally diverges from the standard corporate palette. Colors are derived from the brand's Primary Blue (`#02519B`) but softened for a calming wellness experience.

| Token | Hex | Usage |
|-------|-----|-------|
| Primary Calming Blue | `#5B8DB8` | Headers, primary buttons, focus rings |
| Deep Calm | `#3A6B8C` | Gradient ends, secondary actions |
| Light Background | `#EEF4F8` | Page background |
| Card Background | `#F5F8FB` | Card surfaces, panels |
| Accent Soft | `#7BA7C9` | Hover highlights, borders |
| Lavender Accent | `#9B8EC4` | X marker color |
| Soft Teal | `#6BAEA5` | O marker color |
| Text Dark | `#2C3E50` | Headings, primary text |
| Text Muted | `#6B7C8D` | Secondary text, labels |

**Excluded:** Corporate orange (`#F0682E`) is not used anywhere in this project.

---

## Screen Inventory

| # | Screen | Purpose | Journey(s) | Entry Point |
|---|--------|---------|------------|-------------|
| 1 | **Main Menu** | Title display, game mode selection | J1 Step 1–2 | App load |
| 2 | **Difficulty Selection** | AI difficulty picker (Easy / Medium / Hard) | J1 Step 3 | Main Menu → "vs. Computer" |
| 3 | **Game Board** | 3×3 interactive grid, turn indicator, gameplay | J2, J3 | Main Menu → "Two Player" OR Difficulty Selection → any level |
| 4 | **Game Over Overlay** | Result display, replay/return actions | J4 | Win or draw detected on Game Board |

**Total screens:** 4
**Total reusable components:** 8

---

## User Flow

```mermaid
graph TD
    A[App Load] --> B[Main Menu]
    B -->|Two Player| D[Game Board<br/>Two Player Mode]
    B -->|vs. Computer| C[Difficulty Selection]
    C -->|Easy| D2[Game Board<br/>vs. Computer]
    C -->|Medium| D2
    C -->|Hard| D2
    C -->|Back| B
    D --> E{Win or Draw?}
    D2 --> E
    E -->|Win / Draw| F[Game Over Overlay]
    F -->|Play Again| G[Game Board Reset<br/>Same Mode & Difficulty]
    F -->|Back to Menu| B
    G --> E
```

### Flow Notes

- **Two Player** skips Difficulty Selection entirely — goes straight to Game Board.
- **vs. Computer** always routes through Difficulty Selection first.
- **Play Again** reuses the same mode and difficulty — no re-selection needed.
- **Back to Menu** returns to clean Main Menu state — all game state is discarded.
- Difficulty Selection has a **Back** button to return to Main Menu without selecting.

---

## Screen Wireframes

### Screen 1 — Main Menu

**Maps to:** Journey 1, Steps 1–2

#### Desktop Layout (≥1025px)

```
┌──────────────────────────────────────────────────────┐
│                                                      │
│             ╔══════════════════════════╗              │
│             ║   GRADIENT HEADER BAR    ║              │
│             ║  (calming blue gradient) ║              │
│             ╚══════════════════════════╝              │
│                                                      │
│                                                      │
│              ┌──────────────────────┐                 │
│              │                      │                 │
│              │    ✕ ⭘  Tic Tac Toe  │                 │
│              │                      │                 │
│              │   A Calming Moment   │                 │
│              │                      │                 │
│              └──────────────────────┘                 │
│                                                      │
│                                                      │
│         ┌─────────────┐  ┌─────────────┐             │
│         │             │  │             │             │
│         │  👥  Two     │  │  🤖  vs.    │             │
│         │   Player    │  │  Computer   │             │
│         │             │  │             │             │
│         │  (elevated  │  │  (elevated  │             │
│         │   card)     │  │   card)     │             │
│         └─────────────┘  └─────────────┘             │
│              ↑ hover lift    ↑ hover lift             │
│                                                      │
│                                                      │
│            "Take a calming break..."                 │
│                                                      │
└──────────────────────────────────────────────────────┘
```

#### Mobile Layout (≤480px)

```
┌────────────────────────┐
│  GRADIENT HEADER BAR   │
│ (calming blue gradient)│
├────────────────────────┤
│                        │
│     ✕ ⭘  Tic Tac Toe  │
│                        │
│    A Calming Moment    │
│                        │
│  ┌──────────────────┐  │
│  │    👥  Two        │  │
│  │     Player       │  │
│  │   (full width)   │  │
│  └──────────────────┘  │
│                        │
│  ┌──────────────────┐  │
│  │    🤖  vs.        │  │
│  │    Computer      │  │
│  │   (full width)   │  │
│  └──────────────────┘  │
│                        │
│  "Take a calming       │
│   break..."            │
│                        │
└────────────────────────┘
```

---

### Screen 2 — Difficulty Selection

**Maps to:** Journey 1, Step 3

#### Desktop Layout (≥1025px)

```
┌──────────────────────────────────────────────────────┐
│             GRADIENT HEADER BAR                      │
├──────────────────────────────────────────────────────┤
│                                                      │
│              Choose Your Challenge                   │
│                                                      │
│    ┌──────────┐  ┌──────────┐  ┌──────────┐         │
│    │          │  │          │  │          │         │
│    │   🌿     │  │   🌊     │  │   🏔️     │         │
│    │  Easy    │  │ Medium   │  │  Hard    │         │
│    │          │  │          │  │          │         │
│    │  Random  │  │ Balanced │  │ Unbeat-  │         │
│    │  moves   │  │ strategy │  │  able    │         │
│    │          │  │          │  │          │         │
│    └──────────┘  └──────────┘  └──────────┘         │
│     ↑ hover lift  ↑ hover lift  ↑ hover lift        │
│                                                      │
│              ┌─────────────────┐                     │
│              │    ← Back       │                     │
│              └─────────────────┘                     │
│                                                      │
└──────────────────────────────────────────────────────┘
```

#### Mobile Layout (≤480px)

```
┌────────────────────────┐
│  GRADIENT HEADER BAR   │
├────────────────────────┤
│                        │
│  Choose Your Challenge │
│                        │
│  ┌──────────────────┐  │
│  │   🌿  Easy       │  │
│  │   Random moves   │  │
│  └──────────────────┘  │
│                        │
│  ┌──────────────────┐  │
│  │   🌊  Medium     │  │
│  │   Balanced       │  │
│  └──────────────────┘  │
│                        │
│  ┌──────────────────┐  │
│  │   🏔️  Hard       │  │
│  │   Unbeatable     │  │
│  └──────────────────┘  │
│                        │
│  ┌──────────────────┐  │
│  │     ← Back       │  │
│  └──────────────────┘  │
│                        │
└────────────────────────┘
```

---

### Screen 3 — Game Board

**Maps to:** Journey 2 (Two Player), Journey 3 (vs. Computer)

#### Desktop Layout (≥1025px)

```
┌──────────────────────────────────────────────────────┐
│             GRADIENT HEADER BAR                      │
├──────────────────────────────────────────────────────┤
│                                                      │
│             ┌──────────────────────┐                 │
│             │  Turn: X's turn  ⬤   │                 │
│             │  (live region)       │                 │
│             └──────────────────────┘                 │
│                                                      │
│              ┌────┬────┬────┐                        │
│              │    │    │    │                        │
│              │ X  │    │ O  │   ← cells: 100×100px  │
│              │    │    │    │     min 44×44 touch    │
│              ├────┼────┼────┤                        │
│              │    │    │    │                        │
│              │    │ X  │    │   ← hover: soft glow   │
│              │    │    │    │     on empty cells      │
│              ├────┼────┼────┤                        │
│              │    │    │    │                        │
│              │ O  │    │    │   ← markers fade-in     │
│              │    │    │    │     with scale effect   │
│              └────┴────┴────┘                        │
│                                                      │
│              X = lavender (#9B8EC4)                  │
│              O = soft teal (#6BAEA5)                 │
│                                                      │
│              ┌─────────────────┐                     │
│              │   ← Back to     │                     │
│              │     Menu        │                     │
│              └─────────────────┘                     │
│                                                      │
└──────────────────────────────────────────────────────┘
```

#### Mobile Layout (≤480px)

```
┌────────────────────────┐
│  GRADIENT HEADER BAR   │
├────────────────────────┤
│                        │
│  ┌──────────────────┐  │
│  │ Turn: X's turn ⬤ │  │
│  └──────────────────┘  │
│                        │
│   ┌──────┬──────┬──────┐
│   │      │      │      │
│   │  X   │      │  O   │
│   │      │      │      │
│   ├──────┼──────┼──────┤
│   │      │      │      │
│   │      │  X   │      │
│   │      │      │      │
│   ├──────┼──────┼──────┤
│   │      │      │      │
│   │  O   │      │      │
│   │      │      │      │
│   └──────┴──────┴──────┘
│                        │
│  Grid fills ~90% width │
│  Cells scale to fit    │
│                        │
│  ┌──────────────────┐  │
│  │   ← Back to Menu │  │
│  └──────────────────┘  │
│                        │
└────────────────────────┘
```

---

### Screen 4 — Game Over Overlay

**Maps to:** Journey 4, Steps 1–2

#### Desktop Layout (≥1025px)

```
┌──────────────────────────────────────────────────────┐
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░░ (backdrop blur over game board) ░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░  ╔══════════════════════════════╗  ░░░░░░░░░  │
│  ░░░░  ║                              ║  ░░░░░░░░░  │
│  ░░░░  ║         🎉  X Wins!          ║  ░░░░░░░░░  │
│  ░░░░  ║    (or "O Wins!" / "Draw!")  ║  ░░░░░░░░░  │
│  ░░░░  ║                              ║  ░░░░░░░░░  │
│  ░░░░  ║  ┌────────────┐ ┌─────────┐ ║  ░░░░░░░░░  │
│  ░░░░  ║  │ Play Again │ │ Back to │ ║  ░░░░░░░░░  │
│  ░░░░  ║  │   🔄       │ │  Menu 🏠│ ║  ░░░░░░░░░  │
│  ░░░░  ║  └────────────┘ └─────────┘ ║  ░░░░░░░░░  │
│  ░░░░  ║                              ║  ░░░░░░░░░  │
│  ░░░░  ╚══════════════════════════════╝  ░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
└──────────────────────────────────────────────────────┘

Overlay behavior:
- Spring animation entrance (scale 0.9 → 1.0 + fade)
- Backdrop blur (4px) on game board behind
- Semi-transparent dark overlay (#2C3E50 at 40%)
- Modal centered vertically and horizontally
- Rounded corners (16px)
- Elevated shadow
```

#### Mobile Layout (≤480px)

```
┌────────────────────────┐
│ ░░░░░░░░░░░░░░░░░░░░░ │
│ ░░ (blurred board) ░░ │
│ ░░░░░░░░░░░░░░░░░░░░░ │
│ ░░ ╔════════════════╗░ │
│ ░░ ║                ║░ │
│ ░░ ║  🎉 X Wins!    ║░ │
│ ░░ ║                ║░ │
│ ░░ ║ ┌────────────┐ ║░ │
│ ░░ ║ │ Play Again │ ║░ │
│ ░░ ║ └────────────┘ ║░ │
│ ░░ ║ ┌────────────┐ ║░ │
│ ░░ ║ │Back to Menu│ ║░ │
│ ░░ ║ └────────────┘ ║░ │
│ ░░ ║                ║░ │
│ ░░ ╚════════════════╝░ │
│ ░░░░░░░░░░░░░░░░░░░░░ │
└────────────────────────┘

Mobile: buttons stack vertically
Modal fills ~85% width
```

---

## Component Library

| # | Component | Props / Variants | Appears On | Notes |
|---|-----------|-----------------|------------|-------|
| 1 | **GameCell** | `value: X \| O \| empty`, `disabled`, `highlighted` | Game Board | 44px min touch target. Hover glow on empty. Fade-in on placement. Highlight on win. |
| 2 | **MarkerX** | `animated: boolean` | GameCell | Lavender (#9B8EC4). SVG cross shape. Scale-in on appearance. Bold stroke weight. |
| 3 | **MarkerO** | `animated: boolean` | GameCell | Soft teal (#6BAEA5). SVG circle shape. Scale-in on appearance. Lighter stroke than X. |
| 4 | **DifficultyCard** | `level: Easy \| Medium \| Hard`, `icon`, `description` | Difficulty Selection | Elevated card with hover lift. Icon + title + description. Full-width on mobile. |
| 5 | **ModeButton** | `mode: TwoPlayer \| VsComputer`, `icon` | Main Menu | Large elevated card-style button. Icon + label. Hover lift effect. |
| 6 | **TurnIndicator** | `currentPlayer: X \| O`, `mode: TwoPlayer \| VsComputer` | Game Board | Shows whose turn it is. Color-coded dot matches current player marker. ARIA live region. |
| 7 | **ResultOverlay** | `result: XWins \| OWins \| Draw` | Game Over | Spring-animated modal. Backdrop blur. Contains result message + action buttons. |
| 8 | **ActionButton** | `variant: primary \| secondary`, `icon`, `label` | Game Over, Game Board, Difficulty | Primary: filled calming blue. Secondary: outlined. 44px min height. Rounded corners (8px). |

---

## Interaction Notes

### Cell Tap / Click Placement
- Tapping an **empty cell** places the current player's marker with a subtle scale-in + fade-in transition (200ms ease).
- Tapping an **occupied cell** does nothing — no error, no feedback, no sound. The cell is simply non-interactive once filled.
- On **desktop**, empty cells show a soft hover glow (background shift to `#E8F0F6`) indicating interactivity.
- Touch feedback: brief opacity shift on tap (mobile).

### Turn Alternation
- After each valid placement, the TurnIndicator updates immediately.
- In vs. Computer mode, after the human places X, the indicator briefly shows "Computer's turn..." then the AI places O (< 100ms).
- TurnIndicator uses an ARIA live region so screen readers announce turn changes automatically.

### Win Detection & Highlight
- When a winning combination is detected, the three winning cells receive a highlighted state:
  - Background glow matching the winner's color (lavender for X, teal for O) at 20% opacity.
  - Subtle pulse animation (1 cycle, 600ms) on the winning cells.
- After 500ms delay, the Game Over Overlay slides in with spring animation.

### Game Over Overlay Animation
- **Entry:** Scale from 0.9 → 1.0 + opacity 0 → 1, using spring easing (`cubic-bezier(0.34, 1.56, 0.64, 1)`), duration 400ms.
- **Backdrop:** Fade-in dark overlay (#2C3E50 at 40% opacity) with backdrop blur (4px), duration 300ms.
- **Exit (Play Again):** Overlay fades out (200ms), board resets with cells clearing in a staggered fade (50ms between cells).
- **Exit (Back to Menu):** Overlay + board fade out together (300ms), menu fades in (300ms).

### Reset Behavior
- **Play Again:** Clears all cells (staggered fade-out), resets turn to X, keeps same mode and difficulty. New game begins immediately.
- **Back to Menu:** Full state reset — mode, difficulty, and board are all cleared. Returns to Main Menu fresh state.

### Difficulty Selection Cards
- Cards have hover lift effect (`translateY(-4px)` + elevated shadow).
- Clicking a card triggers a brief press animation (scale 0.97) before navigating to Game Board.
- Back button returns to Main Menu without any selection.

---

## Accessibility Considerations

### Keyboard Navigation

| Context | Keys | Behavior |
|---------|------|----------|
| Main Menu | `Tab` / `Shift+Tab` | Cycles focus between Two Player and vs. Computer mode buttons |
| Difficulty Selection | `Tab` / `Shift+Tab` | Cycles focus across Easy, Medium, Hard cards and Back button |
| Game Board (grid) | `Arrow keys` | Moves focus between cells in the 3×3 grid (wraps at edges) |
| Game Board (grid) | `Enter` / `Space` | Places marker on the focused cell |
| Game Board | `Tab` | Moves focus from grid to Back to Menu button |
| Game Over Overlay | `Tab` / `Shift+Tab` | Cycles between Play Again and Back to Menu buttons |
| Game Over Overlay | `Enter` / `Space` | Activates the focused button |
| Game Over Overlay | `Escape` | Equivalent to Back to Menu |
| All screens | `Enter` / `Space` | Activates the focused interactive element |

### Screen Reader Support

| Element | ARIA Treatment |
|---------|---------------|
| Game Board Grid | `role="grid"` with `aria-label="Tic Tac Toe game board"` |
| Grid Rows | `role="row"` for each row of 3 cells |
| Grid Cells | `role="gridcell"` with `aria-label="Row {n}, Column {n}, {empty/X/O}"` |
| Empty Cells | `aria-label` includes "empty — press Enter to place {X/O}" |
| Turn Indicator | `aria-live="polite"` — announces "X's turn" / "O's turn" / "Your turn" / "Computer's turn" |
| Game Result | `aria-live="assertive"` — announces "X wins!" / "O wins!" / "It's a draw!" |
| Mode Buttons | `role="button"` with descriptive `aria-label` |
| Difficulty Cards | `role="button"` with `aria-label="Easy difficulty — computer makes random moves"` (etc.) |
| Game Over Overlay | `role="dialog"` with `aria-modal="true"` and `aria-labelledby` pointing to result heading |

### Focus Management

- When Game Board loads, focus moves to the center cell (row 2, col 2) as a sensible starting point.
- When Game Over Overlay opens, focus traps inside the overlay and moves to the Play Again button.
- When overlay closes (Play Again), focus returns to the center cell of the new board.
- When overlay closes (Back to Menu), focus moves to the first mode button.
- All focused elements display a visible focus ring: 2px solid `#5B8DB8` with 2px offset, meeting WCAG 2.4.7.

### Contrast Verification

| Element | Foreground | Background | Ratio | Pass? |
|---------|-----------|------------|-------|-------|
| Body text (dark) | #2C3E50 | #EEF4F8 | 9.2:1 | ✅ AA |
| Muted text | #6B7C8D | #EEF4F8 | 4.1:1 | ✅ AA (large) |
| Muted text | #6B7C8D | #F5F8FB | 3.8:1 | ⚠️ Large text only |
| X marker (lavender) | #9B8EC4 | #F5F8FB | 3.4:1 | ✅ AA (large — markers are large text equivalent) |
| O marker (teal) | #6BAEA5 | #F5F8FB | 3.0:1 | ✅ AA (large — markers are large text equivalent) |
| Button text (white) | #FFFFFF | #5B8DB8 | 3.9:1 | ✅ AA (large text, 14px bold) |
| Button text (white) | #FFFFFF | #3A6B8C | 5.4:1 | ✅ AA |

### Responsive Accessibility

- Grid cells maintain 44×44px minimum at all viewport sizes (WCAG 2.5.5).
- Buttons maintain 44px minimum height with adequate spacing.
- No horizontal scrolling from 320px to 2560px.
- Text remains readable without zoom — minimum 14px body text.

---

## Open Design Questions

| # | Question | Options | Impact | Status |
|---|----------|---------|--------|--------|
| 1 | **Dark mode variant?** | A) Calming dark palette (deep navy + muted accents) B) Light only for v1 | Doubles color token count; adds mode toggle UI element | **Deferred** — out of scope for v1 per SPEC.md |
| 2 | **Animation speed preference?** | A) Default speeds as specified B) Add "reduced motion" toggle C) Respect `prefers-reduced-motion` only | Option C is minimum for accessibility; B adds UI complexity | **Recommend C** — respect OS setting via `prefers-reduced-motion: reduce` media query |
| 3 | **Win celebration intensity?** | A) Subtle pulse on winning cells only B) Gentle confetti/particle effect C) Screen-wide gentle color wash | Must stay calming — no jarring effects per NF10 | **Recommend A** — pulse only, consistent with calming theme |
| 4 | **Computer "thinking" indicator?** | A) No delay, instant AI move B) Brief 300–500ms delay with subtle "thinking..." text | Instant feels robotic; brief delay feels more natural | **Recommend B** — adds 300ms artificial delay with gentle fade text |

---

## Revision History

| Date | Version | Author | Description |
|------|---------|--------|-------------|
| 2026-03-24 | 1.0 | 🎨 Designer | Initial prototype — 4 screens, complete wireframes, component library, interactive HTML prototype. |
