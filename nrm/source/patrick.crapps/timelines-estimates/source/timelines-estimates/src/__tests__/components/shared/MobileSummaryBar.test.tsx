import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MobileSummaryBar } from '../../../components/shared/MobileSummaryBar/MobileSummaryBar';

describe('MobileSummaryBar', () => {
  it('renders with correct totalHours value', () => {
    render(<MobileSummaryBar totalHours={120} calendarDays={30} />);

    expect(screen.getByText('Total: 120h')).toBeInTheDocument();
  });

  it('renders with correct calendarDays value', () => {
    render(<MobileSummaryBar totalHours={120} calendarDays={30} />);

    expect(screen.getByText('Timeline: 30 days')).toBeInTheDocument();
  });
});
