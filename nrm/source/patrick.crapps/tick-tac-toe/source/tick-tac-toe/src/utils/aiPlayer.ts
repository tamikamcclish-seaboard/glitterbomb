import type { Player } from '../types/game';
import { calculateWinner } from './gameLogic';

const AI_PLAYER: Player = 'O';
const HUMAN_PLAYER: Player = 'X';

/** Returns a random empty cell index, or -1 if no moves available. */
function getRandomMove(board: (Player | null)[]): number {
  const empty = board.reduce<number[]>((acc, cell, i) => {
    if (cell === null) acc.push(i);
    return acc;
  }, []);
  if (empty.length === 0) return -1;
  return empty[Math.floor(Math.random() * empty.length)];
}

/** Standard minimax returning a score (+10 AI wins, -10 human wins, 0 draw). */
function minimax(
  board: (Player | null)[],
  depth: number,
  isMaximizing: boolean,
  aiPlayer: Player,
  humanPlayer: Player,
): number {
  const result = calculateWinner(board);
  if (result) {
    return result.winner === aiPlayer ? 10 - depth : depth - 10;
  }
  if (board.every((cell) => cell !== null)) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = aiPlayer;
      best = Math.max(best, minimax(board, depth + 1, false, aiPlayer, humanPlayer));
      board[i] = null;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = humanPlayer;
      best = Math.min(best, minimax(board, depth + 1, true, aiPlayer, humanPlayer));
      board[i] = null;
    }
    return best;
  }
}

/** Returns the optimal cell index using full minimax. */
function getBestMove(board: (Player | null)[], aiPlayer: Player, humanPlayer: Player): number {
  let bestScore = -Infinity;
  let bestIndex = -1;
  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = aiPlayer;
    const score = minimax(board, 0, false, aiPlayer, humanPlayer);
    board[i] = null;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }
  return bestIndex;
}

/** Checks for an immediate win or block, otherwise picks a random move. */
function getSmartMove(board: (Player | null)[], aiPlayer: Player, humanPlayer: Player): number {
  // Check if AI can win in one move
  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = aiPlayer;
    if (calculateWinner(board)?.winner === aiPlayer) {
      board[i] = null;
      return i;
    }
    board[i] = null;
  }

  // Check if human can win in one move and block
  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = humanPlayer;
    if (calculateWinner(board)?.winner === humanPlayer) {
      board[i] = null;
      return i;
    }
    board[i] = null;
  }

  return getRandomMove(board);
}

/**
 * Returns the AI's chosen cell index based on difficulty (0–100).
 * difficulty 0 = always random; difficulty 100 = always minimax (unbeatable).
 */
export function getAiMove(board: (Player | null)[], difficulty: number, aiPlayer: Player = 'O'): number {
  const empty = board.filter((c) => c === null).length;
  if (empty === 0) return -1;

  const opponent: Player = aiPlayer === 'X' ? 'O' : 'X';

  // Clone board so minimax mutations don't affect the original
  const b = [...board];

  if (Math.random() * 100 < difficulty) {
    return getBestMove(b, aiPlayer, opponent);
  }

  if (difficulty <= 30) {
    return getRandomMove(b);
  }

  return getSmartMove(b, aiPlayer, opponent);
}
