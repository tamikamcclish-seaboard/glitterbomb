import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Cell from '../src/components/Cell/Cell';

describe('Cell', () => {
  it('renders X with correct text content', () => {
    render(<Cell value="X" isWinning={false} index={0} onClick={() => {}} disabled={false} />);
    expect(screen.getByRole('button')).toHaveTextContent('X');
  });

  it('renders O with correct text content', () => {
    render(<Cell value="O" isWinning={false} index={0} onClick={() => {}} disabled={false} />);
    expect(screen.getByRole('button')).toHaveTextContent('O');
  });

  it('renders empty when value is null', () => {
    render(<Cell value={null} isWinning={false} index={0} onClick={() => {}} disabled={false} />);
    expect(screen.getByRole('button')).toHaveTextContent('');
  });

  it('calls onClick when clicked and empty', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Cell value={null} isWinning={false} index={0} onClick={handleClick} disabled={false} />);

    await user.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when cell is occupied', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Cell value="X" isWinning={false} index={0} onClick={handleClick} disabled={false} />);

    await user.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('does not call onClick when disabled', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Cell value={null} isWinning={false} index={0} onClick={handleClick} disabled={true} />);

    await user.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('applies winning class when isWinning is true for X', () => {
    render(<Cell value="X" isWinning={true} index={0} onClick={() => {}} disabled={false} />);
    expect(screen.getByRole('button')).toHaveClass('winningX');
  });

  it('applies winning class when isWinning is true for O', () => {
    render(<Cell value="O" isWinning={true} index={0} onClick={() => {}} disabled={false} />);
    expect(screen.getByRole('button')).toHaveClass('winningO');
  });

  it('has correct aria-label for X value', () => {
    render(<Cell value="X" isWinning={false} index={4} onClick={() => {}} disabled={false} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Row 2, Column 2, X');
  });

  it('has correct aria-label for empty cell', () => {
    render(<Cell value={null} isWinning={false} index={0} onClick={() => {}} disabled={false} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Row 1, Column 1, empty');
  });
});
