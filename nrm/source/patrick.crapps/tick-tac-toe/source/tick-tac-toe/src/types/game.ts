/** Player mark */
export type Player = 'X' | 'O';

/** Score tallies */
export interface Scores {
  x: number;
  o: number;
  draws: number;
}

/** Full game state (managed in App component) */
export interface GameState {
  board: (Player | null)[];   // 9 cells, left-to-right, top-to-bottom
  xIsNext: boolean;            // true = X's turn, false = O's turn
  scores: Scores;              // cumulative across rounds
}

/** Result of calculateWinner() */
export interface WinResult {
  winner: Player;
  line: number[];              // indices of the 3 winning cells
}
