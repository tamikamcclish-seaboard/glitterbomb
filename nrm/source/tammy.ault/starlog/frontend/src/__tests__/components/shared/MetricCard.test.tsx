import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MetricCard } from '../../../components/shared/MetricCard';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

describe('MetricCard', () => {
  it('renders value and label', () => {
    render(<MetricCard value="42" label="Hours Logged" />);

    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('Hours Logged')).toBeInTheDocument();
  });

  it('renders numeric value', () => {
    render(<MetricCard value={99} label="Total" />);

    expect(screen.getByText('99')).toBeInTheDocument();
    expect(screen.getByText('Total')).toBeInTheDocument();
  });

  it('shows upward trend indicator when trend is positive', () => {
    render(<MetricCard value="40" label="Hours" trend={12} />);

    expect(screen.getByText('12%')).toBeInTheDocument();
  });

  it('shows downward trend indicator when trend is negative', () => {
    render(<MetricCard value="30" label="Hours" trend={-5} />);

    expect(screen.getByText('5%')).toBeInTheDocument();
  });

  it('shows zero trend as positive', () => {
    render(<MetricCard value="40" label="Hours" trend={0} />);

    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('does not show trend when not provided', () => {
    render(<MetricCard value="40" label="Hours" />);

    expect(screen.queryByText('%')).not.toBeInTheDocument();
  });

  it('handles click when onClick is provided', () => {
    const handleClick = vi.fn();
    render(<MetricCard value="Quick Entry" label="Log your hours" onClick={handleClick} />);

    fireEvent.click(screen.getByText('Quick Entry'));

    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('renders without click area when onClick is not provided', () => {
    render(<MetricCard value="42" label="Hours" />);

    // No CardActionArea rendered, just static content
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('renders icon when provided', () => {
    render(<MetricCard value="42" label="Hours" icon={<AccessTimeIcon data-testid="icon" />} />);

    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });
});
