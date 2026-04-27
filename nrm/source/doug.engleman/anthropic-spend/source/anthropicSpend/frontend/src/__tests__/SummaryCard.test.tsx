// Verifies: SPEC.md F19 — summary KPI cards rendered with label, value, icon

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SummaryCard } from '../components/SummaryCard';

describe('SummaryCard', () => {
  it('renders the label text', () => {
    // Arrange + Act
    render(<SummaryCard label="Total (Selected Period)" value="$12.3456" icon="payments" />);

    // Assert
    expect(screen.getByText('Total (Selected Period)')).toBeInTheDocument();
  });

  it('renders the value text', () => {
    // Arrange + Act
    render(<SummaryCard label="MTD Spend" value="$99.0000" icon="calendar_today" />);

    // Assert
    expect(screen.getByText('$99.0000')).toBeInTheDocument();
  });

  it('renders the icon text (material icon name)', () => {
    // Arrange + Act
    render(<SummaryCard label="Active Keys" value="5" icon="vpn_key" />);

    // Assert — material-icons renders as text content
    expect(screen.getByText('vpn_key')).toBeInTheDocument();
  });

  it('icon has text-accent class when accent=true', () => {
    // Arrange + Act
    render(<SummaryCard label="Accent Card" value="$1.0000" icon="star" accent={true} />);

    // Assert
    const iconEl = screen.getByText('star');
    expect(iconEl).toHaveClass('text-accent');
  });

  it('icon has text-primary class when accent is not set', () => {
    // Arrange + Act
    render(<SummaryCard label="Normal Card" value="$2.0000" icon="star" />);

    // Assert
    const iconEl = screen.getByText('star');
    expect(iconEl).toHaveClass('text-primary');
    expect(iconEl).not.toHaveClass('text-accent');
  });

  it('renders subtext when provided', () => {
    // Arrange + Act
    render(<SummaryCard label="MTD" value="$10.00" icon="info" subtext="vs last month" />);

    // Assert
    expect(screen.getByText('vs last month')).toBeInTheDocument();
  });
});
