import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import PriorityBadge from '../PriorityBadge';
import { renderWithTheme } from '../../test/testUtils';

describe('PriorityBadge', () => {
  it('renders "High" with correct styling', () => {
    renderWithTheme(<PriorityBadge priority="High" />);

    const chip = screen.getByText('High');
    expect(chip).toBeInTheDocument();
    expect(chip).toHaveStyle({ color: '#c62828' });
  });

  it('renders "Medium" with correct styling', () => {
    renderWithTheme(<PriorityBadge priority="Medium" />);

    const chip = screen.getByText('Medium');
    expect(chip).toBeInTheDocument();
    expect(chip).toHaveStyle({ color: '#e65100' });
  });

  it('renders "Low" with correct styling', () => {
    renderWithTheme(<PriorityBadge priority="Low" />);

    const chip = screen.getByText('Low');
    expect(chip).toBeInTheDocument();
    expect(chip).toHaveStyle({ color: '#757575' });
  });
});
