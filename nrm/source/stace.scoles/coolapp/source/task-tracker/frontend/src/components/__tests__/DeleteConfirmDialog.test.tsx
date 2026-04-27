import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DeleteConfirmDialog from '../DeleteConfirmDialog';
import { renderWithTheme } from '../../test/testUtils';
import type { Task } from '../../types/task';

const mockTask: Task = {
  id: 1,
  title: 'Test Task',
  description: 'A test task description',
  priority: 'High',
  status: 'To Do',
  assignee: 'Alice Johnson',
  due_date: '2026-03-20',
  created_by: 'Bob Martinez',
  created_at: '2026-03-10T09:00:00',
  updated_at: '2026-03-25T14:00:00',
};

describe('DeleteConfirmDialog', () => {
  it('shows task title in confirmation text', () => {
    renderWithTheme(
      <DeleteConfirmDialog
        open={true}
        task={mockTask}
        onClose={vi.fn()}
        onConfirm={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getByText(/test task/i)).toBeInTheDocument();
    expect(screen.getByText(/cannot be undone/i)).toBeInTheDocument();
  });

  it('calls onConfirm when Delete clicked', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    renderWithTheme(
      <DeleteConfirmDialog
        open={true}
        task={mockTask}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it('calls onClose when Cancel clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    renderWithTheme(
      <DeleteConfirmDialog
        open={true}
        task={mockTask}
        onClose={onClose}
        onConfirm={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
  });
});
