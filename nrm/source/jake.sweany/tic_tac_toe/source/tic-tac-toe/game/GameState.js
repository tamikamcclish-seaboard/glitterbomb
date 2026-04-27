import { PLAYER_X, PLAYER_O, BOARD_SIZE, STATUS, WIN_PATTERNS } from './constants.js';

export class GameState {
  #board;
  #currentPlayer;
  #winningLine;

  constructor() {
    this.#board = new Array(BOARD_SIZE).fill(null);
    this.#currentPlayer = PLAYER_X;
    this.#winningLine = null;
  }

  makeMove(index) {
    if (!Number.isInteger(index) || index < 0 || index >= BOARD_SIZE) {
      return false;
    }
    if (this.#board[index] !== null) {
      return false;
    }
    if (this.getStatus().status !== STATUS.PLAYING) {
      return false;
    }

    this.#board[index] = this.#currentPlayer;
    this.#detectWin();
    this.#currentPlayer = this.#currentPlayer === PLAYER_X ? PLAYER_O : PLAYER_X;
    return true;
  }

  reset() {
    this.#board = new Array(BOARD_SIZE).fill(null);
    this.#currentPlayer = PLAYER_X;
    this.#winningLine = null;
  }

  getBoard() {
    return [...this.#board];
  }

  getCurrentPlayer() {
    return this.#currentPlayer;
  }

  getWinningLine() {
    return this.#winningLine ? [...this.#winningLine] : null;
  }

  getStatus() {
    if (this.#winningLine) {
      const winner = this.#board[this.#winningLine[0]];
      return { status: STATUS.WIN, winner };
    }
    if (this.#board.every((cell) => cell !== null)) {
      return { status: STATUS.DRAW, winner: null };
    }
    return { status: STATUS.PLAYING, winner: null };
  }

  #detectWin() {
    for (const pattern of WIN_PATTERNS) {
      const [a, b, c] = pattern;
      if (
        this.#board[a] !== null &&
        this.#board[a] === this.#board[b] &&
        this.#board[a] === this.#board[c]
      ) {
        this.#winningLine = [a, b, c];
        return;
      }
    }
  }
}
