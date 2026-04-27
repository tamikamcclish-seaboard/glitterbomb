import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FilterBar from '../FilterBar';
import { renderWithTheme } from '../../test/testUtils';
import type { TaskFilters, TeamMember } from '../../types/task';

const mockUsers: TeamMember[] = [
  { name: 'Alice Johnson', email: 'alice@example.com' },
  { name: 'Bob Martinez', email: 'bob@example.com' },
];

describe('FilterBar', () => {
  let onFiltersChange: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    onFiltersChange = vi.fn();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it('renders search input', () => {
    vi.useRealTimers();
    const filters: TaskFilters = {};
    renderWithTheme(
      <FilterBar filters={filters} onFiltersChange={onFiltersChange} users={mockUsers} />,
    );

    expect(screen.getByPlaceholderText('Search tasks…')).toBeInTheDocument();
  });

  it('calls onFiltersChange when search text changes (with debounce)', async () => {
    const filters: TaskFilters = {};
    renderWithTheme(
      <FilterBar filters={filters} onFiltersChange={onFiltersChange} users={mockUsers} />,
    );

    const searchInput = screen.getByPlaceholderText('Search tasks…');

    // Type into the search field — need to use real timers for userEvent
    // then advance fake timer for debounce
    await act(async () => {
      // Simulate typing by setting the value directly since we're using fake timers
      searchInput.focus();
      await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).type(searchInput, 'bug fix');
    });

    // Advance past the 300ms debounce
    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'bug fix' }),
    );

    vi.useRealTimers();
  });

  it('renders status, assignee, and priority select options', () => {
    vi.useRealTimers();
    const filters: TaskFilters = {};
    renderWithTheme(
      <FilterBar filters={filters} onFiltersChange={onFiltersChange} users={mockUsers} />,
    );

    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    expect(screen.getByLabelText('Assignee')).toBeInTheDocument();
    expect(screen.getByLabelText('Priority')).toBeInTheDocument();
  });

  it('clears all filters on "Clear" button click', async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    // Start with some active filters so the Clear button is visible
    const filters: TaskFilters = { status: ['To Do'], search: 'test' };
    renderWithTheme(
      <FilterBar filters={filters} onFiltersChange={onFiltersChange} users={mockUsers} />,
    );

    const clearButton = screen.getByRole('button', { name: /clear all filters/i });
    await user.click(clearButton);

    expect(onFiltersChange).toHaveBeenCalledWith({});
  });
});
