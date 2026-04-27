import { calculateWinner, checkDraw, WINNING_LINES } from '../src/utils/gameLogic';
import { Player } from '../src/types/game';

/** Helper: create a 9-cell board with specific moves placed. */
function createBoard(moves: Record<number, Player>): (Player | null)[] {
  const board: (Player | null)[] = Array(9).fill(null);
  for (const [index, player] of Object.entries(moves)) {
    board[Number(index)] = player;
  }
  return board;
}

describe('WINNING_LINES', () => {
  it('contains exactly 8 winning combinations', () => {
    expect(WINNING_LINES).toHaveLength(8);
  });
});

describe('calculateWinner', () => {
  it('returns X winner for row 0 (indices 0,1,2)', () => {
    const board = createBoard({ 0: 'X', 1: 'X', 2: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([0, 1, 2]);
  });

  it('returns X winner for row 1 (indices 3,4,5)', () => {
    const board = createBoard({ 3: 'X', 4: 'X', 5: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([3, 4, 5]);
  });

  it('returns X winner for row 2 (indices 6,7,8)', () => {
    const board = createBoard({ 6: 'X', 7: 'X', 8: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([6, 7, 8]);
  });

  it('returns X winner for col 0 (indices 0,3,6)', () => {
    const board = createBoard({ 0: 'X', 3: 'X', 6: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([0, 3, 6]);
  });

  it('returns X winner for col 1 (indices 1,4,7)', () => {
    const board = createBoard({ 1: 'X', 4: 'X', 7: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([1, 4, 7]);
  });

  it('returns X winner for col 2 (indices 2,5,8)', () => {
    const board = createBoard({ 2: 'X', 5: 'X', 8: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([2, 5, 8]);
  });

  it('returns X winner for diagonal (indices 0,4,8)', () => {
    const board = createBoard({ 0: 'X', 4: 'X', 8: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([0, 4, 8]);
  });

  it('returns X winner for anti-diagonal (indices 2,4,6)', () => {
    const board = createBoard({ 2: 'X', 4: 'X', 6: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('X');
    expect(result!.line).toEqual([2, 4, 6]);
  });

  it('returns O winner for a winning line', () => {
    const board = createBoard({ 0: 'O', 1: 'O', 2: 'O' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.winner).toBe('O');
    expect(result!.line).toEqual([0, 1, 2]);
  });

  it('returns null for a partial board with no winner', () => {
    // X at 0,4 and O at 1 — no three in a row
    const board = createBoard({ 0: 'X', 1: 'O', 4: 'X' });
    expect(calculateWinner(board)).toBeNull();
  });

  it('returns null for an empty board', () => {
    const board: (Player | null)[] = Array(9).fill(null);
    expect(calculateWinner(board)).toBeNull();
  });

  it('returns the correct winning line indices', () => {
    // O wins via column 2 (indices 2,5,8)
    const board = createBoard({ 2: 'O', 5: 'O', 8: 'O', 0: 'X', 3: 'X' });
    const result = calculateWinner(board);
    expect(result).not.toBeNull();
    expect(result!.line).toEqual([2, 5, 8]);
  });
});

describe('checkDraw', () => {
  it('returns true when the board is full with no winner', () => {
    // Classic draw:
    // X | O | X
    // X | X | O
    // O | X | O
    const board = createBoard({
      0: 'X', 1: 'O', 2: 'X',
      3: 'X', 4: 'X', 5: 'O',
      6: 'O', 7: 'X', 8: 'O',
    });
    expect(checkDraw(board)).toBe(true);
  });

  it('returns false when the board has empty cells', () => {
    const board = createBoard({ 0: 'X', 1: 'O' });
    expect(checkDraw(board)).toBe(false);
  });

  it('returns false when there is a winner even if board is full', () => {
    // X wins row 0, board is full:
    // X | X | X
    // O | O | X
    // X | O | O
    const board = createBoard({
      0: 'X', 1: 'X', 2: 'X',
      3: 'O', 4: 'O', 5: 'X',
      6: 'X', 7: 'O', 8: 'O',
    });
    expect(checkDraw(board)).toBe(false);
  });
});
