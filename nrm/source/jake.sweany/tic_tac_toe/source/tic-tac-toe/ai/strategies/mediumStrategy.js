import { PLAYER_X, PLAYER_O, WIN_PATTERNS } from '../../game/constants.js';
import { AILogger } from '../AILogger.js';

function findWinningMove(board, player) {
  for (const pattern of WIN_PATTERNS) {
    const cells = pattern.map((i) => board[i]);
    const playerCount = cells.filter((c) => c === player).length;
    const emptyIndex = pattern.find((i) => board[i] === null);

    if (playerCount === 2 && emptyIndex !== undefined) {
      return emptyIndex;
    }
  }
  return -1;
}

export function mediumStrategy(board) {
  const logger = new AILogger();
  const moveNumber = board.filter((c) => c !== null).length + 1;
  logger.createEntry(moveNumber);

  const toRC = (i) => ({ r: Math.floor(i / 3) + 1, c: (i % 3) + 1 });

  // 1. Check for winning move (O)
  const winMove = findWinningMove(board, PLAYER_O);
  if (winMove !== -1) {
    const { r, c } = toRC(winMove);
    logger.addStep(
      `Checking for winning move... Yes → Win at cell ${winMove} (row ${r}, col ${c})`,
    );
    return { index: winMove, log: logger.finalize(winMove) };
  }
  logger.addStep('Checking for winning move... No');

  // 2. Check for block (X about to win)
  const blockMove = findWinningMove(board, PLAYER_X);
  if (blockMove !== -1) {
    const { r, c } = toRC(blockMove);
    logger.addStep(
      `Checking for block... Yes → Blocking at cell ${blockMove} (row ${r}, col ${c})`,
    );
    return { index: blockMove, log: logger.finalize(blockMove) };
  }
  logger.addStep('Checking for block... No block needed');

  // 3. Take center
  if (board[4] === null) {
    logger.addStep('Taking center → cell 4 (row 2, col 2)');
    return { index: 4, log: logger.finalize(4) };
  }
  logger.addStep('Center taken');

  // 4. Take a corner
  const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
  if (corners.length > 0) {
    const index = corners[Math.floor(Math.random() * corners.length)];
    const { r, c } = toRC(index);
    logger.addStep(`Taking corner → cell ${index} (row ${r}, col ${c})`);
    return { index, log: logger.finalize(index) };
  }

  // 5. Take any open cell
  const open = board
    .map((cell, i) => (cell === null ? i : -1))
    .filter((i) => i !== -1);
  const index = open[Math.floor(Math.random() * open.length)];
  const { r, c } = toRC(index);
  logger.addStep(`Taking open cell → cell ${index} (row ${r}, col ${c})`);
  return { index, log: logger.finalize(index) };
}
