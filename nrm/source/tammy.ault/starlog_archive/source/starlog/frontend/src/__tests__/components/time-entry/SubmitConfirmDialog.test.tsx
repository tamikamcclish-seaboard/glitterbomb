import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SubmitConfirmDialog } from '../../../components/time-entry/SubmitConfirmDialog';

describe('SubmitConfirmDialog', () => {
  it('renders dialog with correct total hours when open', () => {
    render(
      <SubmitConfirmDialog
        open={true}
        totalHours={40}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText('Submit Time Entry?')).toBeInTheDocument();
    expect(screen.getByText('40.00')).toBeInTheDocument();
  });

  it('does not render content when closed', () => {
    render(
      <SubmitConfirmDialog
        open={false}
        totalHours={40}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.queryByText('Submit Time Entry?')).not.toBeInTheDocument();
  });

  it('displays fractional total hours formatted to two decimals', () => {
    render(
      <SubmitConfirmDialog
        open={true}
        totalHours={37.5}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText('37.50')).toBeInTheDocument();
  });

  it('calls onConfirm when Submit button is clicked', () => {
    const onConfirm = vi.fn();
    render(
      <SubmitConfirmDialog
        open={true}
        totalHours={40}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('calls onCancel when Cancel button is clicked', () => {
    const onCancel = vi.fn();
    render(
      <SubmitConfirmDialog
        open={true}
        totalHours={40}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('shows warning text about no editing after submission', () => {
    render(
      <SubmitConfirmDialog
        open={true}
        totalHours={40}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/once submitted, you cannot edit this entry/i),
    ).toBeInTheDocument();
  });
});
