import { render, screen } from '@testing-library/react';
import StatusBar from '../src/components/StatusBar/StatusBar';

describe('StatusBar', () => {
  it('shows "X\'s Turn" when xIsNext=true, no winner, no draw', () => {
    render(<StatusBar winner={null} isDraw={false} xIsNext={true} />);
    expect(screen.getByText("X's Turn")).toBeInTheDocument();
  });

  it('shows "O\'s Turn" when xIsNext=false, no winner, no draw', () => {
    render(<StatusBar winner={null} isDraw={false} xIsNext={false} />);
    expect(screen.getByText("O's Turn")).toBeInTheDocument();
  });

  it('shows "X Wins!" when winner is X', () => {
    render(<StatusBar winner="X" isDraw={false} xIsNext={false} />);
    expect(screen.getByText('X Wins!')).toBeInTheDocument();
  });

  it('shows "O Wins!" when winner is O', () => {
    render(<StatusBar winner="O" isDraw={false} xIsNext={true} />);
    expect(screen.getByText('O Wins!')).toBeInTheDocument();
  });

  it('shows "It\'s a Draw!" when isDraw is true', () => {
    render(<StatusBar winner={null} isDraw={true} xIsNext={true} />);
    expect(screen.getByText("It's a Draw!")).toBeInTheDocument();
  });
});
