import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import StatusBadge from '../StatusBadge';
import { renderWithTheme } from '../../test/testUtils';

describe('StatusBadge', () => {
  it('renders "To Do" with correct styling', () => {
    renderWithTheme(<StatusBadge status="To Do" />);

    const chip = screen.getByText('To Do');
    expect(chip).toBeInTheDocument();
    expect(chip).toHaveStyle({ color: '#1565c0' });
  });

  it('renders "In Progress" with correct styling', () => {
    renderWithTheme(<StatusBadge status="In Progress" />);

    const chip = screen.getByText('In Progress');
    expect(chip).toBeInTheDocument();
    expect(chip).toHaveStyle({ color: '#e65100' });
  });

  it('renders "Done" with correct styling', () => {
    renderWithTheme(<StatusBadge status="Done" />);

    const chip = screen.getByText('Done');
    expect(chip).toBeInTheDocument();
    expect(chip).toHaveStyle({ color: '#2e7d32' });
  });
});
