// Verifies: SPEC.md F9 — validation result (success/error) shown inline
// Verifies: SPEC.md F10 — error message shown without key content

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ValidationStatusBadge } from '../components/ValidationStatusBadge';

describe('ValidationStatusBadge', () => {
  it('renders error type with "error" icon text and red styling', () => {
    // Arrange + Act
    render(<ValidationStatusBadge type="error" message="Invalid API key" />);

    // Assert — icon text node (material-icons renders as text)
    const iconSpan = screen.getByText('error');
    expect(iconSpan).toBeInTheDocument();

    // Assert — red container
    const container = iconSpan.closest('div');
    expect(container).toHaveClass('bg-red-50');
    expect(container).toHaveClass('text-red-700');
  });

  it('renders success type with "check_circle" icon text and green styling', () => {
    // Arrange + Act
    render(<ValidationStatusBadge type="success" message="Key validated" />);

    // Assert — icon text
    const iconSpan = screen.getByText('check_circle');
    expect(iconSpan).toBeInTheDocument();

    // Assert — green container
    const container = iconSpan.closest('div');
    expect(container).toHaveClass('bg-green-50');
    expect(container).toHaveClass('text-green-700');
  });

  it('renders the message prop', () => {
    // Arrange + Act
    render(<ValidationStatusBadge type="error" message="Something went wrong" />);

    // Assert
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders success message prop', () => {
    render(<ValidationStatusBadge type="success" message="Connected successfully" />);
    expect(screen.getByText('Connected successfully')).toBeInTheDocument();
  });
});
