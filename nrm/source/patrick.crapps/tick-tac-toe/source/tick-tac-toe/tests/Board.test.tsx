import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Board from '../src/components/Board/Board';

const emptyBoard = Array(9).fill(null);

describe('Board', () => {
  it('renders 9 cells', () => {
    render(<Board cells={emptyBoard} winningLine={null} onCellClick={() => {}} gameOver={false} />);
    expect(screen.getAllByRole('button')).toHaveLength(9);
  });

  it('passes click events with correct index', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Board cells={emptyBoard} winningLine={null} onCellClick={handleClick} gameOver={false} />);

    const buttons = screen.getAllByRole('button');
    await user.click(buttons[4]); // center cell, index 4
    expect(handleClick).toHaveBeenCalledWith(4);
  });

  it('marks winning cells with isWinning styling', () => {
    const cells = [...emptyBoard];
    cells[0] = 'X';
    cells[1] = 'X';
    cells[2] = 'X';

    render(<Board cells={cells} winningLine={[0, 1, 2]} onCellClick={() => {}} gameOver={true} />);

    const buttons = screen.getAllByRole('button');
    // Winning cells should have winningX class
    expect(buttons[0]).toHaveClass('winningX');
    expect(buttons[1]).toHaveClass('winningX');
    expect(buttons[2]).toHaveClass('winningX');
    // Non-winning cells should not
    expect(buttons[3]).not.toHaveClass('winningX');
  });
});
