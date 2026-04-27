# PROTOTYPE — Tic Tac Toe 3D AI Game

> **Status:** Draft
> **Author:** 🎨 Designer
> **Date:** 2026-03-31
> **SPEC:** `deliverables/tic-tac-toe/SPEC.md`

---

## Screen Inventory

This is a **single-screen application** with multiple visual states. No page navigation.

| # | State | Description | Journey Ref |
|---|-------|-------------|-------------|
| 1 | Game Ready | Empty board, scoreboard 0-0-0, empty AI panel, difficulty selector | UJ1, UJ2 |
| 2 | Mid-Game | Pieces placed, AI panel shows last move's reasoning | UJ1, UJ4 |
| 3 | AI Thinking | AI panel shows "Thinking..." with animated indicator | UJ4 |
| 4 | Win State | Winning line highlighted, celebration overlay, scoreboard updated | UJ1 |
| 5 | Draw State | Board full, draw feedback overlay, scoreboard updated | UJ1 |

---

## User Flow

```
┌──────────────┐
│  App Launch   │
│  (Game Ready) │
└──────┬───────┘
       │
       ▼
┌──────────────────┐     ┌─────────────────┐
│  Player clicks    │────▶│  AI Thinking     │
│  empty cell (X)   │     │  (~500ms delay)  │
└──────────────────┘     └────────┬────────┘
       ▲                          │
       │                          ▼
       │                 ┌─────────────────┐
       │                 │  AI places O     │
       │                 │  Logic panel     │
       │                 │  shows reasoning │
       │                 └────────┬────────┘
       │                          │
       │              ┌───────────┼───────────┐
       │              ▼           ▼           ▼
       │      ┌────────────┐ ┌─────────┐ ┌───────────┐
       │      │ Mid-Game   │ │ Win     │ │ Draw      │
       │      │ (continue) │ │ State   │ │ State     │
       │      └─────┬──────┘ └────┬────┘ └─────┬─────┘
       │            │             │             │
       └────────────┘             ▼             ▼
                           ┌─────────────────────┐
                           │  Celebration/Draw    │
                           │  Overlay             │
                           └──────────┬──────────┘
                                      │
                                      ▼
                           ┌─────────────────────┐
                           │  Auto-reset or       │
                           │  Reset Game button   │
                           └─────────────────────┘

Side actions (available at any time):
  [Difficulty Selector] ──▶ Changes AI behavior, resets current game
  [Reset Game]          ──▶ Clears board, preserves scores
  [Reset Scores]        ──▶ Zeros scoreboard + localStorage
```

---

## Wireframes

### Desktop Layout (≥1366px)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│   🎮  TIC TAC TOE  ·  3D AI GAME                                       │
│                                                                          │
│   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐               │
│   │  ✕  PLAYER   │   │  ○  COMPUTER │   │  ═  DRAWS    │               │
│   │     ██ 3 ██  │   │     ██ 1 ██  │   │     ██ 0 ██  │               │
│   └──────────────┘   └──────────────┘   └──────────────┘               │
│                                                                          │
├──────────────────────────────────────────┬───────────────────────────────┤
│                                          │                               │
│              GAME BOARD                  │    AI LOGIC PANEL             │
│           (~60% width)                   │      (~35% width)            │
│                                          │                               │
│     ┌─────────┬─────────┬─────────┐     │  ┌───────────────────────┐   │
│     │         │         │         │     │  │ Difficulty:           │   │
│     │    X    │         │    O    │     │  │ [Easy] [Med] [HARD]   │   │
│     │         │         │         │     │  └───────────────────────┘   │
│     ├─────────┼─────────┼─────────┤     │                               │
│     │         │         │         │     │  Move #3 — AI Turn            │
│     │         │    X    │         │     │  ┌───────────────────────┐   │
│     │         │         │         │     │  │ > Checking win...     │   │
│     ├─────────┼─────────┼─────────┤     │  │ > No winning move    │   │
│     │         │         │         │     │  │ > Blocking player...  │   │
│     │    O    │         │         │     │  │ > Block at (1,2)     │   │
│     │         │         │         │     │  └───────────────────────┘   │
│     └─────────┴─────────┴─────────┘     │                               │
│                                          │  Move #1 — AI Turn            │
│                                          │  ┌───────────────────────┐   │
│                                          │  │ > Choosing center     │   │
│                                          │  └───────────────────────┘   │
│                                          │                               │
├──────────────────────────────────────────┴───────────────────────────────┤
│                                                                          │
│   [ 🔄 Reset Game ]              [ 🗑️ Reset Scores ]                    │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

### Tablet / Narrow Desktop Layout (768px – 1365px)

```
┌────────────────────────────────────────┐
│                                        │
│  🎮  TIC TAC TOE  ·  3D AI GAME      │
│                                        │
│  ┌──────────┐ ┌──────────┐ ┌────────┐ │
│  │ ✕ PLR: 3 │ │ ○ CPU: 1 │ │ ═ D: 0 │ │
│  └──────────┘ └──────────┘ └────────┘ │
│                                        │
│  Difficulty: [Easy] [Med] [HARD]       │
│                                        │
├────────────────────────────────────────┤
│                                        │
│       ┌───────┬───────┬───────┐       │
│       │   X   │       │   O   │       │
│       ├───────┼───────┼───────┤       │
│       │       │   X   │       │       │
│       ├───────┼───────┼───────┤       │
│       │   O   │       │       │       │
│       └───────┴───────┴───────┘       │
│                                        │
├────────────────────────────────────────┤
│  AI LOGIC PANEL (full width below)     │
│  ┌──────────────────────────────────┐ │
│  │ Move #3 — AI Turn               │ │
│  │ > Checking win... No            │ │
│  │ > Blocking player at (1,2)      │ │
│  ├──────────────────────────────────┤ │
│  │ Move #1 — AI Turn               │ │
│  │ > Choosing center               │ │
│  └──────────────────────────────────┘ │
│                                        │
│  [🔄 Reset Game]  [🗑️ Reset Scores]   │
│                                        │
└────────────────────────────────────────┘
```

---

## Win State Overlay

```
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  ░░░░░░░░░░░░░░░ BACKDROP BLUR ░░░░░░░░░░░░░░░░░░          │
│                                                              │
│          ┌──────────────────────────────────┐                │
│          │                                  │                │
│          │    ✨  ✦  YOU WIN!  ✦  ✨        │                │
│          │                                  │                │
│          │    Score updated: 4 - 1 - 0      │                │
│          │                                  │                │
│          │    ┌────────────────────────┐    │                │
│          │    │    🎉 PLAY AGAIN 🎉    │    │                │
│          │    └────────────────────────┘    │                │
│          │                                  │                │
│          └──────────────────────────────────┘                │
│                                                              │
│  ✦   ·   ✧   ·   ✦   ·   ✧   (particles)   ·   ✦   ·     │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## Draw State Overlay

```
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│  ░░░░░░░░░░░░░░░ BACKDROP BLUR ░░░░░░░░░░░░░░░░░░          │
│                                                              │
│          ┌──────────────────────────────────┐                │
│          │                                  │                │
│          │    ═  IT'S A DRAW  ═             │                │
│          │                                  │                │
│          │    Score updated: 3 - 1 - 1      │                │
│          │                                  │                │
│          │    ┌────────────────────────┐    │                │
│          │    │      PLAY AGAIN        │    │                │
│          │    └────────────────────────┘    │                │
│          │                                  │                │
│          └──────────────────────────────────┘                │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## Component Library

| # | Component | Description | States |
|---|-----------|-------------|--------|
| 1 | **ScoreCard** | Individual score display — icon + label + count. Glowing neon border, dark card background. | Default, Updated (pulse glow animation on score change) |
| 2 | **GameBoard** | 3×3 grid container. 2D stylized in prototype, Three.js in production. Neon grid lines. | Empty, In-play, Game-over (winning line highlighted) |
| 3 | **GameCell** | Single cell in the 3×3 grid. Shows empty, X (cyan), or O (orange). | Empty (hover glow), X-placed (cyan neon), O-placed (orange neon), Winning (pulsing highlight), Disabled (game over) |
| 4 | **AILogPanel** | Right-side scrollable panel. Dark semi-transparent card with glow border. | Empty, Populated, Scrollable |
| 5 | **AILogEntry** | Single move log entry — move number header + step-by-step reasoning lines. | Current (highlighted border), Historical (dimmed) |
| 6 | **DifficultySelector** | Three-option segmented control (Easy / Medium / Hard). | Easy selected, Medium selected, Hard selected |
| 7 | **ResetButton** | Styled button with Material Icon. Neon border, hover glow lift. | Default, Hover (lift + glow), Active (pressed) |
| 8 | **WinOverlay** | Full-screen overlay with backdrop blur. Shows result message + Play Again CTA. | Win (green glow, particles), Draw (yellow glow, muted), Loss (red glow) |
| 9 | **ParticleEffect** | CSS-based particle burst — floating dots/stars with random trajectories. | Active (bursting), Inactive (hidden) |
| 10 | **ThinkingIndicator** | Animated dots or spinner in AI panel during AI computation. | Active (animating), Inactive |

---

## Interaction Notes

| # | Interaction | Behavior |
|---|-------------|----------|
| I1 | Cell hover | Subtle neon glow outline appears on empty cells; cursor changes to pointer |
| I2 | Cell click (player) | X appears with scale-in animation (0 → 1 over 200ms); cell becomes non-interactive |
| I3 | AI thinking | "Thinking..." text + animated dots in AI panel; board cells disabled during AI turn |
| I4 | AI move | O appears with scale-in animation; AI log entry appears with ~100ms staggered line reveals |
| I5 | Win detection | Winning 3 cells pulse with bright glow; overlay slides in from top with spring easing; particles burst |
| I6 | Draw detection | All cells dim slightly; overlay slides in with muted yellow theme |
| I7 | Difficulty change | Active segment highlights with neon accent; current game resets |
| I8 | Reset Game | Board cells fade out (200ms), then grid resets; AI panel clears; scores preserved |
| I9 | Reset Scores | Scores animate to 0; confirmation not required (instant action) |
| I10 | Score update | ScoreCard count pulses (scale 1 → 1.2 → 1) on value change |

---

## Accessibility Considerations

| # | Area | Requirement |
|---|------|-------------|
| A1 | Keyboard navigation | Tab through cells (left-to-right, top-to-bottom); Enter/Space to place piece |
| A2 | Focus indicators | Bright visible focus ring on cells and buttons (neon glow ring) |
| A3 | Screen reader | ARIA labels: "Row 1, Column 2, empty" / "Row 1, Column 2, X" |
| A4 | ARIA live region | AI panel marked as `aria-live="polite"` so reasoning is announced |
| A5 | Contrast | All text meets WCAG 2.1 AA (4.5:1 minimum) against dark backgrounds |
| A6 | Reduced motion | Respect `prefers-reduced-motion` — disable particles and animations |
| A7 | Touch targets | Cells meet 44×44px minimum touch target size |

---

## Design Tokens (Gaming Theme)

| Token | Value | Usage |
|-------|-------|-------|
| `--bg-primary` | `#0a0a1a` | Page background |
| `--bg-gradient` | `linear-gradient(135deg, #0a0a1a, #1a1a3e)` | Full-page gradient |
| `--accent-cyan` | `#00d4ff` | X pieces, primary interactive elements |
| `--accent-orange` | `#ff6b35` | O pieces, secondary interactive elements |
| `--accent-green` | `#00ff88` | Win state glow |
| `--accent-yellow` | `#ffd700` | Draw state glow |
| `--accent-red` | `#ff4444` | Loss state glow |
| `--card-bg` | `rgba(255, 255, 255, 0.05)` | Panel/card backgrounds |
| `--card-border` | `rgba(0, 212, 255, 0.2)` | Card border glow |
| `--text-primary` | `#ffffff` | Headings, scores |
| `--text-secondary` | `#a0a0b0` | Body text, labels |
| `--font-display` | `'Orbitron', sans-serif` | Titles, scores |
| `--font-body` | `'Inter', sans-serif` | Body text, AI panel |
| `--glow-cyan` | `0 0 20px rgba(0,212,255,0.3)` | Cyan element glow |
| `--glow-orange` | `0 0 20px rgba(255,107,53,0.3)` | Orange element glow |
| `--radius-card` | `12px` | Card border radius |
| `--radius-cell` | `8px` | Cell border radius |
| `--transition-fast` | `150ms ease` | Hover states |
| `--transition-spring` | `300ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Modals, overlays |

---

## Open Design Questions

| # | Question | Options | Recommendation |
|---|----------|---------|----------------|
| Q1 | Should game auto-reset after win/draw, or require clicking "Play Again"? | Auto (3s delay) vs Manual button | Manual — gives user time to review AI logic |
| Q2 | Should typing animation in AI panel use typewriter effect or line-by-line reveal? | Typewriter vs Line reveal | Line-by-line — more readable, less distracting |
| Q3 | Should difficulty selector live in the AI panel or in the footer? | AI Panel (contextual) vs Footer (always visible) | AI Panel — groups AI-related controls together |

---

## Prototype Location

- **Design doc:** `deliverables/tic-tac-toe/PROTOTYPE.md` (this file)
- **Interactive HTML:** `deliverables/tic-tac-toe/prototype/index.html`
