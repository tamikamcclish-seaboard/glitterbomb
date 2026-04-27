// Verifies: SPEC.md F27 — confirmation modal blocks accidental deletion
// Verifies: SPEC.md F28 — modal has accessible role and focus management

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmationModal } from '../components/ConfirmationModal';

// ── helpers ──────────────────────────────────────────────────────────────────

function renderModal(overrides: Partial<Parameters<typeof ConfirmationModal>[0]> = {}) {
  const props = {
    title: 'Delete API Key',
    message: 'This action cannot be undone.',
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };
  return { ...render(<ConfirmationModal {...props} />), props };
}

// ── tests ─────────────────────────────────────────────────────────────────────

describe('ConfirmationModal', () => {
  it('renders the title prop', () => {
    // Arrange + Act
    renderModal({ title: 'Remove Key?' });

    // Assert
    expect(screen.getByText('Remove Key?')).toBeInTheDocument();
  });

  it('renders the message prop', () => {
    // Arrange + Act
    renderModal({ message: 'Are you sure you want to proceed?' });

    // Assert
    expect(screen.getByText('Are you sure you want to proceed?')).toBeInTheDocument();
  });

  it('Cancel button calls onCancel when clicked', async () => {
    // Arrange
    const user = userEvent.setup();
    const { props } = renderModal();

    // Act
    await user.click(screen.getByRole('button', { name: /cancel/i }));

    // Assert
    expect(props.onCancel).toHaveBeenCalledOnce();
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('Delete button calls onConfirm when clicked', async () => {
    // Arrange
    const user = userEvent.setup();
    const { props } = renderModal();

    // Act
    await user.click(screen.getByRole('button', { name: /delete/i }));

    // Assert
    expect(props.onConfirm).toHaveBeenCalledOnce();
    expect(props.onCancel).not.toHaveBeenCalled();
  });

  it('dialog container has role="dialog" and aria-modal="true"', () => {
    // Arrange + Act
    renderModal();

    // Assert
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('Cancel button receives initial focus (accessibility)', () => {
    // Arrange + Act
    renderModal();

    // Assert — Cancel button should be focused after useEffect runs
    const cancelBtn = screen.getByRole('button', { name: /cancel/i });
    expect(cancelBtn).toHaveFocus();
  });
});
