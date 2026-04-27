import { render, screen, fireEvent } from '@testing-library/react';
import NotificationBanner from '../components/NotificationBanner';

describe('NotificationBanner', () => {
  const defaultProps = { count: 3, onView: vi.fn(), onDismiss: vi.fn() };

  it('renders the aging count', () => {
    render(<NotificationBanner {...defaultProps} />);
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('has role="alert"', () => {
    render(<NotificationBanner {...defaultProps} />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('calls onView when View button is clicked', () => {
    render(<NotificationBanner {...defaultProps} />);
    fireEvent.click(screen.getByText('View'));
    expect(defaultProps.onView).toHaveBeenCalled();
  });

  it('calls onDismiss when Dismiss button is clicked', () => {
    render(<NotificationBanner {...defaultProps} />);
    fireEvent.click(screen.getByText('Dismiss'));
    expect(defaultProps.onDismiss).toHaveBeenCalled();
  });

  it('uses singular when count is 1', () => {
    render(<NotificationBanner count={1} onView={vi.fn()} onDismiss={vi.fn()} />);
    expect(screen.getByText(/document awaiting/)).toBeInTheDocument();
  });
});
