import type { Player, WinResult } from '../types/game';

/** All 8 possible winning lines (indices into the 9-cell board) */
export const WINNING_LINES: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],  // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8],  // columns
  [0, 4, 8], [2, 4, 6],              // diagonals
];

/**
 * Check if there is a winner on the board.
 * Returns a WinResult with the winner and the winning line indices, or null if no winner.
 */
export function calculateWinner(board: (Player | null)[]): WinResult | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as Player, line };
    }
  }
  return null;
}

/**
 * Check if the game is a draw (all cells filled, no winner).
 */
export function checkDraw(board: (Player | null)[]): boolean {
  return !calculateWinner(board) && board.every(cell => cell !== null);
}
