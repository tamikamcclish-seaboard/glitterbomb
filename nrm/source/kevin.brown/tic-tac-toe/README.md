# 🥓 Tic Tac Toe — Pigs & Bacon Edition

A fun, farm-themed tic tac toe game where **Bacon (🥓)** plays against **Pig (🐷)**. Built with vanilla HTML, CSS, and JavaScript — no frameworks, no build tools. Just open `index.html` and play!

## Features

- **2-player hot-seat** and **vs Computer** modes
- **Easy** (random) and **Hard** (unbeatable minimax AI) difficulty
- Animated pig-themed **coin flip** before each round
- SVG bacon strips and pig markers
- Charming **farm background** with barn, hills, and sun
- Victory **confetti** (🥓 bacon rain for wins, 🪓 axe rain for losses vs computer)
- **Stats dashboard** tracking wins, streaks, and win rate
- Hover previews showing whose turn it is
- Smooth screen transitions
- Hidden **easter egg** (hint: try clicking the barn...)
- Fully **keyboard accessible**
- Respects `prefers-reduced-motion`
- Works **offline** — opens from `file://`

## How to Play

1. Open `index.html` in any modern browser
2. Pick a mode: **2 Player** or **vs Computer**
3. If vs Computer, choose **Easy** or **Hard**
4. Click **Start** — a coin flip decides who goes first!
5. Click (or Enter/Space) cells to place your marker
6. First to get **3 in a row** wins! 🎉

## Controls

| Input | Action |
|-------|--------|
| Mouse click / tap | Place marker on a cell |
| Tab | Navigate between cells |
| Enter / Space | Place marker (keyboard) |
| Stats button | View game statistics |

## File Structure

```
source/tic-tac-toe/
├── index.html   — Game structure, SVG templates, farm background
├── styles.css   — All styling, animations, responsive breakpoints
├── game.js      — Game engine, AI, renderer, UI controller
└── README.md    — This file
```

## Browser Support

Chrome · Edge · Firefox · Safari — works on mobile and desktop.

---

*May the best pig win. 🐷🥓*
