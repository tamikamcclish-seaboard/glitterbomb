import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import StatusChip from '../components/StatusChip';

describe('StatusChip', () => {
  it('renders Active label for active status', () => {
    render(<StatusChip status="active" />);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders Inactive label for inactive status', () => {
    render(<StatusChip status="inactive" />);
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  it('renders Pending label for pending status', () => {
    render(<StatusChip status="pending" />);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('renders Received label for received status', () => {
    render(<StatusChip status="received" />);
    expect(screen.getByText('Received')).toBeInTheDocument();
  });
});
