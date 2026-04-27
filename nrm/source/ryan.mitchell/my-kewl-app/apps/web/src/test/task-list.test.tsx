import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TaskList } from '../components/task-list';

// Mock the API client
vi.mock('../lib/api-client', () => ({
  tasksApi: {
    list: vi.fn(),
    toggle: vi.fn(),
    delete: vi.fn(),
  },
}));

import { tasksApi } from '../lib/api-client';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('TaskList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state initially', () => {
    (tasksApi.list as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {})); // never resolves
    renderWithProviders(<TaskList projectId={null} />);
    expect(screen.getByText('Loading tasks...')).toBeInTheDocument();
  });

  it('shows empty state when no tasks', async () => {
    (tasksApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ data: [], total: 0 });
    renderWithProviders(<TaskList projectId={null} />);

    await waitFor(() => {
      expect(screen.getByText('No tasks yet. Add one above!')).toBeInTheDocument();
    });
  });

  it('renders a list of tasks', async () => {
    (tasksApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: [
        {
          id: '1',
          title: 'Buy groceries',
          status: 'TODO',
          priority: 'HIGH',
          dueDate: null,
          notes: null,
          project: { id: 'p1', name: 'Personal' },
          tags: [{ id: 't1', name: 'Errands' }],
        },
        {
          id: '2',
          title: 'Write tests',
          status: 'DONE',
          priority: null,
          dueDate: '2026-03-01T00:00:00.000Z',
          notes: null,
          project: null,
          tags: [],
        },
      ],
      total: 2,
    });

    renderWithProviders(<TaskList projectId={null} />);

    await waitFor(() => {
      expect(screen.getByText('Buy groceries')).toBeInTheDocument();
    });

    expect(screen.getByText('Write tests')).toBeInTheDocument();
    expect(screen.getByText('HIGH')).toBeInTheDocument();
    expect(screen.getByText('Personal')).toBeInTheDocument();
    expect(screen.getByText('Errands')).toBeInTheDocument();
  });

  it('has working search input', async () => {
    (tasksApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ data: [], total: 0 });
    const user = userEvent.setup();

    renderWithProviders(<TaskList projectId={null} />);

    const searchInput = screen.getByPlaceholderText('Search tasks...');
    await user.type(searchInput, 'groceries');

    expect(searchInput).toHaveValue('groceries');
  });

  it('filters by project ID when provided', async () => {
    (tasksApi.list as ReturnType<typeof vi.fn>).mockResolvedValue({ data: [], total: 0 });

    renderWithProviders(<TaskList projectId="proj-1" />);

    await waitFor(() => {
      expect(tasksApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ projectId: 'proj-1' }),
      );
    });
  });
});
