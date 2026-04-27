import { render, screen } from '@testing-library/react';
import StatusPill from '../components/StatusPill';

describe('StatusPill', () => {
  it('renders the status text', () => {
    render(<StatusPill status="Received" />);
    expect(screen.getByText('Received')).toBeInTheDocument();
  });

  it('renders different statuses', () => {
    const { rerender } = render(<StatusPill status="Under Review" />);
    expect(screen.getByText('Under Review')).toBeInTheDocument();

    rerender(<StatusPill status="Closed" />);
    expect(screen.getByText('Closed')).toBeInTheDocument();
  });

  it('renders as a chip element', () => {
    render(<StatusPill status="Feedback Sent" />);
    const chip = screen.getByText('Feedback Sent').closest('.MuiChip-root');
    expect(chip).toBeInTheDocument();
  });
});
