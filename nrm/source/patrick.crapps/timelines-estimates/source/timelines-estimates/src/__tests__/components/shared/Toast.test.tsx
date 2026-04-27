import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Toast } from '../../../components/shared/Toast/Toast';

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders with message text', () => {
    render(<Toast message="Settings saved" onDismiss={vi.fn()} />);

    expect(screen.getByText('Settings saved')).toBeInTheDocument();
  });

  it('calls onDismiss after 3000ms', () => {
    const onDismiss = vi.fn();
    render(<Toast message="Settings saved" onDismiss={onDismiss} />);

    expect(onDismiss).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('has aria-live="polite"', () => {
    render(<Toast message="Settings saved" onDismiss={vi.fn()} />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });
});
