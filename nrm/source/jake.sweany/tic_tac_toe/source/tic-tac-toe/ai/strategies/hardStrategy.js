import { PLAYER_X, PLAYER_O, WIN_PATTERNS } from '../../game/constants.js';
import { AILogger } from '../AILogger.js';

function checkWinner(board) {
  for (const [a, b, c] of WIN_PATTERNS) {
    if (board[a] !== null && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}

function isFull(board) {
  return board.every((c) => c !== null);
}

function minimax(board, depth, isMaximizing, alpha, beta, stats) {
  const winner = checkWinner(board);
  if (winner === PLAYER_O) return 10 - depth;
  if (winner === PLAYER_X) return depth - 10;
  if (isFull(board)) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = PLAYER_O;
      stats.evaluated++;
      const score = minimax(board, depth + 1, false, alpha, beta, stats);
      board[i] = null;
      best = Math.max(best, score);
      alpha = Math.max(alpha, score);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue;
      board[i] = PLAYER_X;
      stats.evaluated++;
      const score = minimax(board, depth + 1, true, alpha, beta, stats);
      board[i] = null;
      best = Math.min(best, score);
      beta = Math.min(beta, score);
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function hardStrategy(board) {
  const logger = new AILogger();
  const moveNumber = board.filter((c) => c !== null).length + 1;
  logger.createEntry(moveNumber);

  const toRC = (i) => ({ r: Math.floor(i / 3) + 1, c: (i % 3) + 1 });
  const stats = { evaluated: 0 };

  let bestScore = -Infinity;
  let bestMove = -1;
  const workingBoard = [...board];

  logger.addStep('Running minimax with alpha-beta pruning...');

  for (let i = 0; i < 9; i++) {
    if (workingBoard[i] !== null) continue;
    workingBoard[i] = PLAYER_O;
    stats.evaluated++;
    const score = minimax(workingBoard, 0, false, -Infinity, Infinity, stats);
    workingBoard[i] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }

  const { r, c } = toRC(bestMove);
  logger.addStep(`Evaluated ${stats.evaluated} possible moves`);
  logger.addStep(`Best score: ${bestScore > 0 ? '+' : ''}${bestScore} at cell ${bestMove} (row ${r}, col ${c})`);

  return { index: bestMove, log: logger.finalize(bestMove) };
}
