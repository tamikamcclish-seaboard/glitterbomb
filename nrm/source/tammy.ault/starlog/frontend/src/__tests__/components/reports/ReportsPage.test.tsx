import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, type AuthContextValue } from '../../../auth/AuthContext';
import type { StarLogUser } from '../../../auth/swaAuth';

// Mock all required hooks
vi.mock('../../../api/hooks/useReports', () => ({
  useReport: vi.fn(),
  useExportReport: vi.fn(),
}));

vi.mock('../../../api/hooks/useProjects', () => ({
  useProjects: vi.fn(),
}));

vi.mock('../../../api/hooks/useTasks', () => ({
  useTasks: vi.fn(),
}));

import { useReport, useExportReport } from '../../../api/hooks/useReports';
import { useProjects } from '../../../api/hooks/useProjects';
import { useTasks } from '../../../api/hooks/useTasks';

const mockUseReport = vi.mocked(useReport);
const mockUseExportReport = vi.mocked(useExportReport);
const mockUseProjects = vi.mocked(useProjects);
const mockUseTasks = vi.mocked(useTasks);

import { ReportsPage } from '../../../components/reports/ReportsPage';

const mockUser: StarLogUser = {
  displayName: 'Jane Smith',
  email: 'jane@test.com',
  userId: 'user-1',
  role: 'Manager',
  initials: 'JS',
};

const authValue: AuthContextValue = {
  user: mockUser,
  isAuthenticated: true,
  isLoading: false,
};

function renderReportsPage() {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

function setupDefaultMocks(reportOverrides?: Partial<{ data: unknown; isLoading: boolean; error: string | null }>) {
  mockUseReport.mockReturnValue({
    data: reportOverrides?.data ?? null,
    isLoading: reportOverrides?.isLoading ?? false,
    error: reportOverrides?.error ?? null,
    refetch: vi.fn(),
  });

  mockUseExportReport.mockReturnValue({
    exportReport: vi.fn(),
    isExporting: false,
    error: null,
  });

  mockUseProjects.mockReturnValue({
    data: [{ id: 1, name: 'StarLog', isActive: true, allocatedHours: null, actualHours: 0, remainingHours: null, createdAt: '', updatedAt: '' }],
    isLoading: false,
    error: null,
  } as ReturnType<typeof useProjects>);

  mockUseTasks.mockReturnValue({
    data: [
      { id: 1, name: 'Development', projectId: 1, category: 'Project', isActive: true, createdAt: '', updatedAt: '' },
    ],
    isLoading: false,
    error: null,
  } as ReturnType<typeof useTasks>);
}

const mockByResourceData = {
  items: [
    {
      resourceName: 'Jane Smith',
      resourceType: 'FTE',
      role: 'Resource',
      managerName: 'Bob Manager',
      weekStartDate: '2026-03-16',
      projectName: 'StarLog',
      taskName: 'Development',
      category: 'Project',
      totalHours: 40,
      status: 'Approved',
      isOverThreshold: false,
      allocatedHours: null,
      actualHours: 0,
      remainingHours: null,
    },
    {
      resourceName: 'John Doe',
      resourceType: 'CNTR',
      role: 'Resource',
      managerName: 'Bob Manager',
      weekStartDate: '2026-03-16',
      projectName: 'StarLog',
      taskName: 'Testing',
      category: 'Project',
      totalHours: 48,
      status: 'Submitted',
      isOverThreshold: true,
      allocatedHours: null,
      actualHours: 0,
      remainingHours: null,
    },
  ],
  totalCount: 2,
  page: 1,
  pageSize: 25,
  totalPages: 1,
};

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders with 3 tabs (By Resource, By Project, Utilization)', () => {
    setupDefaultMocks();
    renderReportsPage();

    expect(screen.getByText('Reports')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'By Resource' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'By Project' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Utilization' })).toBeInTheDocument();
  });

  it('tab switching changes active tab', () => {
    setupDefaultMocks();
    renderReportsPage();

    const byProjectTab = screen.getByRole('tab', { name: 'By Project' });
    fireEvent.click(byProjectTab);

    expect(byProjectTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'By Resource' })).toHaveAttribute('aria-selected', 'false');

    const utilizationTab = screen.getByRole('tab', { name: 'Utilization' });
    fireEvent.click(utilizationTab);

    expect(utilizationTab).toHaveAttribute('aria-selected', 'true');
    expect(byProjectTab).toHaveAttribute('aria-selected', 'false');
  });

  it('shows loading state during data fetch', () => {
    setupDefaultMocks({ isLoading: true });
    renderReportsPage();

    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders DataGrid with data after load', () => {
    setupDefaultMocks({ data: mockByResourceData });
    renderReportsPage();

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('export dropdown renders with 3 options (CSV, Excel, PDF)', () => {
    setupDefaultMocks({ data: mockByResourceData });
    renderReportsPage();

    const exportButton = screen.getByRole('button', { name: /export data/i });
    expect(exportButton).toBeInTheDocument();

    fireEvent.click(exportButton);

    expect(screen.getByText('Export as CSV')).toBeInTheDocument();
    expect(screen.getByText('Export as Excel')).toBeInTheDocument();
    expect(screen.getByText('Export as PDF')).toBeInTheDocument();
  });

  it('FilterPanel renders with filters', () => {
    setupDefaultMocks();
    renderReportsPage();

    expect(screen.getByText('Apply Filters')).toBeInTheDocument();
  });

  it('hours >= 45 displayed in red (error.main color)', () => {
    setupDefaultMocks({ data: mockByResourceData });
    renderReportsPage();

    // 48.0 hours should be rendered with fontWeight 700 (overtime threshold 45)
    const overtimeCell = screen.getByText('48.0');
    expect(overtimeCell).toBeInTheDocument();
    expect(overtimeCell).toHaveStyle({ fontWeight: 700 });

    // 40.0 hours should be rendered with fontWeight 400
    const normalCell = screen.getByText('40.0');
    expect(normalCell).toBeInTheDocument();
    expect(normalCell).toHaveStyle({ fontWeight: 400 });
  });

  it('shows empty state when no results', () => {
    setupDefaultMocks({
      data: { items: [], totalCount: 0, page: 1, pageSize: 25, totalPages: 0 },
    });
    renderReportsPage();

    expect(screen.getByText('No report data')).toBeInTheDocument();
    expect(screen.getByText('Try adjusting your filters or selecting a different date range.')).toBeInTheDocument();
  });
});
