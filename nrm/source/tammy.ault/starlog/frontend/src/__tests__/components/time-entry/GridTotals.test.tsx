import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import { GridTotals } from '../../../components/time-entry/GridTotals';
import type { TimeEntryLine } from '../../../types';

function makeLine(overrides: Partial<TimeEntryLine> = {}): TimeEntryLine {
  return {
    id: 1,
    taskItemId: 1,
    monday: 0,
    tuesday: 0,
    wednesday: 0,
    thursday: 0,
    friday: 0,
    notes: null,
    ...overrides,
  };
}

function renderTotals(lines: TimeEntryLine[]) {
  return render(
    <Table>
      <TableBody>
        <GridTotals lines={lines} />
      </TableBody>
    </Table>,
  );
}

describe('GridTotals', () => {
  it('calculates column totals correctly', () => {
    const lines = [
      makeLine({ monday: 4, tuesday: 3, wednesday: 5, thursday: 6, friday: 2 }),
      makeLine({ monday: 2, tuesday: 3, wednesday: 1, thursday: 2, friday: 4 }),
    ];

    renderTotals(lines);

    // Mon: 4+2=6, Tue: 3+3=6, Wed: 5+1=6, Thu: 6+2=8, Fri: 2+4=6
    const sixes = screen.getAllByText('6.00');
    expect(sixes).toHaveLength(4); // Mon, Tue, Wed, Fri
    expect(screen.getByText('8.00')).toBeInTheDocument(); // Thu (unique)
  });

  it('grand total is sum of all days', () => {
    const lines = [
      makeLine({ monday: 8, tuesday: 8, wednesday: 8, thursday: 8, friday: 8 }),
    ];

    renderTotals(lines);

    // Grand total = 8*5 = 40
    expect(screen.getByText('40.00')).toBeInTheDocument();
  });

  it('shows (OT) text when grand total is >= 45 hours', () => {
    const lines = [
      makeLine({ monday: 10, tuesday: 10, wednesday: 10, thursday: 10, friday: 5 }),
    ];

    renderTotals(lines);

    // 10+10+10+10+5 = 45
    expect(screen.getByText('45.00')).toBeInTheDocument();
    expect(screen.getByText('(OT)')).toBeInTheDocument();
  });

  it('does not show (OT) when under 45 hours', () => {
    const lines = [
      makeLine({ monday: 8, tuesday: 8, wednesday: 8, thursday: 8, friday: 8 }),
    ];

    renderTotals(lines);

    expect(screen.getByText('40.00')).toBeInTheDocument();
    expect(screen.queryByText('(OT)')).not.toBeInTheDocument();
  });

  it('shows Daily Totals label', () => {
    renderTotals([]);

    expect(screen.getByText('Daily Totals')).toBeInTheDocument();
  });

  it('handles empty lines with zero totals', () => {
    renderTotals([]);

    // All 5 day columns + grand total should be 0.00
    const zeros = screen.getAllByText('0.00');
    expect(zeros.length).toBeGreaterThanOrEqual(1);
  });
});
