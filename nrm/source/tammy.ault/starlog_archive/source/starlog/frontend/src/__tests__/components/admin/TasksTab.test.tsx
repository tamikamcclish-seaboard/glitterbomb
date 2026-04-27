import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { TaskItem, Project } from '../../../types';

// Mock hooks
vi.mock('../../../api/hooks/useAdminTasks', () => ({
  useAdminTasks: vi.fn(),
  useCreateTask: vi.fn(),
  useUpdateTask: vi.fn(),
  useToggleTaskStatus: vi.fn(),
}));

vi.mock('../../../api/hooks/useProjects', () => ({
  useProjects: vi.fn(),
}));

vi.mock('../../../components/shared/ToastNotification', () => ({
  useToast: () => ({ showToast: vi.fn() }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import {
  useAdminTasks,
  useCreateTask,
  useUpdateTask,
  useToggleTaskStatus,
} from '../../../api/hooks/useAdminTasks';
import { useProjects } from '../../../api/hooks/useProjects';

const mockUseAdminTasks = vi.mocked(useAdminTasks);
const mockUseCreateTask = vi.mocked(useCreateTask);
const mockUseUpdateTask = vi.mocked(useUpdateTask);
const mockUseToggleTaskStatus = vi.mocked(useToggleTaskStatus);
const mockUseProjects = vi.mocked(useProjects);

import { TasksTab } from '../../../components/admin/TasksTab';

const mockTasks: TaskItem[] = [
  { id: 1, name: 'Development', projectId: 1, category: 'Project', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-15T00:00:00Z' },
  { id: 2, name: 'PTO Leave', projectId: null, category: 'PTO', isActive: true, createdAt: '2026-02-01T00:00:00Z', updatedAt: '2026-02-10T00:00:00Z' },
  { id: 3, name: 'Server Outage', projectId: null, category: 'INC', isActive: false, createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-05T00:00:00Z' },
];

const mockProjectsList: Project[] = [
  { id: 1, name: 'StarLog', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-15T00:00:00Z' },
];

function setupMocks(overrides?: { isLoading?: boolean; tasks?: TaskItem[] }) {
  mockUseAdminTasks.mockReturnValue({
    data: overrides?.tasks ?? mockTasks,
    isLoading: overrides?.isLoading ?? false,
    error: null,
    refetch: vi.fn(),
  });

  mockUseProjects.mockReturnValue({
    data: mockProjectsList,
    isLoading: false,
    error: null,
  } as ReturnType<typeof useProjects>);

  mockUseCreateTask.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });

  mockUseUpdateTask.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });

  mockUseToggleTaskStatus.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });
}

describe('TasksTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('renders the Tasks heading', () => {
    render(<TasksTab />);
    expect(screen.getByText('Tasks')).toBeInTheDocument();
  });

  it('renders task list with task names', () => {
    render(<TasksTab />);
    expect(screen.getByText('Development')).toBeInTheDocument();
    expect(screen.getByText('PTO Leave')).toBeInTheDocument();
    expect(screen.getByText('Server Outage')).toBeInTheDocument();
  });

  it('renders Category column header', () => {
    render(<TasksTab />);
    // There will be a "Category" column header and a "Category" filter label
    expect(screen.getByText('Task Name')).toBeInTheDocument();
    // The column header
    const headers = screen.getAllByText('Category');
    expect(headers.length).toBeGreaterThanOrEqual(1);
  });

  it('renders category labels in the grid', () => {
    render(<TasksTab />);
    expect(screen.getAllByText('Project').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('PTO')).toBeInTheDocument();
    expect(screen.getByText('Incident')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading', () => {
    setupMocks({ isLoading: true });
    render(<TasksTab />);
    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders the category filter dropdown', () => {
    render(<TasksTab />);
    // There is a label "Category" on the select
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
  });

  it('renders "Add Task" button', () => {
    render(<TasksTab />);
    expect(screen.getByRole('button', { name: /Add Task/i })).toBeInTheDocument();
  });

  it('"Add Task" button opens the add dialog', () => {
    render(<TasksTab />);
    fireEvent.click(screen.getByRole('button', { name: /Add Task/i }));
    expect(screen.getByText('Add Task', { selector: '[id="add-item-dialog-title"]' })).toBeInTheDocument();
  });

  it('renders deactivate button for active tasks', () => {
    render(<TasksTab />);
    expect(screen.getByLabelText('Deactivate Development')).toBeInTheDocument();
  });

  it('renders activate button for inactive tasks', () => {
    render(<TasksTab />);
    expect(screen.getByLabelText('Activate Server Outage')).toBeInTheDocument();
  });
});
