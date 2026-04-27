export const PLAYER_X = 'X';
export const PLAYER_O = 'O';
export const BOARD_SIZE = 9;

export const STATUS = Object.freeze({
  PLAYING: 'playing',
  WIN: 'win',
  DRAW: 'draw',
});

export const WIN_PATTERNS = Object.freeze([
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]);
