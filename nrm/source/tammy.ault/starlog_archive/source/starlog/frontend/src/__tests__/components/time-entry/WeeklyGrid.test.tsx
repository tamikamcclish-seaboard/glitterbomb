import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { WeeklyGrid } from '../../../components/time-entry/WeeklyGrid';
import type { TimeEntryLine, Project, TaskItem } from '../../../types';

const mockProjects: Project[] = [
  { id: 1, name: 'StarLog', isActive: true, createdAt: '', updatedAt: '' },
];

const mockTasks: TaskItem[] = [
  { id: 1, name: 'Development', projectId: 1, category: 'Project', isActive: true, createdAt: '', updatedAt: '' },
  { id: 2, name: 'Time Off', projectId: null, category: 'PTO', isActive: true, createdAt: '', updatedAt: '' },
];

function makeLine(overrides: Partial<TimeEntryLine> = {}): TimeEntryLine {
  return {
    id: 1,
    taskItemId: 1,
    monday: 8,
    tuesday: 8,
    wednesday: 8,
    thursday: 8,
    friday: 8,
    notes: null,
    ...overrides,
  };
}

describe('WeeklyGrid', () => {
  it('renders correct number of rows', () => {
    const lines = [makeLine({ id: 1 }), makeLine({ id: 2 })];
    render(
      <WeeklyGrid
        lines={lines}
        onChange={vi.fn()}
        readOnly={false}
        projects={mockProjects}
        tasks={mockTasks}
      />,
    );

    // Table should have header + 2 data rows + 1 totals row
    const rows = screen.getByRole('table').querySelectorAll('tbody tr');
    // 2 data rows + 1 totals row
    expect(rows).toHaveLength(3);
  });

  it('add row button adds a new row', () => {
    const lines = [makeLine()];
    const onChange = vi.fn();
    render(
      <WeeklyGrid
        lines={lines}
        onChange={onChange}
        readOnly={false}
        projects={mockProjects}
        tasks={mockTasks}
      />,
    );

    fireEvent.click(screen.getByLabelText('Add time entry row'));

    expect(onChange).toHaveBeenCalledOnce();
    const newLines = onChange.mock.calls[0][0] as TimeEntryLine[];
    expect(newLines).toHaveLength(2);
  });

  it('does not show add row button in read-only mode', () => {
    render(
      <WeeklyGrid
        lines={[makeLine()]}
        onChange={vi.fn()}
        readOnly={true}
        projects={mockProjects}
        tasks={mockTasks}
      />,
    );

    expect(screen.queryByLabelText('Add time entry row')).not.toBeInTheDocument();
  });

  it('renders column headers', () => {
    render(
      <WeeklyGrid
        lines={[]}
        onChange={vi.fn()}
        readOnly={false}
        projects={mockProjects}
        tasks={mockTasks}
      />,
    );

    expect(screen.getByText('Task')).toBeInTheDocument();
    expect(screen.getByText('Mon')).toBeInTheDocument();
    expect(screen.getByText('Tue')).toBeInTheDocument();
    expect(screen.getByText('Wed')).toBeInTheDocument();
    expect(screen.getByText('Thu')).toBeInTheDocument();
    expect(screen.getByText('Fri')).toBeInTheDocument();
    expect(screen.getByText('Total')).toBeInTheDocument();
    expect(screen.getByText('Notes')).toBeInTheDocument();
  });

  it('renders with zero lines and totals row', () => {
    render(
      <WeeklyGrid
        lines={[]}
        onChange={vi.fn()}
        readOnly={false}
        projects={mockProjects}
        tasks={mockTasks}
      />,
    );

    expect(screen.getByText('Daily Totals')).toBeInTheDocument();
  });
});
