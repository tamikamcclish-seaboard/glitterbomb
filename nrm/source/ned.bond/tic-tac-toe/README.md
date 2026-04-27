# Heated Rivalry

A football-themed Tic Tac Toe game featuring the Las Vegas Raiders vs the Kansas City Chiefs. The game is played across four quarters with optional overtime, team-colored possession indicators, coin-toss sequences, scoring, celebration effects, and saved progress in a single HTML file.

## Launch

- Open `Heated Rivalry.html` in any modern browser.
- No build step or server is required.

## How It Works

1. The game begins with a coin toss for Quarter 1.
2. The board is hidden while the coin toss animation is happening.
3. Once the toss finishes, the board appears and play begins.
4. Players alternate turns on the 3x3 board until a quarter win or tie.
5. After Quarter 2, the game pauses for 5 seconds, then begins halftime and plays the Chiefs Kingdom YouTube video for 1 minute before Quarter 3 starts automatically.
6. After the other non-final quarters, continue with `New Quarter`.
7. If the score is tied after four quarters, use `Overtime` to trigger a new coin toss.
8. After the final result, the board is hidden and the game-over message remains on screen with the `Start New Game` button.

## Game Flow

| Phase | Behavior |
|-------|----------|
| Quarter 1 | Starts with a coin toss |
| Post-Q2 Pause | Triggers after Quarter 2 and waits 5 seconds before halftime starts |
| Halftime | Begins after Quarter 2, shows a single halftime label, and plays the YouTube video for 60 seconds |
| Quarters 2-4 | Starting possession alternates |
| Overtime | Uses a fresh coin toss |
| Game Over | Winner or tied-game message is shown and the board is hidden |

## Scoring

| Result | KC Points | LV Points |
|--------|-----------|-----------|
| Chiefs win quarter | +7 | - |
| Raiders win quarter | - | +7 |
| Quarter tie | +3 | +3 |

## Current UI Details

- Title shown on the page: `Las Vegas Raiders vs Kansas City Chiefs`
- Scoreboard order: `LV Points` first, `KC Points` second
- Quarter summary order: `LV` listed before `KC`
- Coin toss text color: gold
- Button text color: gold
- Possession text colors:
  - Chiefs possession: red
  - Raiders possession: silver

## Game-End Messaging

- Chiefs win: `The Kansas City Chiefs win the game!`
- Raiders win: `The Las Vegas Raiders win the game!`
- Full-game tie: `The game ended in a tie!`

Game wins trigger fireworks, sound, and the beer-cheers celebration before the new-game button appears.

## Buttons

| Button | When It Appears | Purpose |
|--------|------------------|---------|
| `New Quarter` | After quarters 1 and 3 | Starts the next quarter |
| `Overtime` | After quarter 4 ends tied | Starts overtime coin toss |
| `Start New Game` | After the full game ends | Resets scores, quarters, and saved state |

## Persistence

The game uses browser `localStorage` to save:

- total points
- quarter wins
- ties
- quarters played
- next starting team
- whether the pre-halftime pause is pending
- whether halftime is pending

Closing and reopening the page restores the saved game state until `Start New Game` is used.

## Assets and Requirements

- Launch file: `Heated Rivalry.html`
- Embedded halftime video: `https://www.youtube.com/embed/FowoI-Dv0io?si=-RpS3tSbmEJDuhiz`
- When opened via `file://`, YouTube may block embedded playback. In that case, halftime opens the video in a separate browser tab/window instead.
- Asset files in the repository:
  - `Chiefs_helmet.webp`
  - `Chiefs_logo.webp`
  - `Raiders_helmet.webp`
  - `Raiders_logo.webp`
- Background image path in CSS uses the local repo asset `wp9518554.jpg`, which works from localhost as long as the image remains beside `Heated Rivalry.html`
