import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { TeamTimeEntry } from '../../../api/hooks/useTeamDashboard';
import type { TeamDashboardResponse } from '../../../types';

// Mock all required hooks
vi.mock('../../../api/hooks/useTeamDashboard', () => ({
  useTeamTimeEntries: vi.fn(),
  useTeamDashboard: vi.fn(),
  useApproveEntry: vi.fn(),
  useRejectEntry: vi.fn(),
}));

vi.mock('../../../components/shared', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useToast: () => ({ showToast: vi.fn() }),
  };
});

import {
  useTeamTimeEntries,
  useTeamDashboard,
  useApproveEntry,
  useRejectEntry,
} from '../../../api/hooks/useTeamDashboard';
import { ManagerDashboardPage } from '../../../components/manager/ManagerDashboardPage';

const mockUseTeamTimeEntries = vi.mocked(useTeamTimeEntries);
const mockUseTeamDashboard = vi.mocked(useTeamDashboard);
const mockUseApproveEntry = vi.mocked(useApproveEntry);
const mockUseRejectEntry = vi.mocked(useRejectEntry);

const mockTeamEntries: TeamTimeEntry[] = [
  {
    timeEntryId: 1,
    userId: 10,
    displayName: 'Alice Johnson',
    resourceType: 'FTE',
    role: 'Developer',
    managerName: 'Bob Manager',
    weekStartDate: '2026-03-23',
    status: 'Submitted',
    totalHours: 40,
    isOverThreshold: false,
    hasSubmitted: true,
  },
  {
    timeEntryId: 2,
    userId: 11,
    displayName: 'Charlie Brown',
    resourceType: 'CNTR',
    role: 'Analyst',
    managerName: 'Bob Manager',
    weekStartDate: '2026-03-23',
    status: 'Draft',
    totalHours: 48,
    isOverThreshold: true,
    hasSubmitted: false,
  },
  {
    timeEntryId: 3,
    userId: 12,
    displayName: 'Dana White',
    resourceType: 'FTE',
    role: 'Designer',
    managerName: 'Bob Manager',
    weekStartDate: '2026-03-23',
    status: 'Approved',
    totalHours: 38,
    isOverThreshold: false,
    hasSubmitted: true,
  },
];

const mockDashboardData: TeamDashboardResponse = {
  weekStartDate: '2026-03-23',
  totalMembers: 3,
  submittedCount: 1,
  missingCount: 0,
  approvedCount: 1,
  members: [
    { userId: 10, displayName: 'Alice Johnson', totalHours: 40, status: 'Submitted', resourceType: 'FTE', isOverThreshold: false, hasSubmitted: true },
    { userId: 11, displayName: 'Charlie Brown', totalHours: 48, status: 'Draft' as never, resourceType: 'CNTR', isOverThreshold: true, hasSubmitted: false },
    { userId: 12, displayName: 'Dana White', totalHours: 38, status: 'Approved', resourceType: 'FTE', isOverThreshold: false, hasSubmitted: true },
  ],
};

function setupMocks(overrides?: {
  entriesLoading?: boolean;
  dashboardLoading?: boolean;
  entriesError?: string | null;
  entries?: TeamTimeEntry[];
  dashboard?: TeamDashboardResponse | null;
}) {
  const {
    entriesLoading = false,
    dashboardLoading = false,
    entriesError = null,
    entries = mockTeamEntries,
    dashboard = mockDashboardData,
  } = overrides ?? {};

  mockUseTeamTimeEntries.mockReturnValue({
    data: entries,
    isLoading: entriesLoading,
    error: entriesError,
    refetch: vi.fn(),
  });

  mockUseTeamDashboard.mockReturnValue({
    data: dashboard,
    isLoading: dashboardLoading,
    error: null,
    refetch: vi.fn(),
  });

  mockUseApproveEntry.mockReturnValue({
    approve: vi.fn().mockResolvedValue(undefined),
    isLoading: false,
    error: null,
  });

  mockUseRejectEntry.mockReturnValue({
    reject: vi.fn().mockResolvedValue(undefined),
    isLoading: false,
    error: null,
  });
}

describe('ManagerDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state initially', () => {
    setupMocks({ entriesLoading: true, dashboardLoading: true, entries: [] });

    render(<ManagerDashboardPage />);

    // LoadingSkeleton renders MUI Skeleton components
    const skeletons = document.querySelectorAll('.MuiSkeleton-root');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('renders metric cards with team summary', () => {
    setupMocks();

    render(<ManagerDashboardPage />);

    // MetricCard labels — use getAllByText for labels that also appear as StatusChips
    expect(screen.getByText('Total Members')).toBeInTheDocument();
    expect(screen.getAllByText('Submitted').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Missing')).toBeInTheDocument();
    expect(screen.getAllByText('Approved').length).toBeGreaterThanOrEqual(1);

    // Total members count
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('DataGrid shows team members', () => {
    setupMocks();

    render(<ManagerDashboardPage />);

    // Team member names in grid
    expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    expect(screen.getByText('Charlie Brown')).toBeInTheDocument();
    expect(screen.getByText('Dana White')).toBeInTheDocument();
  });

  it('Approve button enabled only for Submitted entries', () => {
    setupMocks();

    render(<ManagerDashboardPage />);

    // Alice is Submitted — approve button should be enabled
    const approveAlice = screen.getByLabelText('Approve Alice Johnson');
    expect(approveAlice).not.toBeDisabled();

    // Charlie is Draft — approve button should be disabled
    const approveCharlie = screen.getByLabelText('Approve Charlie Brown');
    expect(approveCharlie).toBeDisabled();

    // Dana is Approved — approve button should be disabled
    const approveDana = screen.getByLabelText('Approve Dana White');
    expect(approveDana).toBeDisabled();
  });

  it('Hours >= 45 shown with warning indicator', () => {
    setupMocks();

    render(<ManagerDashboardPage />);

    // Charlie has 48 hours (>= 45) — warning icon present
    const warningIcons = screen.getAllByLabelText('Hours exceed threshold');
    expect(warningIcons.length).toBeGreaterThanOrEqual(1);

    // The 48 value should be rendered
    expect(screen.getByText('48')).toBeInTheDocument();
  });

  it('shows error alert when entries fail to load', () => {
    setupMocks({ entriesError: 'Network error', entries: [] });

    render(<ManagerDashboardPage />);

    expect(screen.getByText('Network error')).toBeInTheDocument();
    expect(screen.getByText('Retry')).toBeInTheDocument();
  });

  it('shows empty state when no team entries exist', () => {
    setupMocks({ entries: [] });

    render(<ManagerDashboardPage />);

    expect(screen.getByText('No Team Members')).toBeInTheDocument();
  });

  it('renders page title', () => {
    setupMocks();

    render(<ManagerDashboardPage />);

    expect(screen.getByText('Team Dashboard')).toBeInTheDocument();
  });
});
