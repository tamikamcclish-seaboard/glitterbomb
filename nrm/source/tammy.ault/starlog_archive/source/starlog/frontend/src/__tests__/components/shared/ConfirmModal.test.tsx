import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ConfirmModal } from '../../../components/shared/ConfirmModal';

describe('ConfirmModal', () => {
  const baseProps = {
    open: true,
    title: 'Delete Entry',
    message: 'Are you sure you want to delete this entry?',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  it('renders title and message when open', () => {
    render(<ConfirmModal {...baseProps} />);

    expect(screen.getByText('Delete Entry')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete this entry?')).toBeInTheDocument();
  });

  it('does not render content when closed', () => {
    render(<ConfirmModal {...baseProps} open={false} />);

    expect(screen.queryByText('Delete Entry')).not.toBeInTheDocument();
  });

  it('confirm button calls onConfirm', () => {
    const onConfirm = vi.fn();
    render(<ConfirmModal {...baseProps} onConfirm={onConfirm} />);

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('cancel button calls onCancel', () => {
    const onCancel = vi.fn();
    render(<ConfirmModal {...baseProps} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('renders custom button text', () => {
    render(
      <ConfirmModal
        {...baseProps}
        confirmText="Yes, delete"
        cancelText="No, keep"
      />,
    );

    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'No, keep' })).toBeInTheDocument();
  });
});
