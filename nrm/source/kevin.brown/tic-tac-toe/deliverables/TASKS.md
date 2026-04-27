# Tic Tac Toe — Pigs & Bacon Edition — Tasks

> **Status:** In Progress
> **Spec:** [SPEC.md](SPEC.md)
> **Plan:** [PLAN.md](PLAN.md)
> **Date:** 2026-03-26
> **Approved by:** —

---

## Progress

- **Total:** 21
- **Complete:** 0 ✅
- **In Progress:** 0 🔄
- **Blocked:** 0 🚫
- **Remaining:** 21 ⬜

---

## Milestone 1 — Foundation (Scaffold + Game Engine + Board)

> Delivers: Project structure with 3 files, core game engine, rendered 3x3 board with SVG markers, farm background. Playable 2-player hot-seat at end.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 1 | ⚡ Dev | **Scaffold project** — `source/tic-tac-toe/` with index.html, styles.css, game.js. HTML: fonts, SVG templates. CSS: tokens, reset. JS: stubs. | 3 files; no console errors | ⬜ |
| 2 | ⚡ Dev | **Farm background** — Port SVG scene from prototype. Sky, sun, clouds, hills, barn, silo, fence, ground. Fixed, z-0, 40% opacity. | Farm visible in browser | ⬜ |
| 3 | ⚡ Dev | **Game Engine** — WIN_LINES, state vars, handleCellClick, placeMarker, checkEnd, getWinner, resetBoard. All 8 wins + draw. | Win/draw works; turns alternate | ⬜ |
| 4 | ⚡ Dev | **Renderer** — createBoard, SVG injection, turn indicator, 3x3 grid, popIn animation, ARIA, keyboard nav. | Board renders; markers animate; keyboard works | ⬜ |
| 5 | ⚡ Dev | **Welcome Screen + Coin Flip** — Title, mode buttons, difficulty picker, Start button. On Start: animated pig-themed coin flip (🐷/🥓 coin spins ~1.5s, reveals "Bacon goes first!" or "Pig goes first!"), then transitions to game board with correct starting player. Coin flip also triggers on Play Again. | Welcome on load; Start triggers coin flip animation; first player randomized; vs Computer: computer moves first if Pig selected | ⬜ |
| 6 | ⚡ Dev | **Result overlay + actions** — Win/draw messages, showResult, playAgain, newGame. Play Again triggers coin flip before resetting board. | Overlay works; Play Again keeps scores; New Game resets; Play Again triggers coin flip | ⬜ |
| 7 | 🧪 Test | **M1 tests** — TC1-TC7, TC9, TC13, TC15, TC-NF3, TC-NF5. | 100% pass | ⬜ |

---

## Milestone 2 — AI + Scoreboard + Stats

> Delivers: vs Computer (Easy + Hard AI), session scoreboard, stats dashboard.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 8 | ⚡ Dev | **AI Module** — getComputerMove, Easy (random), Hard (minimax). 400ms delay. computerThinking flag. | Easy random; Hard unbeatable; delay works | ⬜ |
| 9 | ⚡ Dev | **Scoreboard** — scores object, updateScoreboard, UI. Persists on Play Again, resets on New Game. | Accurate; persists/resets correctly | ⬜ |
| 10 | ⚡ Dev | **Stats Dashboard** — stats object, move tracking, panel (slide-out 320px), Total Games, Win %, Fastest/Longest. Stats button. | Panel works; data correct; resets on New Game | ⬜ |
| 11 | 🧪 Test | **M2 tests** — TC8, TC10-TC12, TC19 + M1 regression. | 100% pass | ⬜ |

---

## Milestone 3 — Visual Polish + Effects

> Delivers: Hover preview, confetti, transitions, win highlight, easter egg.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 12 | ⚡ Dev | **Hover preview (F14)** — 30% ghost SVG on hover, updateHoverPreviews. | Ghost on hover; correct player; none on taken | ⬜ |
| 13 | ⚡ Dev | **Screen transitions (F16)** — slideOutLeft/slideInRight 350ms, showScreen update. | Smooth transitions; no instant swap | ⬜ |
| 14 | ⚡ Dev | **Victory confetti (F15)** — `launchConfetti(type)` with two modes: 'bacon' (🥓 rain for wins) and 'axe' (🪓 rain when player loses to computer). 50 emoji particles, random layout, 2.5s fall, 3.5s cleanup. No confetti on draws. | Bacon confetti on win; axe confetti on loss vs computer; none on draw; cleans up | ⬜ |
| 15 | ⚡ Dev | **Win highlight (F12)** — .win-cell, pulseGlow animation, highlightWin. | Winning cells pulse gold | ⬜ |
| 16 | ⚡ Dev | **Easter egg (F18)** — Barn 5-click, pig dance at barn door, 3s animation. | Dance triggers; no UI hint | ⬜ |
| 17 | 🧪 Test | **M3 tests** — TC14, TC16-TC18, TC20 + M1/M2 regression. | 100% pass | ⬜ |

---

## Milestone 4 — Quality + Documentation + Release

> Delivers: Full testing, docs, release.

| # | Agent | Task | Done Condition | Status |
|---|-------|------|----------------|--------|
| 18 | 🧪 Test | **Pre-release full test** — TC1-TC20 + TC-NF1-NF8. Chrome/Edge/Firefox. 375/768/1440px. | 100% all 28 cases | ⬜ |
| 19 | 📋 Doc | **Documentation** — README.md: description, how to play, features, controls, structure. | README complete | ⬜ |
| 20 | 🚀 RM | **Push to dev** — Stage all, commit, push. | Pushed to dev | ⬜ |

---

## Dependencies

```
M1: T1 -> T2,T3,T4 -> T5 -> T6 -> T7
M2: T8,T9 -> T10 -> T11
M3: T12,T13,T14,T15,T16 -> T17
M4: T18 -> T19 -> T20
```

---

## Status Legend

| Icon | Meaning |
|------|---------|
| ⬜ | Not started |
| 🔄 | In progress |
| ✅ | Complete |
| 🚫 | Blocked |
| ⏭️ | Skipped |

---

## Blocker Log

| Task # | Blocker | Resolution | Resolved |
|--------|---------|------------|----------|
