// Verifies: SPEC.md F16 — spend over time rendered as line chart
// Verifies: SPEC.md F17 — empty state shown when no data for selected range

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { SpendLineChart } from '../components/SpendLineChart';
import type { DailyBucket } from '../store/spendStore';

// ── mock recharts ────────────────────────────────────────────────────────────

vi.mock('recharts', () => ({
  LineChart: ({ children }: { children: React.ReactNode }) => <div data-testid="line-chart">{children}</div>,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// ── fixtures ─────────────────────────────────────────────────────────────────

const sampleData: DailyBucket[] = [
  { date: '2025-03-01', totalSpendUsd: 1.5, byKey: { 'key-1': 1.5 } },
  { date: '2025-03-02', totalSpendUsd: 2.25, byKey: { 'key-1': 2.25 } },
];

// ── tests ─────────────────────────────────────────────────────────────────────

describe('SpendLineChart', () => {
  it('renders line-chart container when data is provided', () => {
    // Arrange + Act
    render(<SpendLineChart data={sampleData} />);

    // Assert
    expect(screen.getByTestId('line-chart')).toBeInTheDocument();
  });

  it('renders "No data for selected range" when data is empty', () => {
    // Arrange + Act
    render(<SpendLineChart data={[]} />);

    // Assert
    expect(screen.getByText('No data for selected range')).toBeInTheDocument();
    expect(screen.queryByTestId('line-chart')).not.toBeInTheDocument();
  });
});
