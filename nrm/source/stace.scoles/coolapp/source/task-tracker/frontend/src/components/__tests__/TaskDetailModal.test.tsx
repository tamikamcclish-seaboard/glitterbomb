import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import TaskDetailModal from '../TaskDetailModal';
import { renderWithTheme } from '../../test/testUtils';
import type { Task, TeamMember } from '../../types/task';

const mockUsers: TeamMember[] = [
  { name: 'Alice Johnson', email: 'alice@example.com' },
  { name: 'Bob Martinez', email: 'bob@example.com' },
];

const baseTask: Task = {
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

const defaultProps = {
  open: true,
  onClose: vi.fn(),
  users: mockUsers,
  onUpdated: vi.fn().mockResolvedValue(baseTask),
  onStatusChange: vi.fn().mockResolvedValue(baseTask),
  onDelete: vi.fn(),
};

describe('TaskDetailModal', () => {
  it('renders task data in form fields', () => {
    renderWithTheme(
      <TaskDetailModal {...defaultProps} task={baseTask} />,
    );

    expect(screen.getByLabelText(/title/i)).toHaveValue('Test Task');
    expect(screen.getByLabelText(/description/i)).toHaveValue('A test task description');
  });

  it('shows "Start Working" button for "To Do" task', () => {
    const todoTask: Task = { ...baseTask, status: 'To Do' };
    renderWithTheme(
      <TaskDetailModal {...defaultProps} task={todoTask} />,
    );

    expect(screen.getByRole('button', { name: /start working/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /complete/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reopen/i })).not.toBeInTheDocument();
  });

  it('shows "Complete" and "Revert" buttons for "In Progress" task', () => {
    const inProgressTask: Task = { ...baseTask, status: 'In Progress' };
    renderWithTheme(
      <TaskDetailModal {...defaultProps} task={inProgressTask} />,
    );

    expect(screen.getByRole('button', { name: /complete/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /revert/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /start working/i })).not.toBeInTheDocument();
  });

  it('shows "Reopen" button for "Done" task', () => {
    const doneTask: Task = { ...baseTask, status: 'Done' };
    renderWithTheme(
      <TaskDetailModal {...defaultProps} task={doneTask} />,
    );

    expect(screen.getByRole('button', { name: /reopen/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /start working/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /complete$/i })).not.toBeInTheDocument();
  });

  it('shows metadata (created by, dates)', () => {
    renderWithTheme(
      <TaskDetailModal {...defaultProps} task={baseTask} />,
    );

    expect(screen.getByText(/created by: bob martinez/i)).toBeInTheDocument();
    expect(screen.getByText(/created:/i)).toBeInTheDocument();
    expect(screen.getByText(/updated:/i)).toBeInTheDocument();
  });

  it('has delete button', () => {
    renderWithTheme(
      <TaskDetailModal {...defaultProps} task={baseTask} />,
    );

    expect(screen.getByRole('button', { name: /delete task/i })).toBeInTheDocument();
  });
});
