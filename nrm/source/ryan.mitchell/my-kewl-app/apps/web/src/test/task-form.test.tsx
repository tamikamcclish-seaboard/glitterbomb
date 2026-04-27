import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TaskForm } from '../components/task-form';

vi.mock('../lib/api-client', () => ({
  tasksApi: {
    create: vi.fn(),
  },
  projectsApi: {
    list: vi.fn(),
  },
}));

import { tasksApi, projectsApi } from '../lib/api-client';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('TaskForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (projectsApi.list as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: 'p1', name: 'Personal', taskCount: 2 },
    ]);
  });

  it('renders the form fields', async () => {
    renderWithProviders(<TaskForm />);

    expect(screen.getByLabelText('Task')).toBeInTheDocument();
    expect(screen.getByLabelText('Priority')).toBeInTheDocument();
    expect(screen.getByLabelText('Due date')).toBeInTheDocument();
    expect(screen.getByLabelText('Project')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add/i })).toBeInTheDocument();
  });

  it('submits a new task', async () => {
    (tasksApi.create as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: '1',
      title: 'New task',
      status: 'TODO',
    });

    const user = userEvent.setup();
    renderWithProviders(<TaskForm />);

    const titleInput = screen.getByLabelText('Task');
    await user.type(titleInput, 'New task');

    // Use fireEvent.submit on the form to avoid timing issues with userEvent.click
    const form = titleInput.closest('form')!;
    fireEvent.submit(form);

    await waitFor(
      () => {
        expect(tasksApi.create).toHaveBeenCalledTimes(1);
      },
      { timeout: 3000 },
    );

    const firstCallArgs = (tasksApi.create as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(firstCallArgs).toMatchObject({ title: 'New task' });
  });

  it('does not submit with empty title', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TaskForm />);

    const addButton = screen.getByRole('button', { name: /add/i });
    await user.click(addButton);

    // create should NOT have been called
    expect(tasksApi.create).not.toHaveBeenCalled();
  });
});
