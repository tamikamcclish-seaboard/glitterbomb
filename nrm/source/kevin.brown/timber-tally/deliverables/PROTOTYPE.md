# PROTOTYPE — Timber Tally

> **Status:** Pending Approval
> **Author:** 🎨 Designer
> **Date:** 2026-04-03
> **Spec:** SPEC.md (Timber Tally — Resource Allocation Game, Revision 5)

---

## Screen Inventory

| # | Screen | Purpose | Journey |
|---|--------|---------|----------|
| S1 | Welcome | Landing screen — game title, woodmill scene, mode selector (Beginner / Hard), "Start Day" button | J1.1, J3.1 |
| S2 | Game Board | Main gameplay — horizontal belt strip + 2-column layout: HEADER (sticky top bar), BELT STRIP (full-width ~70px animated horizontal processing line with scrolling chevrons), LEFT SIDEBAR (260px: Raw Supply inventory with progress bars + underground Cellar storage), RIGHT MAIN (1fr: Contract cards grid — 8 new + carry-overs, Workshop fulfilled list, End Day). Fulfillment animations ride the belt strip and drop down to contract cards. Animation Speed toggle (gear icon) in header. | J1.3–J1.9, J2.3–J2.6, J3.2–J3.4 |
| S3 | Results | End-of-day summary — itemized Revenue, Costs (tree cost, contract penalties, render penalties), net profit, optimal profit, star rating (★>$0, ★★≥$30, ★★★≥$50), cellar deposit, carry-overs, "Shop" button | J1.10–J1.11, J2.1–J2.2, J3.5, J4.1 |
| S4 | Leaderboard | Hard Mode speed-run leaderboard — fastest times with profit and star rating | J3.6 |
| S5 | Shop | Upgrade shop — spendable balance, 3 upgrade categories (Cellar 3 tiers, Supply 2 tiers, Leaf Processing 2 tiers), "Back" button | J4.1–J4.7 |

---

## User Flow

```
┌──────────────────────────┐
│    S1: Welcome            │
│                           │
│    🌲 TIMBER TALLY 🌲     │
│                           │
│    Mode: [Beginner|Hard]  │
│    [🪓 Start Day]         │
└────────────┬──────────────┘
             │
             ▼
     ┌──── Tree Arrival Animation ────┐
     │ 🌲 drops in → splits → T/B/L  │
     │ fly to inventory counters      │
     │ (~2-3s, skippable)             │
     └───────────┬────────────────────┘
                 ▼
┌──────────────────────────────────────────────────┐
│    S2: Game Board (Belt Strip + 2-Column)         │◄──────────┐
│                                                    │           │
│  ┌─────── Header (sticky) ────────────────┐       │           │
│  │ Title │ Day │ Best │ Cum │ ⚙ │ ⏱      │       │           │
│  ├────────────────────────────────────────┤       │           │
│  │ >>> ⚙ Processing Line ⚙ >>>  (70px)  │       │           │
│  ├──────────┬─────────────────────────────┤       │           │
│  │ Supply   │  Contracts grid + Workshop  │       │           │
│  │ Cellar   │  [End Day]                  │       │           │
│  └──────────┴─────────────────────────────┘       │           │
└─────────────────────────┬─────────────────────────┘           │
             │                                      │
      ┌──── Cellar Deposit Animation ────┐          │
      │ Components slide → cellar        │          │
      │ Overflow crumbles with puff      │          │
      │ (~1-2s)                          │          │
      └──────────┬───────────────────────┘          │
                 ▼                                  │
┌──────────────────────────┐                        │
│    S3: Results            │                       │
│                           │                       │
│  ── Revenue ──            │                       │
│  Itemized (⭐1.5× shown)  │                       │
│  ── Costs ──              │                       │
│  Tree, Penalties, Render  │                       │
│  NET PROFIT               │                       │
│  Optimal / Stars          │                       │
│  Cellar / Carry-overs     │                       │
│  Cumulative Profit        │                       │
│                           │                       │
│  [📋 Leaderboard]         │                       │
│       (Hard only)         │                       │
│  [🛒 Shop]────────┐       │                       │
│  [🪓 New Day]─────┼───────┼───────────────────────┘
│  [🌲 New Game]────┼───────┼───► Back to S1
└───────────┬───────┘       │
            │               │
            ▼               │
┌──────────────────────────┐│
│    S5: Shop               ││
│                           ││
│  💰 Balance: $218.70      ││
│                           ││
│  ┌─Cellar Expansion─────┐││
│  │ Tier 1 $75 [Buy]     │││
│  └───────────────────────┘││
│  ┌─Supply Increase──────┐││
│  │ Tier 1 $100 [Buy]    │││
│  └───────────────────────┘││
│  ┌─Leaf Processing──────┐││
│  │ Tier 1 $125 [Buy]    │││
│  └───────────────────────┘││
│                           ││
│  [← Back]─────────────────┘│
└──────────────────────────┘ │
                             │
┌──────────────────────────┐ │
│    S4: Leaderboard        │ │
│                           │ │
│  # │ Time │ Profit │ ★    │ │
│  ──┼──────┼────────┼───── │ │
│  1 │ 0:42 │ $57.00 │ ★★★ │ │
│  2 │ 1:03 │ $45.50 │ ★★  │ │
│                           │ │
│  [Back to Results]────────┘ │
│  [🌲 New Game]──────────────► Back to S1
└──────────────────────────┘
```

---

## Animation Flow — Horizontal Belt Strip Processing

The S2 Game Board uses a **horizontal belt strip + 2-column layout**. A full-width **horizontal belt strip** (~70px tall) sits between the header and the 2-column content area. The belt surface displays repeating scrolling chevrons (`>>>`) with a centered "⚙ Processing Line ⚙" label. This belt strip is the visual stage where all fulfillment and undo animations originate — items ride the belt horizontally, then drop DOWN to contract cards or rise UP from them.

### Belt Strip + 2-Column Layout (Desktop)

```
  full width
┌───────────────────────────────────────────────────────────────┐
│ 🌲 TIMBER TALLY │ Day 3 │ Best $42 │ Cumul $120 │ ⚙ Normal │ <- Header (sticky)
├───────────────────────────────────────────────────────────────┤
│ >>>  >>>  >>>  ⚙ Processing Line ⚙  >>>  >>>  >>>  >>>  >>> │ <- Belt Strip (70px)
├──────────┬────────────────────────────────────────────────────┤
│          │                                                    │
│  260px   │                  1fr                               │
│  sidebar │                  main area                         │
│          │                                                    │
│ SUPPLY   │  CONTRACTS (grid)                                  │
│ (top)    │  + WORKSHOP (fulfilled)                            │
│          │  + [End Day]                                       │
│ CELLAR   │                                                    │
│ (bottom) │                                                    │
└──────────┴────────────────────────────────────────────────────┘
```

### Fulfillment Animation Path (Belt → Drop DOWN to card)

```
Step 1: Raw material icon APPEARS at LEFT edge of belt strip
  ┌─────────────────────────────────────────────┐
  │ 🪵>>>  >>>  ⚙ Processing Line ⚙  >>>  >>>  │
  └─────────────────────────────────────────────┘
  Inventory counter in left sidebar decrements immediately

Step 2: Icon SLIDES RIGHT across belt
  ┌─────────────────────────────────────────────┐
  │ >>>  >>> 🪵>>>  ⚙ Processing Line ⚙  >>>   │
  └─────────────────────────────────────────────┘

Step 3: MIDWAY TRANSFORM (center of belt)
  ┌─────────────────────────────────────────────┐
  │ >>>  >>>  ⚙ 🪵→→→🛏️ Line ⚙  >>>  >>>  >>> │
  └─────────────────────────────────────────────┘
  Crossfade: raw emoji fades out, finished product fades in
  Brief ✨ sparkle/sawdust particle burst at transform point

Step 4: Finished product reaches RIGHT area of belt, then DROPS DOWN to target contract card
  ┌─────────────────────────────────────────────┐
  │ >>>  >>>  ⚙ Processing Line ⚙  >>>  >>> 🛏️ │
  └─────────────────────────────────┬───────────┘
                                    │ ↓ drops
                              ┌─────▼──────┐
                              │  Card 3    │
                              │  ✅ green  │
                              └────────────┘
  Card status → ✅ Fulfilled (lights green, border pulses)

Duration: ~1-1.5s
Belt chevrons continue scrolling independently of item animation.
```

### Undo Animation Path (Card → Rise UP to belt → Slide LEFT)

```
Step 1: Finished product RISES UP from contract card to belt strip
                              ┌────────────┐
                              │  Card 3    │
                              │  reverts   │
                              └─────┬──────┘
                                    │ ↑ rises
  ┌─────────────────────────────────▲───────────┐
  │ >>>  >>>  ⚙ Processing Line ⚙  >>> 🛏️ >>>  │
  └─────────────────────────────────────────────┘
  Card reverts to Pending

Step 2: Product SLIDES LEFT across belt (reverse direction)
  ┌─────────────────────────────────────────────┐
  │ >>>  🛏️<<<  ⚙ Processing Line ⚙  >>>  >>>  │
  └─────────────────────────────────────────────┘
  Moving left ← against belt flow

Step 3: MIDWAY DE-TRANSFORM (center of belt)
  ┌─────────────────────────────────────────────┐
  │ >>> 🛏️→→→🪵 ⚙ Processing Line ⚙  >>>  >>>  │
  └─────────────────────────────────────────────┘
  Reverse crossfade: finished → raw

Step 4: Raw icon FADES at LEFT edge of belt strip
  ┌─────────────────────────────────────────────┐
  │🪵(fade) >>>  ⚙ Processing Line ⚙  >>>  >>> │
  └─────────────────────────────────────────────┘
  Supply counter in left sidebar increments

Duration: ~0.5s (faster than forward)
```

### Belt Strip Visual Design

```
Idle state (no items in transit):
┌───────────────────────────────────────────────────────────────┐
│  >>>  >>>  >>>  ⚙ Processing Line ⚙  >>>  >>>  >>>  >>>  >>> │
└───────────────────────────────────────────────────────────────┘
  Full-width horizontal strip, ~70px tall.
  Wooden plank color (#8B6914) with darker chevron stripes.
  Chevrons animate continuously via CSS translateX loop.
  "⚙ Processing Line ⚙" label centered, semi-transparent.
  Belt has slight shadow/depth at edges for 3D factory feel.

Active state (item in transit):
┌───────────────────────────────────────────────────────────────┐
│  >>>  >>> 🪵>>>  ✨  >>>  ⚙ Line ⚙  >>> 🛏️>>>  >>>  >>>  >>> │
└───────────────────────────────────────────────────────────────┘
  Item floats slightly above belt surface (shadow beneath).
  Transform point marked by brief ✨ particle burst.
  Items drop DOWN from belt to contract cards below.
```

---

## Animation Storyboard

### A1 — Tree Arrival (~2–3s) — Overlay on Supply Panel Only

| Frame | Time | Visual | Notes |
|-------|------|--------|-------|
| 1 | 0.0s | 🌲 appears above LEFT sidebar Supply panel, off-screen | `translateY(-100%)` → `translateY(0)` — overlay confined to Supply section |
| 2 | 0.3s | 🌲 lands in Supply area with slight bounce | `ease-out` bounce via keyframe |
| 3 | 0.5s | Tree **splits**: trunk separates up, branches fan, leaves scatter | 3 simultaneous CSS animations, all within Supply panel overlay |
| 4 | 0.8s | 🪵×2 fly to Trunk counter (left sidebar) | `transform: translate()` to counter position |
| 5 | 1.0s | 🌿×10 fan to Branch counter (left sidebar) | Staggered slight delay |
| 6 | 1.2s | 🍃×100 scatter to Leaf counter (left sidebar) | Particle-like scatter |
| 7 | 1.5–2.5s | Counters animate UP from 0 (or cellar value) to final | CSS counter animation |
| 8 | 2.5–3.0s | All settled, board becomes interactive | Multi-tree: stagger 0.5s per tree |
| SKIP | Any click | All counters jump to final values instantly | `animation: none` applied |

### A2 — Contract Fulfillment via Belt Strip (~1–1.5s)

| Frame | Time | Visual | Notes |
|-------|------|--------|-------|
| 1 | 0.0s | Raw material icon APPEARS at left edge of belt strip | Inventory counter in left sidebar decrements immediately |
| 2 | 0.2s | Icon slides RIGHT across belt strip | Rides belt surface, chevrons scroll beneath |
| 3 | 0.5s | **MIDWAY TRANSFORM**: raw → finished product | Crossfade: opacity swap + ✨ sawdust burst at belt center |
| 4 | 0.7s | Finished product continues riding belt rightward | Passes "⚙ Processing Line ⚙" label |
| 5 | 1.0–1.2s | Product DROPS DOWN from belt strip → target contract card below | Card lights up green, status → Fulfilled. Green glow on arrival. |
| 6 | 1.2–1.5s | Settle: card border pulses green once | `box-shadow` pulse animation |

### A3 — Undo via Belt Strip (~0.5s)

| Frame | Time | Visual | Notes |
|-------|------|--------|-------|
| 1 | 0.0s | Finished product RISES UP from contract card to belt strip | Card reverts to Pending |
| 2 | 0.15s | Product enters belt strip from above (at card’s horizontal position) | Rises to belt level |
| 3 | 0.25s | Product SLIDES LEFT across belt, **MIDWAY DE-TRANSFORM**: product → raw | Reverse crossfade, moving against belt flow |
| 4 | 0.35s | Raw icon continues sliding left toward left edge of belt | Returns toward left edge |
| 5 | 0.5s | Raw icon FADES at left edge of belt strip. Supply counter increments. | Leaf cap decrements if leaf |

### A4 — Cellar Deposit (~1–2s) — Overlay on Cellar Section Only

| Frame | Time | Visual | Notes |
|-------|------|--------|-------|
| 1 | 0.0s | End Day clicked — supply items start sliding DOWN within left sidebar | `translateY(+100%)` from Supply → Cellar, overlay confined to Cellar section |
| 2 | 0.3s | Trunks slide into cellar trunk slots | Trunks first (fewest) |
| 3 | 0.5s | Branches slide into cellar branch slots | Then branches |
| 4 | 0.8s | Leaves slide into cellar leaf slots | Then leaves |
| 5 | 1.0s | **OVERFLOW CHECK**: items exceeding capacity stop at edge | Visual "full" indicator |
| 6 | 1.2s | Overflow items **fall off shelf** and CRUMBLE | `scale(1)→scale(0)` with rotate + fade |
| 7 | 1.4s | Puff/dust particles appear where items crumbled | CSS `::after` particle keyframes |
| 8 | 1.5s | Render penalty counter animates: "−$0.25 rendered" | Red text fade-in near cellar |
| 9 | 1.8–2.0s | All settled, transition to Results screen | |

### Animation Speed Settings

| Setting | Duration Multiplier | Default For |
|---------|-------------------|-------------|
| **Normal** | 1.0× | Beginner mode |
| **Fast** | 0.5× | Hard mode |
| **Off** | 0× (instant) | — |

Controlled via CSS custom property `--anim-speed`. Gear icon (⚙) in header bar cycles Normal → Fast → Off → Normal. Current setting displayed as text label next to gear.

Belt strip chevron scroll speed also scales with `--anim-speed`. When Off, belt strip shows static chevron pattern.

### Reduced Motion Override

When `prefers-reduced-motion: reduce` is detected:
- All animations are replaced with instant transitions (equivalent to "Off")
- Belt strip chevrons are static (no scroll animation)
- Animation Speed toggle disabled with tooltip "Reduced motion enabled in system settings"
- No flashing, strobing, or parallax effects

---

## Wireframes

### S1 — Welcome (Desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│                         ░ wood grain header ░                        │
│                                                                      │
│                         ╔══════════════════╗                         │
│                         ║                  ║                         │
│                         ║   🌲 🪓 🌲        ║                         │
│                         ║                  ║                         │
│                         ║  TIMBER TALLY    ║                         │
│                         ║                  ║                         │
│                         ║  A Woodmill      ║                         │
│                         ║  Puzzle Game     ║                         │
│                         ║                  ║                         │
│                         ╚══════════════════╝                         │
│                                                                      │
│                    ┌──────────────────────────┐                      │
│                    │  HOW TO PLAY              │                      │
│                    │                           │                      │
│                    │  Purchase a tree each     │                      │
│                    │  day. Break it into        │                      │
│                    │  Trunks, Branches, and    │                      │
│                    │  Leaves. Fulfill contracts │                      │
│                    │  to maximize profit.       │                      │
│                    │                           │                      │
│                    │  🪵 1 Tree = 2T + 10B + 100L │                   │
│                    │  💰 Cost: $10.00/day       │                      │
│                    │  📦 Cellar: 3T / 20B / 200L│                     │
│                    │  🌿 Branches cost 1-3 each │                     │
│                    └──────────────────────────┘                      │
│                                                                      │
│                    ┌──────────────────────────┐                      │
│                    │  SELECT MODE              │                      │
│                    │                           │                      │
│                    │  (●) Beginner  (no timer) │                      │
│                    │  ( ) Hard Mode (speed-run)│                      │
│                    └──────────────────────────┘                      │
│                                                                      │
│                    ┌──────────────────────────┐                      │
│                    │    🪓 START DAY            │                      │
│                    └──────────────────────────┘                      │
│                                                                      │
│                         ░ plank border ░                             │
└──────────────────────────────────────────────────────────────────────┘
```

### S1 — Welcome (Mobile)

```
┌──────────────────────┐
│  ░ wood header ░     │
│                      │
│     🌲 🪓 🌲          │
│                      │
│   TIMBER TALLY       │
│   A Woodmill         │
│   Puzzle Game        │
│                      │
│  ┌────────────────┐  │
│  │ HOW TO PLAY    │  │
│  │ Buy a tree.    │  │
│  │ Fill orders.   │  │
│  │ Maximize $$$.  │  │
│  │                │  │
│  │ 🪵 2T+10B+100L │  │
│  │ 💰 $10/day     │  │
│  │ 📦 3T/20B/200L │  │
│  │ 🌿 1-3B/product│  │
│  └────────────────┘  │
│                      │
│  ┌────────────────┐  │
│  │ (●) Beginner   │  │
│  │ ( ) Hard Mode  │  │
│  └────────────────┘  │
│                      │
│  ┌────────────────┐  │
│  │ 🪓 START DAY   │  │
│  └────────────────┘  │
│                      │
│  ░ plank border ░    │
└──────────────────────┘
```

---

### S2 — Game Board (Desktop) — Belt Strip + 2-Column Layout

```
┌───────────────────────────────────────────────────────────────┐
│ 🌲 TIMBER TALLY │ Day 3 │ Best $42 │ Cumul $120 │ ⚙ Normal │ <- Header
├───────────────────────────────────────────────────────────────┤
│ >>>  >>>  >>>  ⚙ Processing Line ⚙  >>>  >>>  >>>  >>>  >>> │ <- Belt Strip (70px)
├──────────┬────────────────────────────────────────────────────┤
│ SUPPLY   │ CONTRACTS                                          │
│ 🪵 T: 2  │ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐             │
│ 🌿 B: 10 │ │⭐Bed- │ │🪑 Din│ │📚Book│ │🚂 Wdn│             │
│ 🍃 L: 100│ │frame  │ │Table │ │shelf │ │Train │             │
│ Leaf 0/2 │ │T×1    │ │T×1   │ │T×1   │ │B×3   │             │
│──────────│ │$48⭐  │ │$28   │ │$25   │ │$3.50 │             │
│ CELLAR   │ │[Assgn]│ │[Asgn]│ │[Asgn]│ │[Asgn]│             │
│ T: 0/3   │ └──────┘ └──────┘ └──────┘ └──────┘             │
│ B: 1/20  │ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐             │
│ L:125/200│ │🐴 Toy│ │🔪 Cut│ │⭐🥄Spn│ │🎁Wrap│             │
│ [██████░]│ │Horse │ │Board │ │Set   │ │Paper │             │
│ Tier:Base│ │B×3   │ │B×2   │ │B×1   │ │L×25  │             │
│          │ │$3.00 │ │$2.75 │ │$3⭐   │ │$3.00 │             │
│          │ │[Asgn]│ │[Asgn]│ │[Asgn]│ │[Asgn]│             │
│          │ └──────┘ └──────┘ └──────┘ └──────┘             │
│          │                                                    │
│          │ ── Carry-Over ──                                   │
│          │ ┌──────┐                                           │
│          │ │🖼️Pic │ B×2 $2.50 CO Day1 ⚠−$0.01 [Assign]     │
│          │ └──────┘                                           │
│          │                                                    │
│          │ WORKSHOP                                           │
│          │ ✅ Bedframe ⭐ ...................... $48.00       │
│          │ ✅ DinTable ..........................  $28.00      │
│          │ ✅ ToyHorse .........................   $3.00       │
│          │ ✅ CutBoard .........................   $2.75       │
│          │ ✅ WrapPaper ........................   $3.00       │
│          │ ✅ SketchPad ........................   $2.50       │
│          │     [Undo] available on each                       │
│          │ Revenue so far ...................... $87.25        │
│          │ [🪓 End Day]                                       │
└──────────┴────────────────────────────────────────────────────┘
```

**S2 Layout Notes (Desktop):**
- **HEADER (sticky top):** Title, day counter, best profit, cumulative profit, animation speed toggle (⚙), timer (Hard Mode).
- **BELT STRIP (full-width, ~70px):** Horizontal processing line directly below header. Scrolling chevron animation with centered "⚙ Processing Line ⚙" label. Wooden plank texture (#8B6914) with darker chevrons. Items appear at left edge, ride belt right, transform midway, then DROP DOWN to contract cards in the grid below. Belt chevrons scroll continuously via CSS `translateX` loop.
- **LEFT SIDEBAR (260px fixed):** Supply on top (T/B/L counts + Leaf Cap indicator). Cellar below (underground visual — dark background, plank shelves, capacity bars). Tree arrival animation plays as overlay on Supply panel only. Cellar deposit animation plays as overlay on Cellar section only.
- **RIGHT MAIN (1fr):** Contracts grid (up to 4 across, 2 rows), carry-overs below with worn style + penalty badges, Workshop section (fulfilled contracts with [Undo] + running revenue total), End Day button at bottom. Priority cards have gold border + ⭐.

### S2 — Game Board (Mobile) — Stacked Belt + Single Column

```
┌─────────────────────────┐
│ TIMBER TALLY  Day 3     │
│ Best:$42 Cum:$120       │
│ [⏱ 1:23.4]  [⚙]        │
├─────────────────────────┤
│ >>> ⚙ Processing Line ⚙│
│ >>> >>> >>> >>> >>> >>>  │ <- Belt Strip (50px)
├─────────────────────────┤
│ ╔═ RAW SUPPLY ════════╗ │
│ ║ 🪵 T: ██░░  2       ║ │
│ ║ 🌿 B: █████░ 10     ║ │
│ ║ 🍃 L: ████  100     ║ │
│ ║ ── Leaf Cap ──      ║ │
│ ║ 🍃 0/2 processed    ║ │
│ ╚═════════════════════╝ │
│ ╔═ CELLAR ≡≡≡≡≡≡≡≡≡≡╗  │
│ ║ T:0/3 [░░░░]       ║  │
│ ║ B:1/20 [█░░░]      ║  │
│ ║ L:125/200 [██████░] ║  │
│ ╚═════════════════════╝  │
├─────────────────────────┤
│ ╔═ CONTRACTS ═════════╗ │
│ ║ ┌──────┐ ┌──────┐  ║ │
│ ║ │⭐Bed │ │🪑 Din│  ║ │
│ ║ │frame │ │Table │  ║ │
│ ║ │$48⭐ │ │$28   │  ║ │
│ ║ │[Asgn]│ │[Asgn]│  ║ │
│ ║ └──────┘ └──────┘  ║ │
│ ║ ┌──────┐ ┌──────┐  ║ │
│ ║ │📚Book│ │🚂Trn │  ║ │
│ ║ │shelf │ │B×3   │  ║ │
│ ║ │$25   │ │$3.50 │  ║ │
│ ║ │[Asgn]│ │[Asgn]│  ║ │
│ ║ └──────┘ └──────┘  ║ │
│ ║  ... +4 more        ║ │
│ ║ CO: 🖼️ B×2 −$0.01  ║ │
│ ╚═════════════════════╝ │
├─────────────────────────┤
│ ╔═ WORKSHOP ══════════╗ │
│ ║ ✅ Bedframe⭐ $48   ║ │
│ ║ ✅ ToyHorse   $3    ║ │
│ ║    [Undo]           ║ │
│ ║ Rev: $51.00         ║ │
│ ╚═════════════════════╝ │
├─────────────────────────┤
│      [🪓 End Day]       │
└─────────────────────────┘
```

**S2 Layout Notes (Mobile):**
- Stacks vertically: Header → Belt Strip (50px) → Supply + Cellar → Contracts (2-column mini grid) → Workshop → End Day.
- Belt strip becomes a thin horizontal strip (~50px) below header. Animations still play left-to-right across the strip, items drop down to contract cards below.
- Contract cards display in a 2-column mini grid. Fulfilled contracts appear in a separate Workshop section below.
- Tree arrival: overlay on Supply panel only. Cellar deposit: overlay on Cellar section only.

---

### S3 — Results (Desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│  ░░░ TIMBER TALLY ░░░                    Day 3 Complete   ░░░░░░░░  │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ╔═══════════════════════════════════════════════════════════════╗   │
│  ║                      DAY 3 RESULTS                           ║   │
│  ║                                                               ║   │
│  ║  ★★★  $81.48 NET PROFIT                                      ║   │
│  ║                                                               ║   │
│  ║  ── Revenue ──────────────────────────────────────────        ║   │
│  ║  ✅ Bedframe ⭐ (trunk)       ~~$32.00~~ → $48.00            ║   │
│  ║  ✅ Dining Table (trunk)                   $28.00             ║   │
│  ║  ✅ Wooden Train ⭐ (branch×3) ~~$3.50~~ →  $5.25            ║   │
│  ║  ✅ Toy Horse (branch × 3)                  $3.00            ║   │
│  ║  ✅ Cutting Board (branch × 2)              $2.75            ║   │
│  ║  ✅ Rolling Pin (branch × 1)                $2.25            ║   │
│  ║  ✅ Wrapping Paper (25 leaves)              $3.00             ║   │
│  ║                               Total Revenue: $92.25          ║   │
│  ║                                                               ║   │
│  ║  ── Costs ────────────────────────────────────────────        ║   │
│  ║  🌲 Tree purchase (1 tree)                −$10.00             ║   │
│  ║                                                               ║   │
│  ║  ── Contract Penalties ───────────────────────────────        ║   │
│  ║  ⚠ Bookshelf (normal, day 1)              −$0.01             ║   │
│  ║  ⚠ Wooden Spoon Set (normal, day 1)       −$0.01             ║   │
│  ║                        Penalty Subtotal:  −$0.02              ║   │
│  ║                                                               ║   │
│  ║  ── Render Penalties ─────────────────────────────────        ║   │
│  ║  🍃 Leaves: 25 overflow × $0.01           −$0.25             ║   │
│  ║  🪵 Trunks: 0 overflow                      $0.00            ║   │
│  ║  🌿 Branches: 0 overflow                    $0.00            ║   │
│  ║                        Render Subtotal:   −$0.25              ║   │
│  ║                                                               ║   │
│  ║  ═══════════════════════════════════════════                   ║   │
│  ║  NET PROFIT = $92.25 − $10.00 − $0.02 − $0.25 = $81.48 *    ║   │
│  ║  ═══════════════════════════════════════════                   ║   │
│  ║                                                               ║   │
│  ║  ── Optimal ──────────────────────────────────────────        ║   │
│  ║  🎯 Optimal profit:               $81.48                     ║   │
│  ║  📊 You achieved:                  100% of optimal            ║   │
│  ║                                                               ║   │
│  ║  ── Cellar Deposit ───────────────────────────────────        ║   │
│  ║  🪵 Trunks:  0 stored  │  0 rendered                         ║   │
│  ║  🌿 Branches: 0 stored  │  0 rendered                        ║   │
│  ║  🍃 Leaves: 200 stored  │  25 RENDERED (−$0.25)              ║   │
│  ║                                                               ║   │
│  ║  ── Carry-Over Contracts ─────────────────────────────        ║   │
│  ║  ⚠ 📚 Bookshelf (normal) — Day 1, accrued $0.01              ║   │
│  ║  ⚠ 🥄 Wooden Spoon Set (normal) — Day 1, accrued $0.01      ║   │
│  ║                                                               ║   │
│  ║  ── Session Stats ────────────────────────────────────        ║   │
│  ║  📈 Cumulative Profit:  $218.70                               ║   │
│  ║  🏆 Best Day Profit:    $81.48 (Day 3)                       ║   │
│  ║  ⏱ Completion Time:    2:14.3 (Hard Mode only)               ║   │
│  ╚═══════════════════════════════════════════════════════════════╝   │
│                                                                      │
│      ┌────────────┐ ┌────────────┐ ┌────────────┐                    │
│      │ 🛒 Shop    │ │ 🪓 New Day │ │ 🌲 New Game│                    │
│      └────────────┘ └────────────┘ └────────────┘                    │
│                                                                      │
│      ┌────────────────┐                                              │
│      │ 📋 Leaderboard  │  (Hard Mode only)                           │
│      └────────────────┘                                              │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

### S3 — Results (Mobile)

```
┌──────────────────────┐
│ TIMBER TALLY  Day 3  │
├──────────────────────┤
│                      │
│   ★★★ $81.48        │
│   NET PROFIT         │
│                      │
│ ── Revenue ──        │
│ ✅ Bedframe⭐ $48.00 │
│ ✅ DinTable  $28.00  │
│ ✅ WTrain⭐×3 $5.25  │
│ ✅ ToyHorse×3 $3.00  │
│ ✅ CutBoard×2 $2.75  │
│ ✅ RollPin×1  $2.25  │
│ ✅ WrapPaper  $3.00  │
│       Total  $92.25  │
│                      │
│ ── Costs ──          │
│ 🌲 Tree     −$10.00  │
│                      │
│ ── Penalties ──      │
│ ⚠ Bookshelf  −$0.01  │
│ ⚠ SpoonSet   −$0.01  │
│       Total  −$0.02  │
│                      │
│ ── Render ──         │
│ 🍃 Leaf: 25×$0.01    │
│       Total  −$0.25  │
│                      │
│ ══ NET: $81.48 ══    │
│                      │
│ ── Optimal ──        │
│ 🎯 $81.48 (100%)    │
│                      │
│ ── Cellar ──         │
│ T:0 B:0 L:200(25🔥) │
│                      │
│ ── Cumulative ──     │
│ 📈 $218.70           │
│ 🏆 Best: $81.48     │
│                      │
│ [🛒 Shop]            │
│ [🪓 New Day]         │
│ [🌲 New Game]        │
│ [📋 Leaderboard]     │
│                      │
└──────────────────────┘
```

---

### S4 — Leaderboard (Desktop)

```
┌──────────────────────────────────────────────────────────────────────┐
│  ░░░ TIMBER TALLY ░░░          Speed-Run Leaderboard       ░░░░░░░  │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ╔═══════════════════════════════════════════════════════════════╗   │
│  ║  🏆  HARD MODE — FASTEST COMPLETIONS                         ║   │
│  ║                                                               ║   │
│  ║  ┌────┬──────────┬──────────┬───────┬──────────┐              ║   │
│  ║  │ #  │ Time     │ Day      │ Stars │ Profit   │              ║   │
│  ║  ├────┼──────────┼──────────┼───────┼──────────┤              ║   │
│  ║  │ 1  │ 0:42.1   │ Day 5    │ ★★★  │ $57.00   │              ║   │
│  ║  │ 2  │ 1:03.7   │ Day 2    │ ★★★  │ $50.74   │              ║   │
│  ║  │ 3  │ 1:15.2   │ Day 1    │ ★★   │ $22.50   │              ║   │
│  ║  │ 4  │ 1:31.0   │ Day 3    │ ★★★  │ $40.75   │              ║   │
│  ║  │ 5  │ 2:14.3   │ Day 4    │ ★    │  $4.75   │              ║   │
│  ║  └────┴──────────┴──────────┴───────┴──────────┘              ║   │
│  ║                                                               ║   │
│  ║  Session-based — resets on page refresh                       ║   │
│  ╚═══════════════════════════════════════════════════════════════╝   │
│                                                                      │
│           ┌──────────────────┐  ┌────────────────┐                   │
│           │  ← Back to Results│  │  🌲 New Game    │                   │
│           └──────────────────┘  └────────────────┘                   │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

### S4 — Leaderboard (Mobile)

```
┌──────────────────────┐
│ TIMBER TALLY         │
│ Speed-Run Board      │
├──────────────────────┤
│                      │
│ 🏆 HARD MODE         │
│                      │
│ 1. 0:42.1  ★★★      │
│    Day 5  $57.00     │
│                      │
│ 2. 1:03.7  ★★★      │
│    Day 2  $50.74     │
│                      │
│ 3. 1:15.2  ★★       │
│    Day 3  $22.50     │
│                      │
│ 4. 1:31.0  ★★★      │
│    Day 4  $40.75     │
│                      │
│ 5. 2:14.3  ★        │
│    Day 1   $4.75     │
│                      │
│ Session-based        │
│                      │
│ [← Back to Results]  │
│ [🌲 New Game]        │
│                      │
└──────────────────────┘
```

---

### S5 — Shop (Desktop & Mobile)

*(No changes from R3 — shop wireframes remain identical. See S5 wireframes above.)*

---

## Component Library

| # | Component | Used In | Description |
|---|-----------|---------|-------------|
| C1 | **Wood Panel** | All screens | Rustic bordered container with wood-grain header bar and plank-texture border. |
| C2 | **Inventory Counter** | S2 (Supply, left sidebar) | Icon + label + numeric value with horizontal progress bar. Shows T/B/L counts. Stacked vertically in left sidebar. |
| C3 | **Cellar Gauge** | S2 (Cellar, left sidebar) | Horizontal capacity bar per resource type. Shows current/max. Underground visual — dark background, plank shelves. |
| C4 | **Contract Card** | S2 (Contracts, right main) | Card showing product name, icon, type badge, **variable cost** (e.g., "Branch × 3", "Branch × 2", "Branch × 1"), price, status, carry-over age/penalty. **Priority variant:** gold border, ⭐, "PRIORITY" label, 1.5× price. **Blocked state** for leaf cap. |
| C5 | **Fulfilled Contract Row** | S2 (Workshop, right main) | Fulfilled contract with green check, revenue, [Undo]. Displayed in Workshop section below contracts grid. |
| C6 | **Mode Toggle** | S1 | Beginner / Hard radio group. |
| C7 | **Primary Button** | All | Rustic styled button — wood texture, embossed text, hover glow. |
| C8 | **Star Rating** | S3 | ★ > $0, ★★ ≥ $30, ★★★ ≥ $50. |
| C9 | **Timer Display** | S2 (Hard) | Monospace count-up timer M:SS.T. |
| C10 | **Revenue Line Item** | S3 | Fulfilled contract row with branch cost shown for branch products. |
| C11 | **Penalty Badge** | S2, S3 | Red-orange badge — Day N + penalty amount. Priority: $0.05/day. Normal: $0.01/day. |
| C12 | **Leaderboard Row** | S4 | Rank, time, day, stars, profit. |
| C13 | **Status Badge** | S2 | Pending (amber), Fulfilled (green), Blocked by Cap (red). |
| C14 | **Section Divider** | S3 | Saw-blade style horizontal rule. |
| C15 | **Header Bar** | All | Title, day, best, cumulative, timer, **animation speed toggle**. |
| C16 | **Priority Badge** | S2 | Gold border + ⭐ + "PRIORITY" text + 1.5× price. |
| C17 | **Leaf Cap Indicator** | S2 (Supply, left sidebar) | "🍃 X/Y processed" — turns red at cap. |
| C18 | **Shop Upgrade Card** | S5 | Tier name, effect, price, Buy / Locked / Owned. |
| C19 | **Render Penalty Line** | S3 | "X overflow × $0.01" per component type. |
| C20 | **Shop Button** | S3 | "🛒 Shop" alongside New Day / New Game. |
| C21 | **Animation Speed Toggle** | S2 (Header) | ⚙ gear cycles Normal → Fast → Off. Disabled when `prefers-reduced-motion` active. |
| C22 | **Belt Strip** | S2 (full-width, below header) | Full-width horizontal strip (~70px) with animated chevron stripes (`>>>`) scrolling left-to-right and centered "⚙ Processing Line ⚙" label. Wooden plank texture (#8B6914) with darker chevrons. Items appear at left edge, ride belt surface rightward during fulfillment, transform midway with ✨ particle burst, then drop DOWN to target contract card. Undo: items rise UP from card to belt, slide left, fade at left edge. Static when animation speed is Off or reduced motion is active. |
| C23 | **Tree Arrival Stage** | S2 (left sidebar, Supply panel overlay) | Overlay confined to Supply panel: tree drops in, splits, components fly to counters. |
| C24 | **Render Crumble Effect** | S2 (Cellar, left sidebar overlay) | CSS particles: overflow items shrink/rotate/fade with dust puff `::after`. Overlay confined to Cellar section. |

---

## Interaction Notes

| # | Interaction | Screen | Behavior |
|---|-------------|--------|----------|
| I1 | **Assign** | S2 | Click [Assign] on contract card (right main area) → **belt strip fulfillment animation**: raw material icon appears at left edge of belt strip, slides right across belt, transforms midway with ✨ burst, drops DOWN from belt to target contract card → green glow. Counter in left sidebar decrements immediately. Blocked if insufficient (e.g., fewer branches than 1–3 cost). Leaf assignment also increments leaf cap. |
| I2 | **Undo** | S2 | Click [Undo] on fulfilled contract (Workshop section) → **reverse belt strip animation** (~0.5s): finished product rises UP from card to belt strip, slides left across belt against flow, de-transforms midway, fades at left edge. Supply counter in left sidebar increments. Leaf cap decrements. |
| I3 | **End Day** | S2 | Timer stops. **Cellar deposit animation** as overlay on Cellar section in left sidebar (supply items slide down from Supply into Cellar below, overflow crumbles with puff). Then transition to Results. |
| I4 | **New Day** | S3 | Transition to S2. **Tree arrival animation** (~2–3s, skippable). |
| I5 | **New Game** | S3/S4/S5 | Full reset (incl. upgrades) → S1. |
| I6 | **Mode select** | S1 | Beginner or Hard. Hard defaults animation speed to Fast. |
| I7 | **Start Day** | S1 | Day 1 init, contracts generated, tree arrival plays. |
| I8 | **Leaderboard** | S3 | Hard Mode only → S4. |
| I9 | **Insufficient resource** | S2 | Shake + tooltip. For branches: "Need X branches, have Y". |
| I10 | **Carry-over** | S2 | Worn card style + "Day N" badge + penalty rate. |
| I11 | **Leaf cap** | S2 | Red "Blocked by Cap" when reached. |
| I12 | **Priority visual** | S2 | Gold border + ⭐ + strikethrough base + 1.5× price. |
| I13 | **Shop nav** | S3→S5 | [🛒 Shop] after any completed day. |
| I14 | **Shop buy** | S5 | Deducts, advances tier, flash confirmation. |
| I15 | **Shop back** | S5→S3 | [← Back] returns to results. |
| I16 | **Render display** | S3 | Itemized overflow penalties. |
| I17 | **Speed toggle** | S2 | ⚙ cycles Normal → Fast → Off. Persists in sessionStorage. Belt strip chevron speed also scales. |
| I18 | **Skip tree arrival** | S2 | Click anywhere → instant completion. |
| I19 | **Reduced motion** | S2 | `prefers-reduced-motion` → all animations instant. Belt strip chevrons static. ⚙ disabled. |

---

## Accessibility Considerations

| # | Concern | Approach |
|---|---------|----------|
| A1 | **Keyboard nav** | All interactive elements focusable via Tab + Enter/Space. Focus ring visible. Tab order follows: left sidebar (supply, cellar) → right main area (contracts grid top-to-bottom, workshop, end day). Belt strip is decorative, skipped in tab order. |
| A2 | **Screen reader labels** | `aria-label` on contracts with variable cost (e.g., "3 branches"). `aria-live="polite"` on counters. Animation speed toggle announced. Belt strip marked `aria-hidden="true"` (purely decorative). |
| A3 | **Color contrast** | WCAG 2.1 AA. Never color alone — icon + text + color always. |
| A4 | **Motion sensitivity** | `prefers-reduced-motion` → instant transitions. Belt strip chevrons static. In-app speed control (Normal/Fast/Off). No flashing/strobing. |
| A5 | **Touch targets** | 44×44px minimum on all buttons including ⚙ speed toggle. |
| A6 | **Focus management** | Focus to new screen heading on transition. Focus to first contract card (right main area) after tree arrival. |
| A7 | **Semantic structure** | `<section>` with headings for each panel. `<table>` for leaderboard. Belt strip + 2-column layout uses CSS grid, not nested tables. |
| A8 | **Timer** | `aria-live="off"` during play. Final time announced on results. |
| A9 | **Priority distinction** | Gold border + ⭐ + "PRIORITY" text + price. Never color alone. |
| A10 | **Leaf cap feedback** | "Blocked by Cap" text. Screen reader announcement. |
| A11 | **Animation non-blocking** | Board stays interactive during fulfillment. Rapid assigns queue/overlap on belt strip. Tree arrival skippable. |

---

## Open Design Questions

| # | Question | Options | Impact |
|---|----------|---------|--------|
| Q1 | **Drag vs click?** | Click primary, drag as progressive enhancement (desktop). Could drag from left sidebar supply → belt strip → contract card grid. | Click is more accessible. |
| Q2 | **Contract layout?** | Grid of cards in right main area (up to 4 across, 2 rows). | Fits ~8 visible cards, Workshop below. |
| Q3 | **Cellar prominence?** | Always-visible below Supply in left sidebar. Underground visual (dark bg, plank shelves). | Stacked in same sidebar keeps spatial grouping tight. |
| Q4 | **Fulfilled contracts position?** | Workshop section below contracts grid in right main area. | Keeps all contract state visible on same panel. |
| Q5 | **Carry-over style?** | Same section in right main area, worn style + "Day N" badge. | Prevents ignoring new contracts. |
| Q6 | **Timer format?** | M:SS.T | Clean, sufficient precision. |
| Q7 | **Shop layout?** | Stacked vertical. | Better for tier detail + mobile. |
| Q8 | **Belt idle animation?** | Chevrons scroll continuously in belt strip even when no items in transit. Static when speed=Off or reduced motion. | Adds factory ambiance, teaches mechanic. |
| Q9 | **Belt strip height?** | ~70px on desktop, ~50px on mobile. | Must be tall enough for item emojis to ride visibly. |
| Q10 | **Multiple simultaneous belt strip items?** | Queue rapid assigns — items stagger on belt strip with ~0.3s delay. | Prevents visual overlap, creates satisfying train effect. |
