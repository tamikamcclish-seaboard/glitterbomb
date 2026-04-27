// Verifies: SPEC.md F16 — spend by key rendered as stacked bar chart
// Verifies: SPEC.md F17 — empty state shown when no data
// Verifies: SPEC.md F18 — visibleKeys filter limits rendered bars

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { SpendStackedBarChart } from '../components/SpendStackedBarChart';
import type { DailyBucket } from '../store/spendStore';

// ── mock recharts ────────────────────────────────────────────────────────────

const renderedBars: string[] = [];

vi.mock('recharts', () => ({
  BarChart: ({ children }: { children: React.ReactNode }) => <div data-testid="bar-chart">{children}</div>,
  Bar: ({ dataKey }: { dataKey: string }) => {
    renderedBars.push(dataKey);
    return <div data-testid={`bar-${dataKey}`} />;
  },
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  Legend: () => null,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// ── fixtures ─────────────────────────────────────────────────────────────────

const sampleData: DailyBucket[] = [
  { date: '2025-03-01', totalSpendUsd: 3.0, byKey: { key1: 2.0, key2: 1.0 } },
  { date: '2025-03-02', totalSpendUsd: 4.5, byKey: { key1: 3.0, key2: 1.5 } },
];

// ── tests ─────────────────────────────────────────────────────────────────────

describe('SpendStackedBarChart', () => {
  beforeEach(() => {
    renderedBars.length = 0;
  });

  it('renders bar-chart container when data is provided and no visibleKeys filter', () => {
    // Arrange + Act
    render(<SpendStackedBarChart data={sampleData} visibleKeys={[]} />);

    // Assert
    expect(screen.getByTestId('bar-chart')).toBeInTheDocument();
  });

  it('renders "No data" when data is empty', () => {
    // Arrange + Act
    render(<SpendStackedBarChart data={[]} visibleKeys={[]} />);

    // Assert
    expect(screen.getByText('No data')).toBeInTheDocument();
    expect(screen.queryByTestId('bar-chart')).not.toBeInTheDocument();
  });

  it('renders only 1 Bar when visibleKeys filters to a single key', () => {
    // Arrange + Act
    render(<SpendStackedBarChart data={sampleData} visibleKeys={['key1']} />);

    // Assert — only key1 bar rendered
    expect(screen.getByTestId('bar-key1')).toBeInTheDocument();
    expect(screen.queryByTestId('bar-key2')).not.toBeInTheDocument();
  });
});
