import { easyStrategy } from './strategies/easyStrategy.js';
import { mediumStrategy } from './strategies/mediumStrategy.js';
import { hardStrategy } from './strategies/hardStrategy.js';

const THINKING_DELAY = 500;

const strategies = {
  easy: easyStrategy,
  medium: mediumStrategy,
  hard: hardStrategy,
};

export const AIEngine = {
  getMove(board, difficulty) {
    return new Promise((resolve) => {
      const strategyFn = strategies[difficulty];
      if (!strategyFn) {
        throw new Error(`Unknown difficulty: ${difficulty}`);
      }
      const result = strategyFn(board);
      setTimeout(() => resolve(result), THINKING_DELAY);
    });
  },
};
