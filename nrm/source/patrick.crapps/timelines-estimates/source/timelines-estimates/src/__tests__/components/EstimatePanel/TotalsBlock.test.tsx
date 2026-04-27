import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TotalsBlock } from '../../../components/EstimatePanel/TotalsBlock';

const defaultProps = {
  subtotalHours: 120.5,
  reworkHours: 18.1,
  totalHours: 138.6,
  calendarDays: 23,
  startDate: '2026-04-08',
  endDate: '2026-05-01',
};

describe('TotalsBlock', () => {
  it('renders subtotal hours with label', () => {
    render(<TotalsBlock {...defaultProps} />);

    expect(screen.getByText('Subtotal')).toBeInTheDocument();
    expect(screen.getByText('120.5h')).toBeInTheDocument();
  });

  it('renders rework hours with label', () => {
    render(<TotalsBlock {...defaultProps} />);

    expect(screen.getByText('Rework Buffer')).toBeInTheDocument();
    expect(screen.getByText('18.1h')).toBeInTheDocument();
  });

  it('renders grand total value', () => {
    render(<TotalsBlock {...defaultProps} />);

    expect(screen.getByText('Grand Total')).toBeInTheDocument();
    expect(screen.getByText('138.6h')).toBeInTheDocument();
  });

  it('renders calendar days', () => {
    render(<TotalsBlock {...defaultProps} />);

    expect(screen.getByText('Calendar Days')).toBeInTheDocument();
    expect(screen.getByText('23')).toBeInTheDocument();
  });

  it('renders start and end date strings', () => {
    render(<TotalsBlock {...defaultProps} />);

    expect(screen.getByText(/2026-04-08/)).toBeInTheDocument();
    expect(screen.getByText(/2026-05-01/)).toBeInTheDocument();
  });
});
