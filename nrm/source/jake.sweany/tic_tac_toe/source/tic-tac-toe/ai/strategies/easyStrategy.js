import { AILogger } from '../AILogger.js';

export function easyStrategy(board) {
  const logger = new AILogger();
  const emptyCells = board
    .map((cell, i) => (cell === null ? i : -1))
    .filter((i) => i !== -1);

  logger.createEntry(board.filter((c) => c !== null).length + 1);
  logger.addStep('Selecting random empty cell...');
  logger.addStep(`Available: ${emptyCells.length} empty cells`);

  const index = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;

  logger.addStep(`Chose cell ${index} → (row ${row}, col ${col})`);
  const log = logger.finalize(index);

  return { index, log };
}
