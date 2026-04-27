import { render, screen } from '@testing-library/react';
import Scoreboard from '../src/components/Scoreboard/Scoreboard';

describe('Scoreboard', () => {
  it('displays correct score values for X, O, and draws', () => {
    render(<Scoreboard scores={{ x: 3, o: 1, draws: 2 }} />);

    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();

    expect(screen.getByText('X Wins')).toBeInTheDocument();
    expect(screen.getByText('O Wins')).toBeInTheDocument();
    expect(screen.getByText('Draws')).toBeInTheDocument();
  });

  it('renders three score cards', () => {
    render(<Scoreboard scores={{ x: 0, o: 0, draws: 0 }} />);

    expect(screen.getByText('X Wins')).toBeInTheDocument();
    expect(screen.getByText('O Wins')).toBeInTheDocument();
    expect(screen.getByText('Draws')).toBeInTheDocument();
  });
});
