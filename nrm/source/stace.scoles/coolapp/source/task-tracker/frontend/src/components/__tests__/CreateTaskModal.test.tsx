import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CreateTaskModal from '../CreateTaskModal';
import { renderWithTheme } from '../../test/testUtils';
import type { TeamMember } from '../../types/task';

const mockUsers: TeamMember[] = [
  { name: 'Alice Johnson', email: 'alice@example.com' },
  { name: 'Bob Martinez', email: 'bob@example.com' },
];

describe('CreateTaskModal', () => {
  it('renders form when open', () => {
    const onClose = vi.fn();
    const onCreated = vi.fn().mockResolvedValue({});

    renderWithTheme(
      <CreateTaskModal open={true} onClose={onClose} users={mockUsers} onCreated={onCreated} />,
    );

    expect(screen.getByText('Create New Task')).toBeInTheDocument();
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/description/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/priority/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/due date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/assignee/i)).toBeInTheDocument();
  });

  it('shows validation error when submitting without title', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCreated = vi.fn().mockResolvedValue({});

    renderWithTheme(
      <CreateTaskModal open={true} onClose={onClose} users={mockUsers} onCreated={onCreated} />,
    );

    // Click Create without filling title
    await user.click(screen.getByRole('button', { name: /create/i }));

    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('calls onCreated with correct data on valid submit', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCreated = vi.fn().mockResolvedValue({
      id: 1,
      title: 'New Task',
      status: 'To Do',
      priority: 'Medium',
      created_by: 'test',
      created_at: '2026-03-26T00:00:00',
      updated_at: '2026-03-26T00:00:00',
      description: null,
      assignee: null,
      due_date: null,
    });

    renderWithTheme(
      <CreateTaskModal open={true} onClose={onClose} users={mockUsers} onCreated={onCreated} />,
    );

    // Fill in the title
    const titleInput = screen.getByLabelText(/title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'New Task');

    // Submit
    await user.click(screen.getByRole('button', { name: /create/i }));

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'New Task' }),
      );
    });
  });

  it('closes on Cancel', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onCreated = vi.fn().mockResolvedValue({});

    renderWithTheme(
      <CreateTaskModal open={true} onClose={onClose} users={mockUsers} onCreated={onCreated} />,
    );

    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('title field has max length validation', () => {
    const onClose = vi.fn();
    const onCreated = vi.fn().mockResolvedValue({});

    renderWithTheme(
      <CreateTaskModal open={true} onClose={onClose} users={mockUsers} onCreated={onCreated} />,
    );

    const titleInput = screen.getByLabelText(/title/i);
    expect(titleInput).toHaveAttribute('maxlength', '200');
  });
});
