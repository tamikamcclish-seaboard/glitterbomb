import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';

/** Get a cell button by its board index (0–8). */
function getCell(index: number): HTMLElement {
  const row = Math.floor(index / 3) + 1;
  const col = (index % 3) + 1;
  return screen.getByLabelText(new RegExp(`Row ${row}, Column ${col}`));
}

/** Click a sequence of cell indices. */
async function playMoves(
  user: ReturnType<typeof userEvent.setup>,
  moves: number[],
) {
  for (const index of moves) {
    await user.click(getCell(index));
  }
}

/** Get the displayed score value next to a label ("X Wins", "O Wins", "Draws"). */
function getScoreValue(label: string): string {
  const labelEl = screen.getByText(label);
  const valueEl = labelEl.nextElementSibling;
  return valueEl?.textContent ?? '';
}

describe('App integration tests', () => {
  it('should show X wins when X completes the top row', async () => {
    const user = userEvent.setup();
    render(<App />);

    // X: cells 0, 1, 2 | O: cells 3, 4
    await playMoves(user, [0, 3, 1, 4, 2]);

    expect(screen.getByText('X Wins!')).toBeInTheDocument();
    expect(getScoreValue('X Wins')).toBe('1');
  });

  it('should show O wins when O completes the left column', async () => {
    const user = userEvent.setup();
    render(<App />);

    // X: cells 1, 4, 8 | O: cells 0, 3, 6
    await playMoves(user, [1, 0, 4, 3, 8, 6]);

    expect(screen.getByText('O Wins!')).toBeInTheDocument();
    expect(getScoreValue('O Wins')).toBe('1');
  });

  it('should show draw when all cells are filled with no winner', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Board result: X O X / X O O / O X X — no three in a row
    await playMoves(user, [0, 1, 2, 4, 3, 5, 7, 6, 8]);

    expect(screen.getByText("It's a Draw!")).toBeInTheDocument();
    expect(getScoreValue('Draws')).toBe('1');
  });

  it('should preserve scores after New Game', async () => {
    const user = userEvent.setup();
    render(<App />);

    // X wins top row
    await playMoves(user, [0, 3, 1, 4, 2]);
    expect(getScoreValue('X Wins')).toBe('1');

    // Start a new game
    await user.click(screen.getByText('New Game'));

    // All cells should be empty
    for (let i = 0; i < 9; i++) {
      expect(getCell(i)).toHaveTextContent('');
    }

    expect(screen.getByText("X's Turn")).toBeInTheDocument();
    // Score should persist
    expect(getScoreValue('X Wins')).toBe('1');
  });

  it('should zero all scores on Reset Scores', async () => {
    const user = userEvent.setup();
    render(<App />);

    // X wins
    await playMoves(user, [0, 3, 1, 4, 2]);

    // New game, then O wins
    await user.click(screen.getByText('New Game'));
    await playMoves(user, [1, 0, 4, 3, 8, 6]);

    // Reset everything
    await user.click(screen.getByText('Reset Scores'));

    expect(getScoreValue('X Wins')).toBe('0');
    expect(getScoreValue('O Wins')).toBe('0');
    expect(getScoreValue('Draws')).toBe('0');
    expect(screen.getByText("X's Turn")).toBeInTheDocument();
  });

  it('should not allow clicking an occupied cell', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Place X at cell 0
    await user.click(getCell(0));
    expect(getCell(0)).toHaveTextContent('X');

    // Try to click cell 0 again — should have no effect
    await user.click(getCell(0));
    expect(getCell(0)).toHaveTextContent('X');
    expect(screen.getByText("O's Turn")).toBeInTheDocument();
  });

  it('should not allow clicks after game over', async () => {
    const user = userEvent.setup();
    render(<App />);

    // X wins top row
    await playMoves(user, [0, 3, 1, 4, 2]);
    expect(screen.getByText('X Wins!')).toBeInTheDocument();

    // Try clicking an empty cell — should have no effect
    await user.click(getCell(5));
    expect(getCell(5)).toHaveTextContent('');
    expect(screen.getByText('X Wins!')).toBeInTheDocument();
  });
});
