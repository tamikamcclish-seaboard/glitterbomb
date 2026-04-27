import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskCard from '../TaskCard';
import { renderWithTheme } from '../../test/testUtils';
import type { Task } from '../../types/task';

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

describe('TaskCard', () => {
  it('renders task title, status badge, and priority badge', () => {
    const onClick = vi.fn();
    renderWithTheme(<TaskCard task={baseTask} onClick={onClick} />);

    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.getByText('To Do')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('shows assignee name', () => {
    const onClick = vi.fn();
    renderWithTheme(<TaskCard task={baseTask} onClick={onClick} />);

    expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
  });

  it('shows formatted due date', () => {
    const onClick = vi.fn();
    renderWithTheme(<TaskCard task={baseTask} onClick={onClick} />);

    // The component uses toLocaleDateString — match the same formatting
    const expected = new Date('2026-03-20').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    expect(screen.getByText(new RegExp(expected))).toBeInTheDocument();
  });

  it('highlights overdue tasks (due_date in past + not Done)', () => {
    const onClick = vi.fn();
    const overdueTask: Task = {
      ...baseTask,
      due_date: '2020-01-01', // well in the past
      status: 'To Do',
    };
    renderWithTheme(<TaskCard task={overdueTask} onClick={onClick} />);

    expect(screen.getByText(/OVERDUE/)).toBeInTheDocument();
  });

  it('does NOT highlight overdue for Done tasks', () => {
    const onClick = vi.fn();
    const doneTask: Task = {
      ...baseTask,
      due_date: '2020-01-01', // past date
      status: 'Done',
    };
    renderWithTheme(<TaskCard task={doneTask} onClick={onClick} />);

    expect(screen.queryByText(/OVERDUE/)).not.toBeInTheDocument();
  });

  it('calls onClick when clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderWithTheme(<TaskCard task={baseTask} onClick={onClick} />);

    await user.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledWith(baseTask);
  });

  it('responds to Enter key (keyboard accessibility)', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderWithTheme(<TaskCard task={baseTask} onClick={onClick} />);

    const button = screen.getByRole('button');
    button.focus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalled();
  });
});
