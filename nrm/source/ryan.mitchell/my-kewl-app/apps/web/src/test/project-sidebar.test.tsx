import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProjectSidebar } from '../components/project-sidebar';

vi.mock('../lib/api-client', () => ({
  projectsApi: {
    list: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
}));

import { projectsApi } from '../lib/api-client';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('ProjectSidebar', () => {
  const onSelectProject = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders "All Tasks" and project list', async () => {
    (projectsApi.list as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: 'p1', name: 'Personal', taskCount: 3 },
      { id: 'p2', name: 'Work', taskCount: 7 },
    ]);

    renderWithProviders(
      <ProjectSidebar selectedProjectId={null} onSelectProject={onSelectProject} />,
    );

    expect(screen.getByText('All Tasks')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Personal')).toBeInTheDocument();
    });
    expect(screen.getByText('Work')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('calls onSelectProject when "All Tasks" is clicked', async () => {
    (projectsApi.list as ReturnType<typeof vi.fn>).mockResolvedValue([]);

    const user = userEvent.setup();
    renderWithProviders(
      <ProjectSidebar selectedProjectId="p1" onSelectProject={onSelectProject} />,
    );

    await user.click(screen.getByText('All Tasks'));
    expect(onSelectProject).toHaveBeenCalledWith(null);
  });

  it('calls onSelectProject when a project is clicked', async () => {
    (projectsApi.list as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: 'p1', name: 'Personal', taskCount: 1 },
    ]);

    const user = userEvent.setup();
    renderWithProviders(
      <ProjectSidebar selectedProjectId={null} onSelectProject={onSelectProject} />,
    );

    await waitFor(() => {
      expect(screen.getByText('Personal')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Personal'));
    expect(onSelectProject).toHaveBeenCalledWith('p1');
  });

  it('creates a new project via the form', async () => {
    (projectsApi.list as ReturnType<typeof vi.fn>).mockResolvedValue([]);
    (projectsApi.create as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'new',
      name: 'Side Project',
      taskCount: 0,
    });

    const user = userEvent.setup();
    renderWithProviders(
      <ProjectSidebar selectedProjectId={null} onSelectProject={onSelectProject} />,
    );

    const input = screen.getByPlaceholderText('New project...');
    await user.type(input, 'Side Project');
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(projectsApi.create).toHaveBeenCalledWith({ name: 'Side Project' });
    });
  });
});
