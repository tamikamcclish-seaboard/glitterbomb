import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EstimatePanel } from '../../../components/EstimatePanel/EstimatePanel';
import type { EstimateResult, EstimateCategoryGroup } from '../../../engine/types';

function makeGroup(category: string, subtotal: number): EstimateCategoryGroup {
  if (subtotal === 0) {
    return { category, items: [], subtotal: 0 };
  }
  return {
    category,
    items: [
      { category, subItem: `${category} — Task A`, baseHours: subtotal * 0.6, adjustedHours: subtotal * 0.6 },
      { category, subItem: `${category} — Task B`, baseHours: subtotal * 0.4, adjustedHours: subtotal * 0.4 },
    ],
    subtotal,
  };
}

const mockEstimate: EstimateResult = {
  groups: [
    makeGroup('Frontend', 40),
    makeGroup('Backend', 30),
    makeGroup('Testing', 20),
    makeGroup('Empty Section', 0),
  ],
  subtotalHours: 90,
  reworkHours: 13.5,
  totalHours: 103.5,
  calendarDays: 17,
  startDate: '2026-04-08',
  endDate: '2026-04-25',
};

describe('EstimatePanel', () => {
  it('renders all non-zero groups and omits the zero group', () => {
    render(<EstimatePanel estimate={mockEstimate} />);

    expect(screen.getByText('Frontend')).toBeInTheDocument();
    expect(screen.getByText('Backend')).toBeInTheDocument();
    expect(screen.getByText('Testing')).toBeInTheDocument();
    expect(screen.queryByText('Empty Section')).not.toBeInTheDocument();
  });

  it('displays grand total value correctly', () => {
    render(<EstimatePanel estimate={mockEstimate} />);

    expect(screen.getByText('103.5h')).toBeInTheDocument();
  });

  it('has panel heading "Estimate Summary"', () => {
    render(<EstimatePanel estimate={mockEstimate} />);

    expect(screen.getByRole('heading', { name: 'Estimate Summary' })).toBeInTheDocument();
  });

  it('has aria-live="polite" on the grand total container', () => {
    render(<EstimatePanel estimate={mockEstimate} />);

    const liveRegion = screen.getByText('Grand Total').closest('[aria-live]');
    expect(liveRegion).toHaveAttribute('aria-live', 'polite');
  });
});
