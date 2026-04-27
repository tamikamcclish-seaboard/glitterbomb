import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmDialog } from '../../../components/shared/ConfirmDialog/ConfirmDialog';

describe('ConfirmDialog', () => {
  const defaultProps = {
    message: 'Are you sure?',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    isOpen: true,
  };

  it('does not render when isOpen=false', () => {
    render(<ConfirmDialog {...defaultProps} isOpen={false} />);

    expect(screen.queryByText('Are you sure?')).not.toBeInTheDocument();
  });

  it('renders message when isOpen=true', () => {
    render(<ConfirmDialog {...defaultProps} />);

    expect(screen.getByText('Are you sure?')).toBeInTheDocument();
  });

  it('clicking Yes calls onConfirm', () => {
    const onConfirm = vi.fn();
    render(<ConfirmDialog {...defaultProps} onConfirm={onConfirm} />);

    fireEvent.click(screen.getByText('Yes'));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('clicking Cancel calls onCancel', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...defaultProps} onCancel={onCancel} />);

    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('ESC keypress calls onCancel', () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...defaultProps} onCancel={onCancel} />);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalled();
  });

  it('Tab at last focusable wraps to first', () => {
    render(<ConfirmDialog {...defaultProps} />);

    const buttons = screen.getAllByRole('button');
    const lastButton = buttons[buttons.length - 1];
    lastButton.focus();

    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('Shift+Tab at first focusable wraps to last', () => {
    render(<ConfirmDialog {...defaultProps} />);

    const buttons = screen.getAllByRole('button');
    const firstButton = buttons[0];
    firstButton.focus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
  });
});
