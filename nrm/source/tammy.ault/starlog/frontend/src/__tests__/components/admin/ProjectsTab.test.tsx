import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Project } from '../../../types';

// Mock hooks
vi.mock('../../../api/hooks/useAdminProjects', () => ({
  useAdminProjects: vi.fn(),
  useCreateProject: vi.fn(),
  useUpdateProject: vi.fn(),
  useToggleProjectStatus: vi.fn(),
}));

vi.mock('../../../components/shared/ToastNotification', () => ({
  useToast: () => ({ showToast: vi.fn() }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import {
  useAdminProjects,
  useCreateProject,
  useUpdateProject,
  useToggleProjectStatus,
} from '../../../api/hooks/useAdminProjects';

const mockUseAdminProjects = vi.mocked(useAdminProjects);
const mockUseCreateProject = vi.mocked(useCreateProject);
const mockUseUpdateProject = vi.mocked(useUpdateProject);
const mockUseToggleProjectStatus = vi.mocked(useToggleProjectStatus);

import { ProjectsTab } from '../../../components/admin/ProjectsTab';

const mockProjects: Project[] = [
  { id: 1, name: 'StarLog', isActive: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-15T00:00:00Z', allocatedHours: 500, actualHours: 120.5, remainingHours: 379.5 },
  { id: 2, name: 'Portal', isActive: false, createdAt: '2026-02-01T00:00:00Z', updatedAt: '2026-02-10T00:00:00Z', allocatedHours: null, actualHours: 0, remainingHours: null },
  { id: 3, name: 'Analytics', isActive: true, createdAt: '2026-03-01T00:00:00Z', updatedAt: '2026-03-05T00:00:00Z', allocatedHours: 200, actualHours: 45.0, remainingHours: 155.0 },
];

function setupMocks(overrides?: { isLoading?: boolean; projects?: Project[] }) {
  mockUseAdminProjects.mockReturnValue({
    data: overrides?.projects ?? mockProjects,
    isLoading: overrides?.isLoading ?? false,
    error: null,
    refetch: vi.fn(),
  });

  mockUseCreateProject.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });

  mockUseUpdateProject.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });

  mockUseToggleProjectStatus.mockReturnValue({
    mutate: vi.fn().mockResolvedValue({}),
    isLoading: false,
    error: null,
  });
}

describe('ProjectsTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupMocks();
  });

  it('renders the Projects heading', () => {
    render(<ProjectsTab />);
    expect(screen.getByText('Projects')).toBeInTheDocument();
  });

  it('renders project list in DataGrid', () => {
    render(<ProjectsTab />);
    expect(screen.getByText('StarLog')).toBeInTheDocument();
    expect(screen.getByText('Portal')).toBeInTheDocument();
    expect(screen.getByText('Analytics')).toBeInTheDocument();
  });

  it('renders column headers', () => {
    render(<ProjectsTab />);
    expect(screen.getByText('Project Name')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Created')).toBeInTheDocument();
    expect(screen.getByText('Actions')).toBeInTheDocument();
  });

  it('shows loading skeleton when loading', () => {
    setupMocks({ isLoading: true });
    render(<ProjectsTab />);
    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders "Add Project" button', () => {
    render(<ProjectsTab />);
    expect(screen.getByRole('button', { name: /Add Project/i })).toBeInTheDocument();
  });

  it('"Add Project" button opens the add dialog', () => {
    render(<ProjectsTab />);
    fireEvent.click(screen.getByRole('button', { name: /Add Project/i }));
    expect(screen.getByText('Add Project', { selector: '[id="add-item-dialog-title"]' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Project Name/i)).toBeInTheDocument();
  });

  it('renders deactivate button for active projects', () => {
    render(<ProjectsTab />);
    expect(screen.getByLabelText('Deactivate StarLog')).toBeInTheDocument();
  });

  it('renders activate button for inactive projects', () => {
    render(<ProjectsTab />);
    expect(screen.getByLabelText('Activate Portal')).toBeInTheDocument();
  });

  it('deactivate button shows confirmation modal', () => {
    render(<ProjectsTab />);
    fireEvent.click(screen.getByLabelText('Deactivate StarLog'));
    expect(screen.getByText('Deactivate Project')).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to deactivate "StarLog"/)).toBeInTheDocument();
  });

  it('renders with empty project list', () => {
    setupMocks({ projects: [] });
    render(<ProjectsTab />);
    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add Project/i })).toBeInTheDocument();
  });
});
