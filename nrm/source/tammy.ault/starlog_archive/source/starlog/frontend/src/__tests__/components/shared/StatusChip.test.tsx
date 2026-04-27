import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { StatusChip } from '../../../components/shared/StatusChip';

describe('StatusChip', () => {
  it('renders with correct text for Draft status', () => {
    render(<StatusChip status="Draft" />);
    expect(screen.getByText('Draft')).toBeInTheDocument();
  });

  it('renders with correct text for Submitted status', () => {
    render(<StatusChip status="Submitted" />);
    expect(screen.getByText('Submitted')).toBeInTheDocument();
  });

  it('renders with correct text for Approved status', () => {
    render(<StatusChip status="Approved" />);
    expect(screen.getByText('Approved')).toBeInTheDocument();
  });

  it('renders with correct text for Rejected status', () => {
    render(<StatusChip status="Rejected" />);
    expect(screen.getByText('Rejected')).toBeInTheDocument();
  });

  it('renders with correct aria-label per status', () => {
    render(<StatusChip status="Approved" />);
    expect(screen.getByLabelText('Status: Approved')).toBeInTheDocument();
  });

  it('applies Draft-specific blue styling', () => {
    render(<StatusChip status="Draft" />);
    const chip = screen.getByText('Draft');
    expect(chip).toHaveStyle({ color: '#1565C0' });
  });

  it('applies Submitted-specific orange styling', () => {
    render(<StatusChip status="Submitted" />);
    const chip = screen.getByText('Submitted');
    expect(chip).toHaveStyle({ color: '#E65100' });
  });

  it('applies Approved-specific green styling', () => {
    render(<StatusChip status="Approved" />);
    const chip = screen.getByText('Approved');
    expect(chip).toHaveStyle({ color: '#2E7D32' });
  });

  it('applies Rejected-specific red styling', () => {
    render(<StatusChip status="Rejected" />);
    const chip = screen.getByText('Rejected');
    expect(chip).toHaveStyle({ color: '#C62828' });
  });

  it('applies default styling for unknown status', () => {
    render(<StatusChip status="Unknown" />);
    const chip = screen.getByText('Unknown');
    expect(chip).toHaveStyle({ color: '#616161' });
  });
});
