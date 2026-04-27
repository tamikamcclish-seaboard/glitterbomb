import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import SummaryCards from '../SummaryCards';
import { renderWithTheme } from '../../test/testUtils';
import type { TaskSummary } from '../../types/task';

describe('SummaryCards', () => {
  const fullSummary: TaskSummary = {
    total: 12,
    todo: 4,
    inProgress: 3,
    done: 5,
    overdue: 2,
  };

  it('renders all 5 summary counts correctly', () => {
    renderWithTheme(<SummaryCards summary={fullSummary} />);

    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();

    expect(screen.getByText('To Do')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();

    expect(screen.getByText('Done')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();

    expect(screen.getByText('Overdue')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows overdue count in error color', () => {
    renderWithTheme(<SummaryCards summary={fullSummary} />);

    // The Overdue card value should use the error color from the theme (#F44336)
    const overdueValue = screen.getByText('2');
    expect(overdueValue).toBeInTheDocument();
    // Overdue uses theme.palette.error.main
    expect(overdueValue).toHaveStyle({ color: '#F44336' });
  });

  it('shows zero values when empty', () => {
    const emptySummary: TaskSummary = {
      total: 0,
      todo: 0,
      inProgress: 0,
      done: 0,
      overdue: 0,
    };

    renderWithTheme(<SummaryCards summary={emptySummary} />);

    const zeros = screen.getAllByText('0');
    expect(zeros).toHaveLength(5);
  });
});
